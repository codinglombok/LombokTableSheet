# ADR-0001 — Formula engine tanpa `eval`: tokenizer → Pratt parser → AST → evaluator

- **Status:** Diterima (berlaku sejak rilis pertama; dirumuskan ulang 2026-12-05)
- **Supersede:** tidak ada
- **Konteks:** `src/core/formula.ts` · `ports/php/src/Core/Formula.php` · `ports/go/lombok/formula.go`

## Konteks

Sel spreadsheet bisa berisi formula (`=SUM(A1:B2)*2`). Cara paling cepat mengevaluasi string dinamis di JavaScript adalah `eval` atau `new Function`. Keduanya dilarang keras di proyek ini karena:

1. **Keamanan:** formula datang dari input tidak terpercaya (CSV/HTML/XLSX yang diimpor pengguna). `eval` pada input itu adalah kerentanan eksekusi kode (CWE-95) di aplikasi mana pun yang membuka file hasil unggahan — khususnya aplikasi pemerintahan dengan dana publik, segmen konsumen nyata proyek ini.
2. **Portabilitas:** port PHP dan Go tidak punya `eval` JS yang setara-semantik; desain "string diproses manual" adalah satu-satunya desain yang bisa disalin mekanis ke ketiga bahasa.
3. **Auditabilitas:** evaluator eksplisit membuat setiap semantik (presedensi, siklus, error) bisa dites dan dibaca.

## Keputusan

Evaluasi formula memakai pipeline empat tahap tanpa eksekusi string:

1. **Tokenizer** linear (tanpa regex backtracking — pengganti regex ditambahkan setelah CodeQL menandai polynomial ReDoS).
2. **Pratt parser** dengan tabel presedensi eksplisit: perbandingan (1) < `+ -` (2) < `* /` (3) < `^` (4), left-associative, dan guard kedalaman **200** yang melempar error jelas sebelum stack overflow.
3. **AST** node tertutup: `num | str | ref | range | call | binop | unary`.
4. **Evaluator** rekursif dengan `resolver` sel; siklus dideteksi lewat visiting-set → `#CIRC!`; rentang dibatasi `MAX_RANGE_CELLS = 1_000_000` → `#VALUE!`; fungsi tak dikenal → `#NAME?`; pembagian nol → `#DIV/0!`.

Fungsi built-in dibatasi delapan (`SUM, AVG, MIN, MAX, COUNT, ROUND, IF, CONCAT`); ekstensi lewat plugin `registerFormula` (HostEngine), bukan dengan menambah sintaks.

## Alternatif yang ditolak

| Alternatif | Alasan penolakan |
|---|---|
| `eval` / `new Function` | Eksekusi string input tidak terpercaya; tidak portable ke PHP/Go; tidak bisa diaudit |
| Pustaka parser eksternal (jison, chevrotain, pegjs) | Melanggar zero-dependency core; menambah bundle; presedensi justru lebih sulit dikontrol lintas port |
| Shunting-yard tanpa AST | Bisa, tapi menghasilkan evaluasi langsung yang menyulitkan `extractDependencies` (dipakai dependentsOf/inkremental) dan deteksi siklus yang sekarang bersih |
| Interpreter formula Excel penuh | Di luar scope (masterplan §5.6); parity 400+ fungsi bukan tujuan |

## Konsekuensi

**Positif:** satu desain dipakai TS/PHP/Go dengan nilai verifikasi silang identik (contoh terdokumentasi: `=SUM(A1:B1)*2+IF(A1>5,1,0)` → `61`); guard kedalaman & rentang terpinja test keamanan; tidak ada permukaan eksekusi kode.

**Negatif / biaya:**

1. Setiap fungsi baru ditulis manual di tiga bahasa — dijaga sengaja kecil.
2. Evaluator rekursif memakai visiting-set per panggilan; formula bertingkat dievaluasi ulang (belum ada cache AST) — dicatat sebagai tech debt dan dijadwalkan di roadmap v1.1.0 bersama recalculate inkremental.
3. String dalam formula tidak mendukung escape `""` di dalam literal (tokenizer berhenti di `"` pertama) — perilaku terdokumentasi, diuji, dan dicatat di tech_debt TD-05.
