const W = 640, HT = 480, FLOOR = Jump.FLOOR, MONKEY_X = Jump.X;
const SPAWN_X = W + 130;                     // far enough out that a banana arc starts off screen
const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d');      // swapped while obstacle sprites are drawn

const glow = document.createElement('canvas');      // quarter-size copy used for bloom
glow.width = W / 4; glow.height = HT / 4;
const glowCtx = glow.getContext('2d');

const load = name => { const im = new Image(); im.src = `assets/${name}.png`; return im; };
const sky = load('sky'), beams = load('beams');
const layers = [0, 1, 2, 3, 4].map(n => load('layer' + n));
const PARALLAX = [1, 2, 3, 5, 8];            // layer 4 is the ground
const MIST = [[200, 350, 180], [230, 370, 150], [260, 385, 120], [300, 392, 70]];

const PAD = 16;                              // room round a sprite for roots, outline and shadow
function blank(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// drawn once per obstacle: lit from above and inked a little bolder than the scenery, with no halo
function sprite({ kind, w, h }) {
  const size = [Math.ceil(w) + 2 * PAD, Math.ceil(h) + 2 * PAD];
  const art = blank(...size), out = blank(...size), screen = ctx;
  ctx = art.getContext('2d');
  ctx.translate(PAD, PAD + h);
  (procedural ? VARIED : DRAW)[kind](w, h);      // B also switches obstacle shapes
  const a = art.getContext('2d');             // sunlit top, shaded foot
  const light = a.createLinearGradient(0, PAD, 0, PAD + h);
  light.addColorStop(0, 'rgba(255,228,170,0.5)');
  light.addColorStop(0.55, 'rgba(255,228,170,0.12)');
  light.addColorStop(1, 'rgba(20,10,5,0.2)');
  a.setTransform(1, 0, 0, 1, 0, 0);
  a.globalCompositeOperation = 'source-atop';
  a.fillStyle = light;
  a.fillRect(0, 0, ...size);
  ctx = screen;
  const g = out.getContext('2d');
  const ring = (color, r) => {
    const flat = blank(...size), f = flat.getContext('2d');
    f.drawImage(art, 0, 0);
    f.globalCompositeOperation = 'source-in';
    f.fillStyle = color;
    f.fillRect(0, 0, ...size);
    for (let i = 0; i < 16; i++) g.drawImage(flat, r * Math.cos(i * Math.PI / 8), r * Math.sin(i * Math.PI / 8));
  };
  ring('#1d0f07', 2);
  g.drawImage(art, 0, 0);
  return out;
}

function shape(color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.fill();
}
function oval(color, x, y, rx, ry, from = 0, to = 7) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, from, to); ctx.fill();
}

