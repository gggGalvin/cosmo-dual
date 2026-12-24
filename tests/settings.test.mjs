import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const languageSource = await readFile(new URL('../src/language.js', import.meta.url), 'utf8');
const effortSource = await readFile(new URL('../src/effort.js', import.meta.url), 'utf8');
const localizationSource = await readFile(new URL('../src/localization.js', import.meta.url), 'utf8');

test('all nine interface languages have complete labels and remember the selected locale', () => {
  const store = new Map([['cosmic-origin:language', 'invalid']]);
  const [languages, messages, create] = runInNewContext(
    languageSource + '\n[Object.keys(COSMIC_LANGUAGES), COSMIC_MESSAGES, makeCosmicLanguage];', {
      localStorage: { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) },
    },
  );
  assert.deepEqual(Array.from(languages), ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']);
  const ui = create();
  assert.equal(ui.code, 'zh-CN');
  for (const code of languages) {
    ui.set(code);
    assert.equal(create().code, code);
    for (const [key, row] of Object.entries(messages)) {
      assert.equal(row.length, languages.length, key);
      assert.ok(ui.t(key, 'A', 'B', 'C').length, key);
    }
    assert.match(ui.t('lastDays', '90'), /90/);
  }
  assert.equal(ui.set('xx'), false);
  assert.equal(ui.code, 'tr');
});

test('a native model row selects once and keeps the main menu open', () => {
  const choose = runInNewContext(effortSource + '\ncosmicChooseModel;');
  const events = [];
  const model = { label: 'Single-tier model', value: 101 };
  const context = {
    effortIndex: new Map(),
    setSelectedModel(value) { events.push(value); this.selectedModel = value; },
    setIsOpen(open) { events.push(open); },
  };
  const row = {
    dataset: { modelLabel: model.label },
    hasAttribute: () => false,
    getAttribute: () => null,
    querySelector: () => null,
    matches: selector => selector === '[data-testid="model-selector-item"]',
    __reactFiber$test: {
      memoizedProps: { model },
      dependencies: { firstContext: { memoizedValue: context } },
    },
  };
  choose(row)();
  choose(row)();
  assert.deepEqual(events, [model, true]);
  row.getAttribute = () => 'true';
  assert.equal(choose(row), undefined);
});

test('main menu uses the selected model’s native radio options and selection callback', () => {
  const read = runInNewContext(effortSource + '\ncosmicNativeEffort;');
  const element = props => ({ props });
  const labels = ['low', 'medium', 'high'];
  const selected = [];
  const visibility = [];
  const trigger = { selected: true, children: [
    element({ 'data-testid': 'model-selector-effort-group', 'data-model-base': 'Gemini' }),
  ] };
  const radio = {
    value: 'medium',
    onValueChange: value => {
      selected.push(value);
      visibility.push(false);
    },
    children: labels.map(id => element({
      value: id,
      disabled: id === 'low',
      children: element({ 'data-testid': 'model-selector-effort-option', 'data-effort': id, children: id }),
    })),
  };
  const content = element({ children: [
    element({ 'data-testid': 'model-selector-effort-header' }), element(radio),
  ] });
  const row = { __reactFiber$test: { return: {
    memoizedProps: { children: [element(trigger), content] },
    return: { dependencies: { firstContext: { memoizedValue: {
      effortIndex: new Map(), setIsOpen: open => visibility.push(open),
    } } } },
  } } };
  const control = read(row, 'Gemini');
  assert.equal(control.selected, 'medium');
  assert.deepEqual(Array.from(control.choices, choice => choice.id), ['medium', 'high']);
  control.choose('high');
  assert.deepEqual(selected, ['high']);
  assert.deepEqual(visibility, [false, true]);
  assert.equal(read(row, 'Claude'), undefined);
  trigger.selected = false;
  assert.equal(read(row, 'Gemini'), undefined);
  assert.equal(read(row, 'Gemini', false).selected, 'medium');

  // Antigravity 2.40+ renders the effort header via a React component (props: { variant: 'submenu' })
  // rather than a direct div with data-testid="model-selector-effort-header".
  trigger.selected = true;
  content.props.children = [{ type: () => null, props: { variant: 'submenu' } }, element(radio)];
  const control240 = read(row, 'Gemini');
  assert.equal(control240.selected, 'medium');
  assert.deepEqual(Array.from(control240.choices, choice => choice.id), ['medium', 'high']);
});

test('ambient particle count increases monotonically with effort tier', () => {
  const count = runInNewContext(effortSource + '\ncosmicEffortAmbientCount;');
  assert.equal(count(0, 0), 0);
  const fourTier = [0, 1, 2, 3].map(step => count(step, 3));
  assert.ok(fourTier[0] > 0 && fourTier[0] < fourTier[1] && fourTier[1] < fourTier[2] && fourTier[2] < fourTier[3]);
  const fiveTier = [0, 1, 2, 3, 4].map(step => count(step, 4));
  assert.ok(fiveTier.every((n, i) => i === 0 || n > fiveTier[i - 1]));
});

test('models without thinking effort control stay selectable even when display label omits effort suffix', () => {
  const choose = runInNewContext(effortSource + '\ncosmicChooseModel;');
  const picked = [];
  const model = { label: 'Gemini 4 Neon (High)', value: 42 };
  const context = {
    effortIndex: new Map(),
    setSelectedModel(value) { picked.push(value); this.selectedModel = value; },
    setIsOpen(open) { picked.push(open); },
  };
  const row = {
    dataset: { modelLabel: 'Gemini 4 Neon' },
    hasAttribute: () => false,
    getAttribute: () => null,
    querySelector: () => null,
    matches: selector => selector === '[data-testid="model-selector-item"]',
    __reactFiber$test: {
      memoizedProps: { model },
      dependencies: { firstContext: { memoizedValue: context } },
    },
  };
  const select = choose(row);
  assert.equal(typeof select, 'function');
  select();
  assert.deepEqual(picked, [model, true]);
  model.disabled = true;
  assert.equal(choose(row), undefined);
  delete model.disabled;
  model.available = false;
  assert.equal(choose(row), undefined, 'plan-locked models must never be force-selected');
});

