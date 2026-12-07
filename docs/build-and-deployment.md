# Build, Testing & Deployment

> Diperbarui: 2026-12-05 · Menggabungkan dan memperbarui DEPLOYMENT.md & SETUP.md untuk status v1.0.2. Dokumen lama tetap ada sebagai referensi alur CDN/hosting.

---

## 1. Prasyarat

| Bahasa | Versi | Catatan |
|---|---|---|
| Node.js | ≥ 20 (CI matrix 20/22/24) | `jsdom@29` butuh `^20.19 \|\| ^22.13 \|\| >=24` |
| TypeScript | 5.5+ | `module: NodeNext`, `strict`, `noUncheckedIndexedAccess` |
| PHP | 8.1–8.3 | hanya untuk port PHP; PHPUnit ^9.6 sebagai dev-dependency |
| Go | 1.21–1.22 | hanya untuk port Go |

## 2. Perintah utama (root)

```bash
npm install          # dev deps saja — runtime lib TIDAK punya dependency
npm run typecheck    # tsc --noEmit (strict; wajib hijau sebelum push)
npm test             # node --test --import tsx tests/*.test.ts tests/*.test.tsx
npm run lint         # eslint src (0 error; warning no-explicit-any disengaja di boundary)
npm run build        # tsc -p tsconfig.json → dist/
```

Status v1.0.2: **285 test hijau, typecheck bersih, lint 0 error**. Jumlah test adalah bagian dari kontrak rilis — README dan changelog menyebut angkanya; jika test bertambah, angka di README ikut diperbarui.

### Test suite (25 file)

- Runner: `node --test` bawaan Node (tanpa framework test eksternal).
- `tests/expect.ts` — shim assertion gaya Jest di atas `node:assert/strict` (warisan workstream lama).
- `tests/testUtils.ts` — `installDom()`: jsdom + mirror konstruktor DOM ke globalThis untuk test React/Vue/DOM.
- Suite keamanan (`security.test.ts`) mem-pin: batas ukuran CSV/JSON/HTML/XLSX, zip bomb (enforcement pada byte dekompresi aktual), kedalaman parser 200, regresi ReDoS berbatas waktu, dan **browser-safety** (decoders berjalan dengan `Buffer` dihapus dari `globalThis`).
- `tests/fuzz.test.ts` — 200 sekuens acak ber-seed; pernah menemukan bug nyata (undo tidak memulihkan dimensi sheet).

## 3. Build & distribusi npm

- Output: `dist/` ESM (`"type": "module"`, target ES2020, `declaration: true`).
- `package.json` → `files: ["dist", "LICENSE", "README.md"]` — sumber tidak ikut terbit.
- **Subpath exports** (semua bertipe `types` + `import`):

| Subpath | Isi | Browser-safe? |
|---|---|---|
| `.` | barrel lengkap (termasuk XLSX/ZIP) | ❌ (`node:zlib`) |
| `./formats/csv` `./formats/json` `./formats/html` | codec teks + coercion locale | ✅ |
| `./adapters/dom` `./adapters/sheet` | renderer DOM | ✅ |
| `./templates` | registry template | ✅ |
| `./react` `./vue` | adapter framework | ✅ |
| `./plugins` `./i18n` `./stats` `./engine` | layanan | ✅ |

- Peer dependencies semuanya **opsional** (`react`, `vue`, `lombokcss`, `lombokcharts`) — core tidak menariknya saat install.

## 4. Memakai di browser tanpa bundler

```html
<script type="module">
  import { decodeCsv } from 'https://cdn.jsdelivr.net/npm/lomboktablesheet@1.0.2/dist/formats/csv.js';
  import { LombokTable } from 'https://cdn.jsdelivr.net/npm/lomboktablesheet@1.0.2/dist/adapters/dom.js';
  // JANGAN import 'dist/index.js' di browser — memuat node:zlib (lihat ADR-0003).
</script>
```

Dengan bundler (Vite/Webpack/esbuild), `import { decodeCsv } from 'lomboktablesheet/formats/csv'` memakai exports map di atas; tree-shaking berjalan karena `"sideEffects": false`.

## 5. Verifikasi pra-rilis (checklist)

1. `npm run typecheck && npm test && npm run lint` — semua hijau.
2. `npm run build` lalu spot-check `dist/` berisi subpath yang dijanjikan `exports`.
3. Jalankan `node scripts/verify-pages-site.mjs <site-dir>` bila mengubah halaman demo (menolak `node:` import & global Node di graph halaman).
4. Bandingkan angka test di README vs hasil `npm test` — samakan.
5. `docker/` — build image demo (`node:20-alpine`, dua tahap; `sed` menulis ulang path `../../dist/` → `./dist/`) bila demo berubah.

## 6. Alur rilis per kanal

| Kanal | Pemicu | Workflow | Status |
|---|---|---|---|
| npm registry | tag `v*` + manual approve | `npm-publish.yml` (provenance) | aktif; butuh `NPM_TOKEN` |
| GitHub Packages (npm, ghcr, maven, nuget, rubygems) | tag `v*` | `publish-packages.yml` | aktif; **tidak** terdokumentasi di WORKFLOWS.md (TD-09) |
| Packagist (port PHP) | update repo | manual/`publish.yml` (masih fiktif) | belum aktif — composer.json siap, akun belum dihubungkan |
| Go module | tag `v*` | otomatis via pkg.go.dev setelah tag | ikut tag |
| crates.io (Rust) | — | — | tidak aktif sampai TD-01 selesai |

Prosedur versi:

```bash
# 1. bump: package.json, docs/changelog.md (tanggal + section baru)
# 2. pastikan angka test di README = hasil npm test
# 3. commit + tag vX.Y.Z + push tag (CI npm-publish menangani npm)
# 4. buat GitHub Release dengan catatan dari changelog
```

## 7. CI (`.github/workflows/`)

| Workflow | Isi |
|---|---|
| `ci.yml` | Node matrix 20/22/24: typecheck → test → build → `npm audit --audit-level=high`; actions di-pin commit SHA |
| `php-ci.yml` | matrix PHP 8.1–8.3, PHPUnit, trigger `ports/php/**` |
| `go-ci.yml` | matrix Go 1.21–1.22, build/vet/gofmt/test + coverage, trigger `ports/go/**` |
| `linter.yml` | `tsc --noEmit`, `go vet`+gofmt, `php -l`, `check-action-pins.mjs` |
| `dependency-review.yml` | gate PR: vuln high + lisensi copyleft |
| `pages.yml` | deploy demo vanilla ke GitHub Pages + verifikasi graph modul |

## 8. Menjalankan port PHP & Go secara lokal

```bash
# PHP (composer.json classmap; autoload.php lokal untuk lingkungan tanpa jaringan)
php ports/php/vendor/bin/phpunit  # atau: phpunit -c ports/php/phpunit.xml

# Go
cd ports/go && go test ./lombok/ -v
```

## 9. Troubleshooting cepat

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| `Cannot find module 'node:zlib'` di browser | mengimpor barrel `dist/index.js` | pakai subpath (§4 / ADR-0003) |
| `Buffer is not defined` di browser | file lama/sebelum bytes.ts | upgrade versi; lapor bila masih |
| Kolom anggaran `1.234.567,89` jadi string | locale tidak dioper saat decode | `decodeCsv(text, { delimiter: ';', locale: 'id-ID' })` (v1.0.2) |
| Kode rekening `"007"` jadi angka | coercion smart | `coercion: 'none'` atau `columnTypes: {0:'string'}` |
| BOM terlihat di sel pertama | versi < 1.0.2 | upgrade; BOM kini selalu di-strip |
