# Design — Spesifikasi UX Table & Spreadsheet

> Status: v1.0.2 · Diperbarui: 2026-12-05
> Dokumen ini mendefinisikan perilaku visual, interaksi keyboard, anatomi markup, state visual, aksesibilitas, dan RTL dari kedua adapter DOM. Implementasi: `src/adapters/dom.ts`, `src/adapters/sheet.ts`, `src/templates/styles.ts`, `src/templates/registry.ts`.

---

## 1. Dua komponen, dua kontrak

| Komponen | Tujuan | Semantik ARIA | Mengedit? |
|---|---|---|---|
| `LombokTable` | render read-only data/tabular report | `<table>` semantik native (tanpa `role` tambahan) | tidak |
| `LombokSheet` | grid editable ala spreadsheet | `role="grid"` penuh | ya (kecuali `readOnly`) |

**Keputusan ARIA untuk `LombokTable`:** elemen `<table>` native **sudah** punya semantik table; menambah `role="table"`/`role="grid"` di atasnya redundan dan berisiko memecah mapping screen reader (WAI-ARIA Authoring Practices). `role="grid"` hanya dipakai di `LombokSheet`, di mana sel benar-benar fokus dan dapat diedit. `aria-readonly="true"` diset pada `LombokSheet` read-only; pada `LombokTable` atribut tersebut tidak bermakna pada `<table>` native dan tidak dipasang.

## 2. Anatomi markup

### 2.1 LombokTable

```
<table class="lts-table lts-report lts-table--horizontal lts-table--zebra lts-table--sticky-header"
       dir="ltr">
  <thead>
    <tr><th scope="col" class="lts-head-cell">…</th>…</tr>
  </thead>
  <tbody>
    <tr><td class="lts-cell" aria-colindex="1">…</td>…</tr>
  </tbody>
</table>
```

- Baris pertama workbook menjadi header (`<thead>`), sisanya `<tbody>`.
- Modifier class diturunkan dari metadata `TableTemplate`: `--{none|grid|horizontal}` (borders), `--zebra` (zebraRows), `--sticky-header` (header.sticky), `--{compact|relaxed}` (opsi `density`).
- Hook template (`lts-plain`, `lts-report`, `lts-invoice`, `lts-financial`) tetap dipasang apa adanya agar LombokCSS atau CSS host bisa menimpa.
- Sel numerik mendapat `lts-cell--num` (`text-align: end` — otomatis termirror di RTL).
- Sel berisi kode error formula (`#DIV/0!`, `#CIRC!`, `#NAME?`, `#VALUE!`, `#ERROR!`, `#REF!`) mendapat `lts-cell--error` + `data-error-code="…"`.

### 2.2 LombokSheet

```
<table class="lts-table lts-table--grid lts-sheet" role="grid"
       aria-rowcount="R" aria-colcount="C" aria-readonly="false" dir="ltr">
  <thead>
    <tr role="row"><th class="lts-head-cell"></th><th scope="col" role="columnheader">A</th>…</tr>
  </thead>
  <tbody>
    <tr role="row">
      <th scope="row" role="rowheader" class="lts-head-cell">1</th>
      <td role="gridcell" class="lts-cell" aria-label="A1" aria-colindex="1"
          tabindex="0" aria-selected="true" data-row="0" data-col="0">…</td>…
    </tr>
  </tbody>
</table>
```

- Baris pertama `<thead>` = huruf kolom (A, B, … AA), kolom pertama tiap baris = nomor baris; keduanya `lts-head-cell` dan **bukan** bagian dari navigasi sel.
- **Roving tabindex**: hanya sel anchor yang `tabindex="0"`; sel lain `-1`.
- Sel error formula: `lts-cell--error` + `data-error-code`; sel numerik: `lts-cell--num`.
- Editor inline: `<input class="lts-cell-edit" aria-label="A1 editor">` menggantikan isi sel.

## 3. Navigasi keyboard (`LombokSheet`)

| Tombol | Perilaku |
|---|---|
| `←` `→` `↑` `↓` | pindah sel; pada RTL `←`/`→` dibalik (mengikuti arah visual) |
| `Shift` + panah | perluas seleksi persegi dari anchor |
| `Tab` / `Shift+Tab` | sel berikut/sebelumnya (horizontal, wrap antar baris); **tidak** keluar grid |
| `Enter` | buka editor; di editor: commit + pindah ke bawah (`Shift+Enter`: ke atas) |
| `F2` | buka editor |
| Ketik karakter | buka editor terisi karakter pertama (type-over) |
| `Escape` | di editor: batalkan; di grid: runtuhkan seleksi rentang ke anchor |
| `Delete` / `Backspace` | kosongkan semua sel dalam seleksi (menembak `cellChange` per sel) |
| `Home` / `End` | awal/akhir baris; `Ctrl/Cmd+Home`/`End` → sel A1 / sel terakhir |
| `Ctrl/Cmd+Z` | undo; `Ctrl/Cmd+Y` atau `Ctrl/Cmd+Shift+Z` redo |
| Klik | pilih sel; `Shift+klik` perluas rentang; `dblclick` buka editor |

Commit editor: `''`→null, `=…`→formula, angka→number, `true/false`→boolean, selain itu string. `Escape` di editor mengembalikan tampilan tanpa menyimpan. `blur` selalu commit (pola warnings-first tidak berlaku di sini; host mendengar `cellChange`).

