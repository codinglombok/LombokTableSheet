# ADR-0003 — Pemisahan subpath browser vs Node (barrel memuat XLSX → `node:zlib`)

- **Status:** Diterima (dirumuskan ulang 2026-12-05; opsi tambahan `./formats/*` & `./adapters/*` ditambahkan v1.0.2)
- **Supersede:** tidak ada
- **Konteks:** `package.json` → `exports` · `src/index.ts` · `src/formats/zip.ts:10` · `examples/vanilla/index.html` · `scripts/verify-pages-site.mjs`

## Konteks

Barrel `src/index.ts` mengekspor semua codec, termasuk `decodeXlsx`/`encodeXlsx` → `zip.ts` → `import { deflateRawSync } from 'node:zlib'`. Akibatnya:

- `import … from 'lomboktablesheet'` di halaman browser (ES module polos) **gagal memuat seluruh barrel** — bukan hanya XLSX — karena `node:zlib` tidak ada di runtime browser.
- Masalah ini tidak terlihat dari build yang hijau; demo GitHub Pages pernah benar-benar blank karena penyebab yang sama, lalu lahir `scripts/verify-pages-site.mjs` yang memeriksa graph modul halaman.

## Keputusan

1. **Barrel tetap Node-first.** `main`/`exports["."]` menunjuk `dist/index.js` lengkap (semua codec termasuk XLSX). Pengguna Node/bundler mendapat satu pintu.
2. **Pengguna browser memakai subpath** yang bebas `node:`:

   ```js
   // browser, tanpa bundler
   import { decodeCsv } from 'lomboktablesheet/formats/csv';
   import { LombokTable } from 'lomboktablesheet/adapters/dom';
   import { Workbook } from 'lomboktablesheet/…'; // lihat tabel di bawah
   ```

   Sejak v1.0.2 `package.json` mempublikasikan subpath: `./formats/csv`, `./formats/json`, `./formats/html`, `./adapters/dom`, `./adapters/sheet`, `./templates` (plus yang sudah ada: `./react`, `./vue`, `./plugins`, `./i18n`, `./stats`, `./engine`).
3. **CI memagari jalur browser:** `pages.yml` menjalankan `verify-pages-site.mjs` yang menolak (a) specifier `../../dist/` yang salah, (b) file hilang di graph, (c) `node:` import transitif, (d) global Node-only (`Buffer`, dst.) di graph halaman.
4. **Dokumentasi didahulukan daripada magi:** `dist/browser/` (barrel tanpa XLSX) baru dibangun di v1.2.0 bila inflate store-only terbukti layak (roadmap). Sampai saat itu, subpath adalah jawaban resmi — bukan bundler-konfigurasi per pengguna.

## Alternatif yang ditolak

| Alternatif | Alasan penolakan |
|---|---|
| Conditional exports `"browser"` | Menambah permukaan bundler-config yang perilakunya beda antar tool (Vite/Webpack/esbuild); error "kata-node" di browser tetap mungkin terjadi diam-diam |
| Memindahkan XLSX keluar barrel sekarang | Merusak semua import Node existing untuk nilai kecil; subpath sudah menyelesaikan kasus browser |
| Menulis inflate JS sendiri sekarang | Risiko kebenaran besar untuk kebutuhan yang belum terbukti; ditunda ke v1.2.0 dengan acceptance criteria |
| Membuat semua codec async agar bisa polyfill zlib | API sinkron adalah kontrak publik; perubahan = breaking tanpa manfaat pada target ukuran |

## Konsekuensi

**Positif:** halaman statis (demo, CDN, tanpa bundler) bekerja dengan import eksplisit; kegagalan terdeteksi CI, bukan di produksi; pengguna Node tidak terganggu.

**Negatif / biaya:**

1. Pengguna baru yang menyalin `import … from 'lomboktablesheet'` ke browser tetap akan gagal — mitasinya adalah README + DEPLOYMENT.md yang menegaskan subpath, dan pesan error `node:zlib` yang cukup spesifik.
2. Setiap file browser-baru wajib lolos cek `node:`/`Buffer` (sudah menjadi bagian verify script) — disiplin kecil yang perlu dijaga.
