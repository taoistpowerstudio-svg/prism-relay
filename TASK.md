# Prism Relay

**Medium difficulty · Native Canvas 2D · Six levels**

Build an offline puzzle in which players rotate mirrors to route beams around walls and light every receiver at the same time. Make it easy to see which beams changed, how many receivers still need light and whether the player can advance.

Open `starter/index.html` in desktop Chrome or Edge. The starter shows a blank board and six static layouts. It opens in English. The **中文** button at the top right changes the language and keeps the selected layout. Develop in a copy of the starter, preserving the level data and the API below. In the finished game, start on Level 1 and replace the preview selector with sequential progression.

## R01 · Mirrors and beam tracing

The board has `N × N` cells with at most one object per cell. Coordinates are `[row, column]`, starting at `[0, 0]` in the top left. Rows increase downward and columns increase to the right. The four directions are `N` (up), `E` (right), `S` (down) and `W` (left).

A beam starts at the center of its source and advances one cell at a time. Each click on a mirror toggles that mirror alone between `/` and `\`. The incoming direction is the direction in which the beam is traveling.

| Incoming | After `/` | After `\` |
| --- | --- | --- |
| N ↑ | E → | W ← |
| E → | N ↑ | S ↓ |
| S ↓ | W ← | E → |
| W ← | S ↓ | N ↑ |

- Beams travel straight through empty cells. Beams can cross without interacting and never split. Beams that share a mirror each reflect according to its current orientation.
- A beam stops at a receiver, lighting it. It also stops at a wall or another source. It can pass through its own source on a return visit.
- A beam that exits the board stops at the border. For each beam, track the pairs of cell and outgoing direction it visits. Stop that beam on the first repeated pair. Revisiting a cell from a different direction is allowed.

**Level 1 check.** The source at (2,0) points right. The mirror at (2,2) initially reflects the beam downward, leaving the receiver at (0,2) dark. Click the mirror once. The beam turns upward and lights the receiver. Stay on the board and click the mirror again. The beam must turn down, the receiver must go dark and **Next** must lock at 2 moves.

## R02 · Simultaneous illumination and progression

Recompute all beams on entry and after every action. Count distinct receivers lit in the current position. Two hits on one receiver count once. A receiver that lost its light no longer counts.

Show the number lit and the total. Keep **Next** disabled as long as any receiver is dark. When all receivers are lit, signal success and let the player choose when to advance. On Level 6, show that all six levels are complete and offer **Replay** from the initial position of Level 1. Keep **Undo** and **Reset** available after a win.

## R03 · Undo and reset

Count every valid mirror turn as one move, including consecutive turns of the same mirror. Undo reverses just the latest move. Reset restores the initial position of the current level and clears its history. Advancing starts the next level with its own empty history. Ignore undo with no history, invalid mirror indices and clicks on cells without mirrors.

Refresh beams, receiver states and progression immediately after undo or reset. For example, undoing the winning move on Level 1 must extinguish the receiver and disable **Next** again. On reset, recompute the starting beams. Level 5 starts with 1/2 receivers lit and Level 6 with 2/3.

## R04 · Six fixed levels and shared mirrors

Use the six initial layouts in `levels.js` in the order below. A shared mirror reflects beams from different sources in the same position. Turning that mirror affects those beams together.

| Level | Grid | Sources / receivers | Mirrors / walls | Focus |
| --- | --- | --- | --- | --- |
| 01 | 5 × 5 | 1 / 1 | 1 / 0 | One reflection |
| 02 | 5 × 5 | 1 / 1 | 3 / 1 | A chain of reflections |
| 03 | 6 × 6 | 1 / 1 | 7 / 4 | Choose between routes around walls and check the angle of approach |
| 04 | 7 × 7 | 2 / 2 | 8 / 4 | Find two routes that work at the same time |
| 05 | 7 × 7 | 2 / 2 | 9 / 3 | Coordinate two beams at a shared mirror |
| 06 | 8 × 8 | 3 / 3 | 12 / 6 | Route three beams through several shared mirrors |

Provide at least one reproducible solution from each starting position. Accept any valid solution based on the current paths. The game need not store solutions or save progress between sessions.

## R05 · Offline play and input

Use local HTML, CSS, JavaScript and Canvas 2D. Opening `index.html` directly in desktop Chrome or Edge must be sufficient to play offline. No package installation, local server, sign-in or network connection is needed. Handle mouse clicks and touch taps on mirrors and controls exactly once per action. Keep hit testing aligned with the displayed board after resizing.

## R06 · Starter and API

`index.html` and `style.css` define the page. `preview.js` demonstrates layout selection and drawing. `engine.js` supplies the initial state and stubs for the remaining functions. Keep the rules independent of the UI and Canvas. Use the same rules code in the game and tests. The classic browser scripts expose `window.LEVELS` and `window.Optics`. In Node.js, load them with `require('./levels.js')` and `require('./engine.js')` respectively.

### Input

`LEVELS` is an array of level objects. Levels, sources, receivers and mirrors use zero-based indices. Level 1 in the UI is `LEVELS[0]`.

| Field | Contents |
| --- | --- |
| `size` | Integer side length from 5 to 8 cells |
| `sources` | Array of `[r, c, direction]`, where direction is `'N'`, `'E'`, `'S'` or `'W'` |
| `targets` | Array of receiver coordinates `[r, c]` |
| `walls` | Array of wall coordinates `[r, c]` |
| `mirrors` | Array of `[r, c, face]`, where the single character is written as `'/'` or `'\\'` in JavaScript |

### Operations and output

| Call | Return value |
| --- | --- |
| `Optics.start(level)` | Initial state `{ level, faces, history }`. The current orientations in `faces` follow mirror array order. The initially empty `history` records mirror indices in the order played. |
| `Optics.turn(state, index)` | State after rotating mirror `index` and recording one move |
| `Optics.undo(state)` | State after undoing one move |
| `Optics.reset(state)` | Initial state of the current level |
| `Optics.trace(state)` | `{ paths, lit, solved }` as defined below |
| `Optics.hint(state)` (optional) | Mirror index of any first move on a shortest solution, or `-1` if solved or unsolvable |

A valid mirror index is an integer from 0 through `state.faces.length - 1`. Return a new state for a change. Never modify the input state or the level data. An invalid action may return the input state unchanged. Tracing and hints are read-only operations.

- `paths` contains one `{ points, end }` per source, in source order. Start `points` at the source center `[r, c]` and append the center of each cell entered, including a blocking cell or a repeated cell that closes a loop. On exit, append the intersection with the border. The exiting coordinate becomes `-0.5` or `size - 0.5` and the other coordinate stays fixed.
- `end` is `'target'`, `'wall'`, `'edge'`, `'loop'` or `'source'` for a receiver, wall, border, loop or another source respectively.
- `lit` contains the distinct indices of receivers currently lit, sorted in ascending numeric order. The Boolean `solved` is `true` exactly when all receivers are lit simultaneously.

## R07 · Reproduction and scoring

**For evaluators.** When distributing the brief and starter, keep the scoring tests and reference solution in the evaluation workspace. Run the commands below in the full package or that workspace.

**Required tests.** Run `node --test` from the package root with Node.js 22 LTS. The tests load `reference/engine.js` and `reference/levels.js`. To assess a new implementation, use a clean directory containing the supplied `tests/` and a `reference/` folder containing only the candidate built from the starter. Keep `levels.js` unchanged. Also test the candidate's page and controls in a browser.

Include step-by-step replays for all six levels, edge cases and undo/reset checks. Supply the raw output, key screenshots and manual playtest instructions. The failure count and exit code must both be zero. The score is out of 100, with 40 points for beam behavior and completion, 30 for solvability, 15 for undo/reset and 15 for reproducibility and feedback. An unsolvable level, a freeze or a false win in any counterexample is an automatic failure.

**Optional hints.** The required suite never calls `hint`. Leaving the starter stub in place costs no points. Run `node --test qa/hints.cjs` separately to check the reference hints on unsolvable, solved and all remaining positions. The full reference package also provides `node qa/mutations.cjs` to demonstrate in temporary copies that the suites distinguish the starter hint stub from defects in reflection or completion. Both checks are outside the 100-point score.

## R08 · Rights and provenance

Use original code, levels and geometric Canvas artwork for this project, with system fonts. Document each file's origin, how it was made, the basis for its use and its SHA-256 digest. Identify AI-assisted work and include a license explicitly permitting AI model training, evaluation, adaptation and further processing. Exclude credentials and private information.
