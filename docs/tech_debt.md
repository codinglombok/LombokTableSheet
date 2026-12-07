# Technical Debt & Known Gaps

> Diperbarui: 2026-12-05 · Dokumen ini **sengaja tidak menyembunyikan apa pun**. Setiap item punya dampak dan rencana. Item selesai dipindah ke changelog, bukan dihapus.
> Prinsip: utang teknis yang terdokumentasi adalah keputusan; yang tidak terdokumentasi adalah bom waktu.

---

## Ringkasan status port

| Komponen | TS | PHP | Go | Rust |
|---|---|---|---|---|
| Model (Cell/Sheet/Workbook) | ✅ | ✅ | ✅ | ❌ (TD-01) |
| Formula engine | ✅ | ✅ | ✅ | ⚠️ formula.rs saja, tidak kompilasi (TD-01) |
| Split/merge | ✅ | ✅ | ✅ | ❌ |
| CSV codec | ✅ (locale coercion ✅) | ✅ (coercion locale ❌ → roadmap v1.1.0) | ✅ (idem) | ❌ |
| JSON/Markdown | ✅ | ✅ | ✅ | ❌ |
| HTML codec | ✅ | — (by design) | — (by design) | ❌ |
| XLSX/ZIP | ✅ (subset) | ❌ (by design) | ❌ (by design) | ❌ |
| i18n / template / adapter DOM | ✅ | ❌ (by design: PHP dipakai sebagai data layer) | ❌ (idem) | ❌ |
| Coercion mode `none` / columnTypes | ✅ (v1.0.2) | ❌ (roadmap v1.1.0) | ❌ (idem) | ❌ |

## TD-01 — Port Rust tidak bisa dikompilasi

- **Status:** hanya `ports/rust/src/formula.rs` (623 baris) + `Cargo.toml`; file itu `use crate::model::…` padahal `model.rs` belum ada; tidak ada `lib.rs`, test, atau `Cargo.lock`.
- **Kontradiksi historis yang harus dijernihkan:** sebagian dokumen lama di `docs/` (era paket delivery v0.6.x) mengklaim "Rust port selesai, 42/42 test pass" — **klaim itu tidak didukung isi repo ini**. Sumber kebenaran: README root & dokumen ini. File `docs/formula.rs` & `docs/formula_tests.rs` adalah salinan/sketsa, bukan bukti crate hidup.
- **Dampak:** konsumen .NET/Rust tidak punya jalur; klaim "port 4 bahasa" di materi publik harus disebut "direncanakan".
- **Rencana:** roadmap v1.4.0 — assembly crate + port model + CSV/JSON + test; acceptance criteria sudah ditetapkan.
- **Catatan tambahan:** proyek juga sempat menyebut port ".NET" di komunikasi luar; **belum ada satu baris kode .NET pun** di repo. Jangan mengklaimnya sebelum ada.

## TD-02 — `#REF!` dideklarasikan tapi tidak pernah diproduksi

- **Status:** `FormulaError` mendefinisikan `'#REF!'`, evaluator tidak pernah membuatnya (tidak ada operasi "hapus referensi" di model).
- **Dampak:** aplikasi host yang menangani `#REF!` secara khusus tidak pernah memicu jalur itu; parity test lintas bahasa tidak menutupnya.
- **Rencana:** roadmap v1.1.0 item 2 — definisikan semantik (mis. penghapusan kolom/failed ref → `#REF!`) + test di TS/PHP/Go.

## TD-03 — Recalculation full-sweep & tanpa cache AST

- **Status:** `recalculate()` memindai semua sel formula setiap edit; resolver men-parse ulang formula bersarang per resolve; `dependentsOf()` ada tapi belum dipakai.
- **Dampak:** O(n) per edit — tidak masalah untuk sheet ratusan formula, terasa untuk ribuan; target 60fps grid besar belum realistis untuk kasus formula padat.
- **Rencana:** roadmap v1.1.0 item 3 (dependency graph + evaluasi closure, verifikasi kesetaraan dengan full-sweep).

## TD-04 — XLSX reader: sharedStrings & formula-in-file belum dibaca

- **Status:** `decodeXlsx` membaca `inlineStr` + nilai angka/boolean saja; file Excel asli yang memakai shared-strings table (umum) akan menghasilkan sel kosong dengan warning; formula tersimpan tidak dibaca (nilai terakhir saja).
- **Dampak:** impor file Excel nyata (klaim konsumen proyek ERP: 80% sumber data) belum andal → mereka masih konversi ke CSV manual.
- **Rencana:** roadmap v1.3.0 item 1 dengan fixture file nyata.

