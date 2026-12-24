import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../src/splash.js', import.meta.url), 'utf8');

class Element extends EventTarget {
  attributes = new Map();
  children = [];
  style = { setProperty() {}, removeProperty() {} };

  setAttribute(key, value) { this.attributes.set(key, value); }
  getAttribute(key) { return this.attributes.get(key); }
  removeAttribute(key) { this.attributes.delete(key); }
  append(node) { this.children.push(node); }
  remove() { this.removed = true; }
  getTotalLength() { return 100; }
  getPointAtLength(x) { return { x, y: x }; }
}

function fixture(soundEnabled = false) {
  const doc = new EventTarget();
  doc.body = new Element();
  doc.documentElement = new Element();
  doc.createElement = doc.createElementNS = () => new Element();
  let scheduled;
  let finished = 0;
  let plays = 0;
  let stops = 0;
  const mount = runInNewContext(source + '\nmountCosmicSplash;', {
    AbortController,
    performance,
    playCosmicSplashSound() { plays++; return () => stops++; },
    setTimeout(callback, delay) { scheduled = { callback, delay }; return 1; },
    clearTimeout() { scheduled = undefined; },
  });
  const splash = mount(doc, new Element(), () => {}, () => finished++, soundEnabled);
  const overlay = doc.body.children[0];
  const phase = () => doc.documentElement.attributes.get('data-cosmic-splash');
  const advance = (elapsed, ready) => splash.advance(elapsed, ready);
  return {
    doc, splash, overlay, phase, advance, scheduled: () => scheduled,
    finished: () => finished, sounds: () => ({ plays, stops }),
  };
}

test('holds on the completed brand until the host view is ready', () => {
  const { phase, advance, scheduled, overlay, finished } = fixture();
  advance(4.75, true);
  assert.equal(phase(), 'playing');
  advance(.24, true);
  assert.equal(phase(), 'playing');
  advance(.01, false);
  advance(3, false);
  assert.equal(phase(), 'playing');
  assert.equal(scheduled(), undefined);
  advance(.02, true);
  assert.equal(phase(), 'leaving');
  const { callback, delay } = scheduled();
  assert.equal(delay, 680);
  callback();
  assert.equal(phase(), undefined);
  assert.equal(overlay.removed, true);
  assert.equal(finished(), 1);
});

test('starts the handoff at five seconds when the host view is ready', () => {
  const { phase, advance } = fixture();
  advance(4.75, true);
  assert.equal(phase(), 'playing');
  advance(.25, true);
  assert.equal(phase(), 'leaving');
});

test('the cold-start cue plays once and retires when the window is hidden', () => {
  const { advance, doc, sounds } = fixture(true);
  advance(0, false);
  advance(.4, false);
  assert.deepEqual(sounds(), { plays: 1, stops: 0 });
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  doc.hidden = false;
  advance(1, false);
  assert.deepEqual(sounds(), { plays: 1, stops: 1 });
  const muted = fixture();
  muted.advance(3, true);
  assert.deepEqual(muted.sounds(), { plays: 0, stops: 0 });
});

test('click and Escape skip and destroy cancels the handoff timer', () => {
  for (const event of ['click', 'keydown']) {
    const { doc, splash, overlay, phase, scheduled, finished } = fixture();
    if (event === 'click') overlay.dispatchEvent(new Event('click'));
    else doc.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    assert.equal(phase(), 'leaving');
    assert.ok(scheduled());
    splash.destroy();
    splash.destroy();
    assert.equal(phase(), undefined);
    assert.equal(scheduled(), undefined);
    assert.equal(finished(), 1);
  }
});

test('splash dynamically switches brand gradients when light mode hydrates after cold start', () => {
  const { splash, overlay } = fixture();
  const findById = (node, id) => {
    if (node.getAttribute?.('id') === id) return node;
    for (const c of node.children || []) { const hit = findById(c, id); if (hit) return hit; }
  };
  const ink = findById(overlay, 'cosmic-splash-ink');
  const type = findById(overlay, 'cosmic-splash-type');
  assert.equal(ink.children[0].getAttribute('stop-color'), '#f4ecff');
  assert.equal(type.children[0].getAttribute('stop-color'), '#f1e8ff');

  splash.setTheme(true);
  assert.equal(ink.children[0].getAttribute('stop-color'), '#7668E8');
  assert.equal(ink.children[1].getAttribute('stop-color'), '#5146A8');
  assert.equal(ink.children[2].getAttribute('stop-color'), '#70C9FF');
  assert.equal(type.children[0].getAttribute('stop-color'), '#5146A8');
  assert.equal(type.children[1].getAttribute('stop-color'), '#7668E8');
  assert.equal(type.children[2].getAttribute('stop-color'), '#6289ED');
  const findByClass = (node, cls) => {
    if (node.getAttribute?.('class') === cls) return node;
    for (const c of node.children || []) { const hit = findByClass(c, cls); if (hit) return hit; }
  };
  const orbitBloom = findByClass(overlay, 'cosmic-splash-orbit-bloom');
  const haloGrad = findById(overlay, 'cosmic-splash-halo');
  assert.equal(orbitBloom.getAttribute('stroke'), '#ffffff');
  assert.equal(haloGrad.children[0].getAttribute('stop-color'), '#ffffff');
  assert.ok(!source.includes("dawn: '#5146A8'"), 'light-mode ribbons must not use dark indigo for glow trails');

  splash.setTheme(false);
  assert.equal(ink.children[0].getAttribute('stop-color'), '#f4ecff');
  assert.equal(type.children[0].getAttribute('stop-color'), '#f1e8ff');
  splash.destroy();
});

