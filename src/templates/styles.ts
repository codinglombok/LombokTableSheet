/**
 * Default stylesheet for the `lts-*` CSS hooks emitted by the DOM adapters.
 *
 * The adapters only set class names — this stylesheet is what makes the
 * default render look like a spreadsheet instead of an unstyled `<table>`.
 * It is injected once per document by the adapters (`injectStyles` option,
 * default on) and can be replaced entirely by LombokCSS or plain CSS:
 * every rule targets an `lts-*` class or a `--lts-*` custom property, so
 * overriding any aspect is a one-line CSS declaration.
 *
 * Deliberately class-scoped (no element selectors, no resets): host pages
 * keep full control of their own document styles.
 */

export const LTS_STYLESHEET_ID = 'lts-default-styles';

export const LTS_STYLESHEET = `
/* Base: numeric typography (tabular figures so columns of numbers line up). */
.lts-table, .lts-sheet {
  border-collapse: separate;
  border-spacing: 0;
  font-variant-numeric: tabular-nums;
  font-variant-ligatures: none;
}
.lts-table th, .lts-table td, .lts-sheet th, .lts-sheet td {
  padding: var(--lts-cell-padding-y, 8px) var(--lts-cell-padding-x, 12px);
  border-bottom: 1px solid var(--lts-border-color, #e4e4e7);
  text-align: start;
}
.lts-table thead th, .lts-sheet thead th {
  font-weight: 600;
  background: var(--lts-header-bg, #fafafa);
  color: var(--lts-header-color, inherit);
}
/* Numeric cells align opposite the reading direction (right in LTR). */
.lts-table td.lts-cell--num, .lts-sheet td.lts-cell--num {
  text-align: end;
  font-variant-numeric: tabular-nums;
}
[dir="rtl"] .lts-table td.lts-cell--num, [dir="rtl"] .lts-sheet td.lts-cell--num {
  text-align: start;
}

/* Template modifiers (driven by TableTemplate metadata in templates/registry.ts). */
.lts-table--sticky-header thead th {
  position: sticky;
  top: 0;
  z-index: 2;
}
.lts-table--zebra tbody tr:nth-child(even) td {
  background: var(--lts-zebra-bg, #fafafa);
}
.lts-table--grid th, .lts-table--grid td {
  border-inline-end: 1px solid var(--lts-border-color, #e4e4e7);
}
.lts-table--none th, .lts-table--none td {
  border-bottom: none;
}

/* Density modifiers. */
.lts-table--compact th, .lts-table--compact td, .lts-sheet--compact th, .lts-sheet--compact td {
  padding: var(--lts-cell-padding-y-compact, 4px) var(--lts-cell-padding-x-compact, 8px);
  font-size: var(--lts-font-size-compact, 13px);
}
.lts-table--relaxed th, .lts-table--relaxed td, .lts-sheet--relaxed th, .lts-sheet--relaxed td {
  padding: var(--lts-cell-padding-y-relaxed, 12px) var(--lts-cell-padding-x-relaxed, 16px);
  font-size: var(--lts-font-size-relaxed, 15px);
}

/* Formula-error cells (#DIV/0!, #CIRC!, #NAME?, #VALUE!, #ERROR!, #REF!). */
.lts-cell--error {
  color: var(--lts-error-color, #b91c1c) !important;
  background: var(--lts-error-bg, #fef2f2);
  font-weight: 500;
}

/* Spreadsheet grid (LombokSheet): row/column heads, selection, focus ring. */
.lts-head-cell {
  background: var(--lts-headcell-bg, #f4f4f5);
  color: var(--lts-headcell-color, #52525b);
  font-weight: 600;
  font-size: var(--lts-headcell-font-size, 12px);
  text-align: center;
  user-select: none;
  border-bottom: 1px solid var(--lts-border-color, #e4e4e7);
  border-inline-end: 1px solid var(--lts-border-color, #e4e4e7);
}
.lts-sheet td.lts-cell {
  cursor: cell;
  min-width: var(--lts-cell-min-width, 96px);
  max-width: var(--lts-cell-max-width, 240px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lts-cell--selected {
  background: var(--lts-selection-bg, #eff6ff);
}
.lts-sheet td.lts-cell:focus, .lts-sheet td.lts-cell:focus-visible {
  outline: var(--lts-focus-ring, 2px solid #2563eb);
  outline-offset: -2px;
}
.lts-cell-edit {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: none;
  outline: var(--lts-focus-ring, 2px solid #2563eb);
  outline-offset: -2px;
  padding: inherit;
  font: inherit;
  font-variant-numeric: tabular-nums;
  background: var(--lts-edit-bg, #ffffff);
}

/* Respect reduced-motion and forced-colors environments. */
@media (forced-colors: active) {
  .lts-cell--error { background: Canvas; }
  .lts-cell--selected { background: SelectedItem; color: SelectedItemText; }
}
`;

/** Idempotently inject the default stylesheet into `doc`. Safe to call per-instance. */
export function injectLtsStyles(doc: Document = document): void {
  if (doc.getElementById(LTS_STYLESHEET_ID)) return;
  const style = doc.createElement('style');
  style.id = LTS_STYLESHEET_ID;
  style.textContent = LTS_STYLESHEET;
  doc.head.appendChild(style);
}