## TD-05 — String literal formula tanpa escape `""`

- **Status:** tokenizer berhenti di `"` pertama; `"a""b"` tidak menghasilkan `a"b`.
- **Dampak:** formula dengan string berisi tanda kutip tidak bisa ditulis; tidak berdampak keamanan (hasilnya error/`#NAME?`, bukan eksekusi).
- **Rencana:** tambah di roadmap v1.1.0 (perubahan tokenizer kecil + test tiga bahasa); prioritas di bawah item parity.

## TD-06 — Zip reader tidak memverifikasi CRC saat read

- **Status:** writer menulis CRC32 benar; `readZip` tidak memverifikasi CRC entri (hanya guard ukuran/entri + `maxOutputLength` zlib).
- **Dampak:** file korup bisa ter-decode dengan isi terpotong tanpa warning eksplisit — kelas kegagalan "diam tapi salah", bukan keamanan (ukuran tetap terbatas).
- **Rencana:** v1.2.0 — verifikasi CRC saat read + warning pada mismatch.

## TD-07 — Pluralisasi `I18nManager` satu aturan untuk semua bahasa

- **Status:** `tp()` memakai aturan 3-form gaya Inggris (0/1/selain-itulaini) untuk **semua** katalog, meski tipe `PluralRules.nPlurals` ada; locale dengan aturan berbeda (ru, ar, pl, id dst.) salah bentuk untuk angka tertentu; `LanguageCatalog.direction` tidak pernah dibaca manager.
- **Dampak:** pesan engine (error formula, label) bisa salah tata bahasa di sebagian locale; tidak memengaruhi data sel (formatting angka/tanggal memakai aturan per-locale yang benar).
- **Rencana:** v1.2.0 — tabel plural rule per locale (CLDR subset) + test; diperinci di [i18n.md](i18n.md).

## TD-08 — Dua sistem i18n yang tumbuh terpisah

- **Status:** `I18n` (wrapper Intl untuk adapter, 30 locale flat) dan `I18nManager` (katalog penuh 6 bahasa) berdampingan; bahkan `I18n.isRtl()` mengenal `ur` yang tidak punya katalog; manager tidak mengenal 30 locale flat.
- **Dampak:** kebingungan API untuk kontributor baru; dua tempat untuk menambah bahasa.
- **Rencana:** tidak digabung paksa (keputusan 2026-11 di decision.md); namun halaman [i18n.md](i18n.md) kini menjadi satu pintu penjelasan + panduan kontribusi.

## TD-09 — Inkonsistensi dokumen & versi historis

- **Status:** docs lama era v0.6.x (INDEX.md, DELIVERY_MANIFEST.md, PROJECT_STATE.md, STAGE10…) menyimpan klaim berbeda: versi 0.6.0/0.6.1, "MIT", "Rust selesai 42 test", "132/132 test". Tree aktual: `package.json` **1.0.1**, Apache-2.0, **285 test** (setelah v1.0.2), Rust tidak kompilasi. Juga: WORKFLOWS.md merujuk `publish.yml` yang tidak ada; README port PHP/Go menyebut jumlah test lama (27/34, aktual 33/37).
- **Dampak:** auditor & konsumen baru bisa menarik kesalahan keluaran; inilah alasan `docs/README.md` baru menjadi satu-satunya indeks resmi.
- **Rencana:** v1.1.0 item 4 — tambahkan banner "arsip historis, bukan status saat ini" di dokumen lama, perbaiki README port, hapus/rapikan referensi `publish.yml`. **Dokumen lama tidak dihapus** demi jejak audit, tetapi ditandai.

## TD-10 — Adapter masih render penuh (tanpa virtualisasi)

- **Status:** `LombokSheet` merender seluruh grid ke DOM dan re-render penuh pada perubahan seleksi/edit.
- **Dampak:** layak sampai ±2.000 sel; di atasnya scroll/buffer degrade.
- **Rencana:** roadmap v1.2.0 item 2 (viewport + buffer, `aria-rowcount` tetap benar).

## Yang TIDAK didaftarkan sebagai debt (supaya tidak salah prioritas)

- Tidak ada sandbox plugin — ini **non-goal terdokumentasi** (masterplan §5.4) sampai ADR-0004 dibuat, bukan lupa.
- Tidak ada styles lengkap XLSX — subset adalah keputusan ADR-0002, bukan sisa pekerjaan.
- Tidak ada virtualisasi bawaan di core — batasan desain (masterplan §5.3), TD-10 hanya soal adapter.
