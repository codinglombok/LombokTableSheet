import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCsv, encodeCsv } from '../src/formats/csv';
import { sniffDelimiter, parseLocaleNumber } from '../src/formats/coerce';
import { Workbook } from '../src/core/model';

/** TS-D01 — locale-aware number coercion (LombokClarion feedback, 2026-12-04). */
test('CSV decode: id-ID locale parses dot-grouped comma-decimal numbers', () => {
  const { workbook, warnings } = decodeCsv('item;anggaran\nPelatihan;1.234.567,89\nOperasional;250.000\n', {
    delimiter: ';',
    locale: 'id-ID',
  });
  assert.equal(warnings.length, 0);
  const rows = workbook!.sheets[0].toRows();
  assert.equal(rows[1]![1], 1234567.89);
  assert.equal(rows[2]![1], 250000);
});

test('CSV decode: id-ID plain comma decimal becomes a number', () => {
  const { workbook } = decodeCsv('v\n1,5\n', { delimiter: ';', locale: 'id-ID' });
  assert.equal(workbook!.sheets[0].toRows()[1]![0], 1.5);
});

test('CSV decode: en-US behavior unchanged (comma stays text, grouped numbers parse)', () => {
  const { workbook } = decodeCsv('a,b,c\n"1,5","1,234",x\n');
  const rows = workbook!.sheets[0].toRows();
  assert.equal(rows[1]![0], '1,5'); // ambiguous in en-US — stays a string
  assert.equal(rows[1]![1], 1234); // strict 3-digit grouping parses
  assert.equal(rows[1]![2], 'x');
});

test('CSV decode: explicit separators override the locale map', () => {
  const { workbook } = decodeCsv('v\n1.234,5\n', { delimiter: ';', locale: 'en-US', decimalSeparator: ',', thousandsSeparator: '.' });
  assert.equal(workbook!.sheets[0].toRows()[1]![0], 1234.5);
});

test('parseLocaleNumber: malformed strings never become numbers', () => {
  assert.equal(parseLocaleNumber('12,34', { locale: 'en-US' }), null);
  assert.equal(parseLocaleNumber('1.23', { locale: 'id-ID' }), null); // lone dot is not a group
  assert.equal(parseLocaleNumber('abc', {}), null);
});

/** TS-D02 — explicit coercion modes for master-data fidelity. */
test('CSV decode: coercion "none" keeps master-data values verbatim', () => {
  const { workbook } = decodeCsv('kode,alias,telp\n1,TRUE,0812\n', { coercion: 'none' });
  const rows = workbook!.sheets[0].toRows();
  assert.equal(rows[1]![0], '1');
  assert.equal(rows[1]![1], 'TRUE'); // trade-name alias, not a boolean
  assert.equal(rows[1]![2], '0812'); // leading zero preserved
});

test('CSV decode: per-column type override keeps one column as text', () => {
  const { workbook } = decodeCsv('kode,qty\n007,5\nTRUE,2\n', { columnTypes: { 0: 'string' } });
  const rows = workbook!.sheets[0].toRows();
  assert.equal(rows[1]![0], '007');
  assert.equal(rows[2]![0], 'TRUE');
  assert.equal(rows[1]![1], 5);
  assert.equal(rows[2]![1], 2);
});

test('CSV decode: forced number column reports unparseable values as warnings', () => {
  const { workbook, warnings } = decodeCsv('qty\nn/a\n', { columnTypes: { 0: 'number' } });
  assert.equal(workbook!.sheets[0].toRows()[1]![0], 'n/a');
  assert.ok(warnings.some(w => w.row === 1 && w.col === 0 && /not a valid number/.test(w.message)));
});

/** TS-D03 — CSV can never give birth to an active formula. */
test('CSV decode: formula-prefixed cells are stored as inert strings', () => {
  const payload = 'a,b,c,d\n=SUM(A1:A9),+cmd|-1,=1+1,@x\n';
  const { workbook } = decodeCsv(payload);
  const sheet = workbook!.sheets[0];
  const rows = sheet.toRows();
  assert.equal(rows[1]![0], '=SUM(A1:A9)');
  for (const cell of sheet.iterCells()) {
    assert.notEqual(cell[1].type, 'formula', 'no CSV cell may become a formula cell');
    assert.equal(cell[1].formula, undefined);
  }
});

test('CSV decode: inert formula strings survive round-trip and never evaluate', () => {
  const { workbook } = decodeCsv('=1+1\n');
  const out = encodeCsv(workbook!, { escapeFormulas: true });
  assert.equal(out, "'=1+1");
  const reparsed = decodeCsv(out);
  assert.equal(reparsed.workbook!.sheets[0].toRows()[0]![0], "'=1+1");
});

test('CSV encode: escapeFormulas prefixes =, +, @ strings but leaves numbers intact', () => {
  const wb = Workbook.fromRows([['a'], ['=x'], [-5], ['@y']]);
  const out = encodeCsv(wb, { escapeFormulas: true });
  assert.equal(out, "a\r\n'=x\r\n-5\r\n'@y");
});

/** TS-D05 — BOM handling and delimiter sniffing. */
test('CSV decode: UTF-8 BOM is stripped from the first cell', () => {
  const { workbook } = decodeCsv('\uFEFFid,qty\nA1,2\n');
  const rows = workbook!.sheets[0].toRows();
  assert.equal(rows[0]![0], 'id');
  assert.equal(rows[1]![1], 2);
});

test('CSV decode: delimiter "auto" sniffs semicolons and tabs', () => {
  const semi = decodeCsv('a;b\n1;2\n', { delimiter: 'auto' });
  assert.deepEqual(semi.workbook!.sheets[0].toRows(), [['a', 'b'], [1, 2]]);
  const tab = decodeCsv('a\tb\n1\t2\n', { delimiter: 'auto' });
  assert.deepEqual(tab.workbook!.sheets[0].toRows(), [['a', 'b'], [1, 2]]);
});

test('sniffDelimiter: commas win, quoted delimiters are ignored, fallback is comma', () => {
  assert.equal(sniffDelimiter('a,b,c'), ',');
  assert.equal(sniffDelimiter('a;b;c'), ';');
  assert.equal(sniffDelimiter('"a,b";c'), ';');
  assert.equal(sniffDelimiter('just-one-field'), ',');
});

test('CSV encode: bom option prepends a UTF-8 BOM for Excel', () => {
  const wb = Workbook.fromRows([['a'], [1]]);
  const out = encodeCsv(wb, { bom: true });
  assert.ok(out.startsWith('\uFEFF'));
});
