# Arsitektur — LombokTableSheet

> Status: v1.0.1 · Diperbarui: 2026-12-05
> Dokumen lama [ARCHITECTURE.md](../ARCHITECTURE.md) di root tetap berlaku sebagai spesifikasi awal; dokumen ini adalah versi yang dirapikan dan disinkronkan dengan kode saat ini.

---

## 1. Gambar tingkat tinggi

```
┌──────────────────────────────────────────────────────────────────┐
│  Host aplikasi (React / Vue / Vanilla / Node / PHP / Go)         │
└──────────────┬───────────────────────────────┬───────────────────┘
               │ adapter tipis                 │ codec
┌──────────────▼──────────────┐   ┌────────────▼──────────────────┐
│  adapters/                  │   │  formats/                     │
│  dom.ts  (LombokTable)      │   │  csv · json · html            │
│  sheet.ts (LombokSheet)     │   │  xlsx · zip (Node-only)       │
│  react.tsx · vue.ts         │   │  coerce.ts (parsing nilai)    │
└──────────────┬──────────────┘   └────────────┬──────────────────┘
               │                               │
┌──────────────▼───────────────────────────────▼──────────────────┐
│  core/ — model data + engine formula + transaksi (portable)     │
│  model.ts · formula.ts · transaction.ts · splitMerge.ts         │
│  bytes.ts                                                       │
└──────────────┬──────────────────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────────────────┐
│  layanan opsional (semua zero-dependency)                       │
│  i18n/ (30 locale + I18nManager) · plugins/ (registry+semver)   │
│  stats/ (ANOVA) · engine/host-engine.ts (penghubung)            │
│  templates/ (registry metadata + styles.ts default CSS)         │
└─────────────────────────────────────────────────────────────────┘
```

Dua prinsip yang membentuk seluruh struktur:

1. **Core tidak tahu DOM maupun Node.** `src/core/` dan `src/formats/{csv,json,html,coerce}.ts` hanya memakai API JavaScript murni (`String`, `Number`, `Intl` di layer i18n). Hanya `zip.ts`/`xlsx.ts` yang memakai `node:zlib` + `Buffer` — itulah sebabnya entri barrel `dist/index.js` tidak bisa di-load browser, dan pengguna browser memakai subpath (ADR-0003).
2. **Satu model perilaku, banyak bahasa.** Port PHP/Go menyalin perilaku core secara mekanis (bukan "terinspirasi dari"), sehingga test di tiap bahasa bisa diverifikasi silang — contoh yang terdokumentasi: formula gabungan `=SUM(A1:B1)*2+IF(A1>5,1,0)` dengan A1=10, B1=20 menghasilkan `61` di TS, PHP, dan Go.

## 2. Model data Workbook

`src/core/model.ts` — struktur persisten terkecil yang diporting ke semua bahasa:

- **`Cell { value: CellValue; formula?: string; type: CellType; styleRef?: string }`**
  - `CellValue = string | number | boolean | null`
  - `CellType = 'string' | 'number' | 'boolean' | 'date' | 'formula' | 'empty'`
  - Model eksplisit ini adalah alat audit: "mana yang bisa dieksekusi" terlihat dari `type === 'formula'`, tidak perlu ditebak dari isi string.
- **`Sheet`** — sel disimpan sparse di `Map<"row:col", Cell>`; `rowCount/colCount` hanya bertambah via `setCell`, dan bisa menyusut eksplisit via `resize()` (dipakai undo — ditemukan lewat fuzz test, lihat SECURITY.md).
- **`Workbook { sheets, styles, locale, meta }`** — `locale` adalah metadata format; **sejak v1.0.2 locale juga memengaruhi coercion angka saat impor** (lihat §5).

## 3. Engine formula: tokenizer → Pratt parser → AST → evaluator

`src/core/formula.ts` (~390 baris, tanpa dependensi):

1. **Tokenizer** — nomor, string (`"..."`), ref sel, range, ident, operator. Identifikasi ref sel memakai pemindaian linear `isCellRefIdent()` — pengganti regex yang dinilai CodeQL berisiko polynomial ReDoS.
2. **Pratt parser** (`parseFormula`) — tabel presedensi: perbandingan `= <> < <= > >=` (1) < `+ -` (2) < `* /` (3) < `^` (4); left-associative; guard kedalaman **200** level (stack-overflow refusal, terpinja di test keamanan).
3. **AST** — node `num | str | ref | range | call | binop | unary`.
4. **Evaluator** (`evaluate`) — menerima `resolver` sel; **8 fungsi built-in**: `SUM, AVG, MIN, MAX, COUNT, ROUND, IF, CONCAT`.

