const test = require('node:test');
const assert = require('node:assert');
const Jump = require('../assets/jump.js');
const Vine = require('../assets/vine.js');

const DT = 1 / 60;
const frames = s => Math.round(s / DT);

// jump at frame `jump`, keep holding, let go `letGo` seconds after grabbing (null = never)
function cross({ speed, jump, letGo, hold = true }) {
  const m = { y: Jump.FLOOR, vy: 0, released: false, held: false, swing: null, fly: null };
  const v = Vine.create(400);
  let grabbedAt = null;
  for (let f = 0; f < frames(5); f++) {
    if (f === jump) { m.vy = -Jump.VELOCITY; m.held = hold; m.released = !hold; }
    if (grabbedAt !== null && letGo !== null && f === grabbedAt + frames(letGo)) { m.held = false; m.released = true; }
    if (Vine.advance(m, [v], DT, speed).grabbed) grabbedAt = f;
    if (m.y > Jump.FLOOR + 60) return { crossed: false, grabbed: grabbedAt !== null };
    if (v.x + Vine.GAP < Jump.X && m.y === Jump.FLOOR) return { crossed: true, grabbed: grabbedAt !== null };
  }
  return { crossed: false, grabbed: grabbedAt !== null };
}
const JUMPS = Array.from({ length: 150 }, (_, i) => i);
const RELEASES = Array.from({ length: 70 }, (_, i) => i * DT);

for (const speed of [240, 335, 430]) {
  test(`speed ${speed}: jumping alone never clears a gorge`, () => {
    for (const jump of JUMPS) for (const hold of [true, false])
      if (!cross({ speed, jump, hold, letGo: 0 }).grabbed) assert.ok(!cross({ speed, jump, hold, letGo: null }).crossed);
  });

  test(`speed ${speed}: grabbing and letting go in time crosses, with room for error`, () => {
    const grabs = JUMPS.filter(jump => cross({ speed, jump, letGo: null }).grabbed);
    assert.ok(grabs.length >= 8, `only ${grabs.length} frames to take off from`);
    for (const jump of grabs) {
      const good = RELEASES.filter(letGo => cross({ speed, jump, letGo }).crossed);
      assert.ok(good.length >= 12, `jump ${jump}: only ${good.length} frames to let go`);
    }
  });

  test(`speed ${speed}: never letting go, or letting go at once, falls in`, () => {
    const jump = JUMPS.find(j => cross({ speed, jump: j, letGo: null }).grabbed);
    assert.ok(!cross({ speed, jump, letGo: null }).crossed);
    assert.ok(!cross({ speed, jump, letGo: DT }).crossed);
  });
}
