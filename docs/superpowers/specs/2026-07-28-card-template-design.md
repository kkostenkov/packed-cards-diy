# Print-and-Play Card Template System — Design

## Purpose

Template system for a 32-card physical deck (poker/MTG size, 63×88mm) reused across
multiple existing card games (not invented by the author). Goal: produce printable
proxy cards to insert into standard opaque or semi-opaque sleeves. No card backs —
proxies are expected to be backed by another common card or an opaque sleeve.

Design must stay flexible: moving/resizing a visual element should mean editing one
CSS file, not touching every card. Adding support for a new game should mean adding
a folder; removing a game's representation from the deck should mean deleting a
folder — no other file needs to change.

## Physical / Print Spec

- Card size: 63×88mm (standard poker / MTG sleeve-compatible).
- No back design — front-only proxies.
- Print output: multi-card sheet layout (CSS Grid) on A4/Letter with crop marks
  between cells, auto-paginating when the deck exceeds one sheet's capacity.
- Zero-build, browser-only rendering: open `print.html` in any browser, use the
  browser's native Print → Save as PDF. No Node/build step required, matching the
  DIY spirit of the project.

## Modularity Model: Per-Game Layered Folders

Each of the 32 physical cards can be annotated by multiple existing games at once
(the same physical card means different things in different games — e.g. rank/suit
in one game, a special role in another). Rather than one flat dataset, each game
owns its own folder containing its own layout and data. Games are composed as
stacked visual layers on top of each other, drawn in a configurable order. A shared
"base" layer (background/frame) is not special-cased — it's just an ordinary game
folder, first in the draw order.

### File Structure

```
/games/manifest.json          # ordered array of folder names — draw order + active-set
/games/<name>/
  config.json                  # display name/notes (optional metadata)
  layout.css                   # this game's region(s): position/style, scoped .game-<name>
  template.html                # small fragment with {{field}} placeholders
  data.csv                     # columns: position,<field1>,<field2>,...
  images/                       # this game's own art (frames, symbols, etc.)
/print.js                       # discovers active games via manifest, renders sheet
/print.html                     # print sheet: mm-sized CSS Grid + crop marks
```

### manifest.json

Ordered array of folder names; array position = draw order (later entries draw on
top of earlier ones).

```json
["base", "skat", "euchre"]
```

`print.js` skips any manifest entry whose folder does not exist, silently. This
means **deleting a game folder alone is enough to remove its effect from every
card** — the manifest only needs editing when adding a new game or deliberately
reordering existing ones.

Since rendering is zero-build/browser-only, JS cannot scan a directory listing on
its own. The manifest is therefore not just an ordering mechanism — it is the only
way `print.js` discovers which game folders exist at all.

### Per-game data.csv

CSV with an explicit ordinal column, not pure line-number positioning:

```csv
position,rank,suit,points
1,7,clubs,0
2,8,clubs,0
...
```

- `position` is a plain integer (1–32 range, not necessarily contiguous or sorted
  in the file). A game that only touches a subset of the deck simply omits rows for
  cards it doesn't affect — no blank placeholder rows, no fragile row-counting.
- Remaining columns are free-form field names, consumed by that game's
  `template.html` via `{{fieldName}}` placeholders.
- CSV is spreadsheet-editable (Excel/Numbers/Google Sheets), useful for bulk content
  entry across many cards.

### Card slot derivation

There is no separate fixed list of card ids. The full set of physical card
positions is derived as the **union of `position` values across every active
game's `data.csv`**, sorted numerically. If all game folders are removed, the deck
is empty. If a game is added whose data covers position 33, the deck grows to
accommodate it — the deck size is a consequence of the data, not a maintained
constant.

Convention (not enforced by any single file, must stay consistent by authoring
discipline): all games must use the same 1..32 ordinal numbering scheme for a
given physical card, so their layers align on the same slot.

### Rendering algorithm (print.js)

1. Fetch `/games/manifest.json`.
2. For each folder name in order, if the folder exists, load its `config.json`
   (optional), `layout.css`, `template.html`, and `data.csv`. Skip silently if
   missing.
3. Compute the sorted union of `position` values across all loaded CSVs — this is
   the deck's card list.
4. For each position, for each active game (in manifest order) that has a row for
   that position: render `template.html` with that row's fields substituted in,
   wrap it in a container scoped `.game-<name>`, and stack it into that card's DOM
   node (later games render later in DOM order / higher stacking context).
5. Inject each active game's `layout.css` once (e.g. via `<link>`/`<style>` tags)
   so region positioning/styling applies.
6. Lay out all resulting card nodes into `print.html`'s mm-sized CSS Grid sheet(s),
   with crop marks and print-safe `@page`/`@media print` rules, paginating as
   needed.

## Open Conventions / Risks

- **Positional numbering consistency** is a data-authoring convention across game
  folders, not something any file enforces. Worth stating clearly in project
  README to avoid silent misalignment between games.
- **CSS region collisions**: since each game owns arbitrary regions via its own
  `layout.css`, two games could visually overlap if authored carelessly. This is
  treated as an authoring concern, not something the system prevents structurally
  (matches the "draw in sequence, later on top" model the author explicitly wants).
