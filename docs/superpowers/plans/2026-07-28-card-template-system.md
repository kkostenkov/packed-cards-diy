# Print-and-Play Card Template System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the generic, zero-build print-and-play card template system described in
`docs/superpowers/specs/2026-07-28-card-template-design.md`, proven end-to-end with two demo
game folders (10 card positions), not the full 32-card content for any real game.

**Architecture:** Pure, DOM-free rendering logic (CSV parsing, position derivation, template
substitution, manifest resolution, layer composition) lives in `lib/render-logic.js` as plain
ES module functions, unit-tested with Node's built-in test runner. `print.js` is a thin
browser-only orchestrator that `fetch()`s each active game's files, calls into `lib/render-logic.js`,
and writes the result into `print.html`'s DOM. No bundler, no framework, no npm dependencies —
`package.json` exists solely to enable `node --test` during development.

**Tech Stack:** Plain HTML/CSS/JS (ES modules), Node.js built-in test runner (`node:test`,
`node:assert/strict`) for dev-time testing only. No npm dependencies.

## Global Constraints

- Card size: 63×88mm (poker/MTG sleeve-compatible). — from spec "Physical / Print Spec"
- No card backs — front-only proxies. — from spec "Physical / Print Spec"
- Rendering must stay zero-build/browser-only: opening `print.html` (via a static file server)
  and using the browser's Print dialog is the entire user workflow. — from spec "Physical / Print Spec"
- `print.js` must skip any `manifest.json` entry whose folder does not exist, silently — deleting
  a game folder alone must remove its effect from every card. — from spec "manifest.json"
- Each game's `data.csv` must use an explicit `position` integer column, not line-number
  positioning. — from spec "Per-game data.csv"
- The full card position set is the union of `position` values across all active games' CSVs —
  no separate fixed list of card ids/positions exists anywhere. — from spec "Card slot derivation"
- Each game's CSS must be scoped under `.game-<name>` to avoid bleeding into other games' regions. — from spec "File Structure"
- Each game owns its own `images/` folder — no shared top-level `/images/`. — from spec "File Structure"
- `fetch()` of local `manifest.json`/`data.csv`/etc. will not work when `print.html` is opened
  via a `file://` URL (browsers block it) — verification steps in this plan always serve the
  project over a local static server (e.g. `python3 -m http.server`). — practical consequence of
  the zero-build/browser-only constraint, not in the spec verbatim but required for it to work.

---

## File Structure

```
package.json                              # type: module, "test" script only, zero dependencies
lib/render-logic.js                       # pure functions, no DOM
lib/render-logic.test.js                  # node:test unit tests for the above
games/manifest.json                       # ["base", "sample-game"]
games/base/config.json
games/base/layout.css
games/base/template.html
games/base/data.csv
games/base/images/frame.svg
games/sample-game/config.json
games/sample-game/layout.css
games/sample-game/template.html
games/sample-game/data.csv
print.js                                  # browser orchestrator, imports lib/render-logic.js
print.html
print.css
README.md                                 # updated with conventions + how to preview/print
```

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`
- Create: `lib/render-logic.js` (empty file with a single comment, filled in Task 2–5)

**Interfaces:**
- Produces: `lib/render-logic.js` as the module path every later task imports from.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "packed-cards-diy",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test lib/"
  }
}
```

- [ ] **Step 2: Create empty `lib/render-logic.js`**

```js
// Pure rendering logic — no DOM, no fetch. Testable directly with node:test.
```

- [ ] **Step 3: Verify Node's test runner is usable**

