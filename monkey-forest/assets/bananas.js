// Where bananas go and when they are picked up. No drawing here.
const Bananas = (() => {
  const J = typeof module !== 'undefined' ? require('./jump.js') : Jump;
  const EACH = 10, REACH = 11;

  // heights of a real jump, frame by frame, so an arc is always collectable
  function path(high) {
    const m = { y: J.FLOOR, vy: -J.VELOCITY, released: !high }, ups = [];
    do { J.step(m, 1 / 120); ups.push(J.FLOOR - m.y); } while (m.y < J.FLOOR);
    return ups;
  }

  // seconds from take-off to the top of a jump
  const rise = high => { const ups = path(high); return ups.indexOf(Math.max(...ups)) / 120; };

  // part of a real jump: fractions run from -1 (take-off) through 0 (top) to 1 (landing)
  function along(x, speed, high, fractions) {
    const ups = path(high), top = ups.indexOf(Math.max(...ups));
    return fractions.map(f => {
      const i = Math.round(top + f * (f < 0 ? top : ups.length - 1 - top));
      return { x: x + speed * (i - top) / 120, up: ups[i] + 25 };
    });
  }
  const spread = (from, to, n) => Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1));
  const between = (random, a, b) => a + Math.floor(random() * (b - a + 1));
  const one = high => [high];

  // jumps: which jumps collect it, in order. overObstacle: safe to hang above one.
  const PATTERNS = {
    arc:    { overObstacle: true, jumps: one, make: (x, v, h, r) => along(x, v, h, spread(-0.6, 0.6, between(r, 3, 5))) },
    climb:  { overObstacle: true, jumps: one, make: (x, v, h, r) => along(x, v, h, spread(-0.7, 0, between(r, 3, 4))) },
    drop:   { overObstacle: true, jumps: one, make: (x, v, h, r) => along(x, v, h, spread(0, 0.7, between(r, 3, 4))) },
    bunch:  { overObstacle: true, jumps: one, make: (x, v, h) => {
      const [top] = along(x, v, h, [0]);
      return [[-13, -6], [13, -6], [0, 12]].map(([dx, dy]) => ({ x: top.x + dx, up: top.up + dy }));
    } },
    trail:  { overObstacle: false, jumps: () => [], make: (x, v, h, r) =>
      Array.from({ length: between(r, 3, 6) }, (_, i) => ({ x: x + i * 34, up: 30 })) },
    hops:   { overObstacle: false, jumps: () => [false, false], make: (x, v) =>
      [...along(x, v, false, [-0.4, 0, 0.4]), ...along(x + v * 0.85, v, false, [-0.4, 0, 0.4])] },
  };

  // a list of bananas sharing one group; jumpAt: x of the top of each jump that collects them
  function pattern(name, x, speed, high, random = Math.random) {
    const places = PATTERNS[name].make(x, speed, high, random);
    const group = { size: places.length, taken: 0 };
    const list = places.map(p => ({ ...p, group }));
    list.jumpAt = PATTERNS[name].jumps(high).map((_, i) => x + i * speed * 0.85);
    return list;
  }

  // bananas still out there, plus what was just picked up. Taking a whole group earns a bonus.
  function collect(list, y) {
    let points = 0, taken = 0, bonus = 0;
    const left = list.filter(b => {
      const near = [[0, 20, 15], [8, 43, 13]].some(([cx, up, r]) =>
        Math.hypot(b.x - J.X - cx, J.FLOOR - b.up - (y - up)) < r + REACH);
      if (!near) return true;
      taken++; points += EACH;
      if (++b.group.taken === b.group.size && b.group.size > 1) bonus += b.group.size * EACH;
      return false;
    });
    return { list: left, points: points + bonus, bonus, taken };
  }

  return { PATTERNS, pattern, rise, collect };
})();
if (typeof module !== 'undefined') module.exports = Bananas;
