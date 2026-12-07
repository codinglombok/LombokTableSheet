import { Workbook, Sheet, CellValue } from '../core/model.js';
import { utf8ByteLength } from '../core/bytes.js';
import { coerceCell, sniffDelimiter, stripBom, CoercionMode, ColumnTypeOverride } from './coerce.js';

export interface ImportWarning {
  message: string;
  row?: number;
  col?: number;
}

export interface ImportResult {
  workbook: Workbook | null;
  warnings: ImportWarning[];
}

export interface CsvDecodeOptions {
  /** Field delimiter; pass `'auto'` to sniff it from the first line (`,` `;` `\t` `|`). */
  delimiter?: string;
  sheetName?: string;
  /** Workbook locale. Affects number coercion (decimal/group separators), not just metadata. */
  locale?: string;
  maxInputBytes?: number;
  maxRows?: number;
  /** `'smart'` (default) infers types; `'none'` keeps every field verbatim for master data. */
  coercion?: CoercionMode;
  /** Explicit decimal separator override, e.g. `','`. */
  decimalSeparator?: string;
  /** Explicit thousands-group separator override, e.g. `'.'`. */
  thousandsSeparator?: string;
  /** Per-column (0-based) type overrides, e.g. `{ 0: 'string' }` to keep codes verbatim. */
  columnTypes?: Record<number, ColumnTypeOverride>;
}

/** Minimal RFC-4180-ish CSV parser: handles quoted fields, escaped quotes, CRLF/LF. */
function parseCsv(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  const pushField = () => { row.push(field); field = ''; };
  const pushRow = () => { pushField(); rows.push(row); row = []; };

  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"') { inQuotes = true; i++; continue; }
    if (c === delimiter) { pushField(); i++; continue; }
    if (c === '\r') { i++; continue; }
    if (c === '\n') { pushRow(); i++; continue; }
    field += c; i++;
  }
  if (field.length > 0 || row.length > 0) pushRow();
  return rows.filter(r => !(r.length === 1 && r[0] === ''));
}

const DEFAULT_MAX_INPUT_BYTES = 100 * 1024 * 1024; // 100MB
const DEFAULT_MAX_ROWS = 2_000_000;

export function decodeCsv(text: string, opts: CsvDecodeOptions = {}): ImportResult {
  const warnings: ImportWarning[] = [];
  const maxInputBytes = opts.maxInputBytes ?? DEFAULT_MAX_INPUT_BYTES;
  const maxRows = opts.maxRows ?? DEFAULT_MAX_ROWS;
  if (utf8ByteLength(text) > maxInputBytes) {
    warnings.push({ message: `Input exceeds the configured size limit of ${maxInputBytes} bytes; refusing to parse (possible resource-exhaustion attempt)` });
    return { workbook: null, warnings };
  }
  try {
    // Excel exports open with a UTF-8 BOM; without stripping it, the first
    // header/cell silently inherits it and stops coercing (FEEDBACK TS-D05).
    const grid = parseCsv(stripBom(text), opts.delimiter === 'auto' ? sniffDelimiter(text) : (opts.delimiter ?? ','));
    if (grid.length > maxRows) {
      warnings.push({ message: `Input has ${grid.length} rows, exceeding the configured limit of ${maxRows}; refusing to parse` });
      return { workbook: null, warnings };
    }
    const coerceOpts = {
      mode: opts.coercion,
      locale: opts.locale,
      decimalSeparator: opts.decimalSeparator,
      thousandsSeparator: opts.thousandsSeparator,
    };
    const columnTypes = opts.columnTypes ?? {};
    const rows: CellValue[][] = grid.map((r, rowIndex) =>
      r.map((raw, colIndex) => {
        const override = columnTypes[colIndex];
        if (override === 'string') return raw === '' ? null : raw;
        const value = coerceCell(raw, coerceOpts);
        if (override === 'number' && typeof value !== 'number' && value !== null) {
          warnings.push({
            message: `Value "${raw}" in column ${colIndex} is not a valid number; kept as text`,
            row: rowIndex,
            col: colIndex,
          });
          return value;
        }
        if (override === 'boolean' && typeof value !== 'boolean' && value !== null) {
          warnings.push({
            message: `Value "${raw}" in column ${colIndex} is not "true"/"false"; kept as text`,
            row: rowIndex,
            col: colIndex,
          });
        }
        return value;
      })
    );
    const workbook = Workbook.fromRows(rows, opts.sheetName ?? 'Sheet1', opts.locale ?? 'en-US');
    return { workbook, warnings };
  } catch (err) {
    warnings.push({ message: `CSV parse failed: ${(err as Error).message}` });
    return { workbook: null, warnings };
  }
}

function csvEscape(value: CellValue, delimiter: string, escapeFormulas: boolean): string {
  if (value === null || value === undefined) return '';
  // Only strings can carry a formula payload — numbers like -5 must not be touched.
  let str = String(value);
  if (escapeFormulas && typeof value === 'string' && /^[=+@-]/.test(str)) {
    // Spreadsheet-safe tabbing: a leading apostrophe makes Excel/Sheets treat
    // the cell as text so exported CSVs cannot re-arm as live formulas.
    str = `'${str}`;
  }
  if (str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface CsvEncodeOptions {
  sheetName?: string;
  delimiter?: string;
  /** Prepend a UTF-8 BOM so Excel (notably id-ID) opens the file as UTF-8. */
  bom?: boolean;
  /** Prefix `=`/`+`/`-`/`@` string cells with `'` on export (formula-injection guard). */
  escapeFormulas?: boolean;
}

export function encodeCsv(workbook: Workbook, opts: CsvEncodeOptions = {}): string {
  const delimiter = opts.delimiter ?? ',';
  const escapeFormulas = opts.escapeFormulas ?? false;
  const sheet: Sheet | undefined = opts.sheetName ? workbook.sheet(opts.sheetName) : workbook.sheets[0];
  if (!sheet) return '';
  const rows = sheet.toRows();
  const body = rows.map(row => row.map(v => csvEscape(v, delimiter, escapeFormulas)).join(delimiter)).join('\r\n');
  return (opts.bom ? '\uFEFF' : '') + body;
}
