# PRISM RELAY

[简体中文](README.zh-CN.md) · RC3.3 · 2026-12-29 · B2 · #07318 · Medium · Native Canvas 2D · Six levels

**Extract the package, then double-click [reference/index.html](reference/index.html) to play in Chrome or Edge.** The game runs offline. No sign-in, server, build step or dependency setup is needed. The first two levels teach the controls. The next four use new layouts in RC3. For a first playthrough, skip the solution guides and test logs below.

![Level 1 at the observatory with the source, central mirror and receiver](evidence/screens/01-start.png)

## How to play

Click or tap a mirror cell to rotate it 90°. Any beam can light any receiver. When every ring shows a star **at the same time**, choose **Next**. The counters show receivers lit and moves on this level.

Each win restores one instrument. Focus the Finder Scope, align the Mirror Mount and open the Observatory Dome. Then line up the two stars on the Binary Clock, set the Armillary Sphere in motion and complete the star chart with the Great Refractor. Restorations carry forward. Undo a winning move to see the current instrument return to its previous state.

- **Undo** (`Z`) reverses one move. **Reset** (`R`) restores the current level. Both work after a win.
- **Hints start off.** Open **? → Hints** to enable the Hint button and `H` shortcut. Each request marks one move on a shortest route without taking it. Switching off clears the marker. The setting lasts through level changes and Replay until you reload the page.
- Press `Tab` to focus the board. Use the arrow keys to cycle through mirrors and `Space` or `Enter` to turn one. Click a mirror, leave the pointer there and press Enter to turn that same mirror again. Select the question mark for the legend and press `Esc` to close it. Full screen is available where supported.
- The game opens in English. Select **中文** or **EN** at the top right to switch languages without losing progress. Enable reduced motion in your system settings for still views of each result.
- Level 6 shows the total move count when solved. **Replay** starts a fresh game in the current language. Reloading the page starts again at Level 1 in English.

## Package guide

| Purpose | Files |
| --- | --- |
| Give someone the challenge | Share [TASK.md](TASK.md) and the complete [starter/](starter/) folder. [starter/index.html](starter/index.html) previews a blank board and six layouts without solutions. Use **中文** or **English** to switch languages in the preview. Keep the reference, tests and playtest guide separate. |
| Review the game | [reference/](reference/) runs independently. See [rules and hints](reference/engine.js), [boards](reference/levels.js), [controls](reference/game.js), [text](reference/languages.js), [optics](reference/optics-art.js), [instruments](reference/observatory.js) and [landscape](reference/landscape.js). |
| Playtest and score | [PLAYTEST.md](PLAYTEST.md) includes solutions, coordinates, expected receiver counts, counterexamples and the 100-point scorecard. |
| Review the evidence | [ACCEPTANCE.md](ACCEPTANCE.md) maps R01–R08 to [commands and exit codes](evidence/commands.log), [raw logs and screenshots](evidence/) and [revision and playtest notes](NOTES.md). |
| Check permissions and integrity | [LICENSE.txt](LICENSE.txt) states who may use the materials and how. [SOURCES.csv](SOURCES.csv) records provenance and SHA-256 digests by file. |

## Reproduce the checks

Run these commands from the extracted package root. The checks use only built-in Node.js modules. No npm installation is needed. The recorded environment is Windows x64, Node.js **22.24.0 LTS**, Chrome **159.0.8154.113** and Edge **159.0.4402.78**.

### Required rule tests

```sh
node -v
node --test
```

Expect 21 passes, no failures, cancellations or skips, and exit code 0. [Replay and edge cases](tests/optics.test.cjs) cover each move, counterexamples and 1,000 deterministic undo checks. [Exhaustive tests](tests/exhaustive.test.cjs) use an [independent geometric check](tests/oracle.cjs) across 5,002 orientations and verify 56,730 legal turns. Minimum moves rise from 1 to 6.

For a replay failure, follow [routes.json](tests/routes.json) from the initial state to the reported step. Numbers are zero-based mirror indices. For a failed orientation, turn every mirror whose bit is set in the reported `mask`, counting from bit 0. To test a different entry, follow R07 in [TASK.md](TASK.md) in a clean directory.

### Reference and package checks

```sh
node --test qa/hints.cjs
node qa/mutations.cjs
node qa/difficulty.cjs
node qa/verify.cjs
```

- **Hints are optional and unscored.** The required suite never calls `hint`. The seven separate tests check the next move on a shortest route, solved boards and an unsolvable board.
- The mutation check runs the suites on temporary copies. The starter hint stub must pass all required tests and fail the hint suite. Broken reflection and premature completion must each fail the corresponding required assertion. The script exits 0 when it detects these expected failures.
- The [difficulty check](qa/difficulty.cjs) examines every layout and all legal turns. It checks the puzzle design separately from scoring. See the [results](evidence/difficulty.log) after playing.
- Run the integrity check on an unchanged package. It checks the inventory, digests, license terms, identical level data, local resource references and common sensitive-data patterns. The manifest excludes itself and Git metadata. Preserve UTF-8 and line endings. Write any new logs or screenshots outside the package.

### Optional browser checks

```sh
node qa/browser.cjs chrome
node qa/browser.cjs edge
node qa/frames.cjs chrome
node qa/frames.cjs edge
```

Use Windows with the corresponding browser installed and permission to start local processes. For a custom location, set `BROWSER_EXE` to that browser's executable. The scripts launch isolated headless profiles, disable networking for the test page and send browser inputs over a process pipe. They remove temporary profiles afterward.

`browser.cjs` opens the starter in isolation and plays separate copies of the game with mouse, keyboard and emulated touch. Expect `PASS` and exit code 0. To save a fresh set of screenshots, supply a new directory outside the package, for example `node qa/browser.cjs chrome ../prism-shots`.

`frames.cjs` performs six Level 1 turns and six undos at 1440 × 900. It samples animation callback intervals for about 300 ms after each action. Timing and pixels can vary by machine. Emulated touch and callback timing do not establish physical phone performance.

**Replaying the logs.** The capture commands in `evidence/commands.log` name the original screenshot folders. Run the commands above without those final folder arguments on an extracted copy. Existing captures are preserved. The Edge driver handles compatibility at launch without changing browser settings.

### Optional restoration check

Run `node qa/restoration.cjs chrome` or `node qa/restoration.cjs edge`. The script interrupts each repair with Undo, compares sampled canvas images before and after the repair, tests reduced motion and checks that restored lights carry into the next level. To record a new [motion sheet](evidence/motion/instruments.png), give a fresh output directory as the final argument.
