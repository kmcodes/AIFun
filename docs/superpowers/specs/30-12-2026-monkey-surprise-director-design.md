# Monkey Forest: surprise director, step 1

## Why
A fun project. Variety and surprise should bring players back for another run.

## Goals
- Hold to jump higher.
- Bananas to collect.
- A director that breaks up normal running with random events.

## Not in this step
Vine swing, canopy route, toadstool bounce, rolling hedgehog, perfect landing, chase,
day to night, daily forest. They come in steps 2 to 5.

## Would count as failure
- A second button.
- A gap that cannot be cleared.
- Losing the current feel of the jump.

## Approaches considered
| Approach | Trade-off | Result |
|---|---|---|
| Everything always on | Simplest, but the novelty wears off fast | Rejected |
| Surprise director | More setup, then each new surprise is cheap | **Chosen** |
| Unlock by score | Strong "one more try", same order every run | Only as rare late events, later |

## Design
**Jump.** Holding Space or the screen gives the same jump as today. Letting go early
cuts the rise, giving a short hop that still clears every obstacle.

**Bananas.** Arcs of five, some low (hop) and some high (hold). Each is worth 10 points,
and all five give 50 more. The results screen shows the number collected.

**Director.** Normal running, then an event, then normal running again. The first event
comes after about 12 seconds, later ones every 20 to 30 seconds. A short banner names
each event, and obstacles pause for a moment so it is never unfair.

**Events in this step** (two, so the director has something to choose between):
- **Banana shower:** no obstacles, many bananas, about 6 seconds.
- **Obstacle rush:** several obstacles close together, to be hopped in rhythm. Spacing
  follows the current speed so each one can be cleared.

## Later: other biomes
After steps 1 to 5: desert (kangaroo rat) and snowy tundra (polar bear or penguin).
Nothing is built for them now. The director and events should not assume a forest or
a monkey, so a biome can supply its own art and animal.

## Constraints
- One button, keyboard or touch.
- Works as the single bundled file on GitHub Pages.
- **B** still switches between old and new art.

## Left to the builder
Hop height, banana drawing and sound, banner style and exact timings, all tuned by playing.

## Step 2: vine gorge (30-12-2026)
- Third event. Gorges wider than the longest jump; jump and keep holding to grab the vine,
  let go on the upswing to fly across. Missing means a fall and game over.
- Real pendulum physics. Gorge width and swing size were tuned by tests so that there is
  room for error.
- Bananas: a proper banana shape with a glow, and six patterns, never the same twice running.
- `?event=vines`, `?event=shower` or `?event=rush` starts that event at once, for trying it out.
- Not built yet: the canopy route.
- Made forgiving after play-testing: bigger grab reach, any release on the upswing gets across
  (flight is boosted if it would fall short), and a jump just past the edge still counts.
