# packed-cards-diy

<img src="docs/images/print-preview.png" alt="Print sheet preview" width="25%">

A single 32-card physical deck (poker/MTG sleeve size, 63×88mm) reused across several
existing card games, printed at home and slid into sleeves as proxies (no card backs —
sleeve them opaque, or back them with any other common card).

## Included games

Three games get their own layer, drawn on the same 32 physical cards at once:

- **Love Letter (Premium Edition)** — 2–8 players. All 32 cards, reskinned with meme images
  instead of official art, plus each card's real role name/value/effect text.
- **Hanamikoji** — 2 players. 7 Geisha + 21 Item cards, a small badge on each card it uses.
- **Tides of Time** — 2 players. Reskinned with MTG-style mana symbols (5 colors + a colorless
  generic "gain N" symbol), a narrow rotated-text column on the right edge of each card it uses.

The same deck also plays two games that need no extra layer at all — they just reuse whichever
physical cards are already in the box:

- **Win, Lose, or Banana** — 3 players (hard requirement). Any 3 different cards from this deck
  work; we recommend Guard, Priest, and King.
- **Skull (Skull and Roses)** — up to 8 players. Guard cards are the skulls; every other card in
  the deck is a rose.

A shared background frame sits behind Love Letter/Hanamikoji/Tides of Time. Exact card counts,
role/suit assignments, and effect text live in each game's `data.csv` — that's the source of
truth, not this file.

Each card is built from color-coded zones, one per game layer:

<img src="docs/images/card-zones-schematic.svg" alt="Card zone schematic" width="35%">

## Quick start — just want to print the deck

Grab the pre-rendered PDF from the
[latest release](https://github.com/kkostenkov/packed-cards-diy/releases/latest) and print it —
cards come out at true 63×88mm with cut-line outlines, ready to cut and sleeve. No setup needed.

## How it works

Each game is a self-contained folder under `games/<name>/` that draws its own visual layer on
top of the deck — its own data, its own template, its own CSS, its own art. `games/manifest.json`
lists which folders are active and in what order (later = drawn on top). Deleting a folder (or
just removing it from the manifest) removes that game from every card with no other edits
needed, since the renderer silently skips manifest entries whose folder doesn't exist.

There's no fixed list of "32 card ids" anywhere — the deck's actual card positions are just the
union of whatever `position` values show up across every active game's `data.csv`. A game only
needs rows for the positions it actually uses.

```
games/manifest.json       # ["base", "love-letter", "hanamikoji", "tides-of-time"] (order matters)
games/<name>/
  config.json              # display name (metadata only)
  layout.css               # this game's look, scoped under .game-<name>
  template.html            # HTML fragment with {{field}} placeholders
  data.csv                 # one row per card position, first column always position=<int>
  images/                  # this game's own art, if it needs any
lib/render-logic.js         # pure rendering logic (CSV parsing, layering, templating), unit-tested
print.html / print.css / print.js   # the browser-only print sheet
docs/game-content/          # raw reference notes for the three games' real content
```

## Conventions

- **Positional numbering must stay consistent across games.** `data.csv`'s `position` column
  says which physical card a row annotates. Two games must agree on the number for the same
  physical card, or their layers land on different cards — not enforced by any file, it's an
  authoring discipline.
- **Scope your CSS.** A game's `layout.css` should only use selectors under `.game-<name>`.
- **Image paths in `template.html` are relative to `print.html`, not the game folder** — always
  write `games/<name>/images/...`, never a bare `images/...`.
- **`{{field}}` is HTML-escaped; `{{{field}}}` is not.** Use the raw triple-brace form only for
  fields you've written yourself with trusted inline markup (e.g. embedding an `<img>` icon
  inside effect text) — never for arbitrary untrusted text.
- **A game can omit cards.** Only add rows for the positions it actually touches.

## Adding or removing a game

- **Add:** create `games/<name>/` (`config.json`, `layout.css`, `template.html`, `data.csv`,
  `images/` if needed), then add `"<name>"` to `games/manifest.json` wherever you want it drawn.
- **Remove:** delete `games/<name>/`. Nothing else needs to change.

## Advanced — building it yourself

If you've changed a game's data/art and want to render your own sheet instead of using the
release PDF:

```bash
./launch.sh
```

Starts a local server and opens `print.html` in your browser (Ctrl+C stops the server when
you're done). Use the browser's Print dialog (Cmd/Ctrl+P) to print or save as PDF.

(Manual alternative: `python3 -m http.server 8000` then open `http://localhost:8000/print.html`.
A plain `file://` open won't work — browsers block the `fetch()` calls this needs.)

## Development

```bash
npm test
```

Runs the unit tests for `lib/render-logic.js` (Node's built-in test runner, zero dependencies —
`package.json` exists only to enable this, not for the print workflow itself).

Full design rationale: `docs/superpowers/specs/2026-07-28-card-template-design.md`.