Run: `node --test lib/`
Expected: output like `# tests 0` / `# pass 0` / `# fail 0` (no test files yet — this just confirms the command doesn't error).

- [ ] **Step 4: Commit**

```bash
git add package.json lib/render-logic.js
git commit -m "chore: scaffold project for card template system"
```

---

### Task 2: CSV parser

**Files:**
- Modify: `lib/render-logic.js`
- Test: `lib/render-logic.test.js`

**Interfaces:**
- Produces: `parseCSV(text: string): Array<Record<string, string>>` — first row is treated as
  the header; each subsequent row becomes an object keyed by header names. Supports quoted
  fields (commas/newlines inside `"..."`, `""` as an escaped quote). Empty input returns `[]`.

- [ ] **Step 1: Write the failing tests**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from './render-logic.js';

test('parseCSV parses a simple CSV into row objects', () => {
  const text = 'position,title\n1,First\n2,Second\n';
  assert.deepEqual(parseCSV(text), [
    { position: '1', title: 'First' },
    { position: '2', title: 'Second' },
  ]);
});

test('parseCSV handles quoted fields containing commas', () => {
  const text = 'position,body\n1,"Draw, then discard"\n';
  assert.deepEqual(parseCSV(text), [
    { position: '1', body: 'Draw, then discard' },
  ]);
});

test('parseCSV handles escaped quotes inside quoted fields', () => {
  const text = 'position,body\n1,"She said ""go""."\n';
  assert.deepEqual(parseCSV(text), [
    { position: '1', body: 'She said "go".' },
  ]);
});

test('parseCSV returns an empty array for empty input', () => {
  assert.deepEqual(parseCSV(''), []);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test lib/`
Expected: FAIL — `parseCSV is not a function` (or similar import error).

- [ ] **Step 3: Implement `parseCSV`**

Add to `lib/render-logic.js`:

```js
export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  const len = text.length;

  function pushField() {
    row.push(field);
    field = '';
  }
  function pushRow() {
    pushField();
    rows.push(row);
    row = [];
  }

  while (i < len) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += char;
      i += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (char === ',') {
      pushField();
      i += 1;
      continue;
    }
    if (char === '\r') {
      i += 1;
      continue;
    }
    if (char === '\n') {
      pushRow();
      i += 1;
      continue;
    }
    field += char;
    i += 1;
  }
  if (field.length > 0 || row.length > 0) {
    pushRow();
  }

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0] === ''));
  if (nonEmptyRows.length === 0) return [];

  const headers = nonEmptyRows[0];
  return nonEmptyRows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] !== undefined ? r[idx] : '';
    });
    return obj;
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test lib/`
Expected: PASS — 4 tests passing.

- [ ] **Step 5: Commit**

```bash
git add lib/render-logic.js lib/render-logic.test.js
git commit -m "feat: add CSV parser for game data files"
```

---

### Task 3: Position indexing and derivation

**Files:**
- Modify: `lib/render-logic.js`
- Test: `lib/render-logic.test.js`

**Interfaces:**
- Consumes: row shape from `parseCSV` — `Record<string, string>` with a `position` key.
- Produces: `indexRowsByPosition(rows: Array<Record<string,string>>): Map<number, Record<string,string>>`
- Produces: `computeCardPositions(allGameRows: Array<Array<Record<string,string>>>): number[]` —
  sorted ascending, deduplicated. Throws if any `position` value is not an integer.

- [ ] **Step 1: Write the failing tests**

```js
import { indexRowsByPosition, computeCardPositions } from './render-logic.js';

test('indexRowsByPosition maps numeric position to its row', () => {
  const rows = [
    { position: '1', title: 'First' },
    { position: '2', title: 'Second' },
  ];
  const map = indexRowsByPosition(rows);
  assert.equal(map.get(1).title, 'First');
  assert.equal(map.get(2).title, 'Second');
  assert.equal(map.size, 2);
});

test('computeCardPositions unions and dedupes positions across games, sorted', () => {
  const gameA = [{ position: '3' }, { position: '1' }];
  const gameB = [{ position: '1' }, { position: '2' }];
  assert.deepEqual(computeCardPositions([gameA, gameB]), [1, 2, 3]);
});

test('computeCardPositions returns an empty array when no games are active', () => {
  assert.deepEqual(computeCardPositions([]), []);
});

