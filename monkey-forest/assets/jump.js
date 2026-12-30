// Jump physics and collision, free of the DOM so Node can test it.
const Jump = (() => {
  const FLOOR = 400, X = 150;
  const GRAVITY = 2400, VELOCITY = 950;        // pixels per second (squared)
  const HOP_AFTER = 70, HOP_VELOCITY = 520;    // a released jump is cut only once this high

  // m = { y, vy, released }. Holding gives the full jump; letting go early gives a hop.
  function step(m, dt, ground = true) {      // ground = false over a gorge
    if (m.released && FLOOR - m.y >= HOP_AFTER && m.vy < -HOP_VELOCITY) m.vy = -HOP_VELOCITY;
    const airborne = m.y < FLOOR || m.vy < 0;
    m.vy += GRAVITY * dt;
    m.y += m.vy * dt;
    if (!ground || m.y < FLOOR) return 0;
    const impact = airborne ? m.vy : 0;              // landing speed, 0 if already standing
    m.y = FLOOR; m.vy = 0;
    return impact;
  }

  // body and head only; limbs and tail are forgiven
  function hits(y, o) {
    return [[0, 20, 15], [8, 43, 13]].some(([cx, up, r]) => {
      const nx = Math.max(o.x, Math.min(X + cx, o.x + o.w));
      const ny = Math.max(FLOOR - o.h, Math.min(y - up, FLOOR));
      return Math.hypot(X + cx - nx, y - up - ny) < r;
    });
  }

  return { FLOOR, X, GRAVITY, VELOCITY, HOP_AFTER, HOP_VELOCITY, step, hits };
})();
if (typeof module !== 'undefined') module.exports = Jump;
