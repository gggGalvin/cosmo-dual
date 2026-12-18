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
});
