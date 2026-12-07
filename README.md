# LombokTableSheet

A Table + Spreadsheet library with a framework-agnostic core and thin adapters for
React, Vue, and vanilla JS. The core carries **no runtime dependencies** and is written
deliberately without `eval`, reflection, or host-language tricks — so the same design
ports mechanically to other languages rather than being rewritten per platform.

---

## GitHub

[![CI](https://github.com/codinglombok/LombokTableSheet/actions/workflows/ci.yml/badge.svg)](https://github.com/codinglombok/LombokTableSheet/actions/workflows/ci.yml)
[![PHP CI](https://github.com/codinglombok/LombokTableSheet/actions/workflows/php-ci.yml/badge.svg)](https://github.com/codinglombok/LombokTableSheet/actions/workflows/php-ci.yml)
[![Go CI](https://github.com/codinglombok/LombokTableSheet/actions/workflows/go-ci.yml/badge.svg)](https://github.com/codinglombok/LombokTableSheet/actions/workflows/go-ci.yml)
[![Linter](https://github.com/codinglombok/LombokTableSheet/actions/workflows/linter.yml/badge.svg)](https://github.com/codinglombok/LombokTableSheet/actions/workflows/linter.yml)
[![Pages](https://github.com/codinglombok/LombokTableSheet/actions/workflows/pages.yml/badge.svg)](https://github.com/codinglombok/LombokTableSheet/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://github.com/codinglombok/LombokTableSheet/blob/main/LICENSE)

---

## npm

[![npm version](https://img.shields.io/npm/v/lomboktablesheet.svg)](https://www.npmjs.com/package/lomboktablesheet)
[![npm downloads](https://img.shields.io/npm/dm/lomboktablesheet.svg)](https://www.npmjs.com/package/lomboktablesheet)
[![jsDelivr hits](https://img.shields.io/jsdelivr/npm/hm/lomboktablesheet.svg)](https://www.jsdelivr.com/package/npm/lomboktablesheet)

---

## Quality

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg?logo=typescript&logoColor=white)](#)
[![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933.svg?logo=node.js&logoColor=white)](#)
[![Tests](https://img.shields.io/badge/tests-285%20pass-brightgreen.svg)](#)
[![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#)
[![Types](https://img.shields.io/badge/types-included-blue.svg)](#)
[![ESM](https://img.shields.io/badge/output-ESM-blue.svg)](#)

---

## SourceForge

[![Download LombokTableSheet](https://a.fsdn.com/con/app/sf-download-button)](https://sourceforge.net/projects/lomboktablesheet/files/latest/download)
[![SourceForge downloads](https://img.shields.io/sourceforge/dm/lomboktablesheet.svg)](https://sourceforge.net/projects/lomboktablesheet/files/latest/download)
[![SourceForge total](https://img.shields.io/sourceforge/dt/lomboktablesheet.svg)](https://sourceforge.net/projects/lomboktablesheet/files/latest/download)

---

## Packagist

[![Packagist version](https://img.shields.io/packagist/v/codinglombok/lomboktablesheet.svg)](https://packagist.org/packages/codinglombok/lomboktablesheet)
[![Packagist downloads](https://img.shields.io/packagist/dm/codinglombok/lomboktablesheet.svg)](https://packagist.org/packages/codinglombok/lomboktablesheet)
[![PHP](https://img.shields.io/badge/PHP-%E2%89%A58.1-777BB4.svg?logo=php&logoColor=white)](#)

---

## Community

[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/codinglombok/LombokTableSheet/pulls)
[![GitHub issues](https://img.shields.io/github/issues/codinglombok/LombokTableSheet.svg)](https://github.com/codinglombok/LombokTableSheet/issues)
[![GitHub Wiki](https://img.shields.io/badge/docs-Wiki-blue.svg?logo=github)](https://github.com/codinglombok/LombokTableSheet/wiki)

---

[![LombokTableSheet](docs/assets/social-preview.png)](https://codinglombok.github.io/LombokTableSheet/)

|                                                                                |                                                                      |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [![Architecture](docs/assets/cards/architecture.png)](./ARCHITECTURE.md)       | [![Usage](docs/assets/cards/usage.png)](./USAGE.md)                  |
| [![Detailed Usage](docs/assets/cards/detailed-usage.png)](./DETAILED_USAGE.md) | [![Security](docs/assets/cards/security.png)](./SECURITY.md)         |
| [![Plugin API](docs/assets/cards/plugins.png)](./docs/PLUGIN_API.md)           | [![HostEngine](docs/assets/cards/engine.png)](./docs/HOST_ENGINE.md) |

---

## Status — v1.0.2

| | |
|---|---|
| **TS/JS core** | 74 source files, ~5,300 lines · **285 tests passing** |
| **Formula engine** | Pratt parser, no `eval` anywhere on the evaluation path |
| **Codecs** | CSV · JSON · Markdown · XLSX · HTML · ZIP — all hand-written, no codec dependencies |
| **i18n** | 30-locale flat UI catalog, plus a namespaced manager with pluralization for 6 languages |
| **Plugins** | Registry, loader, semver range matching, 8 lifecycle hooks |
| **Statistics** | One-way and two-way ANOVA, cross-validated against SciPy and statsmodels |
| **PHP port** | [`ports/php`](./ports/php) — data/formula layer, 33 test methods, PHP 8.1–8.3 |
| **Go port** | [`ports/go`](./ports/go) — data/formula layer, 37 test functions, Go 1.21–1.22 |
| **CI/CD** | 13 workflows — see [WORKFLOWS.md](./WORKFLOWS.md) for what's automated and what honestly isn't |

Numbers under "TS/JS core" come from an actual test run, not an estimate. The PHP and Go
figures are counts of test methods/functions in those trees; they run in their own CI
workflows rather than in the TS suite.

**Known gaps, stated plainly:**

- **`ports/rust/` does not build.** Its `Cargo.toml` declares `src/lib.rs`, three test
  files, and an example that do not exist — the directory holds only `src/formula.rs`.
  Treat the Rust port as unstarted, not as a port in progress.
- **XLSX, i18n, and the DOM adapters are TypeScript-only.** The PHP and Go ports cover
  the data and formula layers; they are not full ports.
- **`dist/index.js` does not load in a browser via a plain `<script type="module">`.**
  The barrel re-exports the XLSX codec, which reaches `formats/zip.js` and its
  `import { deflateRawSync } from 'node:zlib'`. Import the subpaths you need instead
  (`dist/formats/csv.js`, `dist/adapters/dom.js`, …) — see
  [DEPLOYMENT.md](./DEPLOYMENT.md) for the full browser-safe list. Bundlers are
  unaffected; only direct module-script loading hits this.

## Install

```bash
npm install lomboktablesheet
```

Not published yet — until the first release lands, install straight from the repository:

```bash
npm install github:codinglombok/LombokTableSheet
```

PHP port (once on Packagist):

```bash
composer require codinglombok/lomboktablesheet
```

## Quick start

```ts
// Via a bundler or in Node, the package barrel is fine:
import { LombokTable, decodeCsv } from 'lomboktablesheet';
// Loading straight into a browser instead? Import subpaths — see "Known gaps" above.

const { workbook } = decodeCsv('name,age\nAlice,30\nBob,25\n');
const table = new LombokTable(document.getElementById('app')!, {
  workbook,
  template: 'report',
  locale: 'en-US',
});
```

Locale-aware import (new in 1.0.2) — Indonesian Excel exports `1.234.567,89` as text with
other parsers; here the locale drives number coercion, and master data can opt out:

```ts
const { workbook, warnings } = decodeCsv(csvText, { delimiter: ';', locale: 'id-ID' });
// workbook cell: 1234567.89 (number)
const literal = decodeCsv(csvText, { delimiter: ';', coercion: 'none' }); // master data stays verbatim
```

### Import / export

```ts
import {
  decodeCsv, encodeCsv, decodeJson, encodeJson, encodeMarkdown,
  decodeXlsx, encodeXlsx, decodeHtml, encodeHtml,
} from 'lomboktablesheet';

const { workbook, warnings } = decodeCsv(csvText);   // never throws — check `warnings`
const csvOut = encodeCsv(workbook);
const jsonOut = encodeJson(workbook);
const mdOut = encodeMarkdown(workbook);              // GitHub-flavored Markdown table

// XLSX: dependency-free — hand-written ZIP writer, no external xlsx library
const xlsxBuf = encodeXlsx(workbook);
const { workbook: fromXlsx } = decodeXlsx(xlsxBuf);

// HTML tables
const htmlOut = encodeHtml(workbook, { className: 'my-table' });
const { workbook: fromHtml } = decodeHtml('<table>...</table>');
```

### Split / merge

```ts
import { splitByRows, splitByColumns, splitBySheet, merge } from 'lomboktablesheet';

const [top, bottom] = splitByRows(workbook, 'Sheet1', 100);
const [left, right] = splitByColumns(workbook, 'Sheet1', 3);
const combined = merge([top, bottom], { onConflict: 'left-wins' });
```

### Editable spreadsheet + formulas

```ts
import { LombokSheet, Workbook } from 'lomboktablesheet';

const workbook = new Workbook('en-US');
const sheet = new LombokSheet(document.getElementById('app')!, { workbook });

sheet.on('cellChange', (row, col) => console.log('edited', row, col));
// Double-click a cell to edit. Type "=SUM(A1:A3)*2" — formulas recalculate when
// their dependencies change. Ctrl+Z / Ctrl+Y for undo/redo.
```

Supports `+ - * / ^`, comparisons, cell refs (`A1`) and ranges (`A1:B3`), and `SUM`,
`AVG`, `MIN`, `MAX`, `COUNT`, `IF`, `ROUND`, `CONCAT`. Failures become `#DIV/0!`,
`#CIRC!`, `#NAME?`, `#VALUE!` error cells rather than exceptions — see
[ARCHITECTURE.md](./ARCHITECTURE.md) §3.3/§6 for why there is no `eval` in the evaluator.

### Plugins

```ts
import { PluginRegistry, type IPlugin } from 'lomboktablesheet';

const registry = new PluginRegistry();
registry.register({
  name: '@acme/uppercase',
  version: '1.0.0',
  capabilities: ['formula-extension'],
  hooks: [{ hook: 'registerFormula', callback: () => ({
    name: 'UPPER', arity: 1, fn: (s: string) => String(s).toUpperCase(),
  }) }],
});
```

Dependencies between plugins are resolved with real semver ranges (`^`, `~`, `>=`, `<`,
conjunctions), and the registry refuses to unregister a plugin others still depend on.
Full reference: [docs/PLUGIN_API.md](./docs/PLUGIN_API.md) ·
[docs/PLUGIN_DEV_GUIDE.md](./docs/PLUGIN_DEV_GUIDE.md).

### HostEngine — plugins + i18n + formulas together

```ts
import { HostEngine, anovaPlugin, catalogs } from 'lomboktablesheet';

const engine = new HostEngine({ defaultLanguage: 'en' });
engine.registerLanguage('en', catalogs.en);
engine.registerLanguage('es', catalogs.es);
await engine.loadPlugin(anovaPlugin);

engine.listFormulaNames();               // ['ANOVA_ONEWAY', 'ANOVA_TWOWAY']
engine.evalFormula('ANOVA_ONEWAY', [23, 25, 21], [30, 32, 29], [28, 26, 30]);
```

Errors surface as `FormulaEngineError` with an already-localized `message`; the original
English, code-prefixed error stays on `.cause` for logs. See
[docs/HOST_ENGINE.md](./docs/HOST_ENGINE.md).

### Statistics

```ts
import { anovaOneWay, anovaTwoWay } from 'lomboktablesheet';

const r = anovaOneWay([[23, 25, 21], [30, 32, 29], [28, 26, 30]]);
r.f_statistic; r.p_value; r.eta_squared; r.significant;
```

Reference values and the scripts that generated them live in
[docs/anova/](./docs/anova/), so every expected number in the test suite is traceable to
SciPy or statsmodels output rather than to a previous run of this library.

### Templates

Built in: `plain`, `report`, `invoice`, `financial-statement`. Register your own:

```ts
import { defaultTemplates } from 'lomboktablesheet';

defaultTemplates.register({
  name: 'dashboard',
  description: 'Compact dashboard style',
  header: { bold: true, sticky: true },
  zebraRows: true,
  borders: 'horizontal',
  numberAlign: 'right',
  cssHooks: ['lts-dashboard'],
});
```

Templates are pure JSON/CSS and never couple to your data — export to CSV or JSON and the
presentation concerns disappear entirely.

### i18n

Two surfaces, deliberately separate:

```ts
import { I18n, I18nManager, catalogs } from 'lomboktablesheet';

// Intl-backed formatting + a flat UI-string catalog, 30 locales
const i18n = new I18n('ar-EG');
i18n.isRtl();                        // true
i18n.formatCurrency(1500, 'USD');

// Namespaced catalogs with pluralization, 6 languages
const m = new I18nManager({ defaultLanguage: 'de' });
m.registerLanguage('de', catalogs.de);
m.tp('plurals.row_count', 3);        // "3 Zeilen"
```

## Framework adapters

React and Vue are opt-in sub-paths — the core bundle contains no React or Vue code.

```tsx
// React
import { LombokTableReact, LombokSheetReact } from 'lomboktablesheet/react';

function App() {
  return <LombokTableReact data={rows} template="report" locale="en-US" />;
}
```

```vue
<!-- Vue 3 -->
<script setup>
import { LombokTableVue } from 'lomboktablesheet/vue';
</script>
<template>
  <LombokTableVue :workbook="workbook" template="invoice" />
</template>
```

Both wrappers mount the same framework-agnostic `LombokTable` / `LombokSheet` core
underneath — they are thin, not reimplementations.

## Optional peers

- [LombokCharts](https://github.com/codinglombok/LombokCharts) — chart rendering from the same `Workbook` data.
- [LombokCSS](https://github.com/codinglombok/LombokCSS) — themeable styling via the `cssHooks` that templates expose.

Both are optional `peerDependencies`; LombokTableSheet works standalone without them.

## Documentation

The standard documentation set lives in [`docs/`](./docs/README.md) — the index there is
the single source of truth (vision & non-goals, architecture, UX design spec, roadmap
with acceptance criteria, ADRs, tech debt, build/deploy, i18n, changelog).

| Document | What's in it |
|---|---|
| [docs/README.md](./docs/README.md) | **Index of all standard docs (start here)** |
| [docs/masterplan.md](./docs/masterplan.md) | Vision, target users, competitor comparison, non-goals |
| [docs/architecture.md](./docs/architecture.md) | Core design, formula pipeline, codecs & coercion, ports |
| [docs/design.md](./docs/design.md) | UX spec: markup anatomy, keyboard map, ARIA, RTL, cssHooks |
| [docs/roadmap.md](./docs/roadmap.md) | Milestones with measurable acceptance criteria |
| [docs/decision.md](./docs/decision.md) + [docs/adr/](./docs/adr/) | Architecture decision records |
| [docs/tech_debt.md](./docs/tech_debt.md) | Known gaps, stated plainly, with impact & plan |
| [docs/build-and-deployment.md](./docs/build-and-deployment.md) | Build, test, bundling, release flow |
| [docs/i18n.md](./docs/i18n.md) | 30 locales, pluralization, contributing translations |
| [docs/changelog.md](./docs/changelog.md) | Keep a Changelog + SemVer |
| [USAGE.md](./USAGE.md) / [DETAILED_USAGE.md](./DETAILED_USAGE.md) | How-to and exhaustive API reference |
| [docs/PLUGIN_API.md](./docs/PLUGIN_API.md) / [docs/PLUGIN_DEV_GUIDE.md](./docs/PLUGIN_DEV_GUIDE.md) / [docs/HOST_ENGINE.md](./docs/HOST_ENGINE.md) | Plugin spec, plugin guide, host wiring |
| [SECURITY.md](./SECURITY.md) / [WORKFLOWS.md](./WORKFLOWS.md) / [DEPLOYMENT.md](./DEPLOYMENT.md) | Hardening record, CI inventory, shipping |
| [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) / [ARCHITECTURE.md](./ARCHITECTURE.md) | What exists in numbers; original design doc |

## Development

```bash
npm install
npm run typecheck   # tsc --noEmit
npm test            # node --test — 285 tests
npm run build       # emits dist/ (ESM + type declarations)
```

The test suite runs on Node's built-in runner, not Jest. `tests/expect.ts` is a small
Jest-compatible assertion shim so suites written against the Jest API run unchanged —
add matchers there rather than introducing a test framework dependency.

README artwork is generated, not hand-drawn: `python3 docs/assets/generate_assets.py`.
Those are designed graphics rather than screenshots — real demo captures should come
from the Pages site once it is enabled.

## License

Apache 2.0 — see [LICENSE](./LICENSE).
