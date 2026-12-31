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

test('every banana pattern is fully collectable, over obstacles and in the open', () => {
  for (const name in Bananas.PATTERNS) for (const speed of SPEEDS) for (const high of [false, true]) {
    const p = Bananas.PATTERNS[name];
    for (const kind of p.overObstacle ? Object.keys(BIGGEST) : [null]) for (const pick of [0, 0.5, 0.999]) {
      const o = kind && obstacle(kind, 500);
      const bananas = Bananas.pattern(name, 500 + (o ? o.w / 2 : 0), speed, high, () => pick);
      const n = bananas.length, jumps = p.jumps(high);
      const offsets = bananas.jumpAt.map(x => (x - Jump.X) / speed);
      const ok = Array.from({ length: 120 }, (_, i) => (i - 60) * DT).some(nudge => {
        const r = run({ speed, obstacles: o ? [{ ...o }] : [], bananas: bananas.map(b => ({ ...b })), seconds: 5,
          presses: offsets.map((t, i) => ({ at: t - Bananas.rise(jumps[i]) + nudge, hold: jumps[i] ? 2 : 0 })) });
        return !r.hit && r.taken === n;
      });
      assert.ok(ok, `${name} ${speed} high=${high} ${kind} pick=${pick}`);
    }
  }
});

test('patterns differ from one another', () => {
  const shapes = new Set(Object.keys(Bananas.PATTERNS).map(name =>
    JSON.stringify(Bananas.pattern(name, 500, 300, true, () => 0.5).map(b => [Math.round(b.x), Math.round(b.up)]))));
  assert.strictEqual(shapes.size, Object.keys(Bananas.PATTERNS).length);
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
    assert.ok(events[0].start > 9 && events[0].start < 11, `first ${events[0].start}`);
    events.slice(2).forEach((e, n) => {          // the first two come early, tested below
      const i = n + 1, gap = e.start - events[i].end;
      assert.ok(gap >= 19.9 && gap <= 30.1, `gap ${gap}`);
      if (i > 0) assert.ok(!(e.key === events[i].key && e.key === events[i - 1].key), 'three in a row');
    });
  }
});

function starts(seen, random = Math.random, seconds = 120) {
  const d = Director.createDirector(random, undefined, seen), out = [];
  let was = 'calm';
  for (let t = 0; t < seconds; t += 1 / 60) {
    d.update(1 / 60);
    if (d.phase === 'event' && was !== 'event') out.push({ t, key: d.event });
    was = d.phase;
  }
  return out;
}

test('a new player meets two different events by about 20 seconds, then the usual pace', () => {
  for (const random of [() => 0, () => 0.5, () => 0.999]) {
    const [a, b, c] = starts(new Set(), random);
    assert.ok(a.t > 9.5 && a.t < 10.5, `first ${a.t}`);
    assert.ok(b.t > 18 && b.t < 23, `second ${b.t}`);
    assert.notEqual(a.key, b.key);
    assert.ok(c.t - b.t > 25, `third after ${c.t - b.t}`);
  }
});

test('once two events have been seen, the usual intervals apply', () => {
  const [a, b] = starts(new Set(['shower', 'vines']));
  assert.ok(a.t > 11.5 && a.t < 12.5, `first ${a.t}`);
  assert.ok(b.t - a.t > 25, `gap ${b.t - a.t}`);
});

test('a player who only saw one event gets a different one early next run', () => {
  const [a, b] = starts(new Set(['shower']), () => 0);
  assert.notEqual(a.key, 'shower');
  assert.ok(a.t < 10.5 && b.t - a.t > 25);
});
