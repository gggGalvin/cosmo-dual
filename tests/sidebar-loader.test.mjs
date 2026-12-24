import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { bundle as macBundle } from '../cosmo-dual.mjs';
import { bundle as winBundle } from '../windows/cosmo-dual-windows.mjs';

const loaderSource = await readFile(new URL('../src/sidebar-loader.js', import.meta.url), 'utf8');
const cssSource = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');

function makeCanvasRecorder() {
  const calls = { arc: 0, fill: 0, clearRect: 0, shadowBlurSet: false };
  const ctx = {
    fillStyle: '',
    setTransform() {},
    clearRect() { calls.clearRect++; },
    beginPath() {},
    arc() { calls.arc++; },
    fill() { calls.fill++; },
    get shadowBlur() { return 0; },
    set shadowBlur(v) { if (v > 0) calls.shadowBlurSet = true; },
  };
  return { ctx, calls };
}

function makeStubElement(tag, { attrs = {}, text = '', children = [] } = {}) {
  const attrMap = new Map(Object.entries(attrs));
  const classes = new Set();
  const listeners = new Map();
  const el = {
    tagName: tag.toUpperCase(),
    className: '',
    textContent: text,
    style: { setProperty() {}, removeProperty() {}, getPropertyValue: () => '' },
    children: [],
    parentElement: null,
    isConnected: true,
    _canvas: tag.toLowerCase() === 'canvas' ? makeCanvasRecorder() : null,
    width: 0,
    height: 0,
    classList: {
      add: (...names) => names.forEach(n => classes.add(n)),
      remove: (...names) => names.forEach(n => classes.delete(n)),
      contains: n => classes.has(n) || (el.className || '').split(/\s+/).includes(n),
    },
    getAttribute: k => (attrMap.has(k) ? attrMap.get(k) : null),
    hasAttribute: k => attrMap.has(k),
    setAttribute(k, v) { attrMap.set(k, String(v)); },
    removeAttribute(k) { attrMap.delete(k); },
    append(...nodes) {
      for (const n of nodes) {
        n.parentElement = el;
        el.children.push(n);
      }
    },
    remove() {
      if (!el.parentElement) return;
      el.parentElement.children = el.parentElement.children.filter(c => c !== el);
      el.parentElement = null;
    },
    addEventListener(type, fn) {
      const list = listeners.get(type) || [];
      list.push(fn);
      listeners.set(type, list);
    },
    getContext(kind) {
      return kind === '2d' && el._canvas ? el._canvas.ctx : null;
    },
    matches() { return false; },
    closest() { return null; },
    querySelector() { return null; },
    querySelectorAll(sel) {
      if (!sel) return [];
      const tags = new Set(sel.split(',').map(s => s.trim().toUpperCase()));
      const out = [];
      const walk = node => {
        for (const ch of node.children || []) {
          if (tags.has(String(ch.tagName || '').toUpperCase())) out.push(ch);
          walk(ch);
        }
      };
      walk(el);
      return out;
    },
  };
  if (children.length) el.append(...children);
  return el;
}