## 4. State visual & tipografi

Semua state dipicu class, dan seluruh nilai bisa ditimpa lewat CSS custom property:

| State | Class | Custom property utama |
|---|---|---|
| Sel terpilih | `lts-cell--selected` | `--lts-selection-bg` |
| Sel error | `lts-cell--error` | `--lts-error-color`, `--lts-error-bg` |
| Sel fokus (anchor) | `:focus`/`:focus-visible` | `--lts-focus-ring` |
| Header sticky | `lts-table--sticky-header thead th` | — |
| Zebra | `lts-table--zebra tbody tr:nth-child(even)` | `--lts-zebra-bg` |
| Density compact/relaxed | `--compact` / `--relaxed` | `--lts-cell-padding-*`, `--lts-font-size-*` |
| Editor aktif | `.lts-cell-edit` | `--lts-edit-bg`, `--lts-focus-ring` |

Aturan tipografi angka:

1. **`font-variant-numeric: tabular-nums`** pada tabel dan editor — digit berlebar sama sehingga kolom angka lurus vertikal.
2. Perataan angka mengikuti `template.numberAlign` (semua template bawaan: kanan di LTR) via `lts-cell--num` dengan `text-align: end`; `end` otomatis menjadi kiri pada `dir="rtl"`, sehingga tidak ada style inline dan tidak ada logika miror di JS.
3. Tidak ada CSS inline dari adapter (perbaikan dari versi sebelumnya yang memakai `style.textAlign`).

## 5. Stylesheet default dan cssHooks

- `templates/styles.ts` mengekspor `LTS_STYLESHEET` dan `injectLtsStyles(doc)` — **idempoten** (satu `<style id="lts-default-styles">` per dokumen). Adapter memanggilnya saat konstruksi kecuali `injectStyles: false`.
- Stylesheet hanya menargetkan class `lts-*` dan `--lts-*`; tanpa reset, tanpa selector elemen global — halaman host tidak terpengaruh.
- **Integrasi LombokCSS / CSS polos**: matikan injeksi (`injectStyles: false`), lalu tulis CSS sendiri terhadap hook yang sama. Semua hook terdokumentasi di §2 dan §4; hook yang tidak dikenal oleh library memang *no-op*.
- Latar belakang sticky header memakai warna solid (bukan translucent) agar konten tidak tembus saat scroll.

## 6. Aksesibilitas — checklist

- [x] `role="grid"` + `aria-rowcount`/`aria-colcount` (LombokSheet).
- [x] `role="row"`/`gridcell`/`columnheader`/`rowheader` eksplisit (grid menimpa semantik table).
- [x] `aria-selected` per sel, sinkron dengan `lts-cell--selected`.
- [x] `aria-readonly` mengikuti opsi `readOnly`.
- [x] Roving tabindex (satu stop-tab per grid), fokus dikelola programatis saat navigasi.
- [x] `aria-label="A1"` per sel + `aria-label="A1 editor"` di input.
- [x] `<table>` semantik + `th scope="col"` untuk LombokTable (tanpa role redundan).
- [x] Konten sel selalu text node — tanpa `innerHTML` (kontrak keamanan, terpinja test).
- [x] `forced-colors: active` — seleksi memakai `SelectedItem`, error kembali ke `Canvas`.
- [ ] Virtualisasi + `aria-rowcount` untuk grid >1.000 baris (roadmap).

## 7. RTL

- Sumber kebenaran arah: `I18n.isRtl()` (locale `ar`, `he`, `fa`, `ur`) → atribut `dir` pada `<table>`.
- Seluruh CSS memakai properti logis (`border-inline-end`, `text-align: start/end`, padding simetris) sehingga miror RTL gratis.
- Navigasi `←`/`→` dan `Tab` dibalik di RTL (arah visual, bukan indeks kolom).
- Locale `ur` belum punya katalog UI — lihat [i18n.md](i18n.md) dan [tech_debt.md](tech_debt.md).

## 8. Density & ukuran

`density: 'compact' | 'regular' | 'relaxed'` (default `regular`) menyetel padding sel dan font-size lewat modifier class. Tidak ada lebar tetap: lebar kolom mengikuti konten dengan `min-width`/`max-width` sel grid yang bisa ditimpa (`--lts-cell-min-width`, `--lts-cell-max-width`). Ini menjaga komponen tetap responsif di semua ukuran layar tanpa media query dari library.

## 9. Perilaku yang dites (peta ke test)

| Perilaku | Test |
|---|---|
| Markup semantik + hook template | `tests/dom.test.ts` |
| ARIA grid, roving tabindex, seleksi, Delete, type-over, readOnly, error cell | `tests/sheet.test.ts` |
| Injeksi stylesheet idempoten | `tests/dom.test.ts` |
| `cellChange`, undo/redo, commit formula | `tests/sheet.test.ts`, `tests/transaction.test.ts` |
| React mount/update + callback | `tests/react.test.tsx` |
| Vue mount/emit | `tests/vue.test.ts` |

Perubahan perilaku visual **wajib** menambah/kunci test di file yang sama; design.md diperbarui bersamaan agar dokumen dan kode tidak cerai.
