const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

// Run the standalone scripts with drawing and audio disabled.
function game(blocked = false, touch = false) {
  const listeners = {};
  const matchMedia = query => ({ matches: touch && query === '(pointer: coarse)',
    addEventListener(type, fn) { listeners[query] = fn; } });
  const addEventListener = (type, fn) => { listeners[type] = fn; };
  const button = { addEventListener() {}, setAttribute() {} };
  const canvas = { getContext() { return {}; } };
  const context = vm.createContext({
    performance, URLSearchParams, location: { search: '' }, Image: class {},
    addEventListener, matchMedia, requestAnimationFrame() {},
    document: { addEventListener, createElement: () => canvas,
      getElementById: id => id === 'mute' ? button : canvas },
    localStorage: { getItem() { if (blocked) throw Error('denied'); }, setItem() { if (blocked) throw Error('full'); } },
    AudioContext: class { createGain() { return { gain: {}, connect() {} }; } resume() {} }
  });
  const run = code => vm.runInContext(code, context);
  const html = fs.readFileSync(path.join(__dirname, '../../boing-forest.html'), 'utf8');
  for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))
    run(code.includes('const SOUNDS =') ? 'const SOUNDS = {chimp: []}' : code);
  run('draw = gameOverSound = blip = () => {}');
  return { run, listeners, button };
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