function createHarness({ reduced = false, theme = null, motion = null, hidden = false } = {}) {
  const htmlAttrs = {};
  if (theme) htmlAttrs['data-theme'] = theme;
  if (motion) htmlAttrs['data-cosmic-motion'] = motion;
  const html = makeStubElement('html', { attrs: htmlAttrs });
  const body = makeStubElement('body');
  const rows = [];
  const docListeners = new Map();
  let rafSeq = 1;
  const rafs = new Map();
  let canceledRafs = 0;

  const doc = {
    documentElement: html,
    body,
    hidden,
    createElement: tag => makeStubElement(tag),
    querySelector: () => null,
    querySelectorAll(sel) {
      if (sel.includes('conversation-row-sidebar')) return rows;
      return [];
    },
    addEventListener(type, fn) {
      const list = docListeners.get(type) || [];
      list.push(fn);
      docListeners.set(type, list);
    },
    dispatch(type) {
      for (const fn of docListeners.get(type) || []) fn({});
    },
  };

  const mediaListeners = [];
  const mq = {
    matches: reduced,
    addEventListener(type, fn) { if (type === 'change') mediaListeners.push(fn); },
  };

  const observers = [];
  const api = runInNewContext(
    loaderSource + '\n({ cosmicIsActiveStatus, cosmicNormalizeRowStatus, cosmicResolveRowStatus, createCosmicDotMatrix, makeCosmicSidebarLoader });',
    {
      document: doc,
      matchMedia: () => mq,
      getComputedStyle: () => ({ getPropertyValue: () => '' }),
      devicePixelRatio: 2,
      AbortController,
      MutationObserver: class {
        constructor(cb) { this.cb = cb; this.disconnected = false; observers.push(this); }
        observe() {}
        disconnect() { this.disconnected = true; }
      },
      requestAnimationFrame(fn) {
        const id = rafSeq++;
        rafs.set(id, fn);
        return id;
      },
      cancelAnimationFrame(id) {
        if (rafs.delete(id)) canceledRafs++;
      },
    },
  );

  return {
    ...api,
    doc,
    html,
    body,
    rows,
    rafs,
    observers,
    mq,
    getCanceledRafs: () => canceledRafs,
  };
}

test('status mapping allows animation only for thinking, streaming, and running', () => {
  const { cosmicIsActiveStatus, cosmicNormalizeRowStatus } = createHarness();
  for (const s of ['thinking', 'streaming', 'running']) {
    assert.equal(cosmicIsActiveStatus(s), true, s);
    assert.equal(cosmicNormalizeRowStatus(s), s);
  }
  for (const s of ['idle', 'done', 'error']) {
    assert.equal(cosmicIsActiveStatus(s), false, s);
    assert.equal(cosmicNormalizeRowStatus(s), s);
  }
  assert.equal(cosmicNormalizeRowStatus('CASCADE_RUN_STATUS_RUNNING'), 'running');
  assert.equal(cosmicNormalizeRowStatus('completed'), 'done');
  assert.equal(cosmicNormalizeRowStatus('failed'), 'error');
  assert.equal(cosmicNormalizeRowStatus('reasoning'), 'thinking');
  assert.equal(cosmicNormalizeRowStatus('generating'), 'streaming');
  assert.equal(cosmicNormalizeRowStatus('unknown-state'), 'idle');
});

test('createCosmicDotMatrix renders 5x5 and 7x7 grids without shadowBlur and handles error/idle states', () => {
  const { createCosmicDotMatrix } = createHarness();

  const w5 = createCosmicDotMatrix({ gridSize: 5, status: 'thinking' });
  assert.equal(w5.isLoading(), true);
  assert.equal(w5.el.getAttribute('data-grid'), '5');
  assert.equal(w5.el.getAttribute('data-active'), 'true');
  assert.equal(w5.renderFrame(1.0), 25);
  assert.equal(w5.canvas._canvas.calls.shadowBlurSet, false);

  const w7 = createCosmicDotMatrix({ gridSize: 7, status: 'streaming' });
  assert.equal(w7.el.getAttribute('data-grid'), '7');
  assert.equal(w7.renderFrame(2.0), 49);
  assert.equal(w7.canvas._canvas.calls.shadowBlurSet, false);

  // error is active visually (static alert dots) but NOT loading/animating
  w5.setStatus('error');
  assert.equal(w5.isLoading(), false);
  assert.equal(w5.el.getAttribute('data-status'), 'error');
  assert.equal(w5.el.getAttribute('data-active'), 'true');
  assert.equal(w5.renderFrame(3.0), 25);
  assert.equal(w5.canvas._canvas.calls.shadowBlurSet, false);

  // idle / done hide the matrix and return isLoading() === false
  w5.setStatus('idle');
  assert.equal(w5.isLoading(), false);
  assert.equal(w5.el.getAttribute('data-active'), 'false');
  assert.equal(w5.renderFrame(4.0), 0);

  w5.setStatus('done');
  assert.equal(w5.isLoading(), false);
  assert.equal(w5.el.getAttribute('data-active'), 'false');

  w5.destroy();
  w7.destroy();
});

