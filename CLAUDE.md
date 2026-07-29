# packed-cards-diy

## Concept

Print-and-play template system for a physical card deck (poker/MTG sleeve size,
63×88mm) that gets reused across multiple existing card games (not invented by this
project — e.g. Love Letter, Tides of Time, Hanamikoji). Cards are proxies only: no
back design, meant to be sleeved opaque or backed by another common card.

The core idea: a single physical card can mean different things in different games.
Rather than one flat dataset, each game owns its own folder defining its own visual
layer and data. Layers stack on top of each other in a configurable order to produce
each card's final face. Deleting a game's folder removes its layer from every card
with zero other edits; adding a folder adds one.

## Architecture

- **Pure rendering logic** (`lib/render-logic.js`) — CSV parsing, card-position
  derivation, template substitution, manifest resolution, layer composition. No DOM,
  no fetch. Unit-tested with Node's built-in test runner (`npm test`), zero npm
  dependencies.
- **Per-game folders** (`games/<name>/`) — each game is fully self-contained:
  `config.json` (metadata), `layout.css` (region positioning, scoped `.game-<name>`),
  `template.html` (`{{field}}` placeholder fragment), `data.csv` (one row per card
  position it annotates, with a column named `position`; column order doesn't
  matter), `images/` (its own art).
- **Manifest** (`games/manifest.json`) — ordered array of active game folder names;
  array order = draw order (later entries render on top). Also the only way the
  browser-only renderer discovers which folders exist, since it can't scan a
  directory itself. Missing folders are skipped silently, so deleting a folder alone
  removes its effect.
- **Card slot derivation** — there's no fixed list of card ids anywhere. The deck's
  full set of card positions is the union of `position` values across every active
  game's `data.csv`, computed at render time.
- **Print orchestrator** (`print.js` + `print.html` + `print.css`) — browser-only, no
  build step. Fetches the manifest and each active game's files, composes every
  card's DOM via `lib/render-logic.js`, and lays cards into an mm-precise CSS Grid
  sheet (63×88mm cards, cut-line outlines) for browser Print → Save as PDF.

Full design rationale: `docs/superpowers/specs/2026-07-28-card-template-design.md`.
Implementation plan: `docs/superpowers/plans/2026-07-28-card-template-system.md`.

## Key conventions

- All games must use the same 1-based integer `position` numbering for the same
  physical card — not enforced by any file, an authoring discipline.
- Game CSS must stay scoped under `.game-<name>` to avoid bleeding into other games'
  regions.
- Previewing requires a local static server (`python3 -m http.server`) — `fetch()`
  of local files is blocked when `print.html` is opened via `file://`.
