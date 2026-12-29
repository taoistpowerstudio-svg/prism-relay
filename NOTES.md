# Design revisions and playtest notes

[简体中文](NOTES.zh-CN.md) · PRISM RELAY · RC3.3 · 2026-12-29

## What each solution repairs

RC1 introduced reversible moves and shared mirrors. RC2 added the six instruments and the lights that stay on as you advance. RC3 keeps the first two lessons and redesigns Levels 3–6. The rules, shortest move counts and instrument sequence stay the same.

| Level | Puzzle | Restored instrument | Orientations / winning / minimum moves |
| --- | --- | --- | --- |
| 1 · First Light | One reflection | [Finder Scope](evidence/screens/01-lit.png) extends and focuses on a star. | 2 / 1 / 1 |
| 2 · Return | Successive turns | [Mirror Mount](evidence/screens/02-mount.png) tilts to redirect a ray. | 8 / 1 / 2 |
| 3 · Detour | Choose a branch before the wall | [Observatory Dome](evidence/screens/03-dome.png) opens and the tube rises. | 128 / 8 / 3 |
| 4 · Twin Stars | Spot a misleading first light | [Binary Clock](evidence/screens/04-binary.png) brings the two stars into alignment. | 256 / 8 / 4 |
| 5 · Confluence | Change sources and share a mirror | [Armillary Sphere](evidence/screens/05-shared.png) rotates interlocking rings around a globe. | 512 / 1 / 5 |
| 6 · Polar Night | Change sources at two receivers and share three mirrors | [Great Refractor](evidence/screens/06-complete.png) aims skyward. The observatory lights up and stars trace a bird in flight. | 4,096 / 1 / 6 |

The counts refer to final mirror orientations. Multiple move orders can reach the same position. Levels 3 and 4 each have eight winning positions. Every level has a single nearest win.

## How the decisions changed

The [RC2 baseline](evidence/baseline/rc2-difficulty.log) used the previous boards and `node qa/difficulty.cjs --observe`. The [RC3 run](evidence/difficulty.log) used the same search with the new layouts and design assertions enabled. The script compares traced paths with an independent calculation and explores every legal single turn.

- **Follow the beam.** Choose any beam that misses a receiver. Trace it backward and turn the first mirror you have never turned. Repeat, trying all choices of beam. This solved Levels 1–4 in RC2. In RC3 it still solves both lessons, then reaches 8, 8, 12 and 2 positions on Levels 3–6 respectively, with no win. On Levels 3–6 light can reach every mirror and every wall.
- **Look again at a promising route.** On [Level 3](evidence/screens/03-branch.png) the opening beam passes next to the receiver, but the player must change the early fork. On [Level 4](evidence/screens/04-trap.png) one turn lights the left receiver. Holding that particular light blocks the win. The shortest route avoids the trap.
- **Reassign the light.** In RC2 both final boards could be solved without reducing the lit count. In RC3 that count must drop at least once, even with extra turns. On [Level 5](evidence/screens/05-start.png) the upper receiver changes from the source at (6,4) to (6,6). On [Level 6](evidence/screens/06-start.png) receivers 0 and 2 begin on sources 2 and 1 respectively. They finish on sources 0 and 2. The [acceptance checks](ACCEPTANCE.md) give the exact reachability counts.

These checks identify shortcuts and necessary decisions. How difficult the boards feel to players remains unmeasured.

## Adapting the layouts

To adapt a level, work in a separate copy. Edit both copies of `levels.js` identically, preserve one object per cell and stable mirror indices, and stay within the reference search limit of 12 mirrors. Revise the task, routes, expected states, strategy checks, sharing and distance assertions, browser checks, captions and manual instructions together. Rebuild the manifest for the new files.

## Changes prompted by testing

- RC3.3 checks both dimensions of the offscreen layers. At first load, a 300-pixel board used to keep a 150-pixel layer height, stretching the beam away from the mirror. In Level 2, clicking (3,1) and pressing Enter with the pointer still now turns the same mirror twice. Both browsers exercise these cases.
- RC3.2 makes shortest-route hints opt-in. The switch is in the question-mark menu. Turning it off hides the button and clears any active suggestion without changing the puzzle.
- RC3.1 corrected a floating telescope on the [main dome](evidence/roof/observatory.png). The foreground shutter covers the lower barrel and a fork supports the pivot. The [light](evidence/roof/lit.png) starts at the objective. In the Level 3 instrument the front wall now hides the shaft as it rises. The browser check samples the central window throughout the lift and fails if it goes dark after lighting.

- The RC1 starter marked hints optional, but two required test files called the function. Substituting the stub caused seven unrelated failures. RC2 separates [hint checks](evidence/hints.log), preserves all required geometry and gate assertions, and tests every legal single turn. [Deliberate defects](evidence/mutations.log) verify both sides of the distinction.
- In a new Level 5 test position, one beam hid the other along a common corridor. [Opposing beams](evidence/screens/05-opposing.png) now appear side by side only where they coincide. Both still pass through the same cell centers in the rules.
- Two paths could look joined at a crossing. The upper beam now continues straight across a narrow break in the lower beam. Each side of a shared mirror picks up its incident color independently. Brass clamps, coated glass, lit edges, charging arcs and a star in the receiver distinguish interaction from completion. The gate follows current light, even during animation.
- On small displays, a long level heading wrapped and the instrument could touch the progress rail. Compact layouts use shorter level numbers and allow more vertical space. Tall phones get a miniature observatory above the board. Small landscape displays move controls and the instrument beside the board. English is the default presentation choice. Switching to Chinese preserves progress.
- The dome tube originally appeared before the shutters cleared it. Its lift now starts later. The [sample sheet](evidence/motion/instruments.png) runs left to right for each level, rows 1–6. A direct check compared 256-pixel samples of the instrument and landscape with normal and reduced motion. Interrupting, undoing or resetting restored the appropriate earlier scene. Replay extinguished the lights and removed the constellation.

## Timing and limits

RC2 and RC3.3 use the same `qa/frames.cjs` workload at 1440 × 900. It records animation callback intervals over roughly 300 ms after each of six first-level turns and six undos. The renderer caches the landscape, grid and sockets, reuses settled instrument frames, and limits how far a late frame can advance the mirror. The rule state changes immediately.

| Browser | RC2 first turn peak | RC3.3 first turn peak | RC3.3 peak over the other 11 actions |
| --- | ---: | ---: | ---: |
| Chrome | [62.4 ms](evidence/baseline/chrome-frames.log) | [143.7 ms](evidence/chrome-frames.log) | 18.8 ms |
| Edge | [74.9 ms](evidence/baseline/edge-frames.log) | [87.6 ms](evidence/edge-frames.log) | 12.6 ms |

The first turn can hitch. The timing runs above are separate from the screenshot runs, which add capture overhead. The [early frames](evidence/screens/01-motion.png) cover part of the swing. Check the [settled result](evidence/screens/01-lit.png) separately. Headless callback timing varies with startup and capture, and does not measure physical display rate or phone latency. The game is silent.

## AI-assisted workflow

Generative AI assisted the puzzle design, text, programming, drawing instructions, translation and test development. A separate geometric algorithm checks the reference trace. Reverse search checks minimum distances. Browser inputs, screenshots, frame inspection and deliberate test mutations informed revisions. Feedback comes from local Agent playtests. No human usability study or physical phone test was conducted. All graphics are generated from original Canvas geometry. No third-party assets, external fonts, audio or prior game sources are bundled.