test('effort slider locks in gray disabled state when model cannot choose thinking effort', () => {
  class StubElement {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.className = '';
      this.attrs = new Map();
      this.children = [];
      this.listeners = new Map();
      this.parentElement = null;
      this.isConnected = true;
      this.disabled = false;
      this._value = '0';
      this.style = {
        vars: new Map(),
        setProperty(k, v) { this.vars.set(k, v); },
        getPropertyValue(k) { return this.vars.get(k) ?? ''; },
      };
    }
    get value() { return this._value; }
    set value(v) { this._value = String(v); }
    get valueAsNumber() { return Number(this._value); }
    get previousElementSibling() {
      if (!this.parentElement) return null;
      const i = this.parentElement.children.indexOf(this);
      return i > 0 ? this.parentElement.children[i - 1] : null;
    }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); }
    removeAttribute(k) { this.attrs.delete(k); }
    toggleAttribute(k, force) {
      const on = force === undefined ? !this.attrs.has(k) : Boolean(force);
      if (on) this.attrs.set(k, ''); else this.attrs.delete(k);
      return on;
    }
    append(...nodes) {
      for (const node of nodes) { node.parentElement = this; this.children.push(node); }
    }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    after(node) {
      const siblings = this.parentElement.children;
      const i = siblings.indexOf(this);
      node.parentElement = this.parentElement;
      siblings.splice(i + 1, 0, node);
    }
    remove() {
      if (!this.parentElement) return;
      const siblings = this.parentElement.children;
      const i = siblings.indexOf(this);
      if (i >= 0) siblings.splice(i, 1);
      this.parentElement = null;
      this.isConnected = false;
    }
    cloneNode() { return new StubElement(this.tagName); }
    addEventListener(type, fn) { (this.listeners.get(type) ?? this.listeners.set(type, []).get(type)).push(fn); }
    closest(sel) {
      if (sel === '[role="menu"][data-open]' && menu.hasAttribute('data-open')) return menu;
      if (sel === '[role="menu"]') return menu;
      return null;
    }
    matches(sel) { return sel === '[data-testid="model-selector-trigger"]' && this === trigger; }
    querySelector(sel) { return sel === '[data-testid="model-selector-header"]' ? header : null; }
    querySelectorAll() { return []; }
    contains() { return true; }
  }
  const trigger = new StubElement('button');
  trigger.dataset = { modelLabel: 'Gemini 3 Flash' };
  const menu = new StubElement('div');
  menu.setAttribute('data-open', '');
  menu.setAttribute('aria-labelledby', 'trigger-id');
  const panel = new StubElement('div');
  const header = new StubElement('div');
  panel.append(header);
  menu.append(panel);
  const doc = {
    hidden: false,
    activeElement: null,
    createElement: tag => new StubElement(tag),
    addEventListener: () => {},
    getElementById: id => id === 'trigger-id' ? trigger : null,
    querySelectorAll: sel => sel === '[data-testid="model-selector-panel"]' ? [panel] : [],
  };
  const makeSlider = runInNewContext(effortSource + '\nmakeCosmicEffortSlider;', {
    document: doc,
    addEventListener: () => {},
    AbortController,
    setTimeout,
  });
  const slider = makeSlider({ code: 'zh-CN', t: key => key });
  slider.update();
  const box = panel.children[1];
  assert.equal(box.className, 'cosmic-effort');
  const track = box.children[0];
  const range = track.children[2];
  assert.equal(track.hasAttribute('data-locked'), true);
  assert.equal(range.disabled, true);
  assert.equal(range.getAttribute('aria-disabled'), 'true');
  assert.equal(track.style.getPropertyValue('--cosmic-effort-position'), '0');
  slider.destroy();
});

test('clicking effort slider glides smoothly to the target tier without teleporting', () => {
  class StubElement {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.className = '';
      this.attrs = new Map();
      this.children = [];
      this.listeners = new Map();
      this.parentElement = null;
      this.isConnected = true;
      this.disabled = false;
      this._value = '0';
      this.dataset = {};
      this.style = {
        vars: new Map(),
        setProperty(k, v) { this.vars.set(k, v); },
        getPropertyValue(k) { return this.vars.get(k) ?? ''; },
      };
    }
    get value() { return this._value; }
    set value(v) { this._value = String(v); }
    get valueAsNumber() { return Number(this._value); }
    get previousElementSibling() {
      if (!this.parentElement) return null;
      const i = this.parentElement.children.indexOf(this);
      return i > 0 ? this.parentElement.children[i - 1] : null;
    }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); }
    removeAttribute(k) { this.attrs.delete(k); }
    toggleAttribute(k, force) {
      const on = force === undefined ? !this.attrs.has(k) : Boolean(force);
      if (on) this.attrs.set(k, ''); else this.attrs.delete(k);
      return on;
    }
    append(...nodes) {
      for (const node of nodes) { node.parentElement = this; this.children.push(node); }
    }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    after(node) {
      const siblings = this.parentElement.children;
      const i = siblings.indexOf(this);
      node.parentElement = this.parentElement;
      siblings.splice(i + 1, 0, node);
    }
    remove() {
      if (!this.parentElement) return;
      const siblings = this.parentElement.children;
      const i = siblings.indexOf(this);
      if (i >= 0) siblings.splice(i, 1);
      this.parentElement = null;
      this.isConnected = false;
    }
    cloneNode() { return new StubElement(this.tagName); }
    addEventListener(type, fn) { (this.listeners.get(type) ?? this.listeners.set(type, []).get(type)).push(fn); }
    dispatch(type, event) { for (const fn of this.listeners.get(type) || []) fn(event); }
    getBoundingClientRect() { return { left: 100, width: 232 }; }
    setPointerCapture() {}
    focus() {}
    closest(sel) {
      if (sel === '[role="menu"][data-open]' && menu.hasAttribute('data-open')) return menu;
      if (sel === '[role="menu"]') return menu;
      if (sel === '[role="menuitem"]') return this === row ? row : null;
      return null;
    }
    matches(sel) { return sel === '[data-testid="model-selector-trigger"]' && this === trigger; }
    querySelector(sel) {
      if (sel === '[data-testid="model-selector-header"]') return header;
      if (sel === '[data-testid="model-selector-effort-group"]') return this === row ? badge : null;
      return null;
    }
    querySelectorAll(sel) { return sel === '[data-testid="model-selector-effort-group"]' ? [badge] : []; }
    contains() { return true; }
  }
  const winListeners = new Map();
  let nowMs = 0;
  let nextFrameId = 1;
  const frames = new Map();
  const trigger = new StubElement('button');
  trigger.dataset = { modelLabel: 'Gemini 4 Neon Low' };
  const menu = new StubElement('div');
  menu.setAttribute('data-open', '');
  menu.setAttribute('aria-labelledby', 'trigger-id');
  const panel = new StubElement('div');
  const header = new StubElement('div');
  const row = new StubElement('div');
  const badge = new StubElement('span');
  badge.dataset = { modelBase: 'Gemini 4 Neon' };
  badge.closest = sel => sel === '[role="menuitem"]' ? row : null;
  let currentEffort = 'low';
  const chosen = [];
  const el = props => ({ props });
  const efforts = ['low', 'medium', 'high', 'max'];
  const radio = {
    get value() { return currentEffort; },
    onValueChange(next) {
      chosen.push(next);
      currentEffort = next;
    },
    children: efforts.map(id => el({
      value: id,
      children: el({ 'data-testid': 'model-selector-effort-option', 'data-effort': id, children: id }),
    })),
  };
  row.__reactFiber$test = {
    return: {
      memoizedProps: {
        children: [
          el({ selected: true, children: [el({ 'data-testid': 'model-selector-effort-group', 'data-model-base': 'Gemini 4 Neon' })] }),
          el({ children: [{ type: () => null, props: { variant: 'submenu' } }, el(radio)] }),
        ],
      },
      return: {
        dependencies: {
          firstContext: { memoizedValue: { effortIndex: new Map(), setIsOpen() {} } },
        },
      },
    },
  };
  panel.append(header, row);
  menu.append(panel);
  const html = new StubElement('html');
  const doc = {
    documentElement: html,
    hidden: false,
    activeElement: null,
    createElement: tag => new StubElement(tag),
    addEventListener: () => {},
    getElementById: id => id === 'trigger-id' ? trigger : null,
    querySelectorAll: sel => sel === '[data-testid="model-selector-panel"]' ? [panel] : [],
  };
  const makeSlider = runInNewContext(effortSource + '\nmakeCosmicEffortSlider;', {
    document: doc,
    addEventListener: (type, fn) => (winListeners.get(type) ?? winListeners.set(type, []).get(type)).push(fn),
    getComputedStyle: () => ({ getPropertyValue: () => '32px' }),
    requestAnimationFrame: fn => { const id = nextFrameId++; frames.set(id, fn); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    performance: { now: () => nowMs },
    AbortController,
    setTimeout,
  });
  const slider = makeSlider({ code: 'zh-CN', t: key => key });
  slider.update();
  const track = panel.children[1].children[0];
  const range = track.children[2];
  assert.equal(range.value, '0');

  // Click near tier 3 (right end of track: left=100, thumb=32, travel=200 => center at 100+16+200=316)
  let prevented = false;
  range.dispatch('pointerdown', {
    isPrimary: true, button: 0, pointerId: 1, clientX: 316,
    preventDefault() { prevented = true; },
  });
  assert.equal(prevented, true);
  assert.equal(range.value, '0', 'pointerdown must not teleport the slider');
  assert.equal(frames.size, 1, 'pointerdown should start a slide animation');

  // Step 1/3 through the animation
  nowMs = 80;
  const [[f1Id, f1]] = Array.from(frames.entries());
  frames.delete(f1Id);
  f1();
  const midVal = range.valueAsNumber;
  assert.ok(midVal > 0 && midVal < 3, 'slider should glide through intermediate positions, got ' + midVal);

  // Release pointer -> submits choice immediately while continuing the slide smoothly
  for (const fn of winListeners.get('pointerup') || []) fn({ pointerId: 1 });
  assert.deepEqual(chosen, ['max']);
  // Host re-sync during animation must not snap/teleport the slider
  slider.update();
  assert.equal(range.valueAsNumber, midVal, 'sync during slide must not teleport to final value');
  assert.equal(track.hasAttribute('data-maximum'), false, 'maximum state waits until slide lands');

  // Finish animation
  nowMs = 350;
  const [[f2Id, f2]] = Array.from(frames.entries());
  frames.delete(f2Id);
  f2();
  assert.equal(range.value, '3');
  assert.equal(track.hasAttribute('data-maximum'), true);
  assert.equal(frames.size, 0);

  // Static motion mode jumps immediately without rAF
  html.setAttribute('data-cosmic-motion', 'static');
  range.dispatch('pointerdown', {
    isPrimary: true, button: 0, pointerId: 2, clientX: 116,
    preventDefault() {},
  });
  assert.equal(range.value, '0');
  assert.equal(frames.size, 0);

  // Switching to Orchestrator mode hides and removes the effort slider completely
  trigger.dataset.modelLabel = 'Orchestrator Gemini 4 Carbon Low';
  slider.update();
  assert.equal(panel.children.some(c => c.className === 'cosmic-effort'), false);

  // Switching back to a regular model restores the effort slider
  trigger.dataset.modelLabel = 'Gemini 4 Neon Low';
  slider.update();
  assert.equal(panel.children.some(c => c.className === 'cosmic-effort'), true);
  slider.destroy();
});