Semantik nilai balik dan error:

| Kejadian | Hasil |
|---|---|
| Pembagian oleh nol | `#DIV/0!` |
| Referensi melingkar | `#CIRC!` (visiting-set di resolver) |
| Fungsi tidak dikenal | `#NAME?` |
| Aritmetika non-angka, range di luar argumen fungsi | `#VALUE!` |
| Melempar di dalam evaluator | `#ERROR!` |
| `#REF!` | dideklarasikan, belum diproduksi (lihat [tech_debt.md](tech_debt.md)) |

Guard sumber daya: `MAX_DEPTH = 200` (kedalaman parse), `MAX_RANGE_CELLS = 1_000_000` (ekspansi range, hasil `#VALUE!`), kolom ref dibatasi 16384 (batas OOXML) dengan guard `Number.isFinite`.

## 4. Layer transaksi (undo/redo + recalculasi)

`src/core/transaction.ts` — `TransactionalSheet` membungkus `Sheet`:

- `setCellInput(row, col, raw)` — string berawalan `=` disimpan sebagai `{ type: 'formula', formula: raw }`; literal lain diinferensi tipenya. Setiap edit menghasilkan `Transaction { edits, timestamp }` dengan snapshot `before/after` termasuk **dimensi sheet** (perbaikan bug nyata dari fuzz test).
- `undo()/redo()` — stack maksimum default 200; redo dibatalkan saat edit baru.
- `recalculate()` — pindai penuh semua sel formula (benar, belum minimal; rencana inkremental di [roadmap.md](roadmap.md)). Nilai `FormulaError` disimpan sebagai string kode sehingga adapter bisa menandai sel error.

## 5. Codec dan coercion

`src/formats/` — hasil impor **tidak pernah melempar**: `ImportResult { workbook: Workbook | null, warnings: ImportWarning[] }`.

| Codec | decode | encode | Catatan |
|---|---|---|---|
| CSV | `decodeCsv(text, opts)` | `encodeCsv(workbook, opts)` | RFC-4180-ish; BOM UTF-8 di-strip; `delimiter: 'auto'` melakukan sniff `, ; \t \|`; guard `maxInputBytes` (100 MB) & `maxRows` (2 juta) |
| JSON | `decodeJson(text, opts)` | `encodeJson`, `encodeMarkdown` | tanpa coercion string (tipe JSON asli); Markdown write-only |
| HTML | `decodeHtml(html, opts)` | `encodeHtml` | pembaca tag linear (anti-ReDoS), decode 6 entitas; tanpa colspan/rowspan |
| XLSX | `decodeXlsx(buf)` | `encodeXlsx(workbook)` | subset: nilai + multi-sheet, `inlineStr`; styles/merged/formula-in-file belum didukung |
| ZIP | `readZip(buf, opts)` | `writeZip(entries)` | CRC32 + header ZIP ditulis tangan; inflate via `node:zlib` dengan `maxOutputLength` |

**Coercion (v1.0.2)** — logika di `formats/coerce.ts`, dipakai CSV dan HTML secara identik:

- `coercion: 'smart'` (default): `''→null`, `true/false` (huruf kecil persis) → boolean, angka via `parseLocaleNumber`.
- `parseLocaleNumber` menghormati locale: locale koma-desimal (id, de, es, it, pt, nl, fr, ru, tr, ar, fa, vi, dst.) menerima `1.234.567,89`; locale titik-desimal menerima `1,234` (grouping 3-digit ketat); override eksplisit `decimalSeparator`/`thousandsSeparator`.
- `coercion: 'none'`: semua field verbatim (untuk master data: kode pemasok, COA, nomor telepon).
- `columnTypes: Record<n, 'auto'|'string'|'number'|'boolean'>` — override per kolom 0-based; nilai tak-valid pada kolom `number` menghasilkan `ImportWarning` dengan `row`/`col`.
- **Formula injection**: sel CSV berawalan `=`/`+`/`-`/`@` **tidak pernah** menjadi sel formula (codec tidak pernah memanggil parser); `encodeCsv` menyediakan `escapeFormulas: true` yang menabahkan prefix `'` saat ekspor.

## 6. Adapter UI

