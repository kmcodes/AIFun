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
      assert.ok(good.length >= 27, `jump ${jump}: only ${good.length} frames to let go`);
    }
  });

  test(`speed ${speed}: never letting go, or letting go at once, falls in`, () => {
    const jump = JUMPS.find(j => cross({ speed, jump: j, letGo: null }).grabbed);
    assert.ok(!cross({ speed, jump, letGo: null }).crossed);
    assert.ok(!cross({ speed, jump, letGo: DT }).crossed);
  });
}

const fresh = () => ({ y: Jump.FLOOR, vy: 0, released: false, held: false, swing: null, fly: null });

// tap a hop, then press again and hold a little later
function lateGrab(speed, ahead, delay) {
  const m = fresh(), v = Vine.create(Jump.X + ahead);
  m.vy = -Jump.VELOCITY; m.released = true;
  for (let f = 0; f < frames(1); f++) {
    if (f === frames(delay)) m.held = true;
    if (Vine.advance(m, [v], DT, speed).grabbed) return true;
  }
  return false;
}

test('the vine can be caught with a sloppy press', () => {
  for (const speed of [240, 335, 430]) {
    const ahead = Array.from({ length: 61 }, (_, i) => i * 5).filter(a => lateGrab(speed, a, 0.25));
    assert.ok(ahead.length * 5 / speed >= 0.55, `${speed}: ${(ahead.length * 5 / speed).toFixed(2)} s of take-offs`);
  }
});

test('a press just past the edge still jumps, but not once well over the gorge', () => {
  const m = fresh(), v = Vine.create(Jump.X - 20);
  Vine.advance(m, [v], DT, 240);
  assert.ok(m.y > Jump.FLOOR && Vine.canJump(m, [v]), 'just past the edge');
  assert.ok(!Vine.canJump(m, [Vine.create(Jump.X - 60)]), 'too far out');
  assert.ok(Vine.canJump(fresh(), []), 'on the ground');
  assert.ok(!Vine.canJump({ ...fresh(), y: 300 }, []), 'in the air');
});