test('theme CSS clears body background variable when host opens a browser hole', async () => {
  const themeCSS = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(
    themeCSS,
    /body:is\(\s*\[data-has-browser-hole="true"\][\s\S]*?\[data-has-three-layer-browser-hole="true"\][\s\S]*?\)\s*\{\s*--body-background:\s*transparent\s*!important;\s*background-color:\s*transparent\s*!important;\s*\}/,
  );
});

test('Orchestrator Settings and output status strings localize cleanly into Simplified Chinese', () => {
  const sample = [
    'Orchestrator Settings',
    'Orchestrator Model',
    'Executor Model',
    'Choose the models Orchestrator uses. A larger, smarter orchestrator model with a faster, cheaper executor gives high quality for fewer tokens.',
    'Plans the work, makes design decisions, and reviews the result. Pick a top-tier model. You can also pick one per conversation from the Orchestrator row in the model menu.',
    'Carries out the plan: searches, edits, builds, and tests. Pick a faster, cheaper model.',
    'Good Response',
    'Copy as Markdown',
  ];
  for (const text of sample) {
    assert.ok(localizationSource.includes(JSON.stringify(text).replaceAll('"', "'")), 'missing translation for: ' + text);
  }
  assert.ok(!localizationSource.includes('[data-testid="agent-response"]'), 'agent-response wrapper must not shadow worked-for-collapsible');
  assert.ok(localizationSource.includes('[data-testid="planner-response-text"]'), 'AI response text must remain excluded');
});

test('permission takeover card localizes across all non-English interface languages', () => {
  const [locales, exactTable, quotes, patterns] = runInNewContext(
    localizationSource + '\n[COSMIC_HOST_LOCALES, COSMIC_TAKEOVER_EXACT, COSMIC_TAKEOVER_QUOTES, COSMIC_TAKEOVER_PATTERNS];',
  );
  assert.deepEqual(Array.from(locales), ['zh-CN', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'tr']);
  assert.equal(quotes.length, locales.length);
  for (const [key, row] of Object.entries(exactTable)) {
    assert.equal(row.length, locales.length, key);
    for (const value of row) assert.ok(typeof value === 'string' && value.length > 0, key);
  }
  for (const [key, row] of Object.entries(patterns)) {
    assert.equal(row.length, locales.length, key);
    for (const value of row) assert.ok(typeof value === 'string' && value.length > 0, key);
  }
  for (const key of ['Yes, allow this time', "Yes, and always allow '", "' in this conversation", 'No', '(tell the agent what to do instead)', 'Skip', 'Submit', 'Delete Conversation', 'Are you sure you want to delete this conversation? This action cannot be undone.', 'Delete', 'Cancel']) {
    assert.ok(Object.hasOwn(exactTable, key), 'missing takeover entry: ' + key);
  }
  assert.ok(localizationSource.includes("'[role=\"dialog\"]'") && localizationSource.includes("'[role=\"alertdialog\"]'"));
});

test('settings panel plugin switch disables and re-enables cosmic scene cleanly', async () => {
  const sceneSource = await readFile(new URL('../src/scene.js', import.meta.url), 'utf8');
  const makeEl = tag => {
    const attrs = new Map();
    const listeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: { removeProperty() {}, setProperty() {} },
      parentElement: null,
      get isConnected() { return Boolean(this.parentElement); },
      get options() { return this.children; },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute: k => attrs.get(k) ?? null,
      removeAttribute(k) { attrs.delete(k); },
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { for (const i of items) { i.parentElement = this; this.children.push(i); } },
      prepend(...items) { for (const i of items) { i.parentElement = this; this.children.unshift(i); } },
      replaceWith(next) { if (this.parentElement) { const idx = this.parentElement.children.indexOf(this); next.parentElement = this.parentElement; this.parentElement.children.splice(idx, 1, next); this.parentElement = null; } },
      remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(c => c !== this); this.parentElement = null; } },
      addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) || []), fn]); },
      dispatch(type) { for (const fn of listeners.get(type) || []) fn({}); },
      getContext() { return null; },
      getClientRects() { return [{ width: 100, height: 100 }]; },
      closest() { return null; },
      matches() { return false; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
    return el;
  };
  const html = makeEl('html');
  const body = makeEl('body');
  const owner = makeEl('div');
  const home = makeEl('div');
  const anchor = { closest: () => owner };
  const doc = {
    documentElement: html,
    body,
    hidden: true,
    hasFocus: () => false,
    createElement: makeEl,
    createElementNS: (_, tag) => makeEl(tag),
    addEventListener() {},
    querySelector(sel) {
      if (sel.includes('theme-code-preview-toggle')) return anchor;
      return null;
    },
    querySelectorAll(sel) { return sel === '.agy-home' ? [home] : []; },
  };
  const [mount, createLanguage] = runInNewContext(
    languageSource + '\n' + sceneSource + '\n[mountCosmicOrigin, makeCosmicLanguage];',
    {
      document: doc,
      matchMedia: () => ({ matches: true, addEventListener() {} }),
      ResizeObserver: class { observe() {} disconnect() {} },
      MutationObserver: class { observe() {} disconnect() {} },
      AbortController,
      addEventListener() {},
      requestAnimationFrame: () => 0,
      cancelAnimationFrame() {},
      setTimeout,
      clearTimeout,
      performance: { now: () => 0 },
      innerWidth: 1200,
      innerHeight: 800,
      devicePixelRatio: 1,
      settingsIcon: '',
      COSMIC_MODEL_PANEL: '.panel',
      COSMIC_MODEL_TRIGGER: '.trigger',
      COSMIC_EFFORT_HEADER: '.header',
      createCosmicCodeRain: () => ({ clear() {}, leave() {}, move() {}, draw() {} }),
    },
  );
  const toggles = [];
  const ui = createLanguage();
  const destroy = mount('', () => {}, false, ui, () => {}, true, next => toggles.push(next));

  const panel = owner.children.find(c => c.className === 'cosmic-settings');
  assert.ok(panel);
  assert.equal(html.getAttribute('data-cosmic-page'), 'home');
  assert.equal(html.getAttribute('data-cosmic-motion'), 'balanced');
  assert.ok(body.children.some(c => c.id === 'cosmic-origin-scene'));

  const findSwitch = node => {
    if (node.className === 'cosmic-switch') return node;
    for (const c of node.children || []) { const r = findSwitch(c); if (r) return r; }
  };
  const sw = findSwitch(panel);
  assert.equal(sw.checked, true);

  // Turn OFF
  sw.checked = false;
  sw.dispatch('change');
  assert.deepEqual(toggles, [false]);
  assert.equal(panel.dataset.disabled, 'true');
  assert.equal(html.getAttribute('data-cosmic-page'), null);
  assert.equal(html.getAttribute('data-cosmic-motion'), null);
  assert.equal(body.children.some(c => c.id === 'cosmic-origin-scene'), false);
  assert.equal(owner.children.includes(panel), true);

  // Turn back ON
  sw.checked = true;
  sw.dispatch('change');
  assert.deepEqual(toggles, [false, true]);
  assert.equal(panel.dataset.disabled, 'false');
  assert.equal(html.getAttribute('data-cosmic-page'), 'home');
  assert.equal(html.getAttribute('data-cosmic-motion'), 'balanced');
  assert.equal(body.children.some(c => c.id === 'cosmic-origin-scene'), true);
  destroy();
});

