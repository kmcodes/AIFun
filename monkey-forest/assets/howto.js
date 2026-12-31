// The comic card that explains vines: three ink panels, shown once before the first gorge.
function vineHowTo() {
  const INK = '#2a170c', PAPER = '#fbf6e6', PW = 186, PH = 196;

  const path = (points, width = 2.5) => {
    ctx.strokeStyle = INK; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  };
  const curve = (from, c1, c2, to, width = 2.5) => {
    ctx.strokeStyle = INK; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...from); ctx.bezierCurveTo(...c1, ...c2, ...to); ctx.stroke();
  };
  const round = (x, y, rx, ry = rx, fill = PAPER, turn = 0) => {
    ctx.fillStyle = fill; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, 7); ctx.fill(); ctx.stroke();
  };
  const arrow = (from, c, to) => {
    curve(from, c, c, to, 3);
    const a = Math.atan2(to[1] - c[1], to[0] - c[0]);
    path([-0.5, 0, 0.5].map(d => d ? [to[0] - 10 * Math.cos(a + d), to[1] - 10 * Math.sin(a + d)] : to), 3);
  };

  // cliffs with hatched sides and water between them
  const gorge = () => {
    for (const [edge, side] of [[52, -1], [134, 1]]) {
      const far = side < 0 ? 0 : PW;
      path([[far, 148], [edge, 148], [edge - side * 7, 166], [edge - side * 3, PH]], 3);
      for (let i = 0; i < 4; i++) path([[edge + side * (6 + i * 10), 154], [edge + side * (12 + i * 10), 166]], 1.5);
    }
    for (const [x, y] of [[66, 180], [92, 187], [78, 193]]) curve([x, y], [x + 7, y - 5], [x + 13, y + 5], [x + 20, y], 1.5);
  };
  const vine = (to) => {
    path([[52, 13], [132, 6]], 6);                                 // the branch
    for (const [x, y] of [[60, 8], [112, 4], [128, 10]]) round(x, y, 11, 5, PAPER, -0.3);
    curve([93, 10], [93, 40], [to[0], to[1] - 40], to, 3);
  };

  // (x, y) is the middle of the body; hands and feet are where the limbs end
  const monkey = (x, y, hands, feet, tilt = 0, face = 5) => {
    curve([x - 5, y + 10], [x - 34, y + 22], [x - 30, y - 8], [x - 20, y + 1]);          // tail
    const at = (dx, dy) => [x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y + dx * Math.sin(tilt) + dy * Math.cos(tilt)];
    for (const f of feet) { curve(at(-2, 9), at(2, 20), f, f, 4); round(f[0] + 2, f[1], 5, 3); }
    round(x, y, 10, 14, PAPER, tilt);
    const [hx, hy] = at(face, -23);
    round(hx - 12, hy, 5); round(hx + 11, hy, 5);                   // ears
    round(hx, hy, 12);
    round(hx + 3, hy + 4, 8, 6);                                    // muzzle
    for (const dx of [0, 7]) round(hx + dx, hy - 3, 1.2, 1.2, INK);
    curve([hx - 1, hy + 6], [hx + 1, hy + 9], [hx + 5, hy + 9], [hx + 7, hy + 6], 1.5);  // grin
    for (const h of hands) { curve(at(1, -8), at(8, -8), h, h, 4); round(h[0], h[1], 4); }
  };

  const panels = [
    ['1. Jump and', 'KEEP HOLDING', () => {
      gorge(); vine([78, 92]);
      monkey(42, 101, [[70, 89], [62, 100]], [[30, 126], [48, 128]], 0.25);
      arrow([14, 143], [14, 108], [28, 90]);
    }],
    ['2. Grab on', 'and swing', () => {
      gorge(); vine([93, 76]);
      monkey(88, 110, [[93, 72], [93, 84]], [[79, 137], [98, 135]], 0, -9);
      arrow([50, 126], [93, 160], [138, 124]);
      for (const [x, y] of [[50, 90], [44, 102], [54, 113]]) path([[x, y], [x + 16, y]], 1.5);
    }],
    ['3. LET GO', 'on the way up!', () => {
      gorge(); vine([122, 92]);
      monkey(144, 90, [[161, 62], [133, 63]], [[125, 111], [143, 118]], 0.4);
      arrow([106, 50], [146, 14], [176, 54]);
      for (const [x, y] of [[112, 82], [108, 96], [114, 108]]) path([[x, y], [x + 11, y - 3]], 1.5);
    }],
  ];

  ctx.save();
  ctx.fillStyle = 'rgba(10,20,17,0.65)';
  ctx.fillRect(0, 0, W, HT);
  ctx.fillStyle = PAPER;
  ctx.fillRect(12, 56, 616, 372);
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.strokeRect(12, 56, 616, 372);

  const write = (text, x, y, size, color = INK, room = PW) => {
    ctx.font = `bold ${size}px "Comic Sans MS", "Comic Neue", system-ui`;
    ctx.fillStyle = color; ctx.textAlign = 'center';
    ctx.fillText(text, x, y, room);
  };
  ctx.font = 'bold 30px "Comic Sans MS", "Comic Neue", system-ui';
  ctx.fillStyle = '#a8332c'; ctx.textAlign = 'center';
  ctx.fillText('How to swing on vines', W / 2, 98);

  panels.forEach(([first, second, art], i) => {
    const x = 26 + i * (PW + 15);
    write(first, x + PW / 2, 338, 18);
    write(second, x + PW / 2, 362, 18);
    ctx.save();
    ctx.translate(x, 114);
    ctx.lineWidth = 3; ctx.strokeStyle = INK;
    ctx.strokeRect(0, 0, PW, PH);
    ctx.beginPath(); ctx.rect(0, 0, PW, PH); ctx.clip();
    art();
    ctx.restore();
  });

  write('Hang on too long = SPLASH!', W / 2, 394, 17, '#a8332c', 590);
  if (performance.now() - helpAt >= 700) write('Tap or press Space', W / 2, 417, 15, '#6b6f5c');
  ctx.restore();
}
