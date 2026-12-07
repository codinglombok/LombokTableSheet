# Roadmap — LombokTableSheet

> Diperbarui: 2026-12-05 · Milestone diurutkan dari prioritas feedback pengguna nyata (framework mitra & proyek ERP) dan utang teknis yang sudah teridentifikasi di [tech_debt.md](tech_debt.md).
> Setiap milestone punya **acceptance criteria terukur**; milestone tanpa criteria tidak masuk roadmap.

---

## v1.0.2 (selesai 2026-12-05 — rilis audit UI/UX + feedback framework mitra)

Sudah diterapkan (lihat [changelog.md](changelog.md) untuk detail):

- [x] Coercion angka menghormati locale (`id-ID` koma-desimal, dst.) + override eksplisit (TS-D01)
- [x] `coercion: 'none'` + `columnTypes` per kolom (TS-D02)
- [x] Test pin keamanan "CSV tidak melahirkan formula aktif" + `escapeFormulas` di encode (TS-D03)
- [x] Strip BOM UTF-8 di decodeCsv, `bom: true` di encodeCsv (TS-D05)
- [x] `delimiter: 'auto'` sniffing (TS-D05)
- [x] UI: markup semantik, ARIA grid penuh, navigasi keyboard, seleksi, indikator error, stylesheet default `lts-*`
- [x] Adapter React/Vue: stale callback, forwardRef, watch props lengkap
- [x] Subpath exports browser-safe (`/formats/csv`, `/adapters/dom`, dst.)

## v1.1.0 — Parity port & kelengkapan keamanan

**Tujuan: menutup gap yang membuat konsumen harus memverifikasi perilaku manual.**

1. **Port PHP & Go: coercion locale + coercion mode.**
   - *Acceptance:* `CsvCodec::decode("1.234.567,89", ';', locale: 'id-ID')` (PHP) dan `DecodeCsv` dengan `Locale: "id-ID"` (Go) menghasilkan float `1234567.89`; opsi `coercion: none` ada di kedua port; test pengunci ditambah di kedua suite; test total PHP ≥ 36, Go ≥ 40.
2. **`#REF!` diproduksi secara konsisten.**
   - Saat ini `#REF!` dideklarasikan tapi tidak pernah dibuat (lihat tech_debt TD-04).
   - *Acceptance:* menghapus kolom yang dirujuk formula menghasilkan `#REF!`; test TS + PHP + Go.
3. **Recalculate inkremental (dependency graph).**
   - `dependentsOf()` sudah ada tapi belum dipakai.
   - *Acceptance:* edit satu sel hanya mengevaluasi closure dependennya; hasil akhir identik dengan full-sweep di suite properti acak (≥ 500 kasus); test regresi waktu untuk sheet 10k formula.
4. **Keputusan publish `publish.yml` atau hapus referensinya.**
   - *Acceptance:* WORKFLOWS.md tidak lagi merujuk workflow yang tidak ada.

## v1.2.0 — Bundle browser-safe & DX

**Tujuan: satu pintu impor yang aman untuk semua lingkungan.**

1. **`dist/browser/` tanpa `node:zlib`.**
   - Codec XLSX di browser: ZIP store-only (tanpa deflate) untuk *write*, dan pesan warning yang jelas untuk *read* file deflate, atau inflate kecil ditulis tangan bila terbukti layak (keputusan di ADR-0002).
   - *Acceptance:* barrel baru lolos `scripts/verify-pages-site.mjs`; ukuran barrel < 15 KB gzip untuk path non-XLSX; contoh vanilla di-upgrade memakai barrel tanpa kehilangan subpath.
2. **Sticky header virtualisasi ringan.**
   - *Acceptance:* grid 5.000 baris × 20 kolom merender viewport + buffer; scroll 60fps di laptop referensi; `aria-rowcount` tetap benar.
3. **Perbaikan sisa adapter.**
   - Vue: `emits` bertipe payload; React: opsi `onSelectionChange`.
   - *Acceptance:* test adapter baru menutup kedua kasus.

## v1.3.0 — Ekspansi codec (terikat feedback proyek ERP TS-E01–E04)

1. **Read-only XLSX minimal (xlsx → rows)** — prioritas tertinggi konsumen.
   - *Acceptance:* membaca file Excel sederhana (values, multi-sheet, inlineStr + sharedStrings) → `ImportResult`; zip-bomb guard tetap berlaku; test dengan fixture nyata ≥ 5 file.
2. **Validasi skema impor** — deklarasi kolom → `ImportWarning` bernomor baris (menutup TS-D01/D02 dari sisi data).
   - *Acceptance:* `columnTypes` dipromosikan ke schema penuh (wajib/opsional); test.
3. **Ekspor read-only flag** — sheet protection di `encodeXlsx`.
   - *Acceptance:* file hasil terbuka di Excel dengan protection aktif; test struktur XML.

## v1.4.0 — Port Rust selesai

**Tujuan: parity empat bahasa.** Saat ini hanya `formula.rs` ada dan crate tidak bisa dikompilasi (tech_debt TD-01).

- *Acceptance:* `cargo build` + `cargo test` hijau; cakupan minimum = model + formula + CSV + JSON; perbedaan perilaku dari TS didokumentasikan di docblock; README port jujur tentang apa yang belum diporting.

## v2.0.0 — Kandidat (tidak dijanjikan)

- Plugin sandbox (isolasi hook, capability enforcement) — butuh desain ADR baru.
- Ekspansi fungsi formula (tanggal/string) — butuh spec + cross-port test matrix.
- Komponen kolom header interaktif (sort/filter) — keputusan scope lewat decision.md.

## Aturan perubahan roadmap

1. Item masuk roadmap hanya dengan acceptance criteria terukur.
2. Item yang dikerjakan duluan dari urutan harus dicatat alasannya di [decision.md](decision.md).
3. Milestone selesai dipindahkan ke changelog dengan tanggal rilis; roadmap tidak menyimpan sejarah.
