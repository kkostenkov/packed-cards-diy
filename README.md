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
  plus `images/` if the game needs its own art.
- `lib/render-logic.js` — pure rendering logic, unit-tested (`npm test`).
- `print.html` / `print.css` / `print.js` — the print sheet.

`games/base` (the shared card frame) is real and active for the full 32-card deck.
`games/love-letter`, `games/hanamikoji`, and `games/tides-of-time` are the real active game
layers (32, 28, and 18 of the 32 positions respectively — see each folder's `data.csv`).
`games/sample-game` is left on disk as a reference example but is not listed in
`games/manifest.json`, so it doesn't render — it was the original architecture demo before real
game content was authored.

## Conventions

- **Positional numbering must stay consistent across games.** Each game's `data.csv` uses a
  `position` column (plain integer, 1-based) to say which physical card it's annotating. Two
  games must use the same number for the same physical card, or their layers won't align — this
  isn't enforced by any file, it's an authoring discipline.
- **Scope your CSS.** A game's `layout.css` should only use selectors under `.game-<name>` so it
  doesn't affect other games' regions.
- **Games can omit cards.** A game's `data.csv` only needs rows for the positions it actually
  annotates — the deck's full card list is the union of positions across all active games.
- **Image paths in `template.html` are relative to `print.html`, not to the game folder** —
  always write them as `games/<name>/images/...`, never a bare `images/...`.

## Adding or removing a game

- **Add:** create `games/<name>/` with `config.json`, `layout.css`, `template.html`, `data.csv`,
  and `images/`, then add `"<name>"` to `games/manifest.json` in the position you want it drawn.
- **Remove:** delete `games/<name>/`. No other file needs to change — `print.js` silently skips
  manifest entries whose folder is missing.

## Previewing / printing

Browsers block `fetch()` of local files opened via `file://`, so serve the project directory
over a local static server first.

Easiest: run the launcher, which starts the server and opens your browser to `print.html`
(Ctrl+C stops the server):

```bash
./launch.sh
```

Or manually:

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
