# Surprise Director Step 1 Implementation Plan

> **For agentic workers:** use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Hold-to-jump-higher, bananas, and a director with two random events.

**Architecture:** Game rules go in three small DOM-free files that Node can test.
`index.html` keeps drawing, input and sound.

**Tech Stack:** plain JavaScript, canvas, `node --test`, `bundle.py`.

**Spec:** `docs/superpowers/specs/30-12-2026-monkey-surprise-director-design.md`

## Global Constraints
- One button, keyboard or touch. **B** still switches old and new art.
- Single bundled file on GitHub Pages.
- Holding gives today's jump (`JUMP=950`, `GRAVITY=2400`).
- Banana 10 points, all five of an arc 50 more.
- First event about 12 s, then every 20 to 30 s. No biomes.
- Commit and push only when the user asks.

## Review Focus
- A very quick tap still clears every obstacle at speeds 240 to 430.
- Rush spacing can be cleared by both a hop and a full jump.
- A banana arc over an obstacle can be collected without hitting it.
- Restart after a game over during an event starts calm, with no leftover bananas.
- Releasing the button in mid-fall or after landing changes nothing.

### Task 1: Jump rules (`monkey-forest/assets/jump.js`, `monkey-forest/test/rules.test.js`)
**Produces:** `Jump.{FLOOR,X,GRAVITY,VELOCITY,HOP_AFTER,HOP_VELOCITY}`, `Jump.step(m,dt)` and
`Jump.hits(y,obstacle)`, where `m = {y, vy, released}`.
- [x] Write tests: hold reaches today's height; tap is lower; tap clears each largest obstacle
      at 240 and 430; release while falling changes nothing
- [x] Run `node --test monkey-forest/test/*.test.js`, expect failure
- [x] Implement, expect pass

### Task 2: Bananas (`monkey-forest/assets/bananas.js`)
**Consumes:** `Jump`. **Produces:** `Bananas.arc(centreX, speed, high, group)` returning five
`{x, up, group}`, and `Bananas.collect(list, y) -> {list, points, taken}`.
- [x] Write tests: arc over each obstacle is collectable without a hit; five taken gives 100 points
- [x] Run, fail, implement, pass

### Task 3: Director (`monkey-forest/assets/director.js`)
**Produces:** `createDirector(random)` with `update(dt)`, `phase` (`calm`, `warn`, `event`),
`event` (`shower`, `rush` or `null`), `banner`, `obstacles` (boolean); `Director.RUSH_GAP` in seconds.
- [x] Write tests: first event starts between 11 and 13 s; later gaps 20 to 30 s; no obstacles
      during warn and shower; same event never three times running; rush pair is clearable
- [x] Run, fail, implement, pass

### Task 4: Wire into the game (`index.html`, `bundle.py`)
- [x] Release on `keyup`, `pointerup`, `pointercancel`
- [x] Spawn, draw, collect bananas; blip sound; banner; bananas on results; reset both
- [x] Add the three files to `bundle.py`, build, run tests
- [x] Headless Chrome: screenshots of shower, rush banner and results; no console errors