// each drawing has its bottom-left corner at (0, 0); light comes from the right
const DRAW = {
  stump(w, h) {
    shape('#3b2a1e', [[-6, 3], [0, -6], [0, -h], [w, -h], [w, -6], [w + 6, 3]]);
    shape('rgba(255,214,140,0.3)', [[w - 3, -h], [w, -h], [w, -6], [w - 3, -6]]);
    oval('#c49a68', w / 2, -h, w / 2, 5);
    oval('#8a6540', w / 2, -h, w / 4, 2.5);
  },
  log(w, h) {
    const r = h / 2;
    shape('#4a3324', [[r / 2, -h], [w - r / 2, -h], [w - r / 2, 0], [r / 2, 0]]);
    oval('#4a3324', r / 2, -r, r / 2, r);
    shape('#2e2017', [[r, -h * 0.55], [w * 0.6, -h * 0.5], [r, -h * 0.45]]);
    shape('#2e2017', [[w * 0.35, -h * 0.25], [w * 0.75, -h * 0.2], [w * 0.35, -h * 0.15]]);
    oval('#c49a68', w - r / 2, -r, r / 2, r);
    oval('#8a6540', w - r / 2, -r, r / 4, r / 2);
    for (let i = 0; i < 4; i++) oval('#5c7a3a', w * (0.18 + 0.17 * i), -h + 1, w * 0.09, 4);
  },
  toadstools(w, h) {
    for (const [cx, size] of [[w * 0.36, 1], [w * 0.77, 0.62]]) {
      const top = h * size, rx = w * 0.36 * (size < 1 ? 0.65 : 1);
      shape('#efe2c6', [[cx - rx * 0.28, 0], [cx - rx * 0.18, -top * 0.6], [cx + rx * 0.18, -top * 0.6], [cx + rx * 0.28, 0]]);
      oval('#a8332c', cx, -top * 0.55, rx, top * 0.45, Math.PI, 2 * Math.PI);
      for (const [dx, dy, r] of [[-0.45, 0.68, 3], [0.1, 0.86, 3.5], [0.55, 0.66, 2.5]])
        oval('#fbf1dc', cx + dx * rx, -top * dy, r * size, r * size * 0.8);
    }
  },
  rock(w, h) {
    shape('#5d6668', [[0, 2], [w * 0.08, -h * 0.6], [w * 0.34, -h], [w * 0.7, -h * 0.9], [w * 0.95, -h * 0.45], [w, 2]]);
    shape('#8d9694', [[w * 0.55, -h * 0.93], [w * 0.7, -h * 0.9], [w * 0.95, -h * 0.45], [w, 2], [w * 0.78, 2]]);
    shape('#5c7a3a', [[w * 0.1, -h * 0.62], [w * 0.34, -h], [w * 0.62, -h * 0.93], [w * 0.5, -h * 0.72], [w * 0.32, -h * 0.78], [w * 0.2, -h * 0.5]]);
  },
  hedgehog(w, h) {
    const cx = w * 0.58, spikes = [[w * 0.14, 0]];
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * (1 - i / 20), r = i % 2 ? 1 : 0.76;
      spikes.push([cx + Math.cos(a) * w * 0.42 * r, -Math.sin(a) * h * r]);
    }
    spikes.push([w, 0]);
    shape('#94603f', spikes);
    shape('#c9a47c', [[0, -h * 0.22], [w * 0.22, -h * 0.62], [w * 0.36, -h * 0.3], [w * 0.3, 0], [w * 0.14, -h * 0.05]]);
    oval('#1c130d', 1, -h * 0.22, 2.5, 2.5);
    oval('#1c130d', w * 0.19, -h * 0.38, 2, 2);
    oval('#3b2a1e', w * 0.34, 1, 4, 2.5);
    oval('#3b2a1e', w * 0.78, 1, 4, 2.5);
  },
};


// ---- monkey rig ------------------------------------------------------------
// Origin is between the feet; y points down. Limb angle 0 hangs straight down, positive swings forward.
const THIGH = 18, SHIN = 18, UPPER = 19, FORE = 19, TORSO = 22;
const STRIDE = 90, DUTY = 0.3;               // ground covered per run cycle; share of it each foot is planted

function newRig() {
  return { phase: 0, quad: 1, air: 0, crouch: 0, crouchV: 0, lean: 1.2, since: 9, slid: 0,
                        near: [0.2, 0.6], far: [-0.2, 0.6], squash: 0, squashV: 0, tail: 0, tailV: 0, blink: 0 };
}
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// keys are [vertical speed, value]: rising is negative, falling is positive
function bySpeed(v, rise, apex, fall) {
  return v < 0 ? lerp(apex, rise, smooth(-v / 800)) : lerp(apex, fall, smooth(v / 800));
}

function animate(dt, pace, impact) {
  const m = rig, grounded = y === FLOOR;
  if (impact) {                              // the harder the hit, the deeper the crouch
    m.crouchV += impact * 0.42; m.since = 0; m.slid = 0; m.air = 0; m.phase = 0;
  }
  if (impact) m.squashV -= impact * 0.0035;
  const stretch = grounded || swing ? 0 : Math.min(0.1, Math.abs(vy) / 8000);      // long while moving fast
  m.squashV += (-320 * (m.squash - stretch) - 20 * m.squashV) * dt;
  m.squash += m.squashV * dt;
  m.since += dt; m.slid += pace * dt; m.blink = (m.blink + dt) % 3.2;
  if (grounded) m.phase = (m.phase + pace * dt / STRIDE) % 1;
  m.air = grounded ? 0 : Math.min(1, m.air + dt * 12);

  // damped springs: hips absorb the landing, the tail lags behind the body
  m.crouchV += (-400 * m.crouch - 18 * m.crouchV) * dt;
  m.crouch += m.crouchV * dt;
  const tailAim = grounded ? 0 : Math.max(-1, Math.min(1, vy / 700));
  m.tailV += (120 * (tailAim - m.tail) - 9 * m.tailV) * dt + (impact ? -impact / 250 : 0);
  m.tail += m.tailV * dt;

  const ease = rate => 1 - Math.exp(-rate * dt);
  m.quad += ((grounded && !swing ? 1 : 0) - m.quad) * ease(16);       // 1: on all fours
  const pitch = Math.sin(2 * Math.PI * m.phase);      // the gallop rocks the body once a stride
  let near, far, lean;
  if (swing) {                               // hanging: both arms straight up
    near = [3.0, 0.1]; far = [2.85, 0.15];
    lean = 0.1;
  } else if (!grounded) {                    // [shoulder, elbow]: throw up, float, then spread for balance
    near = [bySpeed(vy, 2.9, 2.1, 1.5), bySpeed(vy, 0.15, 0.8, 0.35)];
    far = [bySpeed(vy, 2.5, -1.9, -1.4), bySpeed(vy, 0.3, 0.6, 0.3)];
    lean = bySpeed(vy, 0.2, 0.45, 0.3);
  } else {
    near = [0.4, 0.5]; far = [0.2, 0.5];       // the hands are planted in drawMonkey
    lean = 1.2 + 0.09 * pitch + Math.max(0, m.crouch) * 0.01;
  }
  for (const [limb, aim] of [[m.near, near], [m.far, far]])
    for (let i = 0; i < 2; i++) limb[i] += (aim[i] - limb[i]) * ease(18);
  m.lean += (lean - m.lean) * ease(16);
}

