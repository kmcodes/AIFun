// Wind, things rushing past in front, footfall debris, landing shake and the wooden score badge.
const wind = () => { const t = performance.now() / 1000; return 0.7 * Math.sin(0.9 * t) + 0.3 * Math.sin(2.3 * t + 1); };
const SWAY = [0, 0.004, 0.007, 0.011];       // lean of each tree layer: nearer trees move more

let shake = 0;                                // seconds of camera shake left
const calmView = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const HIGH = 160;                             // a tapped hop peaks near 130 px, a held jump near 188
let shakeSize = 0;                            // how far the view jumps about, in pixels
function jolt(peak, offVine) {
  if (calmView) return;
  shakeSize = offVine ? 14 : peak >= HIGH ? 5 : 2;
  shake = offVine ? 0.28 : 0.18;
}

const DIRT = ['#c7a57a', '#8b6b47', '#5a422c'];
const bits = (x, n, kind, speed) => {
  for (let i = 0; i < n; i++) puffs.push({
    x, y: FLOOR, kind, color: kind === 'leaf' ? '#c4803a' : DIRT[Math.floor(Math.random() * DIRT.length)],
    vx: -speed * (0.2 + Math.random()), vy: -40 - Math.random() * (kind === 'leaf' ? 150 : 90),
    size: 1.2 + Math.random() * 1.8, a: Math.random() * 6, life: 0.2 + Math.random() * (kind === 'leaf' ? 0.6 : 0.25),
  });
};

// a paw lands when its place in the stride wraps round: near hand, far hand, near foot, far foot
function footfalls(before, after) {
  [[0, 24], [SPLIT, 30], [0.5, -16], [0.5 + SPLIT, -8]].forEach(([offset, dx]) => {
    if ((after + offset) % 1 >= (before + offset) % 1) return;
    bits(MONKEY_X + dx, 3, 'dirt', 90);
    if (Math.random() < 0.2) bits(MONKEY_X + dx, 1, 'leaf', 120);
  });
}

function drawBits() {
  for (const p of puffs) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.kind === 'leaf') ctx.ellipse(p.x, Math.min(p.y, FLOOR), 5, 2.5, p.a + p.life * 9, 0, 7);
    else ctx.arc(p.x, Math.min(p.y, FLOOR), p.size, 0, 7);
    ctx.fill();
  }
}

// Blurred once, then reused. Browsers without canvas filters just draw them sharp.
let fringe;
function makeFringe() {
  const paint = (w, h, draw) => {
    const c = blank(w, h), g = c.getContext('2d');
    g.filter = 'blur(2.5px)';
    g.fillStyle = g.strokeStyle = '#0d1b17';
    g.lineCap = 'round';
    draw(g);
    return c;
  };
  const grass = () => paint(130, 90, g => {
    for (let i = 0; i < 11; i++) {
      const x = 30 + Math.random() * 70, tip = x + (Math.random() - 0.5) * 70, top = 20 + Math.random() * 45;
      g.beginPath(); g.moveTo(x - 4, 90); g.quadraticCurveTo(x, top + 15, tip, top); g.quadraticCurveTo(x + 6, top + 25, x + 4, 90); g.fill();
    }
  });
  const branch = () => paint(260, 130, g => {
    g.translate(40, 0);                        // room for leaves left of the stem, so nothing is sliced
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(90, 14, 190, 55 + Math.random() * 25); g.stroke();
    for (let i = 0; i < 34; i++) {
      const t = Math.random(), x = 190 * t + (Math.random() - 0.5) * 36, y = 8 + 62 * t * t + Math.random() * 26;
      g.beginPath(); g.ellipse(x, y, 13, 6, Math.random() * 3, 0, 7); g.fill();
    }
  });
  return { grass: [grass(), grass(), grass()], branch: [branch(), branch()] };
}

// sparse and uneven on purpose: most stretches have nothing in front
function foreground() {
  fringe ??= makeFringe();
  const at = travel * 1.7, SPAN = 430;        // faster than the ground, so it feels close
  for (let i = Math.floor(at / SPAN) - 1; i <= Math.floor((at + W) / SPAN) + 1; i++) {
    const r = n => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    if (r(0) < 0.3) continue;
    const x = i * SPAN + r(1) * 300 - at, hangs = r(2) < 0.35, art = fringe[hangs ? 'branch' : 'grass'];
    const img = art[Math.floor(r(3) * art.length)], size = 0.7 + r(4) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.translate(x, hangs ? -12 : HT + 8);
    ctx.rotate(wind() * (hangs ? 0.04 : 0.07));
    ctx.drawImage(img, -img.width * size / 2, hangs ? 0 : -img.height * size, img.width * size, img.height * size);
    ctx.restore();
  }
}

// a weathered plank for the score, painted once
let plank;
function makePlank() {
  const c = blank(256, 52), g = c.getContext('2d');
  const board = () => {
    g.beginPath();
    g.moveTo(6, 5); g.lineTo(120, 3); g.lineTo(244, 6); g.lineTo(247, 22); g.lineTo(243, 39);
    g.lineTo(130, 41); g.lineTo(8, 39); g.lineTo(4, 24); g.closePath();
  };
  const wood = g.createLinearGradient(0, 3, 0, 41);
  wood.addColorStop(0, '#9a7248'); wood.addColorStop(1, '#5e4128');
  g.shadowColor = 'rgba(15,10,5,0.45)'; g.shadowBlur = 7; g.shadowOffsetY = 3;
  g.fillStyle = wood; board(); g.fill();
  g.shadowColor = 'transparent';
  g.save(); board(); g.clip();
  for (let i = 0; i < 16; i++) {
    const y = 6 + Math.random() * 34, x = Math.random() * 200;
    g.strokeStyle = i % 3 ? 'rgba(45,28,14,0.35)' : 'rgba(225,190,140,0.25)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + (Math.random() - 0.5) * 5, x + 90, y); g.stroke();
  }
  g.restore();
  g.strokeStyle = '#2a170c'; g.lineWidth = 2; board(); g.stroke();
  for (const x of [13, 236]) { g.fillStyle = '#2f2a26'; g.beginPath(); g.arc(x, 22, 2.8, 0, 7); g.fill(); }
  return c;
}

function scoreBadge() {
  plank ??= makePlank();
  ctx.drawImage(plank, 4, 4);
  ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
  const text = `Score ${Math.floor(score)}   Best ${best}`;
  ctx.fillStyle = '#2a170c'; ctx.fillText(text, 129, 33, 200);
  ctx.fillStyle = '#fbeecb'; ctx.fillText(text, 128, 32, 200);
}
