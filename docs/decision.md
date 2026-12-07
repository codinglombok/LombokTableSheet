# Keputusan Arsitektur — indeks & kebijakan

> Diperbarui: 2026-12-05

Dokumen ini adalah **indeks** semua keputusan arsitektur penting LombokTableSheet dan tempat mencatat keputusan kecil yang belum layak jadi ADR penuh. Keputusan besar dibuat dalam format ADR (Architecture Decision Record) di folder [adr/](adr/).

## Format ADR

Setiap ADR memakai struktur: **Konteks → Keputusan → Alternatif yang ditolak → Konsekuensi**. ADR tidak diedit setelah diterima; revisi dibuat sebagai ADR baru yang menggantikan (supersede) ADR lama.

## Daftar ADR

| ADR | Judul | Status |
|---|---|---|
| [ADR-0001](adr/ADR-0001-formula-engine-tanpa-eval.md) | Formula engine tanpa `eval` — Pratt parser | Diterima |
| [ADR-0002](adr/ADR-0002-zero-dependency-zip-xlsx.md) | ZIP/XLSX ditulis tangan, zero dependencies | Diterima |
| [ADR-0003](adr/ADR-0003-subpath-browser-vs-node.md) | Pemisahan subpath browser vs Node (barrel memuat XLSX) | Diterima |
| ADR-0004 (rencana) | Sandbox plugin / isolation | Draft — lihat roadmap v2.0.0 |
| ADR-0005 (rencana) | Incremental recalculation via dependency graph | Draft — lihat roadmap v1.1.0 |

## Keputusan kecil yang sudah final (tanpa ADR penuh)

| Keputusan | Alasan singkat | Tanggal |
|---|---|---|
| Coercion angka mengikuti locale sejak v1.0.2 | Feedback framework mitra TS-D01: Excel id-ID mengekspor `1.234.567,89`; `Number()` JS hardcoded titik-desimal membuat kolom anggaran jatuh sebagai string | 2026-12-05 |
| Coercion mode default tetap `'smart'` | Kompatibilitas mundur dengan semua pengguna v1.0.x; master data memakai `'none'`/`columnTypes` eksplisit (TS-D02) | 2026-12-05 |
| BOM UTF-8 di-strip selalu, tanpa opsi | BOM bukan data; menyimpannya sebagai bagian sel pertama selalu salah (TS-D05) | 2026-12-05 |
| `escapeFormulas` di `encodeCsv` default **false** | Mengubah keluaran bisa merusak pipeline existing; guard ditawarkan sebagai opt-in dan di-dokumentasikan di SECURITY.md | 2026-12-05 |
| `LombokTable` tidak diberi `role="table"`/`"grid"` | `<table>` native sudah semantik; role redundan memecah mapping screen reader (WAI-ARIA APG) | 2026-12-05 |
| Stylesheet default diinjeksi otomatis (`injectStyles: true` default) | Estetika default harus layak tanpa setup; opt-out satu opsi untuk pemakai LombokCSS | 2026-12-05 |
| Sticky header diimplementasikan via class + CSS konsumen `position: sticky` | Library tidak mengatur layout kontainer; metadata template cukup sebagai kontrak | 2026-12-05 |
| Katalog UI 30 locale tetap flat; `I18nManager` 6 katalog terpisah | Dua kebutuhan berbeda (chrome UI vs pesan engine ber-pluralisasi); penggabungan ditunda sampai ada kebutuhan nyata | 2026-11 |
| Go menyimpan semua angka sebagai float64 | Stdlib Go tidak punya int-typed cell; perbedaan didokumentasikan dan dites | 2026-10 |
| PHP CSV memakai `fgetcsv` di `php://memory` | RFC-4180 gratis dari stdlib; menulis parser kedua menambah permukaan bug tanpa nilai | 2026-09 |
| Markdown codec write-only | Import markdown tabel punya terlalu banyak dialek; nilai impor rendah | 2026-09 |

## Proses mengusulkan keputusan baru

1. Buka issue dengan format: **masalah → opsi → rekomendasi**.
2. Jika keputusan memengaruhi port lain (PHP/Go/Rust), wajib menyebut dampak parity.
3. Jika keputusan menambah dependensi runtime atau menyentuh jalur keamanan (impor/eval/render), wajib jadi ADR.
4. Penjaga repo menandai status: *proposed → accepted → superseded by ADR-xxxx*.