// two-bone inverse kinematics: where the middle joint goes so the limb reaches the target
function reach(root, target, a, b, bend) {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.max(Math.abs(a - b) + 0.1, Math.min(a + b - 0.1, Math.hypot(dx, dy)));
  const aim = Math.atan2(dy, dx), at = aim + bend * Math.acos((a * a + d * d - b * b) / (2 * a * d));
  return [[root[0] + a * Math.cos(at), root[1] + a * Math.sin(at)],
          [root[0] + d * Math.cos(aim), root[1] + d * Math.sin(aim)]];
}

// one paw over a stride: rest is where it lands, mid the centre of its run, t its place in the cycle
function step(t, mid, rest, lift) {
  const m = rig, half = STRIDE * DUTY / 2;
  // planted: slides back exactly as fast as the ground; swinging: lifts and comes forward
  const x = t < DUTY ? half - t * STRIDE : lerp(-half, half, smooth((t - DUTY) / (1 - DUTY)));
  const y = t < DUTY ? 0 : -lift * Math.sin(Math.PI * (t - DUTY) / (1 - DUTY));
  const hold = 1 - smooth((m.since - 0.09) / 0.1);          // just landed: paws stay where they hit
  return [lerp(mid + x, rest - m.slid, hold), lerp(y, 0, hold)];
}

const SPLIT = 0.3;                           // how far the far limbs trail the near ones, in strides
const FAR_ARM = [8, -3], FAR_LEG = [3, 0];      // far shoulder peeks out; a far hip set back would bulge past the rump

// gallop: hands land one after the other, then the feet half a stride later
function handTarget(side, shoulder) {        // side 0 is the near arm, 1 the far arm
  const [x, y] = step((rig.phase + side * SPLIT) % 1, shoulder[0] + 10, side ? 12 : 24, 13);
  return [x, y - 4];
}

function footTarget(side, hip) {             // side 0 is the near leg, 1 the far leg
  const m = rig;
  const [x, fy] = step((m.phase + 0.5 + side * SPLIT) % 1, hip[0] + 1, side ? -24 : -12, 11);
  // airborne: push off with straight legs, tuck at the top, reach down for the ground
  const ax = bySpeed(vy, side ? -16 : -9, side ? 4 : 13, side ? 2 : 12);
  const ay = bySpeed(vy, side ? 32 : 34, side ? 17 : 19, side ? 29 : 33);
  return [lerp(x, hip[0] + ax, m.air), lerp(fy, hip[1] + ay, m.air)];
}

const FUR = '#8c5a32', FUR_FAR = '#62391f', SKIN = '#e0b48a', SKIN_FAR = '#b98d68', INK = '#2a170c';

