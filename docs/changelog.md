# Changelog — LombokTableSheet

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan [Semantic Versioning](https://semver.org/lang/id/). Versi dipublikasikan ke npm dengan tag `vX.Y.Z`.

> Catatan historis: rilis 0.6.x adalah era paket delivery internal (lihat arsip di docs/ — beberapa klaim era itu tidak konsisten dengan isi repo dan telah dijernihkan di [tech_debt.md](tech_debt.md) TD-09). Entri di bawah ini mencerminkan tree aktual.

---

## [1.0.2] — 2026-12-05

Rilis audit UI/UX + tindak lanjut feedback framework mitra (FEEDBACK-LOMBOKTABLESHEET.md, TS-D01…D06). Test: 260 → **285**. Typecheck strict bersih, lint 0 error.

### Added

- **Coercion angka menghormati locale** (TS-D01): `decodeCsv`/`decodeHtml` mem-parse angka sesuai konvensi locale — `1.234.567,89` (id-ID) → `1234567.89`; locale koma-desimal mencakup id, de, es, it, pt, nl, fr, ru, tr, ar, fa, vi, dll.; override eksplisit `decimalSeparator`/`thousandsSeparator`. (`src/formats/coerce.ts` baru, dipakai bersama CSV & HTML.)
- **Mode coercion eksplisit** (TS-D02): `coercion: 'smart' | 'none'` dan `columnTypes: Record<n, 'auto'|'string'|'number'|'boolean'>` per kolom 0-based; nilai tak-valid pada kolom `number` menghasilkan `ImportWarning` berisi `row`/`col`.
- **`delimiter: 'auto'`** pada `decodeCsv`: sniffing `, ; \t |` dari baris pertama (diluar kutip).
- **BOM UTF-8**: `decodeCsv` selalu me-strip BOM awal (TS-D05); `encodeCsv` menerima `bom: true`.
- **`escapeFormulas: true`** pada `encodeCsv`: string berawalan `=`/`+`/`-`/`@` diprefix `'` saat ekspor (guard formula-injection, pasangan TS-D03).
- **Stylesheet default `lts-*`** (`src/templates/styles.ts`): base tabular-nums, sticky header, zebra, borders grid/horizontal/none, density compact/relaxed, sel error, seleksi, focus ring, editor; diinjeksi idempoten oleh adapter (`injectStyles: true` default).
- **LombokTable**: markup semantik `<thead>/<tbody>`, `th scope="col"`, `aria-colindex`, modifier class dari metadata template, sel numerik `lts-cell--num`, sel error `lts-cell--error` + `data-error-code`, opsi `density`/`stickyHeader`/`injectStyles`.
- **LombokSheet**: ARIA grid penuh (`role="grid"`, `aria-rowcount/colcount`, `gridcell`, `columnheader`, `rowheader`, `aria-selected`, `aria-readonly`), navigasi keyboard (panah, Tab, Enter, F2, Home/End, Ctrl+Home/End, Delete, ketik-untuk-mengedit), seleksi rentang Shift, roving tabindex, header huruf kolom + nomor baris, opsi `readOnly`/`density`, `getSelection()`.
- **Subpath exports browser-safe**: `./formats/csv|json|html`, `./adapters/dom|sheet`, `./templates` (ADR-0003).
- **React**: `forwardRef` + handle `getInstance()`; `onCellChange` dibaca via ref (tanpa stale closure); props `density/readOnly/injectStyles` diteruskan.
- **Vue**: watch semua props struktural (workbook/template/locale/sheetName/density/readOnly) dan `columns`; rebuild + setData tepat.

### Changed

- Sel numerik diratakan via class (`text-align: end`, otomatis RTL) — inline style `style.textAlign` dihapus.
- `LombokSheet` merender baris header kolom (huruf) dan kolom header baris (nomor) — markup tabel kini memakai thead/tbody (test disesuaikan).
- Komit editor menormalkan angka dengan trim (`' 12 '` → 12) dan memindahkan anchor sesuai tombol commit (Enter→bawah, Tab→samping).

### Fixed

- No-op ternary tampilan nilai formula di `LombokSheet` dihapus (nilai hasil recalculate kini ditampilkan lewat satu jalur).
- Escape di editor tidak lagi memicu commit-on-blur (guard `editing`).
- BOM tidak lagi mewarisi sel/kolom pertama (TS-D05).
- Dukungan lint: `coerce.ts` bersih (`no-unused-vars`).

### Security

- Test pin baru (TS-D03): sel CSV berawalan `=`,`+`,`=1+1`,`@` **selalu** tersimpan sebagai string inert (`type: 'string'`, tanpa `formula`) — tidak ada jalur CSV → formula aktif; round-trip encode dengan `escapeFormulas` juga dipin.

### Docs

- `docs/` distandarkan (gaya LangowanServer): masterplan, architecture, design, roadmap, decision + ADR-0001..0003, tech_debt, build-and-deployment, i18n, changelog, README index. Dokumen lama PLUGIN_API/PLUGIN_DEV_GUIDE/HOST_ENGINE tetap berlaku; dokumen era v0.6.x ditandai sebagai arsip (TD-09).

### Tunda (dengan alasan — lihat docs/decision.md)

- TS-D04 (format ekspor per locale): sedang — formatter kolom-level direncanakan v1.1.x; sementara dokumentasikan bahwa formatting terjadi di sisi host.
- TS-D06 (streaming import): rendah — guard byte/baris sudah menahan risiko; direncanakan setelah schema validation (v1.3.0).

## [1.0.1] — 2026-11

- Perbaikan paket distribusi (CDN examples pin @1.0.1 di DEPLOYMENT.md).
- Tanpa perubahan perilaku terhadap 1.0.0.

## [1.0.0] — 2026-11

- Rilis awal publik: core model + formula engine (Pratt, 8 fungsi, guard depth 200 / range 1M), transaction layer (undo/redo), split/merge, codec CSV/JSON/Markdown/XLSX/HTML/ZIP, adapter DOM (LombokTable, LombokSheet), adapter React & Vue, template registry (plain/report/invoice/financial-statement), i18n (30 locale + I18nManager 6 katalog), plugin registry/loader/semver (8 hook), ANOVA satu & dua arah, HostEngine.
- Keamanan: tanpa eval, tanpa innerHTML, guard sumber daya semua jalur impor, penggantian regex ReDoS (CodeQL), zip-bomb enforcement via `maxOutputLength`, `utf8ByteLength` tanpa Buffer.
- Port: PHP 8.1+ (33 test), Go 1.21+ (37 test).
- Test: 260 (Node --test).
