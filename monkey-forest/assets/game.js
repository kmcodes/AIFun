// Keep the current session playable when storage is blocked or full.
function readSetting(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function saveSetting(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Session only. */ }
}

const muteButton = document.getElementById('mute');
let muted = readSetting('muted') === '1', master;
function setMuted(value) {
  muted = value;
  saveSetting('muted', muted ? '1' : '0');
  muteButton.textContent = muted ? 'Sound off (M)' : 'Sound on (M)';
  muteButton.setAttribute('aria-pressed', muted);
  if (master) master.gain.value = muted ? 0 : 1;    // also silences a screech already playing
}
setMuted(muted);
muteButton.addEventListener('click', () => { setMuted(!muted); muteButton.blur(); });

// Android can turn the screen for a full-screen page, even with rotation locked. iPhones can't.
const fullButton = document.getElementById('full');
// Android covers the top of a new full screen with its own notice; wait it out, with bananas.
const WAIT = 4000;
let readyUntil = 0, juggled = 3;
fullButton.hidden = !(document.documentElement?.requestFullscreen && typeof screen !== 'undefined' && screen.orientation?.lock);
fullButton.addEventListener('click', async () => {
  startAudio();
  try {
    await document.documentElement.requestFullscreen();
    await screen.orientation.lock('landscape');
    readyUntil = performance.now() + WAIT;
    juggled = 3;
  } catch {
    fullButton.hidden = true;
    document.exitFullscreen().catch(() => {});
  }
});

let state = 'ready', travel = 0, overAt = 0, audio, director, rig;
let best = Number(readSetting('monkeyBest')) || 0;
let score, record, cleared, eaten, resultTitle, bonus, bonusTime;
let y, vy, speed, held, released, swing, fly, jumpBuffer, activeInput;
let stumps, gap, bananas, bananaGap, vines, gorgeGap, lastPattern, puffs;
let timeAtCap, sequenceLeft, peak = 0, vined = false;    // of the current jump: highest point, and whether off a vine
let vineHelpSeen = false, helpAt = 0;           // the how-to card shows once per visit
const seenEvents = new Set();                   // until two are seen, events come early
const ONLY = new URLSearchParams(location.search).get('event');   // ?event=vines to try one event
const rand = (a, b) => a + Math.random() * (b - a);
const leaves = Array.from({ length: 14 }, () => ({ x: rand(0, W), y: rand(0, HT), v: rand(25, 60), a: rand(0, 6) }));

function reset() {
  y = FLOOR; vy = 0; speed = 240;
  released = held = false; swing = fly = null; jumpBuffer = 0;
  director = Director.createDirector(Math.random, ONLY, seenEvents);
  bananas = []; bananaGap = 0; lastPattern = null;
  vines = []; gorgeGap = 0;
  stumps = []; gap = 300; lastKind = null;
  timeAtCap = sequenceLeft = peak = shake = 0;
  vined = false;
  score = cleared = eaten = bonusTime = 0; record = false;
  rig = newRig(); puffs = [];
}

// width and height ranges are also the hitbox, so each drawing fills its box
const KINDS = {
  stump: [[26, 36], [30, 46]],
  log: [[62, 80], [24, 30]],
  toadstools: [[46, 58], [34, 46]],
  rock: [[44, 60], [24, 36]],
  hedgehog: [[42, 50], [24, 30]],
};
let lastKind;
function obstacle(kind, x) {
  const [w, h] = KINDS[kind];
  const o = { kind, x, w: rand(...w), h: rand(...h) };
  o.sprite = sprite(o);
  return o;
}

reset();

// decoded up front (no click needed for that), so the very first jump is heard
const hoots = [];
for (const url of SOUNDS.chimp) {
  const bytes = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0));
  new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes.buffer).then(buffer => hoots.push(buffer));
}

function screech() {                        // a chimp hoot, never pitched quite the same twice
  if (!audio || !hoots.length) return;
  const source = audio.createBufferSource(), gain = audio.createGain();
  source.buffer = hoots[Math.floor(Math.random() * hoots.length)];
  source.playbackRate.value = rand(0.94, 1.08);
  gain.gain.value = 0.55;
  source.connect(gain).connect(master);
  source.start();
}
function gameOverSound() {                   // a wooden bonk, then three falling notes
  if (!audio) return;
  const t = audio.currentTime;
  const note = (type, start, length, from, to, level) => {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t + start);
    osc.frequency.exponentialRampToValueAtTime(to, t + start + length);
    gain.gain.setValueAtTime(0.001, t + start);
    gain.gain.exponentialRampToValueAtTime(level, t + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + start + length);
    osc.connect(gain).connect(master);
    osc.start(t + start); osc.stop(t + start + length);
  };
  note('sine', 0, 0.18, 190, 60, 0.6);       // bonk
  note('triangle', 0.28, 0.22, 392, 385, 0.3);
  note('triangle', 0.52, 0.22, 330, 323, 0.3);
  note('triangle', 0.76, 0.6, 262, 196, 0.3);        // the last one sags
}