function stroke(points, width, color) {
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function limb(points, width, fur, skin) {
  const [x, y] = points[points.length - 1];
  stroke(points, width + 3, INK);
  stroke(points, width, fur);
  oval(INK, x, y, 5.7, 5.7);
  oval(skin, x, y, 4.2, 4.2);
}

// a rounded segment that is thick at one end and thin at the other
function taper([ax, ay], [bx, by], ra, rb, color) {
  const a = Math.atan2(by - ay, bx - ax), t = Math.acos((ra - rb) / Math.max(Math.hypot(bx - ax, by - ay), ra - rb));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(ax, ay, ra, a + t, a - t + 2 * Math.PI);
  ctx.arc(bx, by, rb, a - t, a + t);
  ctx.fill();
}

function legShape([hip, knee, foot], grow, fur) {
  taper(hip, knee, 10 + grow, 5 + grow, fur);
  taper(knee, foot, 5 + grow, 3.5 + grow, fur);
}

function paw([x, y], skin) {
  oval(INK, x + 3, y - 1.5, 8, 4.9);
  oval(skin, x + 3, y - 1.5, 6.5, 3.4);
}

// a curled fist, resting on the backs of the fingers
function knuckles([x, y], skin) {
  oval(INK, x + 1.5, y + 0.5, 6.8, 5.2);
  oval(skin, x + 1.5, y + 0.5, 5.3, 3.7);
  for (const dx of [1, 4]) stroke([[x + dx, y + 1.5], [x + dx, y + 4]], 1, INK);
}

function drawMonkey() {
  const m = rig, grounded = y === FLOOR;
  const q = m.quad;
  const bob = grounded ? 2.5 * Math.sin(2 * Math.PI * m.phase) * smooth((m.since - 0.15) / 0.2) : 0;
  const hip = [lerp(-4, -18, q), lerp(-30, -27, q) + Math.max(-4, Math.min(17, m.crouch)) * (1 - 0.5 * q) + bob];
  const up = [Math.sin(m.lean), -Math.cos(m.lean)];
  const neck = [hip[0] + up[0] * TORSO, hip[1] + up[1] * TORSO];
  const shoulder = [hip[0] + up[0] * TORSO * 0.82, hip[1] + up[1] * TORSO * 0.82];

  const beside = ([x, y], side, [dx, dy]) => side ? [x + dx * q, y + dy * q] : [x, y];
  const leg = side => {
    const root = beside(hip, side, FAR_LEG);
    const [knee, foot] = reach(root, footTarget(side, root), THIGH, SHIN, -1);
    return [root, knee, foot];
  };
  const arm = (angles, far) => {
    const [a, e] = angles, root = beside(shoulder, far, FAR_ARM);
    let elbow = [root[0] + UPPER * Math.sin(a), root[1] + UPPER * Math.cos(a)];
    let hand = [elbow[0] + FORE * Math.sin(a + e), elbow[1] + FORE * Math.cos(a + e)];
    const floor = y > FLOOR ? 999 : FLOOR - y - 2;      // ground height as seen from the monkey (none in a gorge)
    if (hand[1] > floor) [elbow, hand] = reach(root, [hand[0], floor], UPPER, FORE, 1);
    const long = lerp(1, 1.14, q);           // arms outreach the legs when walking on them
    const [down, planted] = reach(root, handTarget(far ? 1 : 0, root), UPPER * long, FORE * long, 1);
    elbow = [lerp(elbow[0], down[0], q), lerp(elbow[1], down[1], q)];
    hand = [lerp(hand[0], planted[0], q), lerp(hand[1], planted[1], q)];
    limb([root, elbow, hand], 7, far ? FUR_FAR : FUR, far ? SKIN_FAR : SKIN);
    if (q > 0.5) knuckles(hand, far ? SKIN_FAR : SKIN);
    if (!far) oval(FUR, shoulder[0], shoulder[1], 5.5, 5.5);      // no seam where the arm joins
  };

  ctx.save();
  ctx.translate(MONKEY_X, y);
  if (!swing) ctx.scale(1 - 0.6 * m.squash, 1 + m.squash);      // about the feet
  if (swing) {                               // tilt with the vine, about the hands
    ctx.translate(0, -Vine.HANG); ctx.rotate(-swing.angle); ctx.translate(-3, Vine.HANG);
  }

  const tail = [[hip[0] - 4, hip[1] + 1]];
  let angle = -1.75 + 0.75 * m.tail;         // heading: -PI/2 points left of the body; falling lifts it
  for (let i = 0; i < 9; i++) {
    const [px, py] = tail[i];
    angle += 0.05 + i * 0.055 + 0.07 * Math.sin(travel / 28 - i * 0.7);
    let ny = py + 6 * Math.cos(angle);
    if (y <= FLOOR) ny = Math.min(ny, FLOOR - y - 3);
    tail.push([px + 6 * Math.sin(angle), ny]);
  }
  stroke(tail, 8, INK);
  stroke(tail, 5, FUR);

  arm(m.far, true);
  const back = leg(1), front = leg(0);
  legShape(back, 1.5, INK);
  legShape(back, 0, FUR_FAR);
  paw(back[2], SKIN_FAR);

  // outline body and near leg together, then fill both, so no line cuts across the hip
  stroke([hip, neck], 25, INK);
  legShape(front, 1.5, INK);
  stroke([hip, neck], 22, FUR);
  const belly = [-up[1] * 4.5, up[0] * 4.5];       // square to the spine, on the underside
  stroke([[hip[0] + up[0] * 7 + belly[0], hip[1] + up[1] * 7 + belly[1]], [shoulder[0] + belly[0], shoulder[1] + belly[1]]], 10, SKIN);
  legShape(front, 0, FUR);
  const [h0, knee] = front, along = Math.atan2(knee[1] - h0[1], knee[0] - h0[0]);
  ctx.strokeStyle = 'rgba(42,23,12,0.3)'; ctx.lineWidth = 1.6;     // soft crease round the haunch
  ctx.beginPath(); ctx.arc(h0[0], h0[1], 9, along - 1.5, along + 0.3); ctx.stroke();
  paw(front[2], SKIN);

  const hx = neck[0] + lerp(4, 8, q), hy = neck[1] - lerp(9, 8, q) + Math.max(0, m.crouch) * 0.2;
  oval(INK, hx - 12, hy - 1, 7.5, 7.5);       // back ear
  oval(FUR, hx - 12, hy - 1, 6, 6);
  oval(SKIN, hx - 12, hy - 1, 3.2, 3.2);
  oval(INK, hx, hy, 15.5, 14.5);
  oval(FUR, hx, hy, 14, 13);
  oval(SKIN, hx + 3, hy - 2, 5.5, 6);          // face patches round the eyes, then muzzle
  oval(SKIN, hx + 10, hy - 2, 5, 6);
  oval(SKIN, hx + 8, hy + 5, 9, 6.5);
  const open = m.blink > 0.12 ? 2.6 : 0.5;
  for (const ex of [hx + 4, hx + 10.5]) {
    oval(INK, ex, hy - 2.5, 1.9, open);
    if (open > 1) oval('#fff', ex + 0.6, hy - 3.6, 0.7, 0.7);
  }
  oval(INK, hx + 13, hy + 3, 1, 1);
  const wide = !grounded || state === 'over';  // open mouth in the air and after a bonk
  if (wide) oval(INK, hx + 9.5, hy + 7.5, 3, 2.6);
  else stroke([[hx + 5, hy + 7], [hx + 9, hy + 8.5], [hx + 14, hy + 6.5]], 1.4, INK);
  stroke([[hx - 3, hy - 12], [hx, hy - 18], [hx + 2, hy - 13], [hx + 6, hy - 16]], 2.2, FUR);

  arm(m.near, false);
  stroke([[hx + 5, hy - 7], [hx + 9, hy + 1]], 1.6, 'rgba(255,214,140,0.7)');
  ctx.restore();
}

function banana(x, y) {
  ctx.save();
  ctx.translate(x, y + 2.5 * Math.sin(performance.now() / 220 + x / 40));      // bobbing
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 21);
  halo.addColorStop(0, 'rgba(255,250,200,0.85)');
  halo.addColorStop(1, 'rgba(255,250,200,0)');
  oval(halo, 0, 0, 21, 21);
  ctx.rotate(-0.5);
  const body = () => {                        // fat crescent, tapered at both ends
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.bezierCurveTo(-9, 10, 8, 12, 14, -3);
    ctx.bezierCurveTo(7, 3, -4, 2, -9, -8);
    ctx.closePath();
  };
  body();
  ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#2a170c'; ctx.stroke();
  ctx.fillStyle = '#ffe135'; ctx.fill();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d99a12'; ctx.lineWidth = 1.5;          // ridge along the belly
  ctx.beginPath(); ctx.moveTo(-9, -1); ctx.quadraticCurveTo(0, 9, 11, 0); ctx.stroke();
  stroke([[-11, -7], [-13, -12]], 4, '#2a170c');             // stalk
  stroke([[-11, -7], [-13, -12]], 2, '#7a9a32');
  oval('#4a3018', 13.5, -2.5, 2, 2);                          // blossom tip
  ctx.restore();
}