test('Cosmic Dawn automatically follows Antigravity light/dark mode without a separate theme dropdown', async () => {
  const sceneSource = await readFile(new URL('../src/scene.js', import.meta.url), 'utf8');
  const makeEl = tag => {
    const attrs = new Map();
    const classes = new Set();
    const listeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      classList: {
        add: (...names) => names.forEach(n => classes.add(n)),
        remove: (...names) => names.forEach(n => classes.delete(n)),
        contains: name => classes.has(name),
      },
      style: { removeProperty() {}, setProperty() {} },
      parentElement: null,
      get isConnected() { return Boolean(this.parentElement); },
      get options() { return this.children; },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute: k => attrs.get(k) ?? null,
      hasAttribute: k => attrs.has(k),
      removeAttribute(k) { attrs.delete(k); },
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { for (const i of items) { i.parentElement = this; this.children.push(i); } },
      prepend(...items) { for (const i of items) { i.parentElement = this; this.children.unshift(i); } },
      replaceWith(next) { if (this.parentElement) { const idx = this.parentElement.children.indexOf(this); next.parentElement = this.parentElement; this.parentElement.children.splice(idx, 1, next); this.parentElement = null; } },
      remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(c => c !== this); this.parentElement = null; } },
      addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) || []), fn]); },
      dispatch(type) { for (const fn of listeners.get(type) || []) fn({}); },
      getContext() { return null; },
      getClientRects() { return [{ width: 100, height: 100 }]; },
      closest() { return null; },
      matches() { return false; },
      querySelector(sel) {
        if (sel === '[data-testid="home-greeting"]') return greeting;
        if (sel === 'svg.home-greeting-mark') return logoSvg;
        return null;
      },
      querySelectorAll() { return []; },
    };
    return el;
  };
  const html = makeEl('html');
  const body = makeEl('body');
  body.setAttribute('data-agy-theme', 'default');
  body.classList.add('dark');
  const owner = makeEl('div');
  const home = makeEl('div');
  const greeting = makeEl('div');
  const logoSvg = makeEl('svg');
  const anchor = { closest: () => owner };
  const observers = [];
  const rainThemes = [];
  const doc = {
    documentElement: html,
    body,
    hidden: true,
    hasFocus: () => false,
    createElement: makeEl,
    createElementNS: (_, tag) => makeEl(tag),
    addEventListener() {},
    querySelector(sel) {
      if (sel.includes('theme-code-preview-toggle')) return anchor;
      if (sel === '[data-testid="home-greeting"]') return greeting;
      return null;
    },
    querySelectorAll(sel) { return sel === '.agy-home' ? [home] : []; },
  };
  const [mount, createLanguage] = runInNewContext(
    languageSource + '\n' + sceneSource + '\n[mountCosmicOrigin, makeCosmicLanguage];',
    {
      document: doc,
      matchMedia: () => ({ matches: true, addEventListener() {} }),
      ResizeObserver: class { observe() {} disconnect() {} },
      MutationObserver: class {
        constructor(cb) { this.cb = cb; this.targets = []; observers.push(this); }
        observe(target) { this.targets.push(target); }
        disconnect() {}
      },
      AbortController,
      addEventListener() {},
      requestAnimationFrame: () => 0,
      cancelAnimationFrame() {},
      setTimeout,
      clearTimeout,
      performance: { now: () => 0 },
      innerWidth: 1200,
      innerHeight: 800,
      devicePixelRatio: 1,
      settingsIcon: '',
      COSMIC_MODEL_PANEL: '.panel',
      COSMIC_MODEL_TRIGGER: '.trigger',
      COSMIC_EFFORT_HEADER: '.header',
      createCosmicCodeRain: () => ({
        clear() {}, leave() {}, move() {}, draw() {}, resize() {},
        setTheme(dawn) { rainThemes.push(dawn); },
      }),
    },
  );
  const ui = createLanguage();
  const destroy = mount('', () => {}, false, ui, () => {}, true, () => {});
  const panel = owner.children.find(c => c.className === 'cosmic-settings');
  const findAll = (node, pred, out = []) => {
    if (pred(node)) out.push(node);
    for (const c of node.children || []) findAll(c, pred, out);
    return out;
  };
  const selects = findAll(panel, n => n.tagName === 'SELECT');
  assert.equal(selects.some(s => s.options.some(o => o.value === 'cosmic-dawn')), false, 'should not add a standalone theme select');
  assert.equal(html.getAttribute('data-theme'), null);
  assert.equal(logoSvg.children[0].children[0].children[0].getAttribute('stop-color'), '#fcf7ff');

  const themeObserver = observers.find(o => o.targets.includes(body));
  assert.ok(themeObserver, 'host body theme observer should be attached');

  // Host switches to Light mode -> activates Cosmic Dawn automatically
  body.classList.remove('dark');
  themeObserver.cb();
  assert.equal(html.getAttribute('data-theme'), 'cosmic-dawn');
  assert.equal(rainThemes.at(-1), true);
  assert.equal(logoSvg.children[0].children[0].children[0].getAttribute('stop-color'), '#7668E8');
  assert.equal(logoSvg.children[0].children[0].children[1].getAttribute('stop-color'), '#5146A8');
  assert.equal(logoSvg.children[0].children[0].children[2].getAttribute('stop-color'), '#70C9FF');

  // Turning plugin off cleans up data-theme, turning back on restores Cosmic Dawn in Light mode
  const sw = findAll(panel, n => n.className === 'cosmic-switch')[0];
  sw.checked = false;
  sw.dispatch('change');
  assert.equal(html.getAttribute('data-theme'), null);
  sw.checked = true;
  sw.dispatch('change');
  assert.equal(html.getAttribute('data-theme'), 'cosmic-dawn');

  // Host switches back to Dark mode -> restores Deep Space dark theme
  body.classList.add('dark');
  themeObserver.cb();
  assert.equal(html.getAttribute('data-theme'), null);
  assert.equal(rainThemes.at(-1), false);
  assert.equal(logoSvg.children[0].children[0].children[0].getAttribute('stop-color'), '#fcf7ff');

  // Language dropdown exposes Auto-yield as the default first option with an explanatory hint
  const langSelect = selects.find(s => s.options.some(o => o.value === 'zh-CN'));
  assert.ok(langSelect);
  assert.equal(langSelect.options[0].value, 'auto');
  assert.equal(langSelect.options[0].textContent, '自动礼让');
  assert.equal(langSelect.value, 'auto');
  const langHint = findAll(panel, n => n.className === 'cosmic-setting-hint')[0];
  assert.ok(langHint);
  assert.equal(langHint.textContent, ui.t('autoYieldHint'));

  destroy();
});

