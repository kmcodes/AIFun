# Boing Forest review checklist

The game appears as **Monkey Forest** on screen. The standalone build is [boing-forest.html](../boing-forest.html).

## Correctness

- [x] Skip zero-duration updates so the first frame keeps the monkey and leaves visible.
- [x] End the update immediately on a collision or fall. A banana touched on the fatal step cannot change the final score after the best score is saved.
- [x] Keep playing if browser storage is unavailable. Settings and records then last only for the session.
- [x] Track the pointer or Space key that started the jump. Other touches, including the sound button, cannot release a vine.
- [x] Run physics at 120 steps per second to match banana trajectories. Limit catch-up to 100 ms per frame after stalls.

## Gameplay

- [x] Pause when the tab is hidden or the window loses focus. Tap or press Space to resume. Keep holding to stay on a vine.
- [x] Remember jump presses during the last 100 ms before landing. A quick tap still gives a short hop.
- [x] Show “Into the gorge!” for a fall and “Bonk!” for an obstacle.
- [x] Show the extra points for a complete banana group for one second. The displayed bonus excludes the normal 10 points per banana.
- [x] After reaching 430 pixels per second, gradually add obstacle pairs, then triples after another 30 seconds. Space them 0.9 seconds apart and leave a longer gap afterward. Playtest these intervals on touchscreens before tuning further.
- [x] Show Space, B and M on the start screen.

## Maintenance and testing

- [x] Move controls, game state and timing into [game.js](assets/game.js), and drawing and animation into [render.js](assets/render.js). Keep script order in [index.html](index.html).
- [x] Add [regression tests](test/game.test.js) for the bundled game. Rebuild before testing from the repository root.

```sh
python3 monkey-forest/bundle.py
node --test monkey-forest/test/*.test.js
```

For a manual check, open the standalone file offline. Try a short tap and a long jump, switch tabs mid-jump, resume, and restart after a collision. Append `?event=vines`, `?event=shower` or `?event=rush` to practice a specific event.
