# Masterplan — LombokTableSheet

> Status: v1.0.1 · Lisensi: Apache-2.0 · Terakhir diperbarui: 2026-12-05
> Dokumen ini adalah sumber kebenaran untuk **visi, target pengguna, posisi kompetitif, dan non-goals**. Jika README dan dokumen lain bertentangan dengan dokumen ini, dokumen ini yang berlaku.

---

## 1. Masalah yang dipecahkan

Tabel dan spreadsheet adalah dua kebutuhan yang berbeda namun selalu muncul bersamaan di aplikasi data: *read-only table* untuk laporan, *editable grid* untuk input, dan *formula* untuk perhitungan. Library yang ada biasanya memaksa dua kompromi buruk:

1. **Bundle besar dan dependensi berat** (grid komersial), atau
2. **Ketergantungan runtime dan `eval`** (engine formula berbasis evaluasi string).

LombokTableSheet mengambil jalur ketiga: **core TypeScript framework-agnostic, zero runtime dependencies, tanpa `eval`/`new Function`**, dengan adapter tipis untuk React, Vue, dan Vanilla DOM, serta codec impor/ekspor (CSV, JSON, Markdown, XLSX, HTML, ZIP) yang seluruhnya ditulis tangan.

## 2. Visi

Menjadi pustaka table + spreadsheet yang **portable, diaudit, dan jujur**:

- **Portable** — satu model perilaku yang diporting secara mekanis ke PHP, Go, dan (direncanakan) Rust; perilaku yang sama diverifikasi silang lewat test suite di setiap bahasa.
- **Diaudit** — setiap jalur eksekusi formula, impor, dan render bisa dibaca manusia: parser Pratt eksplisit, sel dengan `value/type/formula` eksplisit, guard sumber daya (batas byte, baris, kedalaman parse, batas ZIP) di setiap jalur input.
- **Jujur** — batasan didokumentasikan apa adanya (lihat [tech_debt.md](tech_debt.md)); tidak ada klaim "production-ready" tanpa test yang mengunci perilakunya.

## 3. Target pengguna

| Pengguna | Kebutuhan utama | Titik masuk |
|---|---|---|
| Aplikasi admin/internal (ERP, rekap pemerintahan) | Impor CSV/Excel yang setia pada data, validasi per baris, ekspor laporan | `decodeCsv`, `encodeXlsx`, adapter `LombokTable` |
| Aplikasi React/Vue | Grid editable ringan tanpa membawa engine grid berat | `lomboktablesheet/react`, `lomboktablesheet/vue` |
| Halaman statis / CDN tanpa bundler | ES module langsung di browser | Subpath `lomboktablesheet/formats/csv`, `lomboktablesheet/adapters/dom` |
| Backend PHP/Go | Impor/ekspor + evaluasi formula tanpa dependensi runtime | `ports/php`, `ports/go` |
| Analis data | Statistik deskriptif dan ANOVA langsung di grid | `lomboktablesheet/stats`, plugin `@lombok-formulas/anova` |

## 4. Perbandingan dengan library sejenis

Perbandingan berdasarkan dokumen publik masing-masing proyek; angka bundle adalah karakteristik umum, bukan hasil benchmark kami.

| Aspek | **LombokTableSheet** | Handsontable | AG Grid | SheetJS CE | TanStack Table |
|---|---|---|---|---|---|
| Lisensi | Apache-2.0 | Komersial (non-commercial gratis) | Komersial (MIT untuk "grid community" terbatas) | Apache-2.0 | MIT |
| Dependensi runtime core | 0 | ada | ada | 0 | 0 |
| `eval` di jalur formula | tidak (Pratt parser) | n/a | n/a | n/a | n/a |
| Formula cell | ya (8 fungsi built-in, siklus → `#CIRC!`) | ya (engine sendiri) | tidak di grid community | n/a (nilai saja) | tidak |
| Editable grid | ya (`LombokSheet`, keyboard + ARIA) | ya, sangat lengkap | ya, sangat lengkap | tidak | headless |
| Impor/ekspor XLSX | ya (subset: nilai, multi-sheet; inlineStr) | tidak | tidak (ekspor via plugin) | ya, sangat lengkap | tidak |
| Port bahasa lain | PHP, Go (Rust direncanakan) | tidak | tidak | tidak | headless di banyak framework |
| i18n | 30 locale UI + manager 6 katalog | tersedia | tersedia | tidak | tidak |
| Ukuran (karakteristik) | kecil (core + codec, tanpa dependensi) | besar | besar | sedang | kecil (headless) |
| Statistik bawaan | ANOVA satu/dua arah | tidak | tidak | tidak | tidak |