test('auto-yield mode is default in language state and resolves locale safely', () => {
  const store = new Map();
  const make = (languages = ['en-US']) => runInNewContext(
    languageSource + '\nmakeCosmicLanguage;',
    {
      navigator: { languages, language: languages[0] },
      localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
    },
  )();
  const ui = make(['en-US']);
  assert.equal(ui.selection, 'auto');
  assert.equal(ui.autoYield, true);
  assert.equal(ui.code, 'zh-CN');
  assert.equal(ui.t('autoYield'), '自动礼让');
  assert.equal(make(['ja-JP']).code, 'ja');

  assert.equal(ui.set('zh-CN'), true);
  assert.equal(ui.selection, 'zh-CN');
  assert.equal(ui.autoYield, false);
  assert.equal(store.get('cosmic-origin:language'), 'zh-CN');
  assert.equal(ui.set('auto'), true);
  assert.equal(ui.selection, 'auto');
  assert.equal(ui.autoYield, true);
  assert.equal(store.get('cosmic-origin:language'), 'auto');
});

test('auto-yield detects external plugins, localized chrome, and rolls back on conflict', () => {
  const makeNode = (type, valueOrTag, { attrs = {}, parent = null } = {}) => {
    const attrMap = new Map(Object.entries(attrs));
    const node = {
      nodeType: type,
      nodeValue: type === 3 ? valueOrTag : null,
      tagName: type === 1 ? valueOrTag.toUpperCase() : undefined,
      parentElement: parent,
      childNodes: [],
      isConnected: true,
      classList: { contains: () => false },
      getAttribute: k => attrMap.get(k) ?? null,
      hasAttribute: k => attrMap.has(k),
      setAttribute(k, v) { attrMap.set(k, String(v)); },
      removeAttribute(k) { attrMap.delete(k); },
      matches(sel) {
        if (type !== 1) return false;
        return sel.split(',').some(part => {
          const s = part.trim();
          const m = s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
          if (!m) return false;
          return m[2] === undefined ? attrMap.has(m[1]) : attrMap.get(m[1]) === m[2];
        });
      },
      closest(sel) {
        for (let cur = type === 1 ? this : this.parentElement; cur; cur = cur.parentElement) {
          if (cur.matches(sel)) return cur;
        }
        return null;
      },
      querySelectorAll() { return []; },
      append(...children) {
        for (const c of children) { c.parentElement = this; this.childNodes.push(c); }
      },
    };
    return node;
  };

  function createHarness({ extraGlobals = {}, chromeTexts = ['Settings', 'Search', 'Models'], htmlLang = null } = {}) {
    const html = makeNode(1, 'html', { attrs: htmlLang ? { lang: htmlLang } : {} });
    const body = makeNode(1, 'body', { parent: html });
    const header = makeNode(1, 'div', { attrs: { 'data-main-content-header': '' }, parent: body });
    const textNodes = chromeTexts.map(txt => {
      const span = makeNode(1, 'span', { parent: header });
      const tn = makeNode(3, txt, { parent: span });
      span.append(tn);
      header.append(span);
      return tn;
    });
    html.querySelectorAll = () => [header];
    const observers = [];
    const timers = [];
    let disconnected = false;
    const doc = {
      documentElement: html,
      body,
      querySelector: () => null,
      querySelectorAll: () => [header],
      createTreeWalker(root, _mask, filter) {
        const list = [];
        const visit = n => {
          for (const c of n.childNodes || []) {
            if (filter && filter.acceptNode(c) === 2) continue;
            list.push(c);
            visit(c);
          }
        };
        visit(root);
        let idx = 0;
        return { nextNode: () => list[idx++] || null };
      },
    };
    const createLoc = runInNewContext(localizationSource + '\nmakeCosmicLocalization;', {
      document: doc,
      NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 },
      MutationObserver: class {
        constructor(cb) { this.cb = cb; observers.push(this); }
        observe() {}
        disconnect() { disconnected = true; }
      },
      setTimeout: (fn, ms) => { const id = timers.length + 1; timers.push({ id, fn, ms, cleared: false }); return id; },
      clearTimeout: id => { const t = timers.find(item => item.id === id); if (t) t.cleared = true; },
      ...extraGlobals,
    });
    return { createLoc, html, header, textNodes, observers, timers, isDisconnected: () => disconnected };
  }

  // Layer 1: external plugin global yields immediately without touching DOM, while explicit mode does not yield
  const h1 = createHarness({ extraGlobals: { __AGY_I18N_INITIALIZED__: true } });
  const loc1 = h1.createLoc('zh-CN', { autoYield: true });
  assert.equal(loc1.yielded, true);
  assert.equal(h1.html.getAttribute('lang'), null);
  assert.equal(h1.observers.length, 0);
  const loc1Force = h1.createLoc('zh-CN', { autoYield: false });
  assert.equal(loc1Force.yielded, false);
  assert.equal(h1.html.getAttribute('lang'), 'zh-CN');
  loc1Force.destroy();

  // Layer 2: already-localized Chinese chrome yields immediately
  const h2 = createHarness({ chromeTexts: ['设置', '新建会话', '模型'] });
  const loc2 = h2.createLoc('zh-CN', { autoYield: true });
  assert.equal(loc2.yielded, true);
  assert.equal(loc2.reason, 'external-chrome-zh');
  assert.equal(h2.html.getAttribute('lang'), null);

  // Layer 3: conflict breaker rolls back Cosmic's translations while preserving external overrides
  const h3 = createHarness({ chromeTexts: ['Settings', 'Search', 'Models'] });
  let yieldedReason = null;
  const loc3 = h3.createLoc('zh-CN', { autoYield: true, onYield: reason => { yieldedReason = reason; } });
  assert.equal(loc3.yielded, false);
  // Flush initial 45ms scan timer so Cosmic translates all 3 nodes
  h3.timers.find(t => t.ms === 45 && !t.cleared).fn();
  assert.deepEqual(h3.textNodes.map(n => n.nodeValue), ['设置', '搜索', '模型']);
  assert.equal(h3.html.hasAttribute('data-cosmic-lang-owned'), true);

  // External plugin overwrites 2 of Cosmic's translated nodes with its own Chinese strings
  h3.textNodes[0].nodeValue = '偏好设置';
  h3.textNodes[1].nodeValue = '查找';
  h3.observers[0].cb([
    { type: 'characterData', target: h3.textNodes[0] },
    { type: 'characterData', target: h3.textNodes[1] },
  ]);
  assert.equal(loc3.yielded, true);
  assert.equal(yieldedReason, 'conflict-breaker');
  assert.equal(h3.isDisconnected(), true);
  assert.equal(h3.html.getAttribute('lang'), null);
  assert.equal(h3.html.hasAttribute('data-cosmic-lang-owned'), false);
  // Untouched node rolled back to English; externally overwritten nodes preserved
  assert.deepEqual(h3.textNodes.map(n => n.nodeValue), ['偏好设置', '查找', 'Models']);
});

