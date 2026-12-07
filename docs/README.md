# Dokumentasi LombokTableSheet

> Indeks resmi semua dokumen. Terakhir disinkronkan: 2026-12-05 (v1.0.2).
> Prinsip standar dokumentasi repo ini (mengikuti gaya LangowanServer): **jujur, terukur, terstruktur ketat** — setiap klaim perilaku harus punya test; setiap gap harus punya entri di tech_debt; setiap keputusan harus bisa dilacak ke ADR atau entri keputusan.

## Mulai cepat

| Saya ingin… | Baca (urutan) |
|---|---|
| Memahami apa ini & untuk siapa | [masterplan.md](masterplan.md) |
| Menulis kode di repo ini | [build-and-deployment.md](build-and-deployment.md) → [architecture.md](architecture.md) |
| Merender tabel/grid di aplikasi | [design.md](design.md) → USAGE.md (root) → DETAILED_USAGE.md (root) |
| Mengimpor CSV "aneh" (locale, BOM, delimiter) | [architecture.md §5](architecture.md) → [build-and-deployment.md §9](build-and-deployment.md) |
| Membuat plugin formula | [PLUGIN_API.md](PLUGIN_API.md) + [PLUGIN_DEV_GUIDE.md](PLUGIN_DEV_GUIDE.md) |
| Mengikat plugin + i18n di host | [HOST_ENGINE.md](HOST_ENGINE.md) |
| Menambah bahasa | [i18n.md](i18n.md) |
| Menilai kelayakan produksi | [tech_debt.md](tech_debt.md) + [roadmap.md](roadmap.md) |

## Indeks dokumen standar

| Dokumen | Isi |
|---|---|
| [masterplan.md](masterplan.md) | Visi, target pengguna, perbandingan kompetitor (Handsontable/AG Grid/SheetJS/TanStack Table), non-goals tegas |
| [architecture.md](architecture.md) | Core agnostik, alur formula Pratt, model Workbook, codec & coercion, plugin lifecycle, strategi port |
| [design.md](design.md) | Spesifikasi UX table & spreadsheet: markup, keyboard map, states visual, ARIA, RTL, density, cssHooks |
| [roadmap.md](roadmap.md) | Milestone v1.1.0 → v2.0.0 dengan acceptance criteria terukur |
| [decision.md](decision.md) | Indeks keputusan + ADR format + keputusan kecil yang sudah final |
| [adr/ADR-0001-formula-engine-tanpa-eval.md](adr/ADR-0001-formula-engine-tanpa-eval.md) | Mengapa tanpa `eval` |
| [adr/ADR-0002-zero-dependency-zip-xlsx.md](adr/ADR-0002-zero-dependency-zip-xlsx.md) | Mengapa ZIP/XLSX ditulis tangan |
| [adr/ADR-0003-subpath-browser-vs-node.md](adr/ADR-0003-subpath-browser-vs-node.md) | Barrel Node vs subpath browser |
| [tech_debt.md](tech_debt.md) | 10 utang teknis/known gaps dengan dampak & rencana |
| [build-and-deployment.md](build-and-deployment.md) | Build, test (`node --test`), bundling (Vite/Webpack vs native ESM), rilis npm/Packagist, CI |
| [i18n.md](i18n.md) | 30 locale, pluralisasi, RTL, panduan kontribusi terjemahan |
| [changelog.md](changelog.md) | Keep a Changelog + SemVer |

## Dokumen lama yang tetap berlaku

| Dokumen | Status |
|---|---|
| [PLUGIN_API.md](PLUGIN_API.md) | **Berlaku** — spesifikasi manifest plugin (WS-3) |
| [PLUGIN_DEV_GUIDE.md](PLUGIN_DEV_GUIDE.md) | **Berlaku** — panduan pengembangan plugin |
| [HOST_ENGINE.md](HOST_ENGINE.md) | **Berlaku** — layer pengikat plugin+i18n+formula |
| USAGE.md, DETAILED_USAGE.md, DEPLOYMENT.md, SECURITY.md, WORKFLOWS.md, ARCHITECTURE.md, PROJECT_SUMMARY.md (root) | **Berlaku sebagai referensi** — jika bertentangan dengan docs/ di atas, docs/ menang |
| INDEX.md, DELIVERY_MANIFEST.md, PROJECT_STATE.md, STAGE9/10, CODE_REVIEW_FINDINGS.md, SECURITY_FINDINGS_COMPREHENSIVE.md, 00_README_DELIVERABLES.md, PATCHES_APPLIED_SUMMARY.md, PATCH_APPLYING_GUIDE.md, PATCH_*.diff, *_patched.* | **Arsip historis era v0.6.x** — jangan dijadikan sumber status saat ini; sebagian klaimnya sudah dijernihkan di [tech_debt.md](tech_debt.md) TD-09. Patch di dalamnya sudah terverifikasi diterapkan di `src/` (docs/formula_patched.go & Formula_patched.php identik byte dengan port; html/formula TS live sudah lebih baru dari snapshot). |

## Angka rilis saat ini (v1.0.2)

- 74 file TypeScript, ±5.300 LOC · **285 test** (`node --test`) hijau · typecheck strict · lint 0 error
- Port: PHP 33 test methods · Go 37 test functions · Rust: belum bisa dikompilasi (TD-01)
- Zero runtime dependencies · tanpa `eval` · tanpa `innerHTML` pada konten sel
