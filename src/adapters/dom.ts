import { Workbook, CellValue } from '../core/model.js';
import { TableTemplate, defaultTemplates } from '../templates/registry.js';
import { injectLtsStyles } from '../templates/styles.js';
import { I18n } from '../i18n/index.js';

export type TableDensity = 'compact' | 'regular' | 'relaxed';

export interface TableOptions {
  data?: unknown[][] | Record<string, unknown>[];
  workbook?: Workbook;
  columns?: string[];
  template?: string;
  locale?: string;
  sheetName?: string;
  /** Visual density — adds the `lts-table--<density>` modifier class. */
  density?: TableDensity;
  /** Sticky header row; defaults to the template's `header.sticky` metadata. */
  stickyHeader?: boolean;
  /** Inject the default `lts-*` stylesheet once per document (default true). */
  injectStyles?: boolean;
}

/** Cell values that a recalculation pass leaves as error codes. */
const ERROR_VALUE_RE = /^#[A-Z][A-Z0-9/]*!$/;

function toWorkbook(opts: TableOptions): Workbook {
  if (opts.workbook) return opts.workbook;
  const rows = opts.data ?? [];
  if (rows.length > 0 && !Array.isArray(rows[0])) {
    const records = rows as Record<string, unknown>[];
    const keys = opts.columns ?? Object.keys(records[0] ?? {});
    const grid = [keys, ...records.map(r => keys.map(k => (r as Record<string, unknown>)[k] ?? null))];
    return Workbook.fromRows(grid as (string | number | boolean | null)[][], opts.sheetName ?? 'Sheet1', opts.locale ?? 'en-US');
  }
  return Workbook.fromRows((rows as (string | number | boolean | null)[][]) ?? [], opts.sheetName ?? 'Sheet1', opts.locale ?? 'en-US');
}

/**
 * Framework-agnostic read-only Table renderer.
 * Renders semantic `<table>` markup (native table semantics are the
 * accessible baseline — see docs/design.md) with `lts-*` hook classes;
 * cell content is text-node only, never innerHTML.
 */
export class LombokTable {
  private container: HTMLElement;
  private workbook: Workbook;
  private template: TableTemplate;
  private i18n: I18n;
  private density: TableDensity;
  private stickyHeader: boolean;
  private injectStyles: boolean;

  constructor(container: HTMLElement, opts: TableOptions = {}) {
    this.container = container;
    this.workbook = toWorkbook(opts);
    this.template = defaultTemplates.get(opts.template ?? 'plain');
    this.i18n = new I18n(opts.locale ?? this.workbook.locale);
    this.density = opts.density ?? 'regular';
    this.stickyHeader = opts.stickyHeader ?? this.template.header.sticky ?? false;
    this.injectStyles = opts.injectStyles ?? true;
    this.render();
  }

  setData(data: unknown[][] | Record<string, unknown>[], columns?: string[]): void {
    this.workbook = toWorkbook({ data, columns, locale: this.i18n.locale });
    this.render();
  }

  private tableClass(): string {
    const classes = ['lts-table', ...this.template.cssHooks];
    classes.push(`lts-table--${this.template.borders}`);
    if (this.template.zebraRows) classes.push('lts-table--zebra');
    if (this.stickyHeader) classes.push('lts-table--sticky-header');
    if (this.density !== 'regular') classes.push(`lts-table--${this.density}`);
    return classes.join(' ');
  }

  private renderCell(value: CellValue, header: boolean, colIndex: number): HTMLTableCellElement {
    const cellEl = document.createElement(header ? 'th' : 'td');
    if (header) cellEl.setAttribute('scope', 'col');
    cellEl.textContent = this.i18n.formatCell(value); // never innerHTML — avoids injection
    if (header) {
      cellEl.classList.add('lts-head-cell');
    } else {
      cellEl.classList.add('lts-cell');
      cellEl.setAttribute('aria-colindex', String(colIndex + 1));
      if (typeof value === 'number' && this.template.numberAlign === 'right') cellEl.classList.add('lts-cell--num');
      if (typeof value === 'string' && ERROR_VALUE_RE.test(value)) {
        cellEl.classList.add('lts-cell--error');
        cellEl.dataset.errorCode = value;
      }
    }
    return cellEl;
  }

  private render(): void {
    if (this.injectStyles) injectLtsStyles(this.container.ownerDocument);
    const sheet = this.workbook.sheets[0];
    const rows = sheet ? sheet.toRows() : [];
    const table = document.createElement('table');
    table.className = this.tableClass();
    table.setAttribute('dir', this.i18n.isRtl() ? 'rtl' : 'ltr');

    if (rows.length > 0) {
      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      (rows[0] ?? []).forEach((value, c) => headRow.appendChild(this.renderCell(value, true, c)));
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      rows.slice(1).forEach(row => {
        const tr = document.createElement('tr');
        row.forEach((value, c) => tr.appendChild(this.renderCell(value, false, c)));
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
    }

    this.container.replaceChildren(table);
  }

  getWorkbook(): Workbook {
    return this.workbook;
  }
}