**Kesimpulan posisi:** LombokTableSheet bukan pesaing langsung Handsontable/AG Grid untuk kebutuhan grid korporat penuh (virtual scroll jutaan baris, kolom pin, pivot). Ia mengisi ruang **"spreadsheet kecil yang jujur dan bisa diaudit"** untuk aplikasi data dan backend multi-bahasa — kawasan yang tidak dilayani baik oleh library komersial maupun SheetJS (yang tidak punya grid/formula).

## 5. Non-goals (tegas)

Hal-hal berikut **sengaja tidak** dijadwalkan; usulan baru harus melewati [decision.md](decision.md) terlebih dahulu:

1. **Bukan database.** Tidak ada persistence, sinkronisasi kolaboratif, atau CRDT. Workbook hidup di memori; penyimpanan adalah tanggung jawab host.
2. **Bukan Excel.** Tidak ada target parity penuh OOXML: charts, comments, pivot tables, conditional formatting, dan styles lengkap tidak dijadwalkan (subset XLSX saat ini: nilai + multi-sheet).
3. **Tidak ada virtualisasi DOM bawaan.** Grid dirender penuh; untuk dataset besar host yang memutuskan (windowing, pagination). Target kinerja core adalah *evaluasi formula dan codec*, bukan render 100k baris di DOM.
4. **Tidak ada runtime plugin tak terpercaya.** Plugin berjalan dengan hak host penuh; tidak ada sandbox (lihat ADR-0004 rencana isolasi → [roadmap.md](roadmap.md)).
5. **Tidak menambah dependensi runtime di core.** Termasuk library ZIP, parser tanggal, atau library statistik (lihat ADR-0002).
6. **Tidak ada dukungan formula selain subset yang diuji** (8 fungsi built-in + ekstensi plugin). Parity 400+ fungsi Excel bukan tujuan.
7. **Tidak memaketkan UI komponen besar** (toolbar, ribbon, dialog). Adapters menyediakan grid; chrome UI milik host.

## 6. Prinsip yang tidak bisa ditawar

1. **Zero runtime dependencies** di core TS, port PHP, dan port Go.
2. **Tanpa `eval`/`new Function`** di jalur evaluasi formula apa pun.
3. **Impor tidak pernah melempar** — selalu `ImportResult { workbook|null, warnings }`.
4. **Guard sumber daya di setiap jalur input** (byte, baris, kedalaman, entri ZIP) dengan nilai default aman.
5. **Cell content dirender sebagai text node**, tidak pernah `innerHTML`.
6. **Port adalah port, bukan desain kedua** — perilaku disalin mekanis dari core TS dan diverifikasi silang dengan test.

## 7. Bagaimana dokumen ini diorganisir

| Jika Anda ingin… | Baca |
|---|---|
| Memahami arsitektur & alur evaluasi formula | [architecture.md](architecture.md) |
| Mendesain UI tabel/spreadsheet di atas adapter | [design.md](design.md) |
| Tahu mengapa keputusan tertentu diambil | [decision.md](decision.md) + [adr/](adr/) |
| Status yang belum selesai | [tech_debt.md](tech_debt.md) |
| Membangun, test, merilis | [build-and-deployment.md](build-and-deployment.md) |
| Memakai i18n / menambah locale | [i18n.md](i18n.md) |
| Arah pengembangan | [roadmap.md](roadmap.md) |
| Riwayat rilis | [changelog.md](changelog.md) |
| Spesifikasi plugin | [PLUGIN_API.md](PLUGIN_API.md) + [PLUGIN_DEV_GUIDE.md](PLUGIN_DEV_GUIDE.md) |
| Layer HostEngine | [HOST_ENGINE.md](HOST_ENGINE.md) |