// the net of light on the water: a squashed grid of points that wander, joined by sagging lines
function caustics(left, right, top) {
  const t = performance.now() / 1000, dx = 19, dy = 9;
  const node = (i, j) => [left + i * dx + (j % 2) * dx * 0.3 + 8 * Math.sin(t * 1.3 + i * 2.1 + j * 1.7),
                          top + j * dy + 3.5 * Math.sin(t * 1.7 + i * 1.3 - j * 2.3)];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left, top); ctx.lineTo(right, top); ctx.lineTo(right - 3, HT); ctx.lineTo(left + 3, HT);
  ctx.clip();
  ctx.beginPath();
  for (let j = 0; j <= 4; j++)
    for (let i = -1; i <= (right - left) / dx + 1; i++) {
      const a = node(i, j);
      // every row is linked along; only alternate points link down, which leaves six-sided cells
      for (const b of [node(i + 1, j), (i + j) % 2 ? null : node(i, j + 1)]) {
        if (!b) continue;
        ctx.moveTo(...a);
        ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3, ...b);
      }
    }
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(150,230,225,0.12)'; ctx.lineWidth = 4; ctx.stroke();      // soft halo
  ctx.strokeStyle = 'rgba(205,255,240,0.34)'; ctx.lineWidth = 1.2; ctx.stroke();    // bright core
  ctx.restore();
  stroke([[left + 2, top + 1], [right - 2, top + 1]], 1.5, 'rgba(190,235,235,0.6)');     // waterline
}