test('injected renderer sources emit zero console calls and define __cosmicOrigin as non-enumerable', async () => {
  const files = ['renderer.js', 'scene.js', 'dashboard.js', 'effort.js', 'localization.js', 'language.js', 'sidebar-loader.js', 'code-rain.js', 'splash.js', 'splash-sound.js'];
  const contents = await Promise.all(files.map(f => readFile(new URL('../src/' + f, import.meta.url), 'utf8')));
  for (let i = 0; i < files.length; i++) {
    assert.ok(!/\bconsole\s*\./.test(contents[i]), files[i] + ' must not write to host console');
  }
  const rendererSrc = contents[0];
  const realm = {
    version: '0.2.15',
    themeCSS: '',
    spaceShader: '',
    cosmicHostClient: () => null,
    makeCosmicLanguage: () => ({ code: 'en', set: () => false }),
    makeCosmicDashboard: () => ({ localize() {}, update() {}, destroy() {} }),
    makeCosmicComposerTelemetry: () => ({ localize() {}, update() {}, destroy() {} }),
    makeCosmicEffortSlider: () => ({ update() {}, destroy() {} }),
    makeCosmicLocalization: () => ({ yielded: false, destroy() {} }),
    mountCosmicOrigin: () => () => {},
    MutationObserver: class { observe() {} disconnect() {} },
    document: { documentElement: { dataset: {} }, body: null, querySelector: () => null },
  };
  runInNewContext(rendererSrc, realm);
  const desc = Object.getOwnPropertyDescriptor(realm, '__cosmicOrigin');
  assert.ok(desc, '__cosmicOrigin should be defined');
  assert.equal(desc.enumerable, false, '__cosmicOrigin must be non-enumerable');
  assert.equal(realm.__cosmicOrigin.version, '0.2.15');
  realm.__cosmicOrigin.destroy();
  assert.equal(Object.hasOwn(realm, '__cosmicOrigin'), false);
});

test('startup animation toggle nests startup sound sub-setting and controls cold-start splash', async () => {
  const sceneSource = await readFile(new URL('../src/scene.js', import.meta.url), 'utf8');
  const makeEl = tag => {
    const attrs = new Map();
    const listeners = new Map();
    return {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: { removeProperty() {}, setProperty() {} },
      parentElement: null,
      get isConnected() { return Boolean(this.parentElement); },
      get options() { return this.children; },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute: k => attrs.get(k) ?? null,
      removeAttribute(k) { attrs.delete(k); },
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { for (const i of items) { i.parentElement = this; this.children.push(i); } },
      prepend(...items) { for (const i of items) { i.parentElement = this; this.children.unshift(i); } },
      replaceWith(next) { if (this.parentElement) { const idx = this.parentElement.children.indexOf(this); next.parentElement = this.parentElement; this.parentElement.children.splice(idx, 1, next); this.parentElement = null; } },
      remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(c => c !== this); this.parentElement = null; } },
      addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) || []), fn]); },
      dispatch(type) { for (const fn of listeners.get(type) || []) fn({}); },
      getContext() { return null; },
      getClientRects() { return [{ width: 100, height: 100 }]; },
      closest() { return null; },
      matches() { return false; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
  };
  const findAll = (node, pred, out = []) => {
    if (pred(node)) out.push(node);
    for (const c of node.children || []) findAll(c, pred, out);
    return out;
  };
  function boot(stored = {}, coldStart = false) {
    const store = new Map(Object.entries(stored));
    const localStorage = {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
    };
    const html = makeEl('html');
    const body = makeEl('body');
    const owner = makeEl('div');
    const home = makeEl('div');
    const anchor = { closest: () => owner };
    const doc = {
      documentElement: html,
      body,
      hidden: false,
      hasFocus: () => true,
      createElement: makeEl,
      createElementNS: (_, tag) => makeEl(tag),
      addEventListener() {},
      querySelector: sel => sel.includes('theme-code-preview-toggle') ? anchor : null,
      querySelectorAll: sel => sel === '.agy-home' ? [home] : [],
    };
    let splashMounts = 0;
    const [mount, createLanguage] = runInNewContext(
      languageSource + '\n' + sceneSource + '\n[mountCosmicOrigin, makeCosmicLanguage];',
      {
        document: doc,
        localStorage,
        matchMedia: () => ({ matches: false, addEventListener() {} }),
        ResizeObserver: class { observe() {} disconnect() {} },
        MutationObserver: class { observe() {} disconnect() {} },
        AbortController,
        addEventListener() {},
        requestAnimationFrame: () => 0,
        cancelAnimationFrame() {},
        setTimeout,
        clearTimeout,
        performance: { now: () => 0 },
        innerWidth: 1200,
        innerHeight: 800,
        devicePixelRatio: 1,
        settingsIcon: '',
        COSMIC_MODEL_PANEL: '.panel',
        COSMIC_MODEL_TRIGGER: '.trigger',
        COSMIC_EFFORT_HEADER: '.header',
        createCosmicCodeRain: () => ({ clear() {}, leave() {}, move() {}, draw() {} }),
        mountCosmicSplash() { splashMounts++; return { destroy() {}, setTheme() {}, advance() {} }; },
      },
    );
    const ui = createLanguage();
    const destroy = mount('', () => {}, coldStart, ui, () => {}, true, () => {});
    const panel = owner.children.find(c => c.className === 'cosmic-settings');
    return { panel, store, destroy, splashMounts: () => splashMounts };
  }

  const run = boot({}, true);
  assert.equal(run.splashMounts(), 1);
  const group = findAll(run.panel, n => n.className === 'cosmic-setting-group')[0];
  assert.ok(group);
  assert.equal(group.children.length, 2);
  const [splashRow, soundRow] = group.children;
  assert.equal(splashRow.children[0].textContent, '开机动画');
  assert.equal(soundRow.children[0].textContent, '启动音效');
  assert.ok(soundRow.className.includes('cosmic-sub-setting'));
  const splashToggle = splashRow.children[1];
  const soundToggle = soundRow.children[1];
  const enabledToggle = findAll(run.panel, n => n.className === 'cosmic-switch')[0];

  assert.equal(splashToggle.checked, true);
  assert.equal(soundToggle.checked, true);
  assert.equal(soundToggle.disabled, false);
  assert.equal(soundRow.dataset.disabled, 'false');

  // Turn off startup animation -> disables & dims startup sound sub-setting while keeping its value
  splashToggle.checked = false;
  splashToggle.dispatch('change');
  assert.equal(run.store.get('cosmic-origin:splash'), 'off');
  assert.equal(soundToggle.disabled, true);
  assert.equal(soundToggle.checked, true);
  assert.equal(soundRow.dataset.disabled, 'true');

  // Toggling plugin off and back on keeps startup sound disabled while startup animation is off
  enabledToggle.checked = false;
  enabledToggle.dispatch('change');
  enabledToggle.checked = true;
  enabledToggle.dispatch('change');
  assert.equal(splashToggle.disabled, false);
  assert.equal(soundToggle.disabled, true);
  assert.equal(soundRow.dataset.disabled, 'true');

  // Turn startup animation back on -> re-enables startup sound
  splashToggle.checked = true;
  splashToggle.dispatch('change');
  assert.equal(run.store.get('cosmic-origin:splash'), 'on');
  assert.equal(soundToggle.disabled, false);
  assert.equal(soundRow.dataset.disabled, 'false');
  run.destroy();

  // Cold start with startup animation disabled skips mountCosmicSplash
  const skipped = boot({ 'cosmic-origin:splash': 'off' }, true);
  assert.equal(skipped.splashMounts(), 0);
  skipped.destroy();
});

