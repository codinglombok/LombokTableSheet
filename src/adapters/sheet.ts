import { Workbook, Sheet } from '../core/model.js';
import { TransactionalSheet } from '../core/transaction.js';
import { cellRefName } from '../core/formula.js';
import { injectLtsStyles } from '../templates/styles.js';
import { I18n } from '../i18n/index.js';

export type SheetDensity = 'compact' | 'regular' | 'relaxed';

export interface SheetOptions {
  workbook: Workbook;
  sheetName?: string;
  locale?: string;
  /** Visual density — adds the `lts-sheet--<density>` modifier class. */
  density?: SheetDensity;
  /** Render as a read-only grid: cells are selectable but not editable. */
  readOnly?: boolean;
  /** Inject the default `lts-*` stylesheet once per document (default true). */
  injectStyles?: boolean;
}

interface Position { row: number; col: number }

/** Cell values that recalculation leaves as formula error codes. */
const ERROR_VALUE_RE = /^#[A-Z][A-Z0-9/]*!$/;

/**
 * Editable Spreadsheet renderer: full keyboard navigation (arrows, Tab,
 * Enter, F2, Home/End), rectangular selection with Shift, undo/redo, and
 * ARIA grid semantics (role="grid", aria-selected, aria-readonly).
 * Click/Enter/typing opens an inline editor; Enter/blur commits, Escape cancels.
 */
export class LombokSheet {
  private container: HTMLElement;
  private workbook: Workbook;
  private txSheet: TransactionalSheet;
  private i18n: I18n;
  private density: SheetDensity;
  private readOnly: boolean;
  private injectStyles: boolean;
  private listeners: { cellChange: Array<(row: number, col: number) => void> } = { cellChange: [] };
  /** Selection anchor (focused cell) and, when set, the opposite corner of the range. */
  private anchor: Position = { row: 0, col: 0 };
  private rangeEnd: Position | null = null;
  private editing: Position | null = null;
  private pendingFocus: Position | null = null;

  constructor(container: HTMLElement, opts: SheetOptions) {
    this.container = container;
    this.workbook = opts.workbook;
    const sheet: Sheet = opts.sheetName ? (this.workbook.sheet(opts.sheetName) ?? this.workbook.sheets[0]!) : this.workbook.sheets[0]!;
    this.txSheet = new TransactionalSheet(sheet);
    this.i18n = new I18n(opts.locale ?? this.workbook.locale);
    this.density = opts.density ?? 'regular';
    this.readOnly = opts.readOnly ?? false;
    this.injectStyles = opts.injectStyles ?? true;
    this.render();
  }

  on(event: 'cellChange', handler: (row: number, col: number) => void): void {
    this.listeners[event].push(handler);
  }

  undo(): void { if (this.txSheet.undo()) this.render(); }
  redo(): void { if (this.txSheet.redo()) this.render(); }
  canUndo(): boolean { return this.txSheet.canUndo(); }
  canRedo(): boolean { return this.txSheet.canRedo(); }
  getWorkbook(): Workbook { return this.workbook; }

  /** Currently focused cell (selection anchor), for hosts that mirror state. */
  getSelection(): Position {
    return { ...this.anchor };
  }

  private dims(): { rows: number; cols: number } {
    const sheet = this.txSheet.sheet;
    return { rows: Math.max(sheet.rowCount, 1), cols: Math.max(sheet.colCount, 1) };
  }

  private clamp(p: Position): Position {
    const { rows, cols } = this.dims();
    return { row: Math.min(Math.max(p.row, 0), rows - 1), col: Math.min(Math.max(p.col, 0), cols - 1) };
  }

  /** Move the anchor (or, with extend=true, the far end of the selection range). */
  private moveSelection(dRow: number, dCol: number, extend: boolean): void {
    if (extend) {
      const base = this.rangeEnd ?? this.anchor;
      this.rangeEnd = this.clamp({ row: base.row + dRow, col: base.col + dCol });
    } else {
      this.anchor = this.clamp({ row: this.anchor.row + dRow, col: this.anchor.col + dCol });
      this.rangeEnd = null;
    }
    this.render();
  }

  private jumpTo(p: Position, extend: boolean): void {
    const clamped = this.clamp(p);
    if (extend) {
      this.rangeEnd = clamped;
    } else {
      this.anchor = clamped;
      this.rangeEnd = null;
    }
    this.render();
  }

  private inSelection(p: Position): boolean {
    const end = this.rangeEnd ?? this.anchor;
    return p.row >= Math.min(this.anchor.row, end.row) && p.row <= Math.max(this.anchor.row, end.row)
      && p.col >= Math.min(this.anchor.col, end.col) && p.col <= Math.max(this.anchor.col, end.col);
  }

