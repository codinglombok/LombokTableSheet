import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installDom } from './testUtils';
import { LombokSheet } from '../src/adapters/sheet';
import { Workbook } from '../src/core/model';

test('LombokSheet renders an editable grid sized to the sheet', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([['a', 'b'], [1, 2]]);
    new LombokSheet(container, { workbook });
    const rows = container.querySelectorAll('tr');
    assert.equal(rows.length, 3, 'column-letter header row + 2 data rows');
    const headerCells = rows[0]!.querySelectorAll('th');
    assert.deepEqual(
      [...headerCells].map(th => th.textContent),
      ['', 'A', 'B'],
      'header row shows column letters',
    );
    const firstDataRow = rows[1]!.querySelectorAll('td');
    assert.equal(firstDataRow.length, 2);
  } finally {
    cleanup();
  }
});

test('LombokSheet exposes ARIA grid semantics', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([['a', 'b'], [1, 2]]);
    new LombokSheet(container, { workbook });

    const table = container.querySelector('table')!;
    assert.equal(table.getAttribute('role'), 'grid');
    assert.equal(table.getAttribute('aria-rowcount'), '2');
    assert.equal(table.getAttribute('aria-colcount'), '2');
    assert.equal(table.getAttribute('aria-readonly'), 'false');

    assert.ok(container.querySelector('[role="columnheader"]'), 'column letters are columnheaders');
    assert.ok(container.querySelector('[role="rowheader"]'), 'row numbers are rowheaders');

    const cell = container.querySelector('td[role="gridcell"]')!;
    assert.equal(cell.getAttribute('aria-label'), 'A1');
    assert.equal(cell.getAttribute('aria-selected'), 'true', 'the anchor cell is selected on mount');
    const other = container.querySelector('td[data-row="0"][data-col="1"]')!;
    assert.equal(other.getAttribute('aria-selected'), 'false');
    assert.equal(cell.getAttribute('tabindex'), '0', 'anchor cell is the roving-tabindex target');
  } finally {
    cleanup();
  }
});

test('LombokSheet: arrow keys move the focused cell (roving tabindex)', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([[1, 2, 3], [4, 5, 6]]);
    new LombokSheet(container, { workbook });

    const cell = container.querySelector('td[data-row="0"][data-col="0"]') as HTMLTableCellElement;
    cell.focus();
    cell.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    const moved = container.querySelector('td[data-row="0"][data-col="1"]') as HTMLTableCellElement;
    assert.equal(moved.getAttribute('tabindex'), '0', 'focus ring moves to the next column');
    assert.equal(container.querySelector('td[data-row="0"][data-col="0"]')?.getAttribute('tabindex'), '-1');

    moved.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    assert.equal(container.querySelector('td[data-row="1"][data-col="1"]')?.getAttribute('tabindex'), '0');
  } finally {
    cleanup();
  }
});

test('LombokSheet: Shift+Arrow extends a rectangular selection (aria-selected)', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([[1, 2], [3, 4]]);
    new LombokSheet(container, { workbook });

    const cell = container.querySelector('td[data-row="0"][data-col="0"]') as HTMLTableCellElement;
    cell.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true }));

    for (const sel of ['td[data-row="0"][data-col="0"]', 'td[data-row="1"][data-col="0"]']) {
      const el = container.querySelector(sel) as HTMLTableCellElement;
      assert.equal(el.getAttribute('aria-selected'), 'true');
      assert.ok(el.classList.contains('lts-cell--selected'));
    }
    assert.equal(container.querySelector('td[data-row="0"][data-col="1"]')?.getAttribute('aria-selected'), 'false');

    cell.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(container.querySelector('td[data-row="1"][data-col="0"]')?.getAttribute('aria-selected'), 'false', 'Escape collapses the range');
  } finally {
    cleanup();
  }
});

test('LombokSheet: typing over the focused cell starts an edit seeded with the key', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([[null]]);
    new LombokSheet(container, { workbook });

    const cell = container.querySelector('td') as HTMLTableCellElement;
    cell.dispatchEvent(new window.KeyboardEvent('keydown', { key: '9', bubbles: true }));

    const input = container.querySelector('input.lts-cell-edit') as HTMLInputElement;
    assert.ok(input, 'type-over opens the editor');
    assert.equal(input.value, '9');
  } finally {
    cleanup();
  }
});