- **`LombokTable` (dom.ts)** — renderer read-only. Render `<table>` semantik: `<thead>`/`<tbody>`, `th scope="col"`, kelas `lts-*` (hook template + modifier borders/zebra/sticky/density), `dir` RTL, `aria-colindex`, sel numerik `lts-cell--num`, sel error `lts-cell--error` + `data-error-code`. Konten sel selalu text node. Stylesheet default dapat diinjeksi idempoten (`injectStyles: true` default) dari `templates/styles.ts`.
- **`LombokSheet` (sheet.ts)** — grid editable dengan ARIA grid penuh (`role="grid"`, `aria-rowcount/colcount`, `gridcell`, `columnheader`, `rowheader`, `aria-selected`, `aria-readonly`), navigasi keyboard (panah, Tab, Enter, F2, Home/End, Ctrl+Home/End, Delete, ketik-untuk-mengedit), seleksi rentang (Shift+panah/klik), roving tabindex, header huruf kolom + nomor baris, indikator sel error, opsi `readOnly` dan `density`.
- **React/Vue** — bridge imperatif tipis: React memakai `forwardRef` + handle `getInstance()` dan callback via ref (tanpa stale closure); Vue mem-watch semua props struktural dan meneruskan `cellChange` ke `emit`.

Detail UX lengkap: [design.md](design.md).

## 7. Plugin & HostEngine

- `plugins/registry.ts` — registri dengan validasi nama/versi, resolusi dependensi semver (`^ ~ >= <= > < * x` dan konjungsi spasi; tanpa `||`), `enable/disable`, `findDependents`.
- `plugins/loader.ts` — validasi manifest objek (nama, versi `\d+\.\d+\.\d+(-pre)?`, capabilities, nama hook) dan `loadFromPath` via `import()`. **Tidak ada sandbox** — plugin berjalan dengan hak host penuh (dokumentasikan di dev guide).
- 8 hook: `beforeFormulaEval, afterFormulaEval, onFormulaError, registerFormula, registerCodec, registerChart, onPluginLoad, onPluginUnload`.
- `engine/host-engine.ts` — `HostEngine` mengikat registry + `I18nManager` + tabel formula plugin; error plugin dilokalkan lewat `errorCodeMap`; `FormulaEngineError` menyimpan `cause` asli.

Spesifikasi lengkap: [PLUGIN_API.md](PLUGIN_API.md), panduan pengembangan: [PLUGIN_DEV_GUIDE.md](PLUGIN_DEV_GUIDE.md), layer: [HOST_ENGINE.md](HOST_ENGINE.md).

## 8. Statistik (ANOVA)

`stats/anova.ts` — ANOVA satu arah dan dua arah (design seimbang), p-value via incomplete beta (fraksi Lentz, Numerical Recipes §6.4) dan logGamma Lanczos; hasil dibulatkan 4 desimal; tervalidasi silang terhadap referensi SciPy/statsmodels yang di-generate di `docs/anova/`. Kegagalan input dilaporkan lewat kode (`ANOVA_INSUFFICIENT_GROUPS`, `ANOVA_UNBALANCED_DESIGN`, …) yang dipetakan plugin ANOVA ke pesan i18n.

## 9. Strategi multi-language ports

| Port | Status | Cakupan | Catatan parity |
|---|---|---|---|
| PHP 8.1+ | selesai (33 test) | model, formula, split/merge, CSV, JSON+MD | `fgetcsv` di stream (RFC-4180 dari stdlib); int/float dipisah; `maxInputBytes` default 100 MB |
| Go 1.21+ | selesai (37 test) | model, formula, split/merge, CSV, JSON+MD | `encoding/csv` stdlib (`FieldsPerRecord = -1`); semua angka → float64; ada `MaxRows` |
| Rust | **tidak selesai** | hanya `formula.rs` (tidak bisa dikompilasi; `crate::model` belum ada) | jangan klaim apa pun selain itu — lihat [tech_debt.md](tech_debt.md) |

Aturan port (disalin dari ARCHITECTURE.md, tetap berlaku): satu perilaku, dua implementasi; perbedaan stdlib didokumentasikan di docblock; test port mengecek **nilai dan urutan kunci** hasil, bukan hanya "jalan".

## 10. Alur end-to-end (contoh)

Impor CSV id-ID → grid editable → formula → ekspor XLSX:

```
decodeCsv(text, { delimiter: ';', locale: 'id-ID' })   → ImportResult{ workbook, warnings }
new LombokSheet(container, { workbook, locale: 'id-ID' }) → grid ARIA + keyboard
   edit C1: "=A1+B1" → transaction → recalculate() → nilai/error tampil
encodeXlsx(workbook)                                    → Buffer (Node)
```

Setiap panah di atas hanya menyentuh modul yang tercantum; tidak ada dependensi tersembunyi.