  private columnLetters(col: number): string {
    // cellRefName(0, col) is the column letter plus the "1" row suffix.
    return cellRefName(0, col).slice(0, -1);
  }

  private isRtl(): boolean {
    return this.i18n.isRtl();
  }

  private render(): void {
    if (this.injectStyles) injectLtsStyles(this.container.ownerDocument);
    const sheet = this.txSheet.sheet;
    const { rows, cols } = this.dims();
    this.anchor = this.clamp(this.anchor);
    if (this.rangeEnd) this.rangeEnd = this.clamp(this.rangeEnd);

    const table = document.createElement('table');
    table.className = `lts-table lts-table--grid lts-sheet${this.density !== 'regular' ? ` lts-sheet--${this.density}` : ''}`;
    table.setAttribute('role', 'grid');
    table.setAttribute('dir', this.isRtl() ? 'rtl' : 'ltr');
    table.setAttribute('aria-rowcount', String(rows));
    table.setAttribute('aria-colcount', String(cols));
    table.setAttribute('aria-readonly', this.readOnly ? 'true' : 'false');

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    headRow.setAttribute('role', 'row');
    const corner = document.createElement('th');
    corner.className = 'lts-head-cell';
    headRow.appendChild(corner);
    for (let c = 0; c < cols; c++) {
      const th = document.createElement('th');
      th.setAttribute('scope', 'col');
      th.setAttribute('role', 'columnheader');
      th.className = 'lts-head-cell';
      th.textContent = this.columnLetters(c);
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (let r = 0; r < rows; r++) {
      const tr = document.createElement('tr');
      tr.setAttribute('role', 'row');
      const rowHead = document.createElement('th');
      rowHead.setAttribute('scope', 'row');
      rowHead.setAttribute('role', 'rowheader');
      rowHead.className = 'lts-head-cell';
      rowHead.textContent = String(r + 1);
      tr.appendChild(rowHead);

      for (let c = 0; c < cols; c++) {
        const td = document.createElement('td');
        td.setAttribute('role', 'gridcell');
        td.className = 'lts-cell';
        td.setAttribute('aria-label', cellRefName(r, c));
        td.setAttribute('aria-colindex', String(c + 1));
        td.tabIndex = (r === this.anchor.row && c === this.anchor.col) ? 0 : -1;
        td.dataset.row = String(r);
        td.dataset.col = String(c);

        const cell = sheet.getCell(r, c);
        const displayValue = cell.value;
        td.textContent = this.i18n.formatCell(displayValue);
        if (typeof displayValue === 'number') td.classList.add('lts-cell--num');
        if (typeof displayValue === 'string' && ERROR_VALUE_RE.test(displayValue)) {
          td.classList.add('lts-cell--error');
          td.dataset.errorCode = displayValue;
        }
        const selected = this.inSelection({ row: r, col: c });
        td.classList.toggle('lts-cell--selected', selected);
        td.setAttribute('aria-selected', selected ? 'true' : 'false');

        td.addEventListener('mousedown', (e) => {
          if (e.shiftKey) {
            this.rangeEnd = { row: r, col: c };
          } else {
            this.anchor = { row: r, col: c };
            this.rangeEnd = null;
          }
          this.render();
        });
        if (!this.readOnly) {
          td.addEventListener('dblclick', () => this.beginEdit(td, r, c));
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);

    table.addEventListener('keydown', (e) => this.onGridKeyDown(e));
    this.container.replaceChildren(table);

    if (this.pendingFocus) {
      const el = this.cellElement(this.pendingFocus.row, this.pendingFocus.col);
      this.pendingFocus = null;
      el?.focus();
    }
  }

  private cellElement(row: number, col: number): HTMLTableCellElement | null {
    return this.container.querySelector<HTMLTableCellElement>(`td[data-row="${row}"][data-col="${col}"]`);
  }

  private onGridKeyDown(e: KeyboardEvent): void {
    if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return; // the editor handles its own keys
    const key = e.key;
    const rtl = this.isRtl();
    const extend = e.shiftKey;
    const meta = e.ctrlKey || e.metaKey;

    const isUndo = meta && key.toLowerCase() === 'z' && !e.shiftKey;
    const isRedo = meta && (key.toLowerCase() === 'y' || (key.toLowerCase() === 'z' && e.shiftKey));
    if (isUndo) { e.preventDefault(); this.undo(); return; }
    if (isRedo) { e.preventDefault(); this.redo(); return; }

    switch (key) {
      case 'ArrowUp': e.preventDefault(); this.moveSelection(-1, 0, extend); return;
      case 'ArrowDown': e.preventDefault(); this.moveSelection(1, 0, extend); return;
      case 'ArrowLeft': e.preventDefault(); this.moveSelection(0, rtl ? 1 : -1, extend); return;
      case 'ArrowRight': e.preventDefault(); this.moveSelection(0, rtl ? -1 : 1, extend); return;
      case 'Tab': {
        e.preventDefault();
        const { rows, cols } = this.dims();
        const dCol = (rtl ? -1 : 1) * (e.shiftKey ? -1 : 1);
        let { row, col } = this.anchor;
        col += dCol;
        if (col < 0) { col = cols - 1; row -= 1; }
        if (col >= cols) { col = 0; row += 1; }
        this.jumpTo({ row: (row + rows) % rows, col }, false);
        return;
      }
      case 'Home': e.preventDefault(); this.jumpTo({ row: meta ? 0 : this.anchor.row, col: 0 }, extend); return;
      case 'End': {
        e.preventDefault();
        const { rows, cols } = this.dims();
        this.jumpTo({ row: meta ? rows - 1 : this.anchor.row, col: cols - 1 }, extend);
        return;
      }
      case 'Enter': {
        if (this.readOnly) return;
        e.preventDefault();
        this.beginEditAt(this.anchor.row, this.anchor.col);
        return;
      }
      case 'F2': {
        if (this.readOnly) return;
        e.preventDefault();
        this.beginEditAt(this.anchor.row, this.anchor.col);
        return;
      }
      case 'Escape':
        if (this.rangeEnd) { e.preventDefault(); this.rangeEnd = null; this.render(); }
        return;
      case 'Delete':
      case 'Backspace': {
        if (this.readOnly) return;
        e.preventDefault();
        this.clearSelection();
        return;
      }
      default:
        // Start editing with the typed character (spreadsheet-style type-over).
        if (!this.readOnly && !meta && !e.altKey && key.length === 1) {
          e.preventDefault();
          this.beginEditAt(this.anchor.row, this.anchor.col, key);
        }
    }
  }

  private clearSelection(): void {
    const end = this.rangeEnd ?? this.anchor;
    const r0 = Math.min(this.anchor.row, end.row);
    const r1 = Math.max(this.anchor.row, end.row);
    const c0 = Math.min(this.anchor.col, end.col);
    const c1 = Math.max(this.anchor.col, end.col);
    let changed = false;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const cell = this.txSheet.sheet.getCell(r, c);
        if (cell.type !== 'empty' || cell.value !== null) {
          this.txSheet.setCellInput(r, c, null);
          changed = true;
          this.listeners.cellChange.forEach(fn => fn(r, c));
        }
      }
    }
    if (changed) this.render();
  }

  private beginEditAt(row: number, col: number, seed?: string): void {
    if (this.editing) return;
    const td = this.cellElement(row, col);
    if (!td) return;
    this.beginEdit(td, row, col, seed);
  }

  private beginEdit(td: HTMLTableCellElement, row: number, col: number, seed?: string): void {
    if (this.readOnly || this.editing) return;
    const cell = this.txSheet.sheet.getCell(row, col);
    const rawInitial = seed ?? cell.formula ?? (cell.value ?? '');
    const input = document.createElement('input');
    input.value = String(rawInitial);
    input.className = 'lts-cell-edit';
    input.setAttribute('aria-label', `${cellRefName(row, col)} editor`);
    td.replaceChildren(input);
    input.focus();
    input.select();
    this.editing = { row, col };
    this.anchor = { row, col };

    const finish = () => { this.editing = null; };

    const commit = (dRow: number, dCol: number) => {
      if (!this.editing) return;
      finish();
      const raw = input.value;
      const parsed: string | number | boolean | null =
        raw === '' ? null :
        raw.startsWith('=') ? raw :
        !Number.isNaN(Number(raw)) && raw.trim() !== '' ? Number(raw) :
        raw === 'true' ? true : raw === 'false' ? false : raw;
      this.txSheet.setCellInput(row, col, parsed);
      this.anchor = this.clamp({ row: row + dRow, col: col + dCol });
      this.rangeEnd = null;
      this.render();
      this.listeners.cellChange.forEach(fn => fn(row, col));
    };

    input.addEventListener('keydown', (e) => {
      const rtl = this.isRtl();
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        commit(e.shiftKey ? -1 : 1, 0);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        commit(0, rtl ? (e.shiftKey ? 1 : -1) : (e.shiftKey ? -1 : 1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish();
        this.render();
        this.cellElement(row, col)?.focus();
      }
    });
    input.addEventListener('blur', () => {
      if (this.editing) commit(0, 0);
    });
  }
}
