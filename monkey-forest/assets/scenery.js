// Procedural forest: the painters from forest.py, run on demand so the background never repeats.
// Optional. index.html falls back to the PNG layers without it (press B to compare).
const Scenery = (() => {
  const HT = 480, FLOOR = 400, CHUNK = 640, MARGIN = 180;   // MARGIN exceeds half the widest tree
  const SEED = Math.random() * 2 ** 32 >>> 0;                // a different forest every visit

  // the same (layer, index) always gives the same numbers, so a tree split over two chunks matches
  function random(layer, i) {
    let s = (SEED ^ Math.imul(layer + 1, 0x9e3779b1) ^ Math.imul(i | 0, 0x85ebca6b)) >>> 0;
    const next = () => {                                     // mulberry32
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    next();
    return (a = 0, b = 1) => a + next() * (b - a);
  }

  // smooth noise in -1..1 along the world, for hills and for groves and clearings
  function noise(layer, x, length) {
    const u = x / length, i = Math.floor(u), f = u - i;
    const a = random(layer + 100, i)(-1, 1), b = random(layer + 100, i + 1)(-1, 1);
    return a + (b - a) * f * f * (3 - 2 * f);
  }

  let g;                                                     // canvas being painted
  function poly(points, color) {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.fill();
  }
  function oval(x, y, rx, ry, color) {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
  }

  // [underside, sunlit] for the two nearest rows of trees; far ones stay flat in the haze
  const TONES = { '#1e362f': ['#182e28', '#46643c'], '#547c76': ['#4c746e', '#7d9c80'] };

  function leaves(r, cx, cy, rx, ry, count, size, color) {
    const all = [];
    for (let n = 0; n < count; n++) {
      const a = r(0, 6.283), d = Math.sqrt(r()), s = size * r(0.6, 1.3);
      all.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, s, Math.cos(a) * d, Math.sin(a) * d]);
    }
    const tones = TONES[color];
    if (tones) for (const [x, y, s, , v] of all) if (v > 0.25) oval(x - 1, y + s * 0.6, s, s * 0.75, tones[0]);
    for (const [x, y, s] of all) oval(x, y, s, s * 0.75, color);
    if (tones) for (const [x, y, s, u, v] of all) if (u - v > 0.55) oval(x + 1, y - 1, s * 0.7, s * 0.5, tones[1]);
  }

  const TREES = {
    fir(r, x, base, h, color) {
      poly([[x - h * 0.025, base], [x - h * 0.012, base - h * 0.5], [x + h * 0.012, base - h * 0.5], [x + h * 0.025, base]], color);
      for (let k = 0; k < 7; k++) {
        const top = base - h + h * 0.11 * k, low = top + h * 0.23, w = h * (0.06 + 0.031 * k) * r(0.8, 1.15);
        poly([[x, top], [x + w * 0.45, low - h * 0.07], [x + w, low], [x + w * 0.35, low - h * 0.035],
          [x, low + h * 0.012], [x - w * 0.35, low - h * 0.035], [x - w, low], [x - w * 0.45, low - h * 0.07]], color);
        if (!TONES[color]) continue;
        const [under, lit] = TONES[color];
        poly([[x - w, low], [x - w * 0.35, low - h * 0.035], [x, low + h * 0.012], [x + w * 0.35, low - h * 0.035],
          [x + w, low], [x, low - h * 0.022]], under);
        poly([[x + 1, top + h * 0.03], [x + w * 0.45, low - h * 0.07], [x + w * 0.85, low - h * 0.012], [x + w * 0.2, low - h * 0.075]], lit);
      }
    },
    oak(r, x, base, h, color, bark = color) {
      const fork = base - h * 0.36;
      poly([[x - h * 0.07, base], [x - h * 0.035, base - h * 0.08], [x - h * 0.03, fork], [x + h * 0.03, fork],
        [x + h * 0.035, base - h * 0.08], [x + h * 0.07, base]], bark);
      for (const [dx, dy] of [[-0.27, -0.62], [-0.08, -0.75], [0.14, -0.72], [0.28, -0.56]]) {
        const tx = x + dx * h, ty = base + dy * h;
        poly([[x - h * 0.022, fork + h * 0.03], [tx - h * 0.006, ty], [tx + h * 0.006, ty], [x + h * 0.022, fork + h * 0.03]], bark);
      }
      for (const [dx, dy, rx, ry] of [[-0.24, -0.58, 0.19, 0.15], [0.24, -0.56, 0.19, 0.15], [-0.11, -0.76, 0.2, 0.17],
        [0.13, -0.77, 0.19, 0.16], [0, -0.62, 0.22, 0.16]])
        leaves(r, x + dx * h + r(-0.04, 0.04) * h, base + dy * h + r(-0.04, 0.04) * h, rx * h, ry * h, 38, h * 0.042, color);
    },
    birch(r, x, base, h, color, pale) {
      const lean = r(-0.05, 0.05) * h;
      poly([[x - h * 0.024, base], [x + lean - h * 0.006, base - h * 0.9], [x + lean + h * 0.006, base - h * 0.9], [x + h * 0.024, base]], pale);
      for (let k = 0; k < 5; k++) {
        const t = 0.08 + k * 0.1 + r(-0.02, 0.02), nx = x + lean * t / 0.9, ny = base - h * t;
        poly([[nx - h * 0.018 * (1 - t), ny], [nx + h * 0.004, ny - 2], [nx + h * 0.004, ny + 2]], color);
      }
      for (let k = 0; k < 11; k++) {
        const t = 0.42 + 0.055 * k, spread = h * 0.17 * (1 - Math.abs(t - 0.66) * 1.4);
        leaves(r, x + lean * t / 0.9 + r(-spread, spread) * 0.7, base - h * t, spread * 0.6, h * 0.05, 17, h * 0.019, color);
      }
    },
    poplar(r, x, base, h, color, bark = color) {
      poly([[x - h * 0.022, base], [x - h * 0.012, base - h * 0.3], [x + h * 0.012, base - h * 0.3], [x + h * 0.022, base]], bark);
      for (let k = 0; k < 9; k++) {
        const t = k / 8, w = h * 0.12 * Math.sin(Math.PI * (0.16 + 0.78 * t));
        leaves(r, x, base - h * (0.18 + 0.76 * t), w, h * 0.07, 24, h * 0.026, color);
      }
    },
    trunk(r, x, base, h, color, bark) {                      // old trunk running out of frame
      const w = r(10, 16);
      poly([[x - w * 1.6, 392], [x - w, 370], [x - w * 0.6, 0], [x + w * 0.6, 0], [x + w, 370], [x + w * 1.6, 392]], bark);
      for (let k = 0; k < 3; k++) {
        const y = r(40, 230), side = r() < 0.5 ? -1 : 1, reach = r(30, 60);
        poly([[x, y], [x + side * reach, y - reach * 0.55], [x + side * reach, y - reach * 0.55 + 3], [x, y + 11]], bark);
      }
    },
  };

  // call paint(x, r) for every item of a jittered row that can reach into [from, to]
  function row(layer, spacing, jitter, from, to, paint) {
    for (let i = Math.floor((from - MARGIN) / spacing); i * spacing < to + MARGIN; i++) {
      const r = random(layer, i);
      paint(i * spacing + r(-jitter, jitter), r, i);
    }
  }

  function ridge(layer, from, to, base, amp, color) {
    const points = [];
    for (let x = Math.floor(from / 4) * 4 - 4; x <= to + 8; x += 4)
      points.push([x, base + amp * (noise(layer, x, 140) + 0.4 * noise(layer + 10, x, 55))]);
    poly([...points, [points[points.length - 1][0], HT], [points[0][0], HT]], color);
  }

  // [trunk line, heights, spacing, colour, hill height]
  const FAR = [
    [318, [60, 120], 20, '#acc4c8', 14],
    [338, [90, 165], 31, '#84a6a8', 13],
    [362, [110, 205], 52, '#547c76', 11],
  ];
  const SPECKS = ['#523e2c', '#927040', '#a0643a', '#5c6038'];

  const PAINT = [
    ...FAR.map(([base, [low, high], spacing, color, amp], n) => (from, to) => {
      row(n, spacing, spacing * 0.3, from, to, (x, r) => {
        const grove = noise(n + 20, x, 420);                 // tall stands, short stretches, gaps
        if (r() < 0.04 - 0.3 * Math.min(0, grove + 0.3)) return;
        const h = r(low, high) * (1 + 0.22 * grove), pick = r(), fir = 0.4 + 0.3 * noise(n + 30, x, 700);
        const kind = pick < fir ? 'fir' : pick < fir + (1 - fir) * 0.5 ? 'oak' : pick < fir + (1 - fir) * 0.8 ? 'birch' : 'poplar';
        TREES[kind](r, x, base, kind === 'oak' ? h * 0.85 : kind === 'birch' ? h * 0.95 : h, color, kind === 'birch' ? '#c4d4d4' : color);
      });
      ridge(n, from, to, base - 8, amp, color);
    }),
    (from, to) => {                                          // near trees
      row(3, 185, 35, from, to, (x, r, i) => {
        const kinds = ['oak', 'fir', 'birch', 'trunk', 'poplar'];
        // steps of 1 to 3 through five kinds: neighbours never match
        const kind = kinds[((2 * i + Math.floor(r(0, 2))) % 5 + 5) % 5];
        const [low, high] = { oak: [190, 265], fir: [145, 260], birch: [200, 275], poplar: [180, 255], trunk: [0, 0] }[kind];
        TREES[kind](r, x, 390, r(low, high), '#1e362f', kind === 'birch' ? '#969c8c' : '#2c2e28');
      });
      ridge(3, from, to, 384, 4, '#1e362f');
    },
    (from, to) => {                                          // ground
      const left = from - MARGIN, width = to - from + 2 * MARGIN;
      poly([[left, FLOOR - 14], [left + width, FLOOR - 14], [left + width, HT], [left, HT]], '#70583e');
      poly([[left, FLOOR - 14], [left + width, FLOOR - 14], [left + width, FLOOR - 6], [left, FLOOR - 6]], '#485232');
      row(4, 9, 14, from, to, (x, r) => {
        const y = r(FLOOR - 4, HT - 4), s = 0.5 + (y - FLOOR + 14) / 70;
        oval(x, y, r(4, 9) * s, 2.2 * s, SPECKS[Math.floor(r(0, SPECKS.length))]);
      });
    },
  ];
  const RIM = [[1, 0.30], [2, 0.45], [2, 0.60], [3, 0.80]];  // warm edge on whatever faces right

  const canvas = width => Object.assign(document.createElement('canvas'), { width, height: HT });

  function build(n, k) {
    const from = k * CHUNK, pad = 4;                         // pad keeps the rim off the cut edges
    const art = canvas(CHUNK + 1 + 2 * pad);
    g = art.getContext('2d');
    g.translate(pad - from, 0);
    PAINT[n](from - pad, from + CHUNK + 1 + pad);
    if (RIM[n]) {
      const [width, strength] = RIM[n], shape = canvas(art.width);
      shape.getContext('2d').drawImage(art, 0, 0);        // the silhouette before any light
      g.setTransform(1, 0, 0, 1, 0, 0);
      // the edge facing dx, tinted: warm where it faces the sun, cool on the far side
      const edge = (color, dx, alpha) => {
        const lit = canvas(art.width), l = lit.getContext('2d');
        l.drawImage(shape, 0, 0);
        l.globalCompositeOperation = 'source-in';
        l.fillStyle = color;
        l.fillRect(0, 0, lit.width, HT);
        l.globalCompositeOperation = 'destination-out';
        l.drawImage(shape, -dx, 0);
        g.globalAlpha = alpha;
        g.drawImage(lit, 0, 0);
      };
      edge('#ffd68c', width, strength);
      edge('#162a44', -width - 1, strength * 0.3);
    }
    const out = canvas(CHUNK + 1);                           // 1px overlap hides the join
    out.getContext('2d').drawImage(art, -pad, 0);
    return out;
  }

  const cache = PAINT.map(() => new Map());
  let spare = true;                                          // at most one look-ahead chunk a frame
  function get(n, k) {
    if (!cache[n].has(k)) cache[n].set(k, build(n, k));
    return cache[n].get(k);
  }

  return {
    newFrame() { spare = true; },
    draw(ctx, n, offset) {
      const first = Math.floor((offset - 8) / CHUNK), last = Math.floor((offset + CHUNK + 8) / CHUNK);      // 8: room to sway
      for (let k = first; k <= last; k++) ctx.drawImage(get(n, k), k * CHUNK - offset, 0);
      if (spare && !cache[n].has(last + 1)) { get(n, last + 1); spare = false; }
      for (const k of cache[n].keys()) if (k < first) cache[n].delete(k);
    },
  };
})();