test('motion mode and splash ignore OS reduced-motion and persist across new random-port origins', async () => {
  const [sceneSource, languageSource, cssSource] = await Promise.all([
    readFile(new URL('../src/scene.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/language.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/theme.css', import.meta.url), 'utf8'),
  ]);
  assert.ok(!cssSource.includes('prefers-reduced-motion'), 'CSS should gate animations on Cosmo Dual motion mode instead of OS reduced-motion');
  const makeEl = tag => {
    const attrs = new Map();
    const listeners = new Map();
    return {
      tagName: tag.toUpperCase(),
      className: '',
      value: '',
      checked: false,
      disabled: false,
      hidden: false,
      dataset: {},
      children: [],
      style: { setProperty() {}, removeProperty() {} },
      get isConnected() { return Boolean(this.parentElement); },
      get options() { return this.children; },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute: k => attrs.get(k) ?? null,
      removeAttribute(k) { attrs.delete(k); },
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { for (const i of items) { i.parentElement = this; this.children.push(i); } },
      prepend(...items) { for (const i of items) { i.parentElement = this; this.children.unshift(i); } },
      replaceWith(next) { if (this.parentElement) { const idx = this.parentElement.children.indexOf(this); next.parentElement = this.parentElement; this.parentElement.children.splice(idx, 1, next); this.parentElement = null; } },
      remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(c => c !== this); this.parentElement = null; } },
      addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) || []), fn]); },
      dispatch(type) { for (const fn of listeners.get(type) || []) fn({}); },
      getContext() { return null; },
      getClientRects() { return [{ width: 100, height: 100 }]; },
      closest() { return null; },
      matches() { return false; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
  };
  const findAll = (node, pred, out = []) => {
    if (pred(node)) out.push(node);
    for (const c of node.children || []) findAll(c, pred, out);
    return out;
  };
  const persisted = {};
  function bootFreshOrigin(coldStart = false) {
    // Fresh empty localStorage simulates Antigravity starting on a new random localhost port.
    const store = new Map();
    const localStorage = {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
    };
    const html = makeEl('html');
    const body = makeEl('body');
    const owner = makeEl('div');
    const home = makeEl('div');
    const anchor = { closest: () => owner };
    const doc = {
      documentElement: html,
      body,
      hidden: false,
      hasFocus: () => true,
      createElement: makeEl,
      createElementNS: (_, tag) => makeEl(tag),
      addEventListener() {},
      querySelector: sel => sel.includes('theme-code-preview-toggle') ? anchor : null,
      querySelectorAll: sel => sel === '.agy-home' ? [home] : [],
    };
    let splashMounts = 0;
    const [mount, createLanguage] = runInNewContext(
      languageSource + '\n' + sceneSource + '\n[mountCosmicOrigin, makeCosmicLanguage];',
      {
        document: doc,
        localStorage,
        cosmicSavedPrefs: { ...persisted },
        __cosmicSavePrefs(raw) { Object.assign(persisted, JSON.parse(raw)); },
        matchMedia: () => ({ matches: true, addEventListener() {} }),
        ResizeObserver: class { observe() {} disconnect() {} },
        MutationObserver: class { observe() {} disconnect() {} },
        AbortController,
        addEventListener() {},
        requestAnimationFrame: () => 0,
        cancelAnimationFrame() {},
        setTimeout,
        clearTimeout,
        performance: { now: () => 0 },
        innerWidth: 1200,
        innerHeight: 800,
        devicePixelRatio: 1,
        settingsIcon: '',
        COSMIC_MODEL_PANEL: '.panel',
        COSMIC_MODEL_TRIGGER: '.trigger',
        COSMIC_EFFORT_HEADER: '.header',
        createCosmicCodeRain: () => ({ clear() {}, leave() {}, move() {}, draw() {} }),
        mountCosmicSplash() { splashMounts++; return { destroy() {}, setTheme() {}, advance() {} }; },
      },
    );
    const ui = createLanguage();
    const destroy = mount('', () => {}, coldStart, ui, code => ui.set(code), true, () => {});
    const panel = owner.children.find(c => c.className === 'cosmic-settings');
    return { html, panel, store, destroy, splashMounts: () => splashMounts };
  }

  // Session 1: OS reports reducedMotion=true, yet cold-start splash still plays and balanced mode is active
  const first = bootFreshOrigin(true);
  assert.equal(first.splashMounts(), 1);
  assert.equal(first.html.getAttribute('data-cosmic-motion'), 'balanced');
  const motionSelect = findAll(first.panel, n => n.tagName === 'SELECT')[1];
  motionSelect.value = 'immersive';
  motionSelect.dispatch('change');
  assert.equal(first.html.getAttribute('data-cosmic-motion'), 'immersive');
  assert.equal(persisted['cosmic-origin:motion'], 'immersive');
  first.destroy();

  // Session 2: brand-new random port (empty localStorage) restores 'immersive' instead of resetting to 'balanced'
  const second = bootFreshOrigin(true);
  assert.equal(second.splashMounts(), 1);
  assert.equal(second.html.getAttribute('data-cosmic-motion'), 'immersive');
  assert.equal(second.store.get('cosmic-origin:motion'), 'immersive');
  second.destroy();
});

test('sidebar conversation context menu and Show Less localize in auto-yield mode without false positives from Chinese titles', () => {
  const makeNode = (type, valueOrTag, { attrs = {}, parent = null } = {}) => {
    const attrMap = new Map(Object.entries(attrs));
    const node = {
      nodeType: type,
      nodeValue: type === 3 ? valueOrTag : null,
      tagName: type === 1 ? valueOrTag.toUpperCase() : undefined,
      parentElement: parent,
      childNodes: [],
      isConnected: true,
      classList: { contains: c => (attrMap.get('class') || '').split(/\s+/).includes(c) },
      getAttribute: k => attrMap.get(k) ?? null,
      hasAttribute: k => attrMap.has(k),
      setAttribute(k, v) { attrMap.set(k, String(v)); },
      removeAttribute(k) { attrMap.delete(k); },
      matches(sel) {
        if (type !== 1) return false;
        return sel.split(',').some(part => {
          const s = part.trim();
          if (s === '.agy-sidebar-row') return this.classList.contains('agy-sidebar-row');
          if (s === '[data-testid="sidebar-split"] > :first-child') return attrMap.has('data-sidebar-root');
          if (s === '[data-slot*="menu"]') return (attrMap.get('data-slot') || '').includes('menu');
          const m = s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
          if (!m) return false;
          return m[2] === undefined ? attrMap.has(m[1]) : attrMap.get(m[1]) === m[2];
        });
      },
      closest(sel) {
        for (let cur = type === 1 ? this : this.parentElement; cur; cur = cur.parentElement) {
          if (cur.matches(sel)) return cur;
        }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const visit = cur => {
          for (const c of cur.childNodes || []) {
            if (c.nodeType === 1) {
              if (c.matches(sel)) out.push(c);
              visit(c);
            }
          }
        };
        visit(this);
        return out;
      },
      append(...children) {
        for (const c of children) { c.parentElement = this; this.childNodes.push(c); }
      },
    };
    return node;
  };

  const html = makeNode(1, 'html', { attrs: { lang: 'zh-CN' } });
  const body = makeNode(1, 'body', { parent: html });
  const sidebar = makeNode(1, 'div', { attrs: { 'data-sidebar-root': '' }, parent: body });
  const header = makeNode(1, 'div', { attrs: { 'data-main-content-header': '' }, parent: body });
  const menu = makeNode(1, 'div', { attrs: { role: 'menu', 'data-slot': 'dropdown-menu-content' }, parent: body });
  html.append(body);
  body.append(sidebar, header, menu);

  // User has 5 Chinese conversation rows (.agy-sidebar-row) and an active Chinese title in header
  const addText = (parent, str, attrs = {}) => {
    const el = makeNode(1, 'div', { attrs, parent });
    const tn = makeNode(3, str, { parent: el });
    el.append(tn);
    parent.append(el);
    return tn;
  };
  const convTitles = ['白夜星云浅色主题设计', '浏览器侧边栏 UI', '概览统计面板 UI', '优化滑块柔光与粒子', 'Antigravity 汉化美化'];
  const rowNodes = convTitles.map(t => addText(sidebar, t, { class: 'agy-sidebar-row' }));
  addText(header, '白夜星云浅色主题设计');
  const showLess = addText(sidebar, 'Show Less');
  const showFiveMore = addText(sidebar, 'Show 5 More');

  const menuLabels = [
    'Rename', 'Pin This Conversation', 'Pin Entire Project', 'Mark Unread',
    'Copy', 'Fork', 'Split', 'Archive', 'Delete',
  ];
  const menuNodes = menuLabels.map(l => addText(menu, l));

  const timers = [];
  const doc = {
    documentElement: html,
    body,
    querySelector: () => null,
    querySelectorAll: sel => html.querySelectorAll(sel),
    createTreeWalker(root, _mask, filter) {
      const list = [];
      const visit = n => {
        for (const c of n.childNodes || []) {
          if (filter && filter.acceptNode(c) === 2) continue;
          list.push(c);
          visit(c);
        }
      };
      visit(root);
      let idx = 0;
      return { nextNode: () => list[idx++] || null };
    },
  };
  const createLoc = runInNewContext(localizationSource + '\nmakeCosmicLocalization;', {
    document: doc,
    localStorage: { getItem: k => k === 'antigravityHansLang' ? 'zh-CN' : null },
    NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 },
    MutationObserver: class { observe() {} disconnect() {} },
    setTimeout: (fn, ms) => { const id = timers.length + 1; timers.push({ id, fn, ms }); return id; },
    clearTimeout() {},
  });

  const loc = createLoc('zh-CN', { autoYield: true });
  assert.equal(loc.yielded, false);
  timers.find(t => t.ms === 45).fn();

  assert.deepEqual(menuNodes.map(n => n.nodeValue), [
    '重命名', '固定此会话', '固定整个项目', '标为未读',
    '复制', '分叉', '拆分', '归档', '删除',
  ]);
  assert.equal(showLess.nodeValue, '收起');
  assert.equal(showFiveMore.nodeValue, '展开另外 5 项');
  // Conversation titles themselves remain untouched
  assert.deepEqual(rowNodes.map(n => n.nodeValue), convTitles);
  loc.destroy();
});