function blip(pitch = 1) {
  if (!audio) return;
  const t = audio.currentTime, osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.setValueAtTime(880 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(1320 * pitch, t + 0.08);
  gain.gain.setValueAtTime(0.18, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.12);
}

// a random pattern, never the same twice running
function bananaGroup(x, overObstacle) {
  const names = Object.keys(Bananas.PATTERNS).filter(n => n !== lastPattern && (!overObstacle || Bananas.PATTERNS[n].overObstacle));
  lastPattern = names[Math.floor(Math.random() * names.length)];
  bananas.push(...Bananas.pattern(lastPattern, x, speed, Math.random() < 0.5));
}

function jump() {
  vy = -Jump.VELOCITY;
  released = !held;
  jumpBuffer = 0;
  rig.squash = -0.18; rig.squashV = 3.5;      // a dip and spring, drawn only: the jump itself isn't delayed
  screech();
}

function startAudio() {                      // browsers allow sound only after a key or tap
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(audio.destination);
  }
  audio.resume();
}

let beat = 0;
function tick() {                            // one rising pip for each countdown number
  const n = Math.ceil((readyUntil - performance.now()) / 1000);
  if (n > 0 && n !== beat) blip(1 + (4 - n) * 0.2);
  beat = Math.max(0, n);
}

function press(input) {
  if (activeInput != null || document.hidden) return;
  startAudio();
  if (performance.now() < readyUntil) {      // not playing yet: just more bananas
    juggled = Math.min(12, juggled + 1);
    screech();
    return;
  }
  if (state === 'over' && performance.now() - overAt < 700) return;      // don't skip the results by accident
  if (state === 'help') {
    if (performance.now() - helpAt < 700) return;       // a tap meant as a jump mustn't skip it
    state = 'playing';
    held = false;
    released = true;
    last = undefined;
    return;
  }
  activeInput = input;
  if (state === 'paused') {
    state = 'playing';
    held = true;
    last = undefined;
    return;
  }
  if (state !== 'playing') { reset(); state = 'playing'; }
  held = true;
  if (Vine.canJump({ y, swing, fly }, vines)) jump();
  else if (!swing && vy > 0) jumpBuffer = 0.1;
}

function release(input) {
  if (activeInput !== input) return;
  activeInput = null;
  held = false;
  released = true;
}

function pause() {
  activeInput = null;
  if (state !== 'playing') return;
  state = 'paused';
  jumpBuffer = 0;
  pending = 0;
}

// P or the button. Unlike a tap it doesn't count as holding, so a vine grip stays as it was.
const pauseButton = document.getElementById('pause');
function togglePause() {
  if (state !== 'paused') return pause();
  state = 'playing';
  last = undefined;
}
pauseButton.addEventListener('click', () => { togglePause(); pauseButton.blur(); });

