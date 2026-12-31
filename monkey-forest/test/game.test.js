const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

// Run the standalone scripts with drawing and audio disabled.
function game(blocked = false, touch = false, lock = null) {
  const listeners = {};
  const matchMedia = query => ({ matches: touch && query === '(pointer: coarse)',
    addEventListener(type, fn) { listeners[query] = fn; } });
  const addEventListener = (type, fn) => { listeners[type] = fn; };
  const button = { addEventListener() {}, setAttribute() {} };
  const canvas = { getContext() { return {}; } };
  const full = { hidden: true, contains: target => target === full,
    addEventListener(type, fn) { this.click = fn; } };
  const calls = [];
  const pauseButton = { blur() {}, addEventListener(type, fn) { this.click = fn; } };
  const screen = lock ? { orientation: { lock: async to => { calls.push(to); return lock(); } } } : {};
  const context = vm.createContext({
    performance, URLSearchParams, location: { search: '' }, Image: class {},
    addEventListener, matchMedia, screen, requestAnimationFrame() {},
    document: { addEventListener, createElement: () => canvas,
      documentElement: lock ? { requestFullscreen: async () => calls.push('full') } : {},
      exitFullscreen: async () => calls.push('exit'),
      getElementById: id => ({ mute: button, full, pause: pauseButton })[id] || canvas },
    localStorage: { getItem() { if (blocked) throw Error('denied'); }, setItem() { if (blocked) throw Error('full'); } },
    AudioContext: class { createGain() { return { gain: {}, connect() {} }; } resume() {} }
  });
  const run = code => vm.runInContext(code, context);
  const html = fs.readFileSync(path.join(__dirname, '../../boing-forest.html'), 'utf8');
  for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))
    run(code.includes('const SOUNDS =') ? 'const SOUNDS = {chimp: []}' : code);
  run('draw = gameOverSound = blip = () => {}');
  return { run, listeners, button, full, calls, pauseButton };
}

test('first frame and repeated timestamps keep animation finite', () => {
  const {run} = game();
  assert.ok(run('frame(0); frame(0); frame(17); Number.isFinite(rig.phase + leaves[0].x)'));
});

test('fatal collision freezes score before pickups', () => {
  const {run} = game();
  run(`state='playing'; score=100; stumps=[{x:154,w:30,h:30}];
       bananas=[{x:154,up:30,group:{taken:0,size:1}}]; update(1/60)`);
  assert.equal(run('state'), 'over');
  assert.equal(run('Math.floor(score)'), run('best'));
  assert.equal(run('eaten'), 0);
});

test('blocked storage still allows a new best', () => {
  const {run} = game(true);
  assert.equal(run('score=45; gameOver(); best'), 45);
});

test('only the initiating pointer releases the jump', () => {
  const {run, listeners, button} = game();
  listeners.pointerdown({pointerId:1});
  listeners.pointerdown({pointerId:2,target:button});
  listeners.pointerup({pointerId:2});
  listeners.keyup({code:'Space'});
  assert.ok(run('held'));
  listeners.pointercancel({pointerId:1});
  assert.ok(run('!held'));
});

test('same jump at 30, 60 and 144 Hz', () => {
  const heights = [30, 60, 144].map(hz => game().run(`
    state='playing'; vy=-Jump.VELOCITY;
    for (let i=0; i<=${hz/2}; i++) frame(i*1000/${hz});
    y`));
  assert.equal(new Set(heights).size, 1);
  assert.ok(heights[0] < 400);
});

test('hiding pauses and a fresh press resumes without catching up', () => {
  const {run, listeners} = game();
  run('state="playing"; frame(0); document.hidden=true');
  listeners.visibilitychange();
  run('frame(1000); document.hidden=false');
  assert.equal(run('state'), 'paused');
  listeners.pointerdown({pointerId:1});
  assert.equal(run('frame(9000); score'), 0);
  assert.ok(run('frame(9020); score>0'));
});

test('a tap just before landing queues a short jump', () => {
  const {run} = game();
  run('state="playing"; y=FLOOR-4; vy=800; press(1); release(1); update(STEP)');
  assert.ok(run('vy===-Jump.VELOCITY && released && !jumpBuffer'));
});

test('group bonus is displayed once and included in the score', () => {
  const {run} = game();
  run(`state='playing'; const group={size:2,taken:0};
       bananas=[153,154].map(x=>({x,up:20,group})); update(STEP); update(STEP)`);
  assert.equal(run('Math.floor(score)'),40);
  assert.ok(run('bonus===20 && bonusTime>0 && eaten===2'));
});

test('late runs add triples with recovery time', () => {
  const {run} = game();
  run(`state='playing'; speed=430; timeAtCap=60; sprite=()=>null; Math.random=()=>0.4;
       gap=0; update(STEP)`);
  assert.equal(run('sequenceLeft'),2);
  assert.equal(run('gap'),387);
  assert.ok(run('gap=0; update(STEP); gap=0; update(STEP); !sequenceLeft && gap>=450'));
});

const vineAhead = "state='playing'; vines=[Vine.create(500)]; update(STEP)";