// soft oval under the monkey: smaller and fainter the higher it is
function contactShadow(height) {
  const size = Math.max(0.45, 1 - 0.55 * height), dark = Math.max(0.08, 0.42 - 0.32 * height);
  ctx.save();
  ctx.translate(MONKEY_X - 2, FLOOR + 1);
  ctx.scale(33 * size, 8 * size);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(25,12,6,${dark})`);
  g.addColorStop(0.55, `rgba(25,12,6,${dark * 0.7})`);
  g.addColorStop(1, 'rgba(25,12,6,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill();
  ctx.restore();
}

// The monkey is drawn off screen so light can follow its whole outline, not each limb.
const monkeyArt = blank(240, 220), monkeyEdge = blank(240, 220);
function litMonkey() {
  const screen = ctx, left = MONKEY_X - 120, top = y - 170, art = monkeyArt.getContext('2d');
  art.clearRect(0, 0, 240, 220);
  ctx = art;
  ctx.save(); ctx.translate(-left, -top); drawMonkey(); ctx.restore();
  ctx = screen;
  // the strip of the silhouette facing (dx, dy), tinted and laid back over the monkey
  const light = (color, dx, dy) => {
    const e = monkeyEdge.getContext('2d');
    e.globalCompositeOperation = 'copy';
    e.drawImage(monkeyArt, 0, 0);
    e.globalCompositeOperation = 'source-in';
    e.fillStyle = color; e.fillRect(0, 0, 240, 220);
    e.globalCompositeOperation = 'destination-out';
    e.drawImage(monkeyArt, -dx, -dy);
    art.globalCompositeOperation = 'source-atop';
    art.drawImage(monkeyEdge, 0, 0);
    art.globalCompositeOperation = 'source-over';
  };
  light('rgba(20,40,66,0.2)', -4, 1);          // cool shade on the left
  light('rgba(255,205,120,0.55)', 2, -1.5);        // low sun on the right
  ctx.drawImage(monkeyArt, left, top);
}

// a chasm with water at the bottom, and its vine
function gorge(v) {
  const left = v.x, right = v.x + Vine.GAP, depth = ctx.createLinearGradient(0, FLOOR - 14, 0, HT);
  depth.addColorStop(0, '#24170f');
  depth.addColorStop(1, '#07100e');
  shape(depth, [[left, FLOOR - 14], [right, FLOOR - 14], [right - 12, HT], [left + 12, HT]]);
  shape('#3f7f8c', [[left + 9, HT - 26], [right - 9, HT - 26], [right - 12, HT], [left + 12, HT]]);
  caustics(left + 9, right - 9, HT - 26);
  shape('#4a3324', [[left, FLOOR - 14], [left + 9, FLOOR - 6], [left + 14, HT], [left - 4, HT]]);
  shape('#4a3324', [[right, FLOOR - 14], [right - 9, FLOOR - 6], [right - 14, HT], [right + 4, HT]]);

  const tip = Vine.end(v), ax = v.anchor, ay = FLOOR - Vine.TOP, ex = tip.x, ey = FLOOR - tip.up;
  stroke([[ax - 90, ay - 30], [ax + 70, ay - 8]], 13, '#2c2e28');               // the branch it hangs from
  for (const [dx, dy] of [[-70, -34], [-20, -22], [45, -18], [68, -6]]) oval('#1e362f', ax + dx, ay + dy, 24, 13);
  stroke([[ax, ay], [ex, ey]], 7, '#2a170c');
  stroke([[ax, ay], [ex, ey]], 4, '#7a9a32');
  for (let t = 0.15; t < 0.95; t += 0.16) oval('#5c7a3a', ax + (ex - ax) * t + 6, ay + (ey - ay) * t, 6, 3);
  if (!v.used) oval(`rgba(255,240,170,${0.35 + 0.2 * Math.sin(performance.now() / 150)})`, ex, ey, 26, 26);                   // where to grab
}

function credit() {
  ctx.font = '12px system-ui'; ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244,240,224,0.85)';
  ctx.fillText('Chimp call: P. Fedurek et al., CC BY 4.0 (trimmed)', W - 8, HT - 8);
}

const KEEP_PLAYING = 'Keep playing: more surprises await!';

const WAITING = ['Peeling bananas…', 'Untangling vines…', 'Waking the hedgehogs…'];

// a countdown in the middle of a juggle of bananas
const BEATS = ['#ffdf74', '#ffab5c', '#ff7a6b', '#b6e86a'];
function getReady() {
  const now = performance.now(), left = readyUntil - now, n = Math.ceil(left / 1000);
  const fresh = (left % 1000) / 1000;              // 1 as a number lands, falling to 0
  const color = BEATS[(n - 1) % BEATS.length], x = W / 2, y = HT / 2;
  ctx.fillStyle = 'rgba(10,20,17,0.65)';
  ctx.fillRect(0, 0, W, HT);

  ctx.save();                                       // sunburst turning behind the number
  ctx.translate(x, y); ctx.rotate(now / 1500);
  ctx.globalAlpha = 0.18 + 0.2 * fresh;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    shape(color, [[0, 0], [420, -55], [420, 55]]);
  }
  ctx.restore();
  ctx.strokeStyle = color; ctx.lineWidth = 2 + 10 * fresh;      // shock ring on every beat
  ctx.beginPath(); ctx.arc(x, y, 75 + 110 * (1 - fresh), 0, 7); ctx.stroke();

  for (let i = 0; i < juggled; i++) {
    const a = now / 350 + i * 2 * Math.PI / juggled;
    banana(x + 235 * Math.cos(a), y + 130 * Math.sin(a));
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const write = (text, ty, size, fill) => {
    ctx.font = `bold ${size}px system-ui`;
    ctx.lineWidth = size / 7; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a170c';
    ctx.strokeText(text, x, ty);
    ctx.fillStyle = fill; ctx.fillText(text, x, ty);
  };
  write(n, y, Math.round(130 + 90 * fresh ** 3), color);           // slams in big, then settles
  write('Get ready!', 70, 40, '#f4f0e0');
  write(WAITING[Math.floor((WAIT - left) / 1400) % WAITING.length], 402, 20, '#f4f0e0');
  write('Tap to juggle more!', 436, 18, '#ffdf74');
  ctx.textBaseline = 'alphabetic';
}

function results() {
  const write = (text, y, size, color = '#14241f') => {
    ctx.font = `bold ${size}px system-ui`; ctx.fillStyle = color; ctx.fillText(text, W / 2, y);
  };
  ctx.fillStyle = 'rgba(10,20,17,0.6)';
  ctx.fillRect(0, 0, W, HT);
  ctx.fillStyle = '#f4f0e0';
  ctx.fillRect(W / 2 - 170, 70, 340, 340);
  ctx.textAlign = 'center';
  write(resultTitle, 122, 34);
  write('FINAL SCORE', 160, 14, '#6b6f5c');
  write(Math.floor(score), 225, 68);
  if (record) write('New best!', 254, 18, '#a8332c');
  else write(`Best ${best}`, 254, 18, '#6b6f5c');
  write(`Obstacles cleared: ${cleared}`, 292, 20);
  write(`Bananas: ${eaten}`, 318, 20);
  write(KEEP_PLAYING, 352, 16, '#a8332c');
  if (performance.now() - overAt >= 700) write('Press Space or tap to play again', 388, 17, '#6b6f5c');
  credit();
}

function scroll(n) {
  if (procedural) return Scenery.draw(ctx, n, travel * PARALLAX[n] / 8);
  const im = layers[n];
  if (!im.width) return;
  for (let x = -((travel * PARALLAX[n] / 8) % im.width); x < W; x += im.width) ctx.drawImage(im, x, 0);
}

function shafts(alpha) {
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha;
  ctx.drawImage(beams, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function bloom() {                           // keep only the bright parts, blur them, screen them back
  glowCtx.filter = 'brightness(0.58) contrast(7) blur(2px)';
  glowCtx.drawImage(canvas, 0, 0, glow.width, glow.height);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.18;
  ctx.drawImage(glow, 0, 0, W, HT);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function draw() {
  Scenery.newFrame();
  ctx.save();
  if (shake > 0 && state === 'playing') {       // scaled a touch so the edges stay covered
    ctx.translate(W / 2 + (Math.random() - 0.5) * shakeSize, HT / 2 + (Math.random() - 0.5) * shakeSize);
    ctx.scale(1 + shakeSize / 400, 1 + shakeSize / 400);
    ctx.translate(-W / 2, -HT / 2);
  }
  ctx.drawImage(sky, 0, 0);
  for (let n = 0; n < 4; n++) {
    ctx.save();
    const lean = SWAY[n] * wind();              // shear about the ground: crowns move, roots don't
    ctx.transform(1, 0, lean, 1, -lean * 390, 0);
    scroll(n);
    ctx.restore();
    if (MIST[n]) {
      const [top, bottom, a] = MIST[n], g = ctx.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, 'rgba(214,226,222,0)');
      g.addColorStop(1, `rgba(214,226,222,${a / 255})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, top, W, HT - top);
    }
    if (n === 2) shafts(0.3);
  }
  const haze = ctx.createLinearGradient(0, 320, 0, 390);       // pale air behind the path, so obstacles stand clear
  haze.addColorStop(0, 'rgba(226,232,214,0)');
  haze.addColorStop(1, 'rgba(226,232,214,0.45)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 320, W, 70);
  scroll(4);
  for (const v of vines) gorge(v);

  for (const s of stumps) {
    ctx.save();
    ctx.translate(s.x, FLOOR + 2);
    oval('rgba(25,12,6,0.45)', s.w / 2 - 3, 0, s.w * 0.6, 5);
    ctx.drawImage(s.sprite, -PAD, -PAD - s.h);
    ctx.restore();
  }

  const height = (FLOOR - y) / 170;
  if (y <= FLOOR && !vines.some(Vine.overGap)) {
    contactShadow(height);
  }

  for (const b of bananas) banana(b.x, FLOOR - b.up);
  litMonkey();

  drawBits();
  for (const l of leaves) {
    ctx.fillStyle = '#c4803a';
    ctx.beginPath(); ctx.ellipse(l.x, l.y, 5, 2.5, l.a, 0, 7); ctx.fill();
  }
  shafts(0.05);
  foreground();
  ctx.restore();
  bloom();

  if (performance.now() < readyUntil) return getReady();
  if (state === 'over') return results();

  scoreBadge();
  if (state === 'playing' && director.banner) {
    ctx.fillStyle = 'rgba(244,240,224,0.92)';
    ctx.fillRect(W / 2 - 140, 70, 280, director.hint ? 78 : 52);
    ctx.fillStyle = '#a8332c';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px system-ui';
    ctx.fillText(director.banner, W / 2, 105);
    if (director.hint) {
      ctx.fillStyle = '#14241f'; ctx.font = '17px system-ui';
      ctx.fillText(director.hint, W / 2, 134);
    }
  }
  if (bonusTime > 0) {
    ctx.fillStyle = '#14241f';
    ctx.fillRect(8, 46, 174, 30);
    ctx.fillStyle = '#ffdf74';
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui';
    ctx.fillText(`Full bunch! +${bonus}`, 95, 67);
  }
  if (state === 'paused') {
    ctx.fillStyle = 'rgba(20,36,31,0.85)';
    ctx.fillRect(0, 190, W, 100);
    ctx.fillStyle = '#f4f0e0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui';
    ctx.fillText('Paused', W / 2, 231);
    ctx.font = '18px system-ui';
    ctx.fillText('Tap, Space or P to resume', W / 2, 266);
  }
  if (state === 'help') vineHowTo();
  if (state === 'ready') {
    ctx.fillStyle = 'rgba(244,240,224,0.88)';        // panel so trees don't hide the text
    ctx.fillRect(W / 2 - 190, 108, 380, 150);
    ctx.fillStyle = '#14241f';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui';
    ctx.fillText('Monkey Forest', W / 2, 150);
    ctx.font = '20px system-ui';
    ctx.fillText('Tap or press Space · Hold to jump higher', W / 2, 183, 350);
    ctx.font = '16px system-ui';
    ctx.fillText('B  Change forest     M  Sound     P  Pause', W / 2, 212);
    ctx.fillStyle = '#a8332c';
    ctx.font = 'bold 17px system-ui';
    ctx.fillText(KEEP_PLAYING, W / 2, 242, 350);
    credit();
  }
}