test('reduced motion and static mode prevent animation scheduling', () => {
  const h = createHarness({ reduced: true });
  const row = makeStubElement('div', {
    attrs: { 'data-testid': 'conversation-row-sidebar', 'data-cosmic-status': 'thinking' },
    children: [
      makeStubElement('span', { text: 'Mac Installation And Mo...' }),
      makeStubElement('span', { text: '15m' }),
    ],
  });
  h.rows.push(row);
  const loader = h.makeCosmicSidebarLoader();
  assert.equal(h.rafs.size, 0, 'must not schedule rAF when OS prefers reduced motion');
  const matrix = row.children.find(c => c.className === 'cosmic-dot-matrix');
  assert.ok(matrix);
  assert.equal(matrix.getAttribute('data-reduced-motion'), 'true');
  loader.destroy();

  const hStatic = createHarness({ motion: 'static' });
  const row2 = makeStubElement('div', {
    attrs: { 'data-testid': 'conversation-row-sidebar', 'data-cosmic-status': 'running' },
  });
  hStatic.rows.push(row2);
  const loader2 = hStatic.makeCosmicSidebarLoader();
  assert.equal(hStatic.rafs.size, 0, 'must not schedule rAF when data-cosmic-motion=static');
  loader2.destroy();
});

test('sidebar loader swaps trailing 15m slot on active/error, restores on idle/done, pauses when hidden, and cleans up', () => {
  const h = createHarness();
  const title = makeStubElement('span', { text: 'Mac Installation And Mo...' });
  const timeEl = makeStubElement('span', { text: '15m' });
  const row = makeStubElement('div', {
    attrs: { 'data-testid': 'conversation-row-sidebar', 'data-cosmic-status': 'idle' },
    children: [title, timeEl],
  });
  h.rows.push(row);

  const loader = h.makeCosmicSidebarLoader();
  assert.equal(row.children.length, 3);
  assert.equal(row.getAttribute('data-cosmic-row-active'), null);
  assert.equal(timeEl.getAttribute('data-cosmic-status-replaced'), null);
  assert.equal(h.rafs.size, 0, 'idle row should not start rAF');

  // Transition to thinking -> hides 15m and starts shared rAF
  loader.setRowStatus(row, 'thinking');
  assert.equal(row.getAttribute('data-cosmic-row-active'), 'true');
  assert.equal(timeEl.getAttribute('data-cosmic-status-replaced'), 'true');
  assert.equal(h.rafs.size, 1);

  // Hidden tab pauses the loop
  h.doc.hidden = true;
  h.doc.dispatch('visibilitychange');
  assert.equal(h.rafs.size, 0);
  h.doc.hidden = false;
  h.doc.dispatch('visibilitychange');
  assert.equal(h.rafs.size, 1);

  // Error keeps 15m replaced with static alert matrix and stops rAF
  loader.setRowStatus(row, 'error');
  assert.equal(row.getAttribute('data-cosmic-row-active'), 'true');
  assert.equal(timeEl.getAttribute('data-cosmic-status-replaced'), 'true');
  assert.equal(h.rafs.size, 0);

  // Returning to done restores 15m cleanly
  loader.setRowStatus(row, 'done');
  assert.equal(row.getAttribute('data-cosmic-row-active'), null);
  assert.equal(timeEl.getAttribute('data-cosmic-status-replaced'), null);
  assert.equal(h.rafs.size, 0);

  // Destroy removes injected node and disconnects observers
  loader.destroy();
  assert.equal(row.children.length, 2);
  assert.ok(h.observers.every(o => o.disconnected));
});

