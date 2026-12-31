# Boing Forest handover

The game title is **Monkey Forest**. The updated [standalone game](../boing-forest.html) is published on [GitHub Pages](https://kmcodes.github.io/AIFun/boing-forest.html) from the `master` branch.

## Changes and reasons

| Area | What changed | Why |
| --- | --- | --- |
| Animation and physics | Skip zero-duration updates and simulate at 120 steps per second. Limit catch-up to 100 ms per frame. | The first frame divided by zero and left animation coordinates invalid. Fixed steps also keep jumps aligned with banana paths across refresh rates. |
| Scoring | Stop the update immediately after a fatal collision or fall. | A pickup on the same step could raise the displayed score after the game had saved the best score. |
| Storage | Handle failed reads and writes. Keep settings and records in memory when storage is unavailable. | A browser blocking storage could prevent startup. Unsaved changes last until the page reloads. |
| Controls | Track the key or pointer that began the jump. Remember a press for up to 100 ms while descending. | A second touch could release a vine. Players can now press just before landing without losing their next jump. |
| Pause | Pause on focus loss or a hidden tab. Wait for a tap or Space to resume. | Players have time to react when they return. Hold the resume input to stay on a vine. |
| Feedback | Show controls at startup, distinguish falls from collisions and display the full-group banana bonus for one second. | Players can discover controls, understand a loss and see how many extra points they earned. The bonus already existed. |
| Difficulty | At the 430 px/s speed cap, gradually introduce obstacle pairs. After 30 seconds at the cap, use triples. Leave 0.9 seconds between spawns within a sequence and a longer gap afterward. | Adds variety to longer runs while allowing time to recover between sequences. |

## Where to make changes

- [game.js](assets/game.js) handles state, timing, controls, scoring and obstacle scheduling. [render.js](assets/render.js) draws the scene, character and interface. Splitting these out of the HTML makes gameplay and visual changes easier to review separately.
- [bananas.js](assets/bananas.js) reports the bonus separately while including it in total points. Adding it again in the interface would double-count it.
- [index.html](index.html) defines script order. [bundle.py](bundle.py) follows that order and embeds scripts and artwork for offline play. Edit the sources and regenerate the root HTML file. Manual edits to the generated file will be overwritten.
- [NOTES.md](NOTES.md) contains the review checklist. The [README](../README.md) covers controls and rebuilding.

## Verification and remaining work

Run from the repository root with Python 3 and Node.js. Rebuild first because [game.test.js](test/game.test.js) exercises the generated HTML.

```sh
python3 monkey-forest/bundle.py
node --test monkey-forest/test/*.test.js
git diff --check
```

All three suites passed during implementation, including nine new regression tests. Chromium checks passed on both the source page and standalone build for jumping, pause and resume, bonus feedback, gorge falls and restarting.

**Remaining check:** Play on a physical touchscreen. Try tapping mute with a second finger while holding a vine, switching apps mid-jump and clearing late-game triples. Check whether the recovery gap feels fair before changing the timing. Append `?event=vines` to the game URL to practice vine controls. Use a normal run to assess late-game spacing.