test('titlebar sun/moon theme toggle mounts before action buttons and toggles host themeModeProvider', async () => {
  const [sceneSource, languageSource] = await Promise.all([
    readFile(new URL('../src/scene.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/language.js', import.meta.url), 'utf8'),
  ]);
  const makeEl = tag => {
    const attrs = new Map();
    const classes = new Set();
    const listeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      dataset: {},
      children: [],
      style: { setProperty() {}, removeProperty() {} },
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains: c => classes.has(c),
        toggle(c, force) { force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c)); },
      },
      get isConnected() { return Boolean(this.parentElement); },
      get nextElementSibling() {
        if (!this.parentElement) return null;
        const idx = this.parentElement.children.indexOf(this);
        return idx >= 0 ? (this.parentElement.children[idx + 1] ?? null) : null;
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute: k => attrs.get(k) ?? null,
      hasAttribute: k => attrs.has(k),
      removeAttribute(k) { attrs.delete(k); },
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { for (const i of items) { i.parentElement = this; this.children.push(i); } },
      prepend(...items) { for (const i of items) { i.parentElement = this; this.children.unshift(i); } },
      replaceChildren(...items) {
        for (const c of this.children) c.parentElement = null;
        this.children = [];
        this.append(...items);
      },
      before(...items) {
        if (!this.parentElement) return;
        const idx = this.parentElement.children.indexOf(this);
        for (const i of items) i.parentElement = this.parentElement;
        this.parentElement.children.splice(idx, 0, ...items);
      },
      replaceWith(next) { if (this.parentElement) { const idx = this.parentElement.children.indexOf(this); next.parentElement = this.parentElement; this.parentElement.children.splice(idx, 1, next); this.parentElement = null; } },
      remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(c => c !== this); this.parentElement = null; } },
      addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) || []), fn]); },
      dispatch(type) { for (const fn of listeners.get(type) || []) fn({ preventDefault() {}, stopPropagation() {} }); },
      getContext() { return null; },
      getClientRects() { return [{ width: 100, height: 100 }]; },
      closest() { return null; },
      matches() { return false; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
    return el;
  };
  const html = makeEl('html');
  const body = makeEl('body');
  body.setAttribute('data-agy-theme', '');
  body.classList.add('dark'); // start in Dark mode
  const header = makeEl('div');
  const group = makeEl('div');
  const moreBtn = makeEl('button');
  moreBtn.setAttribute('data-testid', 'titlebar-more-actions');
  group.append(moreBtn);
  header.append(group);
  header.querySelector = sel => sel.includes('titlebar-more-actions') ? moreBtn : null;

  const pushed = [];
  let themeCb;
  const rootEl = makeEl('div');
  rootEl.__reactContainer$test = {
    memoizedProps: {
      value: {
        themeModeProvider: {
          pushUpdate(mode) {
            pushed.push(mode);
            body.classList.toggle('dark', mode === 3);
            themeCb?.();
          },
        },
      },
    },
  };
  const home = makeEl('div');
  const doc = {
    documentElement: html,
    body,
    hidden: false,
    hasFocus: () => true,
    createElement: makeEl,
    createElementNS: (_, tag) => makeEl(tag),
    addEventListener() {},
    querySelector: sel => sel === '[data-main-content-header]' ? header : sel === '#root' ? rootEl : null,
    querySelectorAll: sel => sel === '.agy-home' ? [home] : [],
  };
  const [mount, createLanguage] = runInNewContext(
    languageSource + '\n' + sceneSource + '\n[mountCosmicOrigin, makeCosmicLanguage];',
    {
      document: doc,
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      ResizeObserver: class { observe() {} disconnect() {} },
      MutationObserver: class {
        constructor(cb) { this.cb = cb; }
        observe(target) { if (target === body) themeCb = this.cb; }
        disconnect() {}
      },
      AbortController,
      addEventListener() {},
      requestAnimationFrame: () => 0,
      cancelAnimationFrame() {},
      setTimeout,
      clearTimeout,
      performance: { now: () => 0 },
      innerWidth: 1200,
      innerHeight: 800,
      devicePixelRatio: 1,
      settingsIcon: '',
      COSMIC_MODEL_PANEL: '.panel',
      COSMIC_MODEL_TRIGGER: '.trigger',
      COSMIC_EFFORT_HEADER: '.header',
      createCosmicCodeRain: () => ({ clear() {}, leave() {}, move() {}, draw() {} }),
    },
  );
  const destroy = mount('', () => {}, false, createLanguage(), () => {}, true, () => {});

  // Mounted immediately to the left of titlebar-more-actions
  assert.equal(group.children.length, 2);
  const toggleBtn = group.children[0];
  assert.equal(toggleBtn.getAttribute('data-testid'), 'cosmic-theme-toggle');
  assert.equal(group.children[1], moreBtn);
  // Dark mode displays moon icon (<path>)
  assert.equal(toggleBtn.dataset.mode, 'dark');
  assert.equal(toggleBtn.children[0].children[0].tagName, 'PATH');

  // Click -> switches to Light mode (2) and updates icon to sun (<circle> + 8 rays)
  toggleBtn.dispatch('click');
  assert.deepEqual(pushed, [2]);
  assert.equal(toggleBtn.dataset.mode, 'light');
  assert.equal(toggleBtn.children[0].children[0].tagName, 'CIRCLE');

  // Click again -> switches back to Dark mode (3) and updates icon to moon
  toggleBtn.dispatch('click');
  assert.deepEqual(pushed, [2, 3]);
  assert.equal(toggleBtn.dataset.mode, 'dark');
  assert.equal(toggleBtn.children[0].children[0].tagName, 'PATH');

  destroy();
  assert.equal(group.children.length, 1);
});