test('theme CSS defines dark, amber, and light dot-matrix tokens and both bundles include sidebar-loader.js', async () => {
  for (const token of [
    '--cosmic-dot-surface',
    '--cosmic-dot-surface-border',
    '--cosmic-dot-idle',
    '--cosmic-dot-low',
    '--cosmic-dot-mid',
    '--cosmic-dot-high',
    '--cosmic-dot-peak',
    '--cosmic-dot-glow',
    '--cosmic-dot-glow-opacity',
    '--cosmic-dot-error-base',
    '--cosmic-dot-error-active',
    '--cosmic-dot-error-glow',
  ]) {
    assert.ok(cssSource.includes(token), 'missing CSS token: ' + token);
  }
  assert.match(cssSource, /\[data-cosmic-dot-palette="amber"\]/);
  assert.match(cssSource, /html\[data-theme="cosmic-dawn"\],[\s\S]*?\[data-theme="light"\]/);
  assert.match(cssSource, /\.cosmic-dot-matrix\s*\{[^}]*background:\s*transparent;[^}]*border:\s*0;/);
  assert.ok(!cssSource.includes('prefers-reduced-motion'), 'theme.css must not contain prefers-reduced-motion');

  const [macCode, winCode] = await Promise.all([macBundle(), winBundle()]);
  assert.ok(macCode.includes('makeCosmicSidebarLoader'));
  assert.ok(winCode.includes('makeCosmicSidebarLoader'));
  assert.ok(macCode.includes('createCosmicDotMatrix'));
  assert.ok(winCode.includes('createCosmicDotMatrix'));
});

test('detects native 2x2 svg and div dot grids inside wrapper without hiding hover buttons', () => {
  const h = createHarness();

  // Case 1: 2x2 SVG indicator (4 circles) inside a single-child inner flex wrapper + hover button
  const svgDots = makeStubElement('svg', {
    children: [
      makeStubElement('circle'),
      makeStubElement('circle'),
      makeStubElement('circle'),
      makeStubElement('circle'),
    ],
  });
  const title1 = makeStubElement('span', { text: 'Mac 胶囊条粒子加载动画...' });
  const hoverBtn = makeStubElement('button', { text: '...' });
  const innerRow1 = makeStubElement('div', { children: [title1, svgDots, hoverBtn] });
  const row1 = makeStubElement('div', {
    attrs: { 'data-testid': 'conversation-row-sidebar' },
    children: [innerRow1],
  });

  // Case 2: 2x2 div indicator (4 empty spans)
  const divDots = makeStubElement('div', {
    children: [
      makeStubElement('span'),
      makeStubElement('span'),
      makeStubElement('span'),
      makeStubElement('span'),
    ],
  });
  const title2 = makeStubElement('span', { text: 'Streaming task' });
  const row2 = makeStubElement('div', {
    attrs: { 'data-testid': 'conversation-row-sidebar' },
    children: [title2, divDots],
  });

  h.rows.push(row1, row2);
  const loader = h.makeCosmicSidebarLoader();

  // SVG 2x2 row detected as thinking, dot-matrix mounted in innerRow1, svgDots hidden, hoverBtn untouched
  assert.equal(row1.getAttribute('data-cosmic-row-active'), 'true');
  assert.equal(svgDots.getAttribute('data-cosmic-status-replaced'), 'true');
  assert.equal(hoverBtn.getAttribute('data-cosmic-status-replaced'), null);
  assert.ok(innerRow1.children.some(c => c.className === 'cosmic-dot-matrix' && c.getAttribute('data-status') === 'thinking'));

  // Div 2x2 row detected as thinking and native dots hidden
  assert.equal(row2.getAttribute('data-cosmic-row-active'), 'true');
  assert.equal(divDots.getAttribute('data-cosmic-status-replaced'), 'true');
  assert.ok(row2.children.some(c => c.className === 'cosmic-dot-matrix' && c.getAttribute('data-status') === 'thinking'));
  assert.equal(h.rafs.size, 1);

  loader.destroy();
  assert.equal(svgDots.getAttribute('data-cosmic-status-replaced'), null);
  assert.equal(divDots.getAttribute('data-cosmic-status-replaced'), null);
});

