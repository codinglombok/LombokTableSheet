# ADR-0002 — ZIP/XLSX ditulis tangan, zero runtime dependencies

- **Status:** Diterima (dirumuskan ulang 2026-12-05)
- **Supersede:** tidak ada
- **Konteks:** `src/formats/zip.ts` · `src/formats/xlsx.ts` · kebutuhan port PHP/Go/Rust

## Konteks

Ekspor XLSX berarti menulis ZIP (OOXML adalah kumpulan XML di dalam arsip ZIP), dan impor berarti membaca ZIP. Pilihan praktisnya adalah pustaka seperti `jszip`/`fflate`. Proyek ini menolaknya karena:

1. **Zero runtime dependencies** adalah janji inti (masterplan §6) — dipakai oleh port PHP dan Go yang juga harus bebas dependensi.
2. **Audit keamanan:** ZIP reader adalah permukaan serangan klasik (zip bomb, header bohong, path traversal). Baris kode sendiri yang bisa dibaca ≈ klaim keamanan yang bisa diverifikasi; `node_modules` raksasa tidak.
3. **Bundle browser:** dependensi Node-native atau berat langsung memblokir target "jalan di halaman statis".

## Keputusan

1. **`zip.ts` ditulis tangan (~150 baris):** local file header, central directory, EOCD, CRC32, DOS time — semua manual. Kompresi **deflate memakai `node:zlib`** (`deflateRawSync`/`inflateRawSync`) — satu-satunya penggunaan API Node di seluruh `src/`. Metode per entri dipilih otomatis: DEFLATE bila lebih kecil, STORED bila tidak.
2. **`xlsx.ts` menulis subset OOXML:** `[Content_Types].xml`, rels, `workbook.xml`, `sheetN.xml`; sel string memakai **`inlineStr`** alih-alih shared-strings (menghapus satu dimensi state); formula diekspor sebagai nilai hasil komputasi terakhir; styles/merged cells/charts belum didukung dan didokumentasikan jujur.
3. **Guard sumber daya di reader:** `maxEntrySize` (200 MB), `maxTotalSize` (500 MB), `maxEntries` (10.000) — dan **enforcement memakai `maxOutputLength` milik zlib** pada byte hasil dekompresi aktual, bukan pada angka yang diklaim header (header bisa bohong). Kontrak "decodeXlsx tidak pernah melempar pada input bomb" terpinja di `tests/security.test.ts`.

## Alternatif yang ditolak

| Alternatif | Alasan penolakan |
|---|---|
| `jszip` / `fflate` / `adm-zip` | Melanggar zero-dependency; audit permukaan bomb jadi bergantung pihak ketiga |
| `Buffer` di semua codec | Buffer adalah global Node — menyebabkan "Buffer is not defined" di browser; sudah diganti `core/bytes.ts` (`utf8ByteLength` murni) dan terpinja test browser-safety |
| WebCrypto/WASM inflate sejak v1 | Overkill untuk target ukuran; dicatat sebagai opsi v1.2.0 bila `dist/browser/` perlu read-deflate (roadmap) |
| Ekspor XLSX lengkap (styles/merge) | Di luar scope; subset sudah cukup untuk laporan data (konsumen nyata proyek ERP) |

## Konsekuensi

**Positif:** ZIP/XLSX bisa dibaca-diaudit dalam satu duduk; guard bomb teruji; port Go/PHP menyalin pendekatan yang sama dengan stdlib masing-masing; test suite membuktikan file hasil valid dibuka `unzip` sungguhan.

**Negatif / biaya:**

1. `node:zlib` menjadikan barrel `dist/index.js` tidak loadable di browser → dijawab ADR-0003 (subpath).
2. Implikasi ikut menanggung beban menambah fitur OOXML sendiri (sharedStrings read belum ada) — dilacak di tech_debt TD-06 dan roadmap v1.3.0.
3. Tidak ada CRC verifikasi saat read (writer menulis CRC benar; reader mengandalkan guard ukuran) — dicatat di tech_debt TD-07.
