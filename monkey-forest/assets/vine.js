// Gorges crossed by swinging. The vine is a pendulum; letting go turns its speed into a flight.
const Vine = (() => {
  const J = typeof module !== 'undefined' ? require('./jump.js') : Jump;
  const LENGTH = 230, TOP = 330;             // vine length; height of its anchor above the ground
  const START = -0.75, END = 1.0;            // radians from straight down: where it waits, how far it swings
  const HANG = 80, GRIP = 90;                // hands above feet; how close the hands must come
  const GAP = 390;                           // wider than the longest jump
  const LEAD = LENGTH * Math.sin(-START) - 20;       // anchor, measured from the near edge

  const create = x => ({ x, anchor: x + LEAD, angle: START, used: false });
  const end = v => ({ x: v.anchor + LENGTH * Math.sin(v.angle), up: TOP - LENGTH * Math.cos(v.angle) });
  const overGap = v => v.x < J.X && J.X < v.x + GAP;

  const EDGE = 30;                           // how far past the edge a late jump still counts
  const canJump = (m, vines) => !m.swing && !m.fly && (m.y === J.FLOOR ? !vines.some(overGap)
    : m.y > J.FLOOR && m.y < J.FLOOR + 30 && vines.some(v => overGap(v) && J.X - v.x <= EDGE));

  // speed needed to land beyond the far edge, from this height and upward speed
  function reachSpeed(v, height, up) {
    const air = (up + Math.sqrt(up * up + 2 * J.GRAVITY * height)) / J.GRAVITY;
    return (v.x + GAP + 30 - J.X) / air;
  }

  // one frame for the runner: m = { y, vy, released, held, swing, fly }
  function advance(m, vines, dt, speed) {
    const move = dx => { for (const v of vines) { v.x -= dx; v.anchor -= dx; } };
    let dx = 0, impact = 0, grabbed = false;

    if (m.swing) {
      const v = m.swing, before = v.angle;
      // energy of a pendulum gives its speed at any angle; the floor stops it stalling at the top
      const rate = Math.max(0.6, Math.sqrt(Math.max(0, 2 * J.GRAVITY / LENGTH * (Math.cos(before) - Math.cos(END)))));
      v.angle = Math.min(END, before + rate * dt);
      dx = LENGTH * (Math.sin(v.angle) - Math.sin(before));
      m.y = J.FLOOR - (end(v).up - HANG); m.vy = 0;
      if (!m.held || v.angle >= END) {       // let go: keep the pendulum's velocity
        const speedAlong = LENGTH * rate;
        m.fly = speedAlong * Math.cos(v.angle);
        m.vy = -speedAlong * Math.sin(v.angle);
        // forgiveness: any release on the upswing makes it across; hanging on to the top does not
        if (!m.held && v.angle > 0 && v.angle < END) m.fly = Math.max(m.fly, reachSpeed(v, J.FLOOR - m.y, -m.vy));
        m.released = false; m.swing = null;
      }
    } else {
      dx = (m.fly ?? speed) * dt;
      impact = J.step(m, dt, m.y <= J.FLOOR && !vines.some(overGap));
      if (impact) m.fly = null;
    }
    move(dx);

    if (!m.swing && m.held && m.y < J.FLOOR) {
      for (const v of vines) {
        const tip = end(v);
        if (v.used || Math.hypot(tip.x - J.X, tip.up - (J.FLOOR - m.y + HANG)) > GRIP) continue;
        const snap = tip.x - J.X;            // the world shifts so the vine's end is in the hands
        move(snap); dx += snap;
        v.used = true; m.swing = v; m.fly = null; m.y = J.FLOOR - (tip.up - HANG); m.vy = 0;
        grabbed = true;
        break;
      }
    }
    return { dx, impact, grabbed };
  }

  return { LENGTH, TOP, GAP, HANG, create, end, overGap, canJump, advance };
})();
if (typeof module !== 'undefined') module.exports = Vine;