test('the first vine freezes the run on the how-to card', () => {
  const {run} = game();
  run(vineAhead);
  assert.equal(run('state'), 'help');
  assert.equal(run('frame(0); frame(1000); vines[0].x + score'), run('vines[0].x + score'));
  assert.ok(run('vines[0].x > 450'));
});

test('the card ignores an early tap, then resumes without jumping', () => {
  const {run, listeners} = game();
  run(vineAhead);
  listeners.pointerdown({pointerId:1}); listeners.pointerup({pointerId:1});
  assert.equal(run('state'), 'help');
  run('helpAt -= 1000');
  listeners.pointerdown({pointerId:2});
  assert.equal(run('state'), 'playing');
  assert.ok(run('!held && vy === 0'));
});

test('the card shows only once, even after a restart', () => {
  const {run} = game();
  run(vineAhead);
  run(`reset(); ${vineAhead}`);
  assert.equal(run('state'), 'playing');
});

test('the card waits until the monkey has landed', () => {
  const {run} = game();
  run(`y=FLOOR-100; ${vineAhead}`);
  assert.equal(run('state'), 'playing');
});

test('turning a phone mid-run pauses; resizing a desktop window does not', () => {
  for (const [touch, expected] of [[true, 'paused'], [false, 'playing']]) {
    const {run, listeners} = game(false, touch);
    run('state="playing"');
    listeners['(orientation: portrait)']?.();
    assert.equal(run('state'), expected);
  }
});

test('the full screen button is offered only where the page can turn the screen', () => {
  assert.ok(game().full.hidden);
  assert.ok(!game(false, true, () => {}).full.hidden);
});

test('full screen button goes full screen, then landscape, without starting a run', async () => {
  const {run, listeners, full, calls} = game(false, true, () => {});
  listeners.pointerdown({pointerId:1, target:full});
  assert.equal(run('state'), 'ready');
  await full.click();
  assert.deepEqual(calls, ['full', 'landscape']);
});

test('if the screen refuses to turn, leave full screen and drop the button', async () => {
  const {full, calls} = game(false, true, () => { throw Error('no'); });
  await full.click();
  assert.deepEqual(calls, ['full', 'landscape', 'exit']);
  assert.ok(full.hidden);
});

test('after turning full screen, taps add bananas instead of starting until the wait ends', async () => {
  const {run, listeners, full} = game(false, true, () => {});
  await full.click();
  const before = run('juggled');
  listeners.pointerdown({pointerId:1}); listeners.pointerup({pointerId:1});
  assert.equal(run('state'), 'ready');
  assert.equal(run('juggled'), before + 1);
  run('readyUntil = 0');
  listeners.pointerdown({pointerId:2});
  assert.equal(run('state'), 'playing');
});

test('no wait when the screen refuses to turn', async () => {
  const {run, full} = game(false, true, () => { throw Error('no'); });
  await full.click();
  assert.equal(run('readyUntil'), 0);
});

test('P and the pause button stop and restart a run', () => {
  const {run, listeners, pauseButton} = game();
  const p = () => listeners.keydown({code:'KeyP', repeat:false});
  p();
  assert.equal(run('state'), 'ready');
  run('state="playing"; frame(0)');
  p();
  assert.equal(run('state'), 'paused');
  assert.equal(run('frame(5000); score'), 0);
  p();
  assert.equal(run('state'), 'playing');
  assert.equal(run('frame(9000); score'), 0);        // no catching up
  pauseButton.click();
  assert.equal(run('state'), 'paused');
  listeners.pointerdown({pointerId:1, target:pauseButton});
  assert.equal(run('state'), 'paused');
  pauseButton.click();
  assert.equal(run('state'), 'playing');
});

test('running kicks up dirt at each footfall', () => {
  const {run} = game();
  run(`state='playing'; sprite=()=>null; for (let i = 0; i < 60; i++) update(STEP)`);
  assert.ok(run(`puffs.filter(p => p.kind === 'dirt').length > 3`));
});

test('a heavy landing shakes the view and squashes the monkey; then both settle', () => {
  const {run} = game();
  run(`state='playing'; y=FLOOR-2; vy=950; peak=188; update(STEP)`);
  assert.ok(run('shake > 0 && rig.squashV < 0'));
  run('for (let i = 0; i < 120; i++) update(STEP)');
  assert.ok(run('shake === 0 && Math.abs(rig.squash) < 0.02'));
});

test('takeoff is drawn as a crouch without delaying the jump', () => {
  const {run} = game();
  run(`state='playing'; press(1)`);
  assert.ok(run('vy === -Jump.VELOCITY && rig.squash < 0'));
});

test('landing shake: light for a hop, firmer for a held jump, strongest off a vine', () => {
  const landing = (frames) => {
    const {run} = game();
    run(`state='playing'; gap = 1e9; let most = 0; press(1)`);
    for (let i = 0; i < 120; i++) {
      if (i === frames) run('release(1)');
      run('update(STEP); if (shake > 0) most = shakeSize');
    }
    return run('most');
  };
  assert.deepEqual([1, 6, 40, 90].map(landing), [2, 2, 5, 5]);
  const {run} = game();
  run(`state='playing'; gap = 1e9; y=FLOOR-2; vy=600; vined=true; update(STEP)`);
  assert.equal(run('shakeSize'), 14);
  assert.ok(run('!vined'));
});
