/**
 * Shared value-coercion rules for text-borne imports (CSV, HTML).
 *
 * Extracted from the per-codec `coerce()` copies so locale-aware number
 * parsing and explicit coercion modes behave identically everywhere.
 *
 * Design notes:
 * - "smart" mode keeps the historical behavior: exact lowercase `true`/`false`
 *   become booleans, anything JS `Number()` accepts becomes a number. Uppercase
 *   "TRUE", trade-name strings, and leading-zero codes stay strings.
 * - Locale-aware parsing honors the decimal/group separator conventions of the
 *   workbook locale (e.g. `1.234.567,89` for id-ID) — the gap reported by
 *   LombokClarion in FEEDBACK (TS-D01). Only a curated set of locale primary
 *   codes is mapped; unknown locales fall back to en-US conventions and callers
 *   can override explicitly with `decimalSeparator` / `thousandsSeparator`.
 * - "none" mode preserves every field verbatim (empty field still becomes
 *   `null`, which represents "no value", not the string ""). For master data
 *   (supplier codes, account codes, phone numbers) use `coercion: 'none'` or
 *   per-column `columnTypes` overrides — TS-D02.
 * - Values starting with `=`, `+`, `-`, `@` are NEVER parsed as formulas by any
 *   codec: coercion produces inert strings and no formula cells (TS-D03).
 */

import { CellValue } from '../core/model.js';

export type CoercionMode = 'smart' | 'none';
export type ColumnTypeOverride = 'auto' | 'string' | 'number' | 'boolean';

export interface CoerceOptions {
  mode?: CoercionMode;
  locale?: string;
  /** Explicit decimal separator override, e.g. `','`. */
  decimalSeparator?: string;
  /** Explicit thousands-group separator override, e.g. `'.'`. */
  thousandsSeparator?: string;
}

/** Locale primary codes whose convention is comma-decimal, dot-grouped. */
const COMMA_DECIMAL_LANGS = new Set([
  'ar', 'cs', 'da', 'de', 'el', 'es', 'fa', 'fi', 'fr', 'id', 'it',
  'nb', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'sv', 'tr', 'uk', 'vi',
]);

export function resolveSeparators(opts: CoerceOptions): { decimal: string; group: string } {
  if (opts.decimalSeparator) {
    return { decimal: opts.decimalSeparator, group: opts.thousandsSeparator ?? (opts.decimalSeparator === ',' ? '.' : ',') };
  }
  if (opts.thousandsSeparator) {
    return { decimal: opts.decimalSeparator ?? '.', group: opts.thousandsSeparator };
  }
  const lang = (opts.locale ?? 'en-US').split('-')[0]?.toLowerCase() ?? 'en';
  return COMMA_DECIMAL_LANGS.has(lang) ? { decimal: ',', group: '.' } : { decimal: '.', group: ',' };
}

/**
 * Parse `raw` as a number under locale separator conventions.
 * Returns `null` when the string is not a well-formed number, in which case
 * the caller keeps the original string (never guesses).
 */
export function parseLocaleNumber(raw: string, opts: CoerceOptions = {}): number | null {
  const s = raw.trim();
  if (s === '') return null;
  const { decimal } = resolveSeparators(opts);

  if (decimal === '.') {
    // Fast path preserves the historical JS-Number behavior (exponents, signs).
    const direct = Number(s);
    if (!Number.isNaN(direct)) return direct;
    // Grouped form: 1,234 / 1,234,567.89 — strict 3-digit groups only, so
    // ambiguous strings like "12,34" stay strings.
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
    return null;
  }

  // Comma-decimal locale: 89,5 and 1,5e3.
  if (/^[+-]?\d+(,\d+)?([eE][+-]?\d+)?$/.test(s)) return Number(s.replace(/,/g, '.'));
  // Grouped form: 1.234.567,89 — strip group dots, then switch decimal comma.
  if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(/,/g, '.'));
  return null;
}

/** Coerce one raw text field into a CellValue under the given options. */
export function coerceCell(raw: string, opts: CoerceOptions = {}): CellValue {
  if (raw === '') return null;
  if ((opts.mode ?? 'smart') === 'none') return raw;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  const n = parseLocaleNumber(raw, opts);
  return n === null ? raw : n;
}

/**
 * Sniff the delimiter of a CSV sample from its first non-empty line
 * (outside quoted fields). Returns the most frequent candidate among
 * `,` `;` `\t` `|`; ties and empty samples resolve to `,`.
 */
export function sniffDelimiter(text: string): string {
  const candidates = [',', ';', '\t', '|'];
  const counts = new Map<string, number>(candidates.map(c => [c, 0]));
  let inQuotes = false;
  for (const ch of text) {
    if (ch === '\n') break;
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (!inQuotes && counts.has(ch)) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  let best = ',';
  let bestCount = 0;
  for (const c of candidates) {
    const n = counts.get(c) ?? 0;
    if (n > bestCount) { best = c; bestCount = n; }
  }
  return best;
}

/** Strip a leading UTF-8 BOM (U+FEFF) if present — Excel exports start with one. */
export function stripBom(text: string): string {
  return text.startsWith('\uFEFF') ? text.slice(1) : text;
}
