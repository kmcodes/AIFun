// Procedural obstacles: every one is shaped afresh, within the same w x h box that is its hitbox.
// Uses shape(), oval() and rand() from index.html. Bottom-left corner is (0, 0); light from the right.
const VARIED = (() => {
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const count = (a, b) => Math.floor(rand(a, b + 1));
  const chance = p => Math.random() < p;
  const MOSS = ['#5c7a3a', '#6d8c3f', '#4e6b36'];

  function sprig(x, y, side) {                 // a small shoot with two leaves
    shape('#4e6b36', [[x, y], [x + side * 7, y - 7], [x + side * 8, y - 5], [x + side * 1, y + 2]]);
    oval(pick(MOSS), x + side * 10, y - 7, 4, 2.2);
    oval(pick(MOSS), x + side * 6, y - 10, 2.2, 3.5);
  }

  return {
    stump(w, h) {
      const bark = pick(['#3b2a1e', '#46321f', '#34281f']), lean = rand(0, w * 0.1);
      const l = lean, r = w - lean, broken = chance(0.4);
      const top = [[l, -h]];
      if (broken) {                            // splintered: a jagged edge instead of a sawn one
        const teeth = count(3, 5);
        for (let i = 1; i < teeth; i++) top.push([l + (r - l) * i / teeth, -h + (i % 2 ? rand(5, 11) : rand(0, 3))]);
      }
      top.push([r, -h + (broken ? rand(0, 6) : 0)]);
      shape(bark, [[-rand(4, 10), 3], [0, -rand(4, 10)], ...top, [w, -rand(4, 10)], [w + rand(4, 10), 3],
        [w * rand(0.6, 0.75), 0], [w * 0.5, 4], [w * rand(0.25, 0.4), 0]]);
      for (let i = count(2, 4); i > 0; i--) {  // grooves in the bark
        const x = rand(l + 3, r - 6), y = rand(-h * 0.75, -h * 0.35);
        shape('#251a12', [[x, y], [x + 2, y + rand(2, 6)], [x + rand(-1, 2), y + rand(10, h * 0.4)]]);
      }
      shape('rgba(255,214,140,0.3)', [[r - 3, -h + 8], [r, -h + 8], [w, -6], [w - 3, -6]]);
      if (!broken) {
        const mid = (l + r) / 2, half = (r - l) / 2, core = mid + rand(-3, 3);
        oval('#c49a68', mid, -h, half, 5);
        oval('#8a6540', core, -h, half * 0.6, 3);
        oval('#c49a68', core, -h, half * 0.4, 2);
        oval('#8a6540', core, -h, half * 0.15, 0.9);
      }
      if (chance(0.55)) { const side = pick([-1, 1]); sprig(side < 0 ? l + 1 : r - 1, -h * rand(0.3, 0.6), side); }
      if (chance(0.5)) for (let i = count(2, 4); i > 0; i--) oval(pick(MOSS), rand(0, w * 0.5), -rand(0, 7), rand(3, 6), rand(2, 4));
    },

    log(w, h) {
      const r = h / 2, bark = pick(['#4a3324', '#553a26', '#41342a']);
      shape(bark, [[r / 2, -h], [w * rand(0.3, 0.7), -h + rand(-1, 1.5)], [w - r / 2, -h], [w - r / 2, 0], [r / 2, 0]]);
      oval(bark, r / 2, -r, r / 2, r);
      for (let i = count(2, 4); i > 0; i--) {  // cracks
        const x = rand(r, w * 0.6), y = -h * rand(0.12, 0.8), long = rand(10, w * 0.4);
        shape('#2e2017', [[x, y], [x + long, y + rand(-1, 2.5)], [x, y + 2]]);
      }
      if (chance(0.5)) {                       // knot
        const x = rand(w * 0.25, w * 0.6), y = -h * rand(0.35, 0.65);
        oval('#2e2017', x, y, 4.5, 3.5); oval('#8a6540', x, y, 2, 1.5);
      }
      oval('#c49a68', w - r / 2, -r, r / 2, r);
      oval('#8a6540', w - r / 2, -r, r / 3, r * 0.65);
      oval('#c49a68', w - r / 2, -r, r / 5, r * 0.4);
      oval('#8a6540', w - r / 2, -r, r / 11, r * 0.15);
      for (let i = count(1, 6); i > 0; i--) oval(pick(MOSS), rand(r, w - r), -h + rand(0, 2), rand(3, 8), rand(2.5, 4.5));
      if (chance(0.4)) {                       // little bracket mushrooms on the side
        const x = rand(w * 0.2, w * 0.6);
        for (let i = count(1, 3); i > 0; i--) oval('#e0b070', x + i * 6, -h * 0.3 - i % 2 * 4, 4.5, 3, Math.PI, 2 * Math.PI);
      }
    },

    toadstools(w, h) {
      const [cap, dot] = pick([['#a8332c', '#fbf1dc'], ['#a8332c', '#fbf1dc'], ['#c4662a', '#fbe3b0'], ['#8c5a8a', '#efe2f0'], ['#b98a4a', '#f6ead0']]);
      const one = (cx, top, rx) => {
        const bend = rand(-rx * 0.15, rx * 0.15);
        shape('#efe2c6', [[cx - rx * 0.28, 0], [cx + bend - rx * 0.18, -top * 0.6], [cx + bend + rx * 0.18, -top * 0.6], [cx + rx * 0.28, 0]]);
        oval(cap, cx + bend, -top * 0.55, rx, top * 0.45, Math.PI, 2 * Math.PI);
        const dots = count(2, 4);
        for (let i = 0; i < dots; i++)
          oval(dot, cx + bend + rx * (-0.6 + 1.2 * (i + rand(0.2, 0.8)) / dots), -top * rand(0.64, 0.84), rx * rand(0.08, 0.14), rx * rand(0.07, 0.11));
      };
      const big = w * rand(0.33, 0.38), flip = chance(0.5), at = x => flip ? w - x : x;
      one(at(big), h, big);
      one(at(w * 0.77), h * rand(0.5, 0.75), w * 0.23);
      if (chance(0.5)) one(at(w * rand(0.55, 0.65)), h * rand(0.28, 0.4), w * 0.13);
    },

    rock(w, h) {
      const [base, light] = pick([['#5d6668', '#8d9694'], ['#6b6258', '#9a8f80'], ['#54605a', '#849188']]);
      const n = count(4, 6), peak = count(1, n - 2), top = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), x = w * (0.06 + 0.88 * t) + (i && i < n - 1 ? rand(-0.04, 0.04) * w : 0);
        const y = i === peak ? h : h * (i === 0 || i === n - 1 ? rand(0.35, 0.65) : rand(0.72, 0.96));
        top.push([x, -y]);
      }
      shape(base, [[0, 2], ...top, [w, 2]]);
      shape(light, [...top.slice(peak), [w, 2], [w * rand(0.65, 0.82), 2]]);     // lit face
      const [ax, ay] = top[peak];
      shape('#3f4749', [[ax - w * 0.1, ay * 0.6], [ax, ay * 0.45], [ax - w * 0.04, ay * 0.15]]);
      if (chance(0.7)) {                       // moss cap on the shaded side
        const cap = top.slice(0, peak + 1);
        shape(pick(MOSS), [...cap, ...cap.map(([x, y]) => [x + 2, y + rand(4, h * 0.3)]).reverse()]);
      }
      if (chance(0.5)) oval(base, w + rand(-2, 3), 0, rand(4, 7), rand(3, 5));
    },

    hedgehog(w, h) {
      const [coat, face] = pick([['#94603f', '#c9a47c'], ['#7d5138', '#bd9670'], ['#a57650', '#d8b890']]);
      const cx = w * 0.58, spikes = [[w * 0.14, 0]], n = 2 * count(8, 13), depth = rand(0.7, 0.84);
      for (let i = 0; i <= n; i++) {
        const a = Math.PI * (1 - i / n), r = i === n / 2 ? 1 : i % 2 ? rand(0.9, 1) : depth;
        spikes.push([cx + Math.cos(a) * w * 0.42 * r, -Math.sin(a) * h * r]);
      }
      spikes.push([w, 0]);
      shape(coat, spikes);
      for (let i = count(6, 12); i > 0; i--) {
        const a = rand(0.3, 2.4), r = rand(0.35, 0.7), x = cx + Math.cos(a) * w * 0.4 * r, y = -Math.sin(a) * h * r;
        shape('#5c3a26', [[x, y], [x + 5, y - 3], [x + 2, y + 1]]);
      }
      shape(face, [[0, -h * 0.22], [w * 0.22, -h * 0.62], [w * 0.36, -h * 0.3], [w * 0.3, 0], [w * 0.14, -h * 0.05]]);
      oval('#1c130d', 1, -h * 0.22, 2.5, 2.5);
      oval('#1c130d', w * 0.19, -h * 0.38, 2, 2);
      oval('#3b2a1e', w * 0.34, 1, 4, 2.5);
      oval('#3b2a1e', w * 0.78, 1, 4, 2.5);
      if (chance(0.45)) oval(pick(['#c4803a', '#a8332c', '#bca448']), rand(cx - w * 0.15, cx + w * 0.15), -h * 0.92, 6, 3);   // a leaf it picked up
    },
  };
})();