addEventListener('keydown', e => {
  if (e.code === 'KeyP' && !e.repeat) togglePause();
  if (e.code === 'KeyM' && !e.repeat) setMuted(!muted);
  if (e.code === 'KeyB' && !e.repeat) {
    procedural = !procedural;
    saveSetting('monkeyScenery', procedural ? 'procedural' : 'classic');
  }
  if (e.code === 'Space' && ![muteButton, pauseButton, fullButton].includes(e.target)) { e.preventDefault(); if (!e.repeat) press('Space'); }
});
addEventListener('pointerdown', e => { if (![muteButton, pauseButton, fullButton].includes(e.target)) press(e.pointerId); });
addEventListener('keyup', e => { if (e.code === 'Space') release('Space'); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => release(e.pointerId));
addEventListener('blur', pause);
// nobody can play while turning the phone over
matchMedia('(orientation: portrait)').addEventListener('change', () => { if (matchMedia('(pointer: coarse)').matches) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

function gameOver(title = 'Bonk!') {
  resultTitle = title;
  if (state === 'over') return;
  state = 'over';
  overAt = performance.now();
  gameOverSound();
  record = Math.floor(score) > best;
  if (record) { best = Math.floor(score); saveSetting('monkeyBest', best); }
}

function update(dt) {
  if (state === 'over' || state === 'paused' || state === 'help' || dt <= 0) return;
  bonusTime = Math.max(0, bonusTime - dt);
  const run = state === 'playing' ? speed : 240;
  const m = { y, vy, released, held, swing, fly };
  const { dx, impact, grabbed } = Vine.advance(m, vines, dt, run);     // also scrolls the gorges
  ({ y, vy, released, swing, fly } = m);
  if (grabbed) screech();
  const pace = dx / dt;
  travel += dx;
  peak = Math.max(peak, FLOOR - y);
  if (swing) vined = true;
  for (const l of leaves) {
    l.x = (l.x - (l.v + pace / 3 - 30 * wind()) * dt + W + 20) % (W + 20);
    l.y = (l.y + l.v * dt) % HT;
    l.a += 3 * dt;
  }
  for (const p of puffs) { p.x += (p.vx - pace) * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; }
  puffs = puffs.filter(p => p.life > 0);

  if (jumpBuffer > 0) {
    if (impact && Vine.canJump({ y, swing, fly }, vines)) jump();
    else jumpBuffer -= dt;
  }
  if (impact) {
    for (let i = 0; i < 16; i++) puffs.push({ x: MONKEY_X, y: FLOOR, color: 'rgba(206,172,128,0.7)', size: 3, vx: rand(-140, 140), vy: rand(-150, -30), life: rand(0.2, 0.5) });
    bits(MONKEY_X, 3, 'leaf', 140);
    jolt(peak, vined);
    peak = 0;
    vined = false;
  }
  const stride = rig.phase;
  animate(dt, pace, impact);
  shake = Math.max(0, shake - dt);
  if (y === FLOOR && !swing && !impact) footfalls(stride, rig.phase);
  if (state !== 'playing') return;

  speed = Math.min(430, speed + 4 * dt);
  if (speed === 430) timeAtCap += dt;
  score += dt * 10;
  director.update(dt);
  if (!director.obstacles) sequenceLeft = 0;
  if (y > FLOOR + 60) return gameOver('Into the gorge!');            // fell into a gorge
  if (director.event === 'vines' && director.phase === 'event') {
    gorgeGap -= dx;
    if (gorgeGap <= 0) {
      vines.push(Vine.create(SPAWN_X));
      gorgeGap = Vine.GAP + 330;             // gorge, then a run-up to the next
    }
    gap = 330;
  }
  vines = vines.filter(v => v.x + Vine.GAP > -20 || v === swing);
  // explain vines once, when the first gorge is in sight and the monkey is on the ground
  if (!vineHelpSeen && y === FLOOR && vines.some(v => v.x < W - 100 && v.x > MONKEY_X)) {
    vineHelpSeen = true;
    state = 'help';
    helpAt = performance.now();
    activeInput = null;
    jumpBuffer = pending = 0;
    return;
  }
  if (vines.some(v => v.x + Vine.GAP > W - 200)) gap = Math.max(gap, 330);      // clear ground past a gorge
  if (director.event === 'shower' && director.phase === 'event') {
    bananaGap -= speed * dt;
    if (bananaGap <= 0) {
      bananaGroup(SPAWN_X, false);
      bananaGap = speed * rand(1.3, 1.8);
    }
    gap = speed * 1.5;                       // room after the last bananas before obstacles return
  }
  if (director.obstacles) gap -= dx;
  if (director.obstacles && gap <= 0) {
    const others = Object.keys(KINDS).filter(k => k !== lastKind);      // never the same twice in a row
    lastKind = others[Math.floor(Math.random() * others.length)];
    const o = obstacle(lastKind, SPAWN_X);
    stumps.push(o);
    const rush = director.event === 'rush';
    if (!rush && Math.random() < 0.35) bananaGroup(o.x + o.w / 2, true);
    // Gradually introduce pairs and triples, with a longer recovery after each.
    if (rush) {
      sequenceLeft = 0;
      gap = speed * Director.RUSH_GAP;
    } else if (timeAtCap > 0) {
      if (!sequenceLeft && Math.random() < Math.min(0.65, timeAtCap / 60))
        sequenceLeft = timeAtCap > 30 ? 3 : 2;
      if (sequenceLeft > 0) {
        sequenceLeft--;
        gap = sequenceLeft ? speed * Director.RUSH_GAP : rand(450, 500);
      } else gap = rand(360, 530);
    } else gap = rand(330, 560);
  }
  for (const s of stumps) {
    s.x -= dx;
    if (Jump.hits(y, s)) return gameOver();
  }
  for (const b of bananas) b.x -= dx;
  const got = Bananas.collect(bananas, y);
  bananas = got.list.filter(b => b.x > -20);
  if (got.bonus) { bonus = got.bonus; bonusTime = 1; }
  if (got.taken) { eaten += got.taken; score += got.points; blip(); }
  for (const s of stumps)
    if (!s.passed && s.x + s.w < MONKEY_X - 15) { s.passed = true; cleared++; }
  stumps = stumps.filter(s => s.x + s.w > -10);
}

// generated forest and obstacles by default; B switches to the original art
let procedural = readSetting('monkeyScenery') !== 'classic';

// Use the same time step as the banana trajectory simulation.
const STEP = 1 / 120;
let last, pending = 0;
function frame(now) {
  if (last !== undefined && state !== 'paused' && state !== 'help') {
    pending += Math.max(0, Math.min(0.1, (now - last) / 1000));
    while (pending + 1e-10 >= STEP) {
      update(STEP);
      pending -= STEP;
    }
  }
  last = now;
  tick();
  pauseButton.textContent = state === 'paused' ? 'Resume (P)' : 'Pause (P)';
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
