const test = require('node:test');
const assert = require('node:assert');
const Jump = require('../assets/jump.js');
const Bananas = require('../assets/bananas.js');
const Director = require('../assets/director.js');

const DT = 1 / 60;
const BIGGEST = { stump: [36, 46], log: [80, 30], toadstools: [58, 46], rock: [60, 36], hedgehog: [50, 30] };
const SPEEDS = [240, 335, 430];

// presses: [{ at, hold }] in seconds. Returns { hit, apex, bananas, points }
function run({ speed, obstacles = [], bananas = [], presses, seconds = 3 }) {
  const m = { y: Jump.FLOOR, vy: 0, released: false };
  let apex = 0, hit = false, taken = 0, points = 0;
  for (let f = 0; f * DT < seconds; f++) {
    for (const p of presses) {
      if (f === Math.round(p.at / DT) && m.y >= Jump.FLOOR) { m.vy = -Jump.VELOCITY; m.released = false; }
      if (f === Math.round((p.at + p.hold) / DT)) m.released = true;
    }
    Jump.step(m, DT);
    apex = Math.max(apex, Jump.FLOOR - m.y);
    for (const o of obstacles) { o.x -= speed * DT; if (Jump.hits(m.y, o)) hit = true; }
    for (const b of bananas) b.x -= speed * DT;
    const got = Bananas.collect(bananas, m.y);
    bananas = got.list; taken += got.taken; points += got.points;
  }
  return { hit, apex, taken, points };
}
const obstacle = (kind, x) => ({ x, w: BIGGEST[kind][0], h: BIGGEST[kind][1] });
const TIMES = Array.from({ length: 80 }, (_, i) => i * DT);

test('holding gives the old jump height, tapping a lower hop', () => {
  const full = run({ speed: 240, presses: [{ at: 0, hold: 2 }] }).apex;
  const hop = run({ speed: 240, presses: [{ at: 0, hold: 0 }] }).apex;
  assert.ok(full > 175 && full < 190, `full ${full}`);
  assert.ok(hop > 100 && hop < 145, `hop ${hop}`);
});

test('a monkey that is not jumping stays on the ground, and an obstacle hits it', () => {
  const m = { y: Jump.FLOOR, vy: 0, released: false };
  for (let i = 0; i < 100; i++) Jump.step(m, DT);
  assert.strictEqual(m.y, Jump.FLOOR);
  assert.ok(run({ speed: 240, obstacles: [obstacle('log', 500)], presses: [] }).hit);
});

test('releasing while falling changes nothing', () => {
  const held = run({ speed: 240, presses: [{ at: 0, hold: 9 }] });
  const late = run({ speed: 240, presses: [{ at: 0, hold: 0.6 }] });
  assert.strictEqual(late.apex, held.apex);
});

test('a tap and a hold can each clear every obstacle at every speed', () => {
  for (const kind in BIGGEST) for (const speed of SPEEDS) for (const hold of [0, 2]) {
    const ok = TIMES.filter(at => !run({ speed, obstacles: [obstacle(kind, 500)], presses: [{ at, hold }] }).hit);
    assert.ok(ok.length >= 4, `${kind} ${speed} hold ${hold}: only ${ok.length} good frames`);
  }
});

test('a banana arc over an obstacle can be fully collected without a hit', () => {
  for (const kind in BIGGEST) for (const speed of SPEEDS) for (const high of [false, true]) {
    const o = obstacle(kind, 500);
    const ok = TIMES.some(at => {
      const r = run({ speed, obstacles: [{ ...o }], bananas: Bananas.arc(o.x + o.w / 2, speed, high, {}),
        presses: [{ at, hold: high ? 2 : 0 }] });
      return !r.hit && r.taken === 5 && r.points === 100;
    });
    assert.ok(ok, `${kind} ${speed} high=${high}`);
  }
});

test('obstacles in a rush can be cleared one after another, hopping or holding', () => {
  for (const speed of SPEEDS) for (const hold of [0, 2]) for (const kind of ['log', 'toadstools']) {
    const pair = () => [obstacle(kind, 500), obstacle(kind, 500 + speed * Director.RUSH_GAP)];
    const ok = TIMES.some(at => !run({ speed, obstacles: pair(),
      presses: [{ at, hold }, { at: at + Director.RUSH_GAP, hold }] }).hit);
    assert.ok(ok, `${kind} ${speed} hold ${hold}`);
  }
});

function timeline(random, seconds) {
  const d = Director.createDirector(random), events = [];
  let before = d.phase;
  for (let t = 0; t < seconds; t += DT) {
    d.update(DT);
    if (d.phase !== before) {
      if (d.phase === 'event') events.push({ start: t, key: d.event });
      if (d.phase === 'calm') events[events.length - 1].end = t;
      before = d.phase;
    }
    if (d.phase === 'warn') assert.ok(d.banner && !d.obstacles);
    if (d.phase === 'event' && d.event === 'shower') assert.ok(!d.obstacles);
    if (d.phase === 'calm') assert.ok(d.obstacles && !d.banner);
  }
  return events;
}

test('events arrive on time and vary', () => {
  for (const random of [Math.random, () => 0, () => 0.999]) {
    const events = timeline(random, 900);
    assert.ok(events[0].start > 11 && events[0].start < 13, `first ${events[0].start}`);
    events.slice(1).forEach((e, i) => {
      const gap = e.start - events[i].end;
      assert.ok(gap >= 19.9 && gap <= 30.1, `gap ${gap}`);
      if (i > 0) assert.ok(!(e.key === events[i].key && e.key === events[i - 1].key), 'three in a row');
    });
  }
});