test('LombokSheet: Delete clears the selected cell and fires cellChange', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([['x']]);
    const sheet = new LombokSheet(container, { workbook });
    let fired = 0;
    sheet.on('cellChange', () => { fired += 1; });

    const cell = container.querySelector('td') as HTMLTableCellElement;
    cell.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true })); // select A1
    cell.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));

    assert.equal(container.querySelector('td')!.textContent, '');
    assert.equal(fired, 1);
  } finally {
    cleanup();
  }
});

test('LombokSheet: formula error values render as flagged error cells', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([[10, 0, null]]);
    new LombokSheet(container, { workbook });

    const target = container.querySelector('td[data-row="0"][data-col="2"]') as HTMLTableCellElement;
    target.dispatchEvent(new window.Event('dblclick', { bubbles: true }));
    const input = container.querySelector('input.lts-cell-edit') as HTMLInputElement;
    input.value = '=A1/B1';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    const cell = container.querySelector('td[data-row="0"][data-col="2"]') as HTMLTableCellElement;
    assert.equal(cell.textContent, '#DIV/0!');
    assert.ok(cell.classList.contains('lts-cell--error'), 'error cells carry the error hook class');
    assert.equal(cell.dataset.errorCode, '#DIV/0!');
  } finally {
    cleanup();
  }
});

test('LombokSheet: readOnly option disables editing and sets aria-readonly', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([['locked']]);
    new LombokSheet(container, { workbook, readOnly: true });

    const table = container.querySelector('table')!;
    assert.equal(table.getAttribute('aria-readonly'), 'true');

    const cell = container.querySelector('td') as HTMLTableCellElement;
    cell.dispatchEvent(new window.Event('dblclick', { bubbles: true }));
    assert.equal(container.querySelector('input.lts-cell-edit'), null, 'readOnly grid never opens the editor');
    assert.equal(cell.textContent, 'locked');
  } finally {
    cleanup();
  }
});

test('LombokSheet: double-click, type, Enter commits a formula and displays its computed value', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([[10, 20, null]]);
    new LombokSheet(container, { workbook });

    const cells = container.querySelectorAll('td');
    const targetCell = cells[2]! as HTMLTableCellElement; // C1, currently empty

    targetCell.dispatchEvent(new window.Event('dblclick', { bubbles: true }));
    const input = container.querySelector('input.lts-cell-edit') as HTMLInputElement;
    assert.ok(input, 'an input should appear in edit mode');

    input.value = '=A1+B1';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    const rerenderedCells = container.querySelectorAll('td');
    assert.equal(rerenderedCells[2]!.textContent, '30');
    assert.ok(rerenderedCells[2]!.classList.contains('lts-cell--num'), 'numeric results get the numeric hook class');
  } finally {
    cleanup();
  }
});

test('LombokSheet: cellChange listener fires on commit', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([[null]]);
    const sheet = new LombokSheet(container, { workbook });
    let firedWith: [number, number] | null = null;
    sheet.on('cellChange', (row, col) => { firedWith = [row, col]; });

    const cell = container.querySelector('td') as HTMLTableCellElement;
    cell.dispatchEvent(new window.Event('dblclick', { bubbles: true }));
    const input = container.querySelector('input.lts-cell-edit') as HTMLInputElement;
    input.value = 'hello';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    assert.deepEqual(firedWith, [0, 0]);
  } finally {
    cleanup();
  }
});

test('LombokSheet: Ctrl+Z undoes the last committed edit', () => {
  const { window, cleanup } = installDom();
  try {
    const container = window.document.createElement('div');
    const workbook = Workbook.fromRows([['original']]);
    const sheet = new LombokSheet(container, { workbook });

    let cell = container.querySelector('td') as HTMLTableCellElement;
    cell.dispatchEvent(new window.Event('dblclick', { bubbles: true }));
    let input = container.querySelector('input.lts-cell-edit') as HTMLInputElement;
    input.value = 'changed';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    assert.equal(container.querySelector('td')!.textContent, 'changed');
    assert.equal(sheet.canUndo(), true);

    sheet.undo();
    assert.equal(container.querySelector('td')!.textContent, 'original');
  } finally {
    cleanup();
  }
});