test('detects nested React fiber conversation status and rescans via sidebar MutationObserver', () => {
  const h = createHarness();
  const title = makeStubElement('span', { text: 'Nested fiber row' });
  const timeEl = makeStubElement('span', { text: '15m' });
  const row = makeStubElement('div', {
    attrs: { 'data-testid': 'conversation-row-sidebar' },
    children: [title, timeEl],
  });
  row.__reactFiber$test = {
    memoizedProps: { conversation: { status: 'CASCADE_RUN_STATUS_RUNNING' } },
    return: null,
  };
  h.rows.push(row);

  const loader = h.makeCosmicSidebarLoader();
  assert.equal(row.getAttribute('data-cosmic-row-active'), 'true');
  assert.equal(timeEl.getAttribute('data-cosmic-status-replaced'), 'true');
  assert.ok(row.children.some(c => c.className === 'cosmic-dot-matrix' && c.getAttribute('data-status') === 'running'));

  // Simulate sidebar MutationObserver firing after conversation finishes (status -> idle)
  row.__reactFiber$test.memoizedProps.conversation.status = 'idle';
  const sidebarObserver = h.observers.at(-1);
  assert.ok(sidebarObserver, 'sidebar MutationObserver should be attached');
  sidebarObserver.cb([{ type: 'childList', target: row, addedNodes: [timeEl], removedNodes: [] }]);
  assert.equal(row.getAttribute('data-cosmic-row-active'), null);
  assert.equal(timeEl.getAttribute('data-cosmic-status-replaced'), null);
  assert.equal(h.rafs.size, 0);

  loader.destroy();
  assert.ok(h.observers.every(o => o.disconnected));
});

test('replaces native .agy-row-status 2x2 spinner inside shared action container without hiding hover buttons', () => {
  const h = createHarness();
  const archiveBtn = makeStubElement('button', { attrs: { 'data-testid': 'conversation-archive-button' } });
  const kebabBtn = makeStubElement('button', { attrs: { 'data-testid': 'conversation-kebab' } });
  const actionsWrap = makeStubElement('div', { children: [archiveBtn, kebabBtn] });
  actionsWrap.className = 'agy-row-actions';

  const nativeSpinner = makeStubElement('span', {
    attrs: { 'data-testid': 'status-loading-spinner' },
    children: [
      makeStubElement('span', { attrs: { 'data-agent-state-dot': '' } }),
      makeStubElement('span', { attrs: { 'data-agent-state-dot': '' } }),
      makeStubElement('span', { attrs: { 'data-agent-state-dot': '' } }),
      makeStubElement('span', { attrs: { 'data-agent-state-dot': '' } }),
    ],
  });
  const statusSlot = makeStubElement('div', { children: [nativeSpinner] });
  statusSlot.className = 'agy-row-status items-center gap-1.5 flex';

  const statusHolder = makeStubElement('div', { children: [actionsWrap, statusSlot] });
  const rightCol = makeStubElement('div', { children: [statusHolder] });
  const titleWrap = makeStubElement('div', { children: [makeStubElement('span', { text: 'Active chat' })] });
  const row = makeStubElement('div', {
    attrs: { 'data-testid': 'conversation-row-sidebar', 'data-selected': 'true' },
    children: [makeStubElement('a'), titleWrap, rightCol],
  });
  row.className = 'agy-sidebar-row group';
  h.rows.push(row);

  const loader = h.makeCosmicSidebarLoader();
  assert.equal(row.getAttribute('data-cosmic-row-active'), 'true');
  assert.equal(statusSlot.getAttribute('data-cosmic-status-replaced'), 'true');
  assert.equal(actionsWrap.getAttribute('data-cosmic-status-replaced'), null);
  assert.equal(rightCol.getAttribute('data-cosmic-status-replaced'), null);
  assert.ok(statusHolder.children.some(c => c.className === 'cosmic-dot-matrix' && c.getAttribute('data-status') === 'thinking'));

  // Clear spinner -> idle restores .agy-row-status
  nativeSpinner.remove();
  statusSlot.append(makeStubElement('span', { text: '1m' }));
  loader.scan();
  assert.equal(row.getAttribute('data-cosmic-row-active'), null);
  assert.equal(statusSlot.getAttribute('data-cosmic-status-replaced'), null);
  loader.destroy();

  // Verify top-right floating cluster transparency rule exists in theme.css
  assert.match(cssSource, /:has\(>\s*\[data-testid="toggle-aux-sidebar"\]\)/);
  assert.match(cssSource, /:has\(>\s*\[data-testid="toggle-maximize-pane"\]\)/);
});
