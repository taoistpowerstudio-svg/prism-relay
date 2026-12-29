# Prism Relay · Agent playtest and scorecard

[简体中文](PLAYTEST.zh-CN.md) · [Task and API](TASK.md)

**Goal.** Complete six levels in sequence by lighting all receivers on each board at once. Record the observed results and fill in the scorecard after testing.

## Start

1. Extract the entire package, disconnect from the network and open `reference/index.html` directly in Chrome or Edge. Expect Level 1. In a separate tab open `starter/index.html` to check the blank board and six static layouts. Play in the first tab. Both pages start in English. Use **中文** at the top right to switch languages.
2. Use the on-screen controls. Click or tap the center of a mirror once. It should flip between `/` and `\` and add one move. Coordinates are **(row,column)** from **(0,0)** at the top left. Count rows downward and columns to the right. The game board has no printed coordinates. For example, (2,2) is the third cell of the third row.
3. After each move, check the beams, move count, lit receivers and whether you can advance. Try to advance with a receiver dark. You should stay on the level. After a win, check **Undo**, **Reset** and the counterexamples below before selecting **Next**. Level 6 should announce completion of all six levels. **Replay** should restore the starting position of Level 1.
4. Repeat with touch input on a narrow screen. Resize the window during play. Each mirror and button should respond where drawn, and a single tap should count once. Record the browser version, viewport size, input method and whether touch was emulated.

To assess a different implementation, follow R07 in [the task](TASK.md) to load the candidate. Hints, language switching and the observatory sequence are reference checks outside the score.

## Level 1 quick check

The beam travels right from (2,0), turns down at (2,2) and exits at the bottom. Expect 0 moves, 0/1 lit and **Next** locked. Click (2,2) once. The beam turns up, stops at (0,2) and lights the receiver. Expect 1 move, 1/1 lit and **Next** available. Select **Undo**. The beam turns down again, the receiver goes dark and the display returns to 0 moves and 0/1 with **Next** locked. Click the middle mirror once more to continue.

## Six replays

Start each row from the initial position. Click each listed mirror once in order. The first count is the number lit at the start, followed by the count after each click. Only the last click in each row should solve the level. These routes correspond to `tests/routes.json`. Other valid solutions must also work.

| Level | Grid | Mirror clicks in order | Receivers lit | What to watch |
| --- | --- | --- | --- | --- |
| 01 | 5×5 | (2,2) | 0→1 | The beam switches from exiting at the bottom to lighting (0,2) above. |
| 02 | 5×5 | (3,1) → (1,1) | 0→0→1 | The beam exits on the left, then turns down at (1,3) to light (4,3). |
| 03 | 6×6 | (2,1) → (1,1) → (1,4) | 0→0→0→1 | The beam initially hits the wall at (5,4). It exits to the left, then at the top, then reaches (4,4) from above and lights (4,5). |
| 04 | 7×7 | (2,2) → (4,5) → (2,3) → (4,6) | 0→0→0→1→2 | The left beam hits (1,3), then the right beam hits (5,6). The final two clicks light (4,0) and (2,6) in that order. |
| 05 | 7×7 | (5,3) → (1,3) → (3,1) → (1,4) → (5,1) | 1→0→0→1→1→2 | Each beam stops at the other source. One then hits (0,4) and the other exits at the top. A different beam relights (3,0). The remaining beam hits (6,3), then lights (5,0). |
| 06 | 8×8 | (4,1) → (5,4) → (1,5) → (5,5) → (3,6) → (4,2) | 2→1→1→1→1→2→3 | First (6,7) goes dark. The left and bottom beams then hit walls at (5,6) and (7,5). On move 3, (0,5) stays lit as its source changes. On move 4 the other beams hit each other's sources. The final two clicks light (3,7) and relight (6,7). |

## Counterexamples and recovery

- **Invalid and repeated clicks.** On a fresh Level 1, click the source (2,0), the empty cell (0,0) and the receiver (0,2). Expect 0 moves and 0/1 lit. Click (2,2) twice, staying on the board after the first win. The second click must return the beam to the bottom edge at 2 moves, 0/1 lit and **Next** locked. Undo once for a win at 1 move. Undo again to return to the start. No further undo should be possible.
- **Dead end on Level 3.** From the start, click (4,4), right beside the receiver. The beam approaches from the left, turns up and exits on the right via (1,4). The receiver stays dark. Reset before trying the replay.
- **Two traps on Level 4.** From the start, click (4,3). The source at (6,5) lights (4,0), which must go dark at some point to solve from here. Click (4,5) to extinguish it, then (4,6) to light only (2,6). Both receivers have now been lit at different times. Click (2,2), then (2,3). Both beams now hit (2,6). In both cases expect 1/2 and **Next** locked. Click (4,3) again. The source at (6,2) takes over (4,0), bringing the count to 2/2.
- **Changing sources.** Compare the initial and solved boards. On Level 5, (3,0) starts lit by (6,4) and ends lit by (6,6). On Level 6, the source lighting (0,5) changes from (0,1) to (4,0), and the one lighting (6,7) changes from (7,4) to (0,1). Every solution to Level 6 requires a drop in the lit count at some point. In this replay, track the change at (0,5) on move 3 even though the count holds at 1/3.
- **Shared mirrors.** From a solved board, turn just the indicated mirror. Two beams must change and the win must be revoked. Check that **Next** or **Replay** is unavailable. Undo after each row to restore the win and the previous move count before testing the next row.

| Level | Click after solving | Sources affected | Receivers still lit |
| --- | --- | --- | --- |
| 05 | (3,1) | (6,6), (6,4) | None, 0/2 |
| 06 | (1,5) | (4,0), (7,4) | (6,7), 1/3 |
| 06 | (3,6) | (7,4), (0,1) | (0,5), 1/3 |
| 06 | (5,4) | (4,0), (7,4) | (6,7), 1/3 |

- **Reset and progression.** Try **Reset** both midway and after a win. Stay on the same level with the original mirrors and paths, 0 moves, no earlier history and no permission to advance. Levels 1–4 reset with all receivers dark. Level 5 resets to 1/2 at (3,0). Level 6 resets to 2/3 at (0,5) and (6,7). Solve again and advance. Undo cannot take you back to the previous level.
- **Rules.** Run `node --test` from the package root with Node.js 22 LTS. Keep the full output and exit code. Check `tests/optics.test.cjs` for two hits counting once, a repeated cell and heading stopping only that beam, and a return to the same source in a different direction. Check `tests/exhaustive.test.cjs` for every mirror configuration, shared mirrors and shortest solutions. Expect zero failures and exit code 0.

## Additional reference checks (unscored)

- **Hints.** At launch, confirm the Hint button is absent and `H` has no effect. Open **? → Hints** and switch it on. Close the guide and select **Hint** at the start of Level 1. It should identify the middle mirror without turning it, adding a move or enabling **Next**. Turn hints off while a marker is visible. Check that the marker disappears, `H` does nothing and the board and history stay intact. Run `node --test qa/hints.cjs` separately. Expect `-1` for solved or unsolvable boards. In every other position, following the hint should reduce the fewest remaining moves by one.
- **Test isolation.** Run `node qa/mutations.cjs` only in the original reference package. Expect exit code 0 from this script. With the starter hint stub, all required tests pass while the hint tests fail on the stub. Two separate rule changes must trigger assertions for incorrect reflection and premature completion respectively. Those child-process failures are expected.
- **Language.** Select 06 in the starter. In the game, light one receiver on Level 4. Switch languages and back on each page. Check that the selected layout, level, mirror orientations, beams, move count, lit count and progression remain unchanged. Undo should still work in the game.
- **Observatory.** Watch the instrument restored by each win. Undo the winning move and check that the latest restoration is reversed. Redo the move and advance. Previously restored instruments should remain active. Inspect the observatory and constellation lines at the end, then undo or reset and check again. Replay should return to the opening scene. Repeat with reduced motion enabled and check that the still frames convey the same result.

## Scorecard (100 points)

Award a subscore only if all its conditions hold. Mark missing evidence as pending and withhold those points. **Any unsolvable level, freeze or false win in a counterexample is an automatic failure.** If that happens, keep the score for diagnosis.

| Area | Points | How to award points | Earned |
| --- | ---: | --- | --- |
| Beam behavior and completion · R01, R02 | 40 | 8 each for all eight reflection cases, correct stops at receivers/walls/other sources/borders, loops and revisits, unique receivers and simultaneous completion, shared mirrors and restored completion after undo | /40 |
| Solvability · R04 | 30 | 5 per level for the fixed starting state, correct replay checkpoints, and progression or final completion and replay | /30 |
| Undo and reset · R03 | 15 | 5 each for repeated clicks and single-step undo, reset and cleared history, and history unaffected by invalid actions or previous levels | /15 |
| Reproduction and feedback · R05–R07 | 15 | 5 each for offline game and starter with mouse/touch after resizing, clear beams/receivers/moves/win feedback, and reproducible commands with raw logs, screenshots and playtest feedback | /15 |
| Total | 100 | Record automatic failures separately | /100 |

**Feedback record.** For each observation, give the environment, level and starting position, click sequence, expected result, actual result, screenshot or log location and whether it reproduces. Include the hardest change to see or the easiest spot to mistap and the result of a retry. If no issue appeared, specify what you actually covered.