test('computeCardPositions throws on a non-integer position', () => {
  assert.throws(() => computeCardPositions([[{ position: 'abc' }]]));
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test lib/`
Expected: FAIL — `indexRowsByPosition is not a function`.

- [ ] **Step 3: Implement both functions**

Add to `lib/render-logic.js`:

```js
export function indexRowsByPosition(rows) {
  const map = new Map();
  for (const row of rows) {
    map.set(Number(row.position), row);
  }
  return map;
}

export function computeCardPositions(allGameRows) {
  const positions = new Set();
  for (const rows of allGameRows) {
    for (const row of rows) {
      const pos = Number(row.position);
      if (!Number.isInteger(pos)) {
        throw new Error(`Invalid position value: ${row.position}`);
      }
      positions.add(pos);
    }
  }
  return Array.from(positions).sort((a, b) => a - b);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test lib/`
Expected: PASS — 8 tests passing total.

- [ ] **Step 5: Commit**

```bash
git add lib/render-logic.js lib/render-logic.test.js
git commit -m "feat: add card position indexing and union derivation"
```

---

### Task 4: Template placeholder substitution

**Files:**
- Modify: `lib/render-logic.js`
- Test: `lib/render-logic.test.js`

**Interfaces:**
- Produces: `renderTemplate(template: string, fields: Record<string,string>): string` —
  replaces `{{fieldName}}` with `fields[fieldName]`; missing fields become `''`; text outside
  `{{...}}` is untouched.

- [ ] **Step 1: Write the failing tests**

```js
import { renderTemplate } from './render-logic.js';

test('renderTemplate substitutes matching fields', () => {
  const result = renderTemplate('<div>{{title}}</div><p>{{body}}</p>', {
    title: 'First Card',
    body: 'Some text',
  });
  assert.equal(result, '<div>First Card</div><p>Some text</p>');
});

test('renderTemplate replaces a missing field with an empty string', () => {
  const result = renderTemplate('{{title}}-{{missing}}', { title: 'X' });
  assert.equal(result, 'X-');
});

test('renderTemplate leaves text without placeholders untouched', () => {
  assert.equal(renderTemplate('<div>static</div>', {}), '<div>static</div>');
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test lib/`
Expected: FAIL — `renderTemplate is not a function`.

- [ ] **Step 3: Implement `renderTemplate`**

Add to `lib/render-logic.js`:

```js
export function renderTemplate(template, fields) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
    return Object.prototype.hasOwnProperty.call(fields, key) ? fields[key] : '';
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test lib/`
Expected: PASS — 11 tests passing total.

- [ ] **Step 5: Commit**

```bash
git add lib/render-logic.js lib/render-logic.test.js
git commit -m "feat: add template placeholder substitution"
```

---

### Task 5: Manifest resolution and card layer composition

**Files:**
- Modify: `lib/render-logic.js`
- Test: `lib/render-logic.test.js`

**Interfaces:**
- Consumes: `renderTemplate` from Task 4.
- Produces: `resolveActiveGames(manifestNames: string[], existingFolders: Set<string>): string[]` —
  filters `manifestNames` to those present in `existingFolders`, preserving manifest order.
- Produces: `composeCardHTML(position: number, activeGames: Array<{name: string, template: string, rowsByPosition: Map<number, Record<string,string>>}>): string` —
  for each active game in order, if it has a row for `position`, renders its template and wraps
  it in `<div class="game-<name>">...</div>`; games without a row for that position contribute
  nothing.

- [ ] **Step 1: Write the failing tests**

```js
import { resolveActiveGames, composeCardHTML } from './render-logic.js';

test('resolveActiveGames filters out missing folders, keeps manifest order', () => {
  const result = resolveActiveGames(
    ['base', 'skat', 'euchre'],
    new Set(['base', 'euchre'])
  );
  assert.deepEqual(result, ['base', 'euchre']);
});

test('resolveActiveGames returns an empty array when manifest is empty', () => {
  assert.deepEqual(resolveActiveGames([], new Set(['base'])), []);
});

test('composeCardHTML stacks layers from active games in order, skipping games without a row for that position', () => {
  const gameA = {
    name: 'base',
    template: '<img class="frame" />',
    rowsByPosition: new Map([[1, {}]]),
  };
  const gameB = {
    name: 'sample-game',
    template: '<div>{{title}}</div>',
    rowsByPosition: new Map([[1, { title: 'Hello' }]]),
  };
  const gameC = {
    name: 'only-position-2',
    template: '<div>should not appear</div>',
    rowsByPosition: new Map([[2, {}]]),
  };
  const html = composeCardHTML(1, [gameA, gameB, gameC]);
  assert.equal(
    html,
    '<div class="game-base"><img class="frame" /></div>' +
      '<div class="game-sample-game"><div>Hello</div></div>'
  );
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test lib/`
Expected: FAIL — `resolveActiveGames is not a function`.

- [ ] **Step 3: Implement both functions**

Add to `lib/render-logic.js`:

```js
export function resolveActiveGames(manifestNames, existingFolders) {
  return manifestNames.filter((name) => existingFolders.has(name));
}

export function composeCardHTML(position, activeGames) {
  let html = '';
  for (const game of activeGames) {
    const fields = game.rowsByPosition.get(position);
    if (!fields) continue;
    const rendered = renderTemplate(game.template, fields);
    html += `<div class="game-${game.name}">${rendered}</div>`;
  }
  return html;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test lib/`
Expected: PASS — 14 tests passing total.

- [ ] **Step 5: Commit**

```bash
git add lib/render-logic.js lib/render-logic.test.js
git commit -m "feat: add manifest resolution and card layer composition"
```

---

### Task 6: Demo "base" game folder (frame layer)

**Files:**
- Create: `games/base/config.json`
- Create: `games/base/layout.css`
- Create: `games/base/template.html`
- Create: `games/base/data.csv`
- Create: `games/base/images/frame.svg`

**Interfaces:**
- Produces: a game folder matching the shape `loadGame()` (Task 8) expects — `config.json`,
  `layout.css`, `template.html`, `data.csv` all present, CSS scoped under `.game-base`.

- [ ] **Step 1: Create `games/base/config.json`**

```json
{ "displayName": "Base Frame" }
```

- [ ] **Step 2: Create `games/base/images/frame.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 880" width="630" height="880">
  <rect x="10" y="10" width="610" height="860" rx="24" ry="24" fill="none" stroke="#333333" stroke-width="6"/>
</svg>
```

- [ ] **Step 3: Create `games/base/template.html`**

```html
<img class="base-bg" src="games/base/images/frame.svg" alt="" />
```

- [ ] **Step 4: Create `games/base/layout.css`**

```css
.game-base {
  position: absolute;
  inset: 0;
}
.game-base .base-bg {
  width: 100%;
  height: 100%;
  display: block;
}
```

- [ ] **Step 5: Create `games/base/data.csv`**

```csv
position,label
1,Base Frame
2,Base Frame
3,Base Frame
4,Base Frame
5,Base Frame
6,Base Frame
7,Base Frame
8,Base Frame
9,Base Frame
10,Base Frame
```

- [ ] **Step 6: Verify the CSV parses correctly with the Task 2 parser**

Run:
```bash
node -e "
import('./lib/render-logic.js').then(async ({ parseCSV }) => {
  const fs = await import('node:fs/promises');
  const text = await fs.readFile('games/base/data.csv', 'utf8');
  const rows = parseCSV(text);
  console.log(rows.length, rows[0]);
});
"
```
Expected: `10 { position: '1', label: 'Base Frame' }`

- [ ] **Step 7: Commit**

```bash
git add games/base
git commit -m "feat: add base frame demo game folder"
```

---

### Task 7: Demo "sample-game" game folder (text layer)

**Files:**
- Create: `games/sample-game/config.json`
- Create: `games/sample-game/layout.css`
- Create: `games/sample-game/template.html`
- Create: `games/sample-game/data.csv`

**Interfaces:**
- Produces: a second game folder demonstrating layering on top of `base`, CSS scoped under
  `.game-sample-game`, fields `title` and `body` consumed by its own `template.html`.

- [ ] **Step 1: Create `games/sample-game/config.json`**

```json
{ "displayName": "Sample Game" }
```

- [ ] **Step 2: Create `games/sample-game/template.html`**

```html
<div class="sample-title">{{title}}</div>
<div class="sample-body">{{body}}</div>
```

- [ ] **Step 3: Create `games/sample-game/layout.css`**

```css
.game-sample-game {
  position: absolute;
  inset: 4mm;
  display: flex;
  flex-direction: column;
  font-family: sans-serif;
}
.game-sample-game .sample-title {
  font-weight: bold;
  font-size: 4mm;
  margin-bottom: 2mm;
}
.game-sample-game .sample-body {
  font-size: 3mm;
  flex: 1;
}
```

- [ ] **Step 4: Create `games/sample-game/data.csv`**

```csv
position,title,body
1,First Card,This is the first sample card.
2,Second Card,This is the second sample card.
3,Third Card,This is the third sample card.
4,Fourth Card,This is the fourth sample card.
5,Fifth Card,This is the fifth sample card.
6,Sixth Card,This is the sixth sample card.
7,Seventh Card,This is the seventh sample card.
8,Eighth Card,This is the eighth sample card.
9,Ninth Card,This is the ninth sample card.
10,Tenth Card,This is the tenth sample card.
```

- [ ] **Step 5: Verify the CSV parses correctly**

Run:
```bash
node -e "
import('./lib/render-logic.js').then(async ({ parseCSV }) => {
  const fs = await import('node:fs/promises');
  const text = await fs.readFile('games/sample-game/data.csv', 'utf8');
  const rows = parseCSV(text);
  console.log(rows.length, rows[0]);
});
"
```
Expected: `10 { position: '1', title: 'First Card', body: 'This is the first sample card.' }`

- [ ] **Step 6: Commit**

```bash
git add games/sample-game
git commit -m "feat: add sample-game demo game folder"
```

---

### Task 8: manifest.json and print.js orchestrator

**Files:**
- Create: `games/manifest.json`
- Create: `print.js`

**Interfaces:**
- Consumes: `parseCSV`, `indexRowsByPosition`, `computeCardPositions`, `resolveActiveGames`,
  `composeCardHTML` from `lib/render-logic.js`.
- Produces: `renderDeck(): Promise<void>` — fetches manifest + active games, populates
  `#sheet` in the DOM with one `.card-slot > .card` per derived position. Called automatically
  on module load.

- [ ] **Step 1: Create `games/manifest.json`**

```json
["base", "sample-game"]
```

- [ ] **Step 2: Create `print.js`**

```js
import {
  parseCSV,
  indexRowsByPosition,
  computeCardPositions,
  resolveActiveGames,
  composeCardHTML,
} from './lib/render-logic.js';

async function fetchText(path) {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${path}: ${res.status}`);
  }
  return res.text();
}

async function folderExists(name) {
  try {
    await fetchText(`games/${name}/data.csv`);
    return true;
  } catch {
    return false;
  }
}

async function loadGame(name) {
  const [layoutCss, templateHtml, dataCsvText] = await Promise.all([
    fetchText(`games/${name}/layout.css`),
    fetchText(`games/${name}/template.html`),
    fetchText(`games/${name}/data.csv`),
  ]);
  const rows = parseCSV(dataCsvText);
  return {
    name,
    layoutCss,
    template: templateHtml,
    rowsByPosition: indexRowsByPosition(rows),
  };
}

function injectStyle(css) {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}

export async function renderDeck() {
  const manifestText = await fetchText('games/manifest.json');
  const manifestNames = JSON.parse(manifestText);

  const existenceChecks = await Promise.all(
    manifestNames.map(async (name) => [name, await folderExists(name)])
  );
  const existingFolders = new Set(
    existenceChecks.filter(([, exists]) => exists).map(([name]) => name)
  );
  const activeNames = resolveActiveGames(manifestNames, existingFolders);

  const activeGames = await Promise.all(activeNames.map(loadGame));
  activeGames.forEach((game) => injectStyle(game.layoutCss));

  const positions = computeCardPositions(
    activeGames.map((game) => Array.from(game.rowsByPosition.values()))
  );

  const sheet = document.getElementById('sheet');
  for (const position of positions) {
    const cardSlot = document.createElement('div');
    cardSlot.className = 'card-slot';
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = composeCardHTML(position, activeGames);
    cardSlot.appendChild(card);
    sheet.appendChild(cardSlot);
  }
}

renderDeck().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML(
    'beforeend',
    `<pre style="color:red">${err.message}</pre>`
  );
});
```

- [ ] **Step 3: Commit**

```bash
git add games/manifest.json print.js
git commit -m "feat: add manifest and browser print.js orchestrator"
```

(Manual browser verification of this task happens in Task 9, once `print.html`/`print.css` exist to render into.)

---

### Task 9: print.html + print.css (mm grid, cut lines) and manual verification

**Files:**
- Create: `print.html`
- Create: `print.css`

**Interfaces:**
- Consumes: `print.js`'s `renderDeck()` (auto-runs on load), populates `#sheet`.

- [ ] **Step 1: Create `print.html`**

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Packed Cards DIY — Print Sheet</title>
<link rel="stylesheet" href="print.css" />
</head>
<body>
<div id="sheet"></div>
<script type="module" src="print.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create `print.css`**

```css
:root {
  --card-width: 63mm;
  --card-height: 88mm;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 10mm;
  background: #eeeeee;
}

#sheet {
  display: grid;
  grid-template-columns: repeat(3, var(--card-width));
  gap: 0;
  justify-content: start;
}

.card-slot {
  width: var(--card-width);
  height: var(--card-height);
  break-inside: avoid;
}

.card {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  outline: 0.2mm solid #000000;
  outline-offset: -0.1mm;
  background: #ffffff;
}

@page {
  size: A4;
  margin: 10mm;
}

@media print {
  body {
    background: #ffffff;
    padding: 0;
  }
}
```

- [ ] **Step 3: Serve the project locally**

Run: `python3 -m http.server 8000` (from the project root, leave running)

- [ ] **Step 4: Manually verify in a browser**

Open `http://localhost:8000/print.html` and confirm:
- 10 cards render, arranged 3 per row (4th row has 1 card).
- Each card shows the base frame (rounded rectangle border) with sample-game's title/body text
  layered on top, inside the frame.
- Card 1 shows "First Card" / "This is the first sample card.", card 10 shows "Tenth Card" / ....
- No console errors in devtools.
- Open the browser's Print Preview (Cmd+P): cards are true physical size (63×88mm) and the
  10th card correctly flows onto a second page.

- [ ] **Step 5: Stop the local server**

Press Ctrl+C in the terminal running `python3 -m http.server`.

- [ ] **Step 6: Commit**

```bash
git add print.html print.css
git commit -m "feat: add print sheet layout with cut lines"
```

---

### Task 10: README — conventions and usage

**Files:**
- Modify: `README.md`

**Interfaces:**
- None (documentation only).

- [ ] **Step 1: Update `README.md`**

```markdown
# packed-cards-diy

Print and play set of card games.

Generic print-and-play card template system: a 32-card physical deck (poker/MTG sleeve size,
63×88mm) that can be reused across multiple existing card games. Each game contributes its own
visual layer to the deck via its own folder — deleting a folder removes that game's
representation from every card; adding a folder adds it. See
`docs/superpowers/specs/2026-07-28-card-template-design.md` for the full design.

## Structure

- `games/manifest.json` — ordered list of active game folder names (draw order: later = on top).
- `games/<name>/` — one folder per game: `config.json`, `layout.css`, `template.html`, `data.csv`,
  `images/`.
- `lib/render-logic.js` — pure rendering logic, unit-tested (`npm test`).
- `print.html` / `print.css` / `print.js` — the print sheet.

## Conventions

- **Positional numbering must stay consistent across games.** Each game's `data.csv` uses a
  `position` column (plain integer, 1-based) to say which physical card it's annotating. Two
  games must use the same number for the same physical card, or their layers won't align — this
  isn't enforced by any file, it's an authoring discipline.
- **Scope your CSS.** A game's `layout.css` should only use selectors under `.game-<name>` so it
  doesn't affect other games' regions.
- **Games can omit cards.** A game's `data.csv` only needs rows for the positions it actually
  annotates — the deck's full card list is the union of positions across all active games.

## Adding or removing a game

- **Add:** create `games/<name>/` with `config.json`, `layout.css`, `template.html`, `data.csv`,
  and `images/`, then add `"<name>"` to `games/manifest.json` in the position you want it drawn.
- **Remove:** delete `games/<name>/`. No other file needs to change — `print.js` silently skips
  manifest entries whose folder is missing.

## Previewing / printing

Browsers block `fetch()` of local files opened via `file://`, so serve the project directory
over a local static server first:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/print.html`. Use the browser's Print dialog (Cmd/Ctrl+P) to
print or save as PDF — cards render at true 63×88mm size with cut-line outlines.

## Development

```bash
npm test
```

Runs the unit tests for `lib/render-logic.js` (Node's built-in test runner, no dependencies).
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: document card template conventions and usage"
```
