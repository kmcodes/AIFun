// Where bananas go and when they are picked up. No drawing here.
const Bananas = (() => {
  const J = typeof module !== 'undefined' ? require('./jump.js') : Jump;
  const EACH = 10, ALL = 50, REACH = 11;

  // heights of a real jump, frame by frame, so an arc is always collectable
  function path(high) {
    const m = { y: J.FLOOR, vy: -J.VELOCITY, released: !high }, ups = [];
    do { J.step(m, 1 / 120); ups.push(J.FLOOR - m.y); } while (m.y < J.FLOOR);
    return ups;
  }

  // five around the top of that jump: x on screen, up = height above the ground
  function arc(centreX, speed, high, group) {
    const ups = path(high), top = ups.indexOf(Math.max(...ups));
    return [-0.6, -0.3, 0, 0.3, 0.6].map(f => {
      const i = Math.round(top + f * (ups.length - top));
      return { x: centreX + speed * (i - top) / 120, up: ups[i] + 25, group };
    });
  }

  // bananas still out there, plus what was just picked up. A group knows how many it has left to take.
  const got = new WeakMap();
  function collect(list, y) {
    let points = 0, taken = 0;
    const left = list.filter(b => {
      const near = [[0, 20, 15], [8, 43, 13]].some(([cx, up, r]) =>
        Math.hypot(b.x - J.X - cx, J.FLOOR - b.up - (y - up)) < r + REACH);
      if (!near) return true;
      taken++; points += EACH;
      const count = (got.get(b.group) || 0) + 1;
      got.set(b.group, count);
      if (count === 5) points += ALL;
      return false;
    });
    return { list: left, points, taken };
  }

  return { arc, collect };
})();
if (typeof module !== 'undefined') module.exports = Bananas;