test('splash and scene avoid per-frame blur filters, shadowBlur, and setTimeout 60fps jitter', async () => {
  const [sceneSource, cssSource] = await Promise.all([
    readFile(new URL('../src/scene.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/theme.css', import.meta.url), 'utf8'),
  ]);
  const drawDetailsBlock = sceneSource.slice(
    sceneSource.indexOf('function drawDetails()'),
    sceneSource.indexOf('function drawCodeRain('),
  );
  assert.ok(!drawDetailsBlock.includes('shadowBlur'), 'drawDetails must use cached glow sprites instead of shadowBlur');
  const drawRibbonsBlock = source.slice(
    source.indexOf('function drawRibbons('),
    source.indexOf('function draw(ctx,'),
  );
  assert.ok(!drawRibbonsBlock.includes('createRadialGradient'), 'splash ribbons must use cached head sprites instead of per-frame createRadialGradient');
  assert.ok(!cssSource.match(/\.cosmic-splash-orbit-bloom\s*\{[^}]*filter:\s*blur/));
  assert.ok(!cssSource.match(/@keyframes\s+cosmic-splash-depart\s*\{[\s\S]*?\n\}/)[0].includes('filter:'));
  assert.match(sceneSource, /const webglStep = 0;/, 'planet WebGL pass must not be artificially throttled during splash');
  assert.ok(!sceneSource.includes('(!focused && splash)'), 'cold-start splash must not drop to 30fps before focus settles');
  const dawnStrokesMatch = source.match(/const dawnStrokes = \[([\s\S]*?)\];/);
  assert.ok(dawnStrokesMatch, 'dawnStrokes should exist');
  const dawnStrokePasses = (dawnStrokesMatch[1].match(/width:/g) || []).length;
  assert.ok(dawnStrokePasses <= 4, 'dawnStrokes should stay <= 4 passes to keep 2D splash light');
});

test('splash orbital ring sandwiches the logo mark and moves the spark between back and front groups', () => {
  const { splash, overlay } = fixture();
  const svg = overlay.children[0];
  const floating = svg.children[1];
  const children = floating.children;
  // Expected order inside floating: halo, orbitalBack, mark, scan, orbitalFront
  assert.equal(children.length, 5);
  const orbitalBack = children[1];
  const mark = children[2];
  const orbitalFront = children[4];
  assert.equal(orbitalBack.getAttribute('transform'), 'rotate(-26 219 102)');
  assert.equal(orbitalFront.getAttribute('transform'), 'rotate(-26 219 102)');
  assert.equal(orbitalBack.children[0].getAttribute('d'), 'M83 102 A136 28 0 1 1 355 102');
  assert.equal(orbitalFront.children[0].getAttribute('d'), 'M355 102 A136 28 0 1 1 83 102');
  assert.ok(mark.getAttribute('d').startsWith('M173 147'));

  const frontCountBefore = orbitalFront.children.length;
  // Advance into front-arc phase (~2.6s -> orbitProgress ~0.72 -> distance ~0.66 >= 0.5)
  splash.advance(2.6, false);
  assert.equal(orbitalFront.children.length, frontCountBefore + 1, 'spark should move into orbitalFront on the front half');

  // Advance back into rear-arc phase (~3.8s -> distance ~0.92 + 0.82*0.15 = 1.043 -> phase ~0.043 < 0.5)
  splash.advance(1.2, false);
  const backHasSpark = orbitalBack.children.includes(orbitalFront.children[frontCountBefore]);
  assert.ok(backHasSpark, 'spark should return to orbitalBack on the back half');

  // Verify front canvas sits after SVG brand art and front ring uses its own brighter gradient
  const frontCanvas = overlay.children[1];
  assert.ok(frontCanvas, 'front energy canvas should be appended after brand SVG');
  assert.equal(frontCanvas.className, 'cosmic-splash-front-energy');
  assert.equal(orbitalFront.children[0].getAttribute('stroke'), 'url(#cosmic-splash-orbit-front)');
  splash.destroy();
});
