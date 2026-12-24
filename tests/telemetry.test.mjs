import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = (await Promise.all(['language.js', 'dashboard.js'].map(file =>
  readFile(new URL('../src/' + file, import.meta.url), 'utf8')))).join('\n');

test('composer telemetry stops polling when idle and discards hidden-window requests', async () => {
  const document = new EventTarget();
  const chip = { setAttribute() {}, remove() { this.isConnected = false; } };
  document.createElement = () => chip;
  const timers = new Map();
  let sequence = 0;
  const [create, createLanguage] = runInNewContext(source + '\n[makeCosmicComposerTelemetry, makeCosmicLanguage];', {
    document,
    AbortController,
    setTimeout(callback, delay) { timers.set(++sequence, { callback, delay }); return sequence; },
    clearTimeout(id) { timers.delete(id); },
  });
  const replies = [];
  const language = createLanguage();
  const telemetry = create(() => ({
    getCascadeTrajectory({ cascadeId }, { signal }) {
      return new Promise(resolve => replies.push({ cascadeId, signal, resolve }));
    },
  }), language);
  const toolbar = {
    contains(element) { return element.isConnected; },
    querySelector() { return null; },
    append(element) { element.isConnected = true; },
  };
  const card = {
    isConnected: true,
    querySelector(selector) { return selector.includes('bottom-toolbar') ? toolbar : null; },
  };
  const chat = { getAttribute: () => 'one' };
  const run = () => {
    const [id, task] = timers.entries().next().value;
    timers.delete(id);
    return task.callback();
  };
  const readings = inputTokens => ({ trajectory: { generatorMetadata: [{
    metadata: { case: 'chatModel', value: { usage: { inputTokens, cacheReadTokens: 10 } } },
  }] } });

  telemetry.update(chat, card, false);
  let reading = run();
  replies.at(-1).resolve(readings(40));
  await reading;
  assert.equal(chip.textContent, '缓存 20.0%');
  assert.equal(timers.size, 0);

  telemetry.update(chat, card, true);
  reading = run();
  const hiddenRequest = replies.at(-1);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(hiddenRequest.signal.aborted, true);
  hiddenRequest.resolve(readings(90));
  await reading;
  assert.equal(chip.textContent, '缓存 20.0%');
  assert.equal(timers.size, 0);

  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  reading = run();
  replies.at(-1).resolve(readings(90));
  await reading;
  assert.equal(timers.values().next().value.delay, 8000);
  telemetry.update(chat, card, false);
  reading = run();
  replies.at(-1).resolve(readings(10));
  await reading;
  assert.equal(chip.textContent, '缓存 50.0%');
  assert.equal(timers.size, 0);
  assert.equal(language.set('de'), true);
  telemetry.localize();
  assert.equal(chip.textContent, 'Cache 50,0\u00a0%');
  assert.equal(timers.size, 0);
  telemetry.destroy();
  assert.equal(chip.isConnected, false);
});

test('overview panel renders 6 stat cards, segmented range, and horizontal 7d/30d/90d square matrix', async () => {
  const makeNode = tag => {
    const attrs = new Map();
    const props = new Map();
    const node = {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: { setProperty(k, v) { props.set(k, v); }, getPropertyValue: k => props.get(k) },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'class') this.className = String(v); },
      getAttribute: k => attrs.get(k) ?? null,
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = [...items]; },
      remove() {},
      addEventListener() {},
      get lastElementChild() { return this.children.at(-1); },
    };
    return node;
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const document = { createElement: makeNode, createElementNS: (_, tag) => makeNode(tag) };
  const [createDashboard, createLanguage] = runInNewContext(source + '\n[makeCosmicDashboard, makeCosmicLanguage];', {
    document,
    setTimeout,
    clearTimeout,
  });
  const now = Date.now();
  const mainId = '11111111-1111-1111-1111-111111111111';
  const subId = '22222222-2222-2222-2222-222222222222';
  const client = {
    async getAllCascadeTrajectories() {
      return {
        results: [
          { cascadeId: mainId, workspaceName: 'app', lastModifiedTime: now, sub: false },
          { cascadeId: subId, workspaceName: 'app', lastModifiedTime: now, sub: true },
        ],
      };
    },
    async getCascadeTrajectory({ cascadeId }) {
      const isMain = cascadeId === mainId;
      return {
        trajectory: {
          steps: [{ step: { case: 'userInput' }, metadata: { createdAt: now } }],
          generatorMetadata: [{
            stepIndices: [0],
            metadata: {
              case: 'chatModel',
              value: {
                modelDisplayName: 'Gemini',
                usage: isMain
                  ? { inputTokens: 30_000_000, outputTokens: 1_000_000, cacheReadTokens: 468_110 }
                  : { inputTokens: 2_000_000, outputTokens: 0, cacheReadTokens: 0 },
              },
            },
          }],
        },
      };
    },
  };
  const ui = createLanguage();
  const dashboard = createDashboard(() => client, ui);
  let mounted;
  const greeting = { after(node) { mounted = node; } };
  dashboard.update({ querySelector: () => greeting });
  const overviewTab = findAll(mounted, n => n.id === 'cosmic-tab-overview')[0];
  overviewTab.onclick();
  await new Promise(resolve => setTimeout(resolve, 20));

  // Top bar: segmented range buttons and refresh icon button
  const segmented = findAll(mounted, n => n.className === 'cosmic-segmented')[0];
  assert.equal(segmented.children.length, 3);
  assert.equal(segmented.children[1].getAttribute('aria-pressed'), 'true');
  const refreshBtn = findAll(mounted, n => n.className === 'cosmic-refresh-btn')[0];
  assert.ok(findAll(refreshBtn, n => n.tagName === 'SVG').length === 1);

  // 6 symmetric stat cards (no activeDays card)
  const statCards = findAll(mounted, n => n.className === 'cosmic-stat');
  assert.equal(statCards.length, 6);
  assert.deepEqual(statCards.map(c => c.dataset.stat), ['sessions', 'messages', 'totalTokens', 'cacheRate', 'topModel', 'mainSub']);

  // Abbreviated tokens + exact tooltip + purple accent
  const tokenValue = findAll(statCards[2], n => n.className === 'cosmic-stat-value')[0];
  assert.equal(tokenValue.textContent, '33.47M');
  assert.equal(tokenValue.dataset.tooltip, '33,468,110');
  assert.equal(tokenValue.dataset.accent, 'true');

  // Dual-color main/sub progress bar
  const splitMain = findAll(statCards[5], n => n.className === 'cosmic-split-main')[0];
  const splitSub = findAll(statCards[5], n => n.className === 'cosmic-split-sub')[0];
  assert.ok(parseFloat(splitMain.style.width) > 90 && parseFloat(splitSub.style.width) > 5);

  // 30-day matrix: 1x30 cells without inline date labels or legend
  assert.equal(findAll(mounted, n => n.className === 'cosmic-activity-title')[0].textContent, '每日活跃度');
  assert.equal(findAll(mounted, n => n.className === 'cosmic-activity-count')[0].textContent, '活跃 1 / 30 天');
  assert.equal(findAll(mounted, n => n.className === 'cosmic-heat-cell').length, 30);
  assert.equal(findAll(mounted, n => n.className === 'cosmic-heat-ticks').length, 0);
  assert.equal(findAll(mounted, n => n.className === 'cosmic-heat-legend').length, 0);

  // Switch to 7-day view: 1x7 pure tiles without visible date text, peak token day glows
  segmented.children[0].onclick();
  assert.equal(findAll(mounted, n => n.className === 'cosmic-activity-count')[0].textContent, '活跃 1 / 7 天');
  const weekCells = findAll(mounted, n => n.className === 'cosmic-heat-cell');
  assert.equal(weekCells.length, 7);
  assert.equal(weekCells[0].children.length, 0);
  assert.equal(weekCells[0].dataset.peak, undefined);
  assert.equal(weekCells[6].dataset.peak, 'true');
  assert.ok(weekCells[6].dataset.tooltip.includes('33,468,110 Token'));
  assert.equal(findAll(mounted, n => n.className === 'cosmic-heat-legend').length, 0);

  // Switch to 90-day view: 3x30 pure cells without row date labels
  findAll(mounted, n => n.className === 'cosmic-segmented')[0].children[2].onclick();
  assert.equal(findAll(mounted, n => n.className === 'cosmic-activity-count')[0].textContent, '活跃 1 / 90 天');
  assert.equal(findAll(mounted, n => n.className === 'cosmic-heat-row-label').length, 0);
  assert.equal(findAll(mounted, n => n.className === 'cosmic-heat-cell').length, 90);

  // Switch to models tab: model rows render inside scrollable cosmic-model-list and chart slices expose model tooltips
  findAll(mounted, n => n.id === 'cosmic-tab-models')[0].onclick();
  const modelList = findAll(mounted, n => n.className === 'cosmic-model-list')[0];
  assert.ok(modelList);
  assert.equal(findAll(modelList, n => n.className === 'cosmic-model').length, 1);
  const chartSlices = findAll(mounted, n => n.tagName === 'I' && n.dataset.tooltip);
  assert.equal(chartSlices.length, 1);
  assert.ok(chartSlices[0].dataset.tooltip.includes('Gemini') && chartSlices[0].dataset.tooltip.includes('33.47M Token'));
  dashboard.destroy();
});

test('heatmap levels and peak glow follow fixed token thresholds consistently across 7d, 30d, and 90d', async () => {
  const makeNode = tag => {
    const attrs = new Map();
    return {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: { setProperty() {}, getPropertyValue: () => '' },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'class') this.className = String(v); },
      getAttribute: k => attrs.get(k) ?? null,
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = [...items]; },
      remove() {},
      addEventListener() {},
      get lastElementChild() { return this.children.at(-1); },
    };
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const document = { createElement: makeNode, createElementNS: (_, tag) => makeNode(tag) };
  const [createDashboard, createLanguage] = runInNewContext(source + '\n[makeCosmicDashboard, makeCosmicLanguage];', {
    document,
    setTimeout,
    clearTimeout,
  });
  const dayMs = 86_400_000;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const atDay = offset => today.getTime() - offset * dayMs;
  const samples = [
    ['11111111-1111-1111-1111-111111111101', 10, 60_000_000], // 10 days ago: >=30M (outside 7d)
    ['11111111-1111-1111-1111-111111111102', 4, 2_000_000],   // level 1 (<5M)
    ['11111111-1111-1111-1111-111111111103', 3, 10_000_000],  // level 2 (5M..15M)
    ['11111111-1111-1111-1111-111111111104', 2, 20_000_000],  // level 3 (15M..30M, no glow)
    ['11111111-1111-1111-1111-111111111105', 1, 32_000_000],  // level 3 + peak glow (>=30M)
  ];
  const byId = new Map(samples.map(([id, offset, tok]) => [id, { time: atDay(offset), tok }]));
  const client = {
    async getAllCascadeTrajectories() {
      return {
        results: samples.map(([cascadeId, offset]) => ({
          cascadeId, workspaceName: 'app', lastModifiedTime: atDay(offset), sub: false,
        })),
      };
    },
    async getCascadeTrajectory({ cascadeId }) {
      const { time, tok } = byId.get(cascadeId);
      return {
        trajectory: {
          steps: [{ step: { case: 'userInput' }, metadata: { createdAt: time } }],
          generatorMetadata: [{
            stepIndices: [0],
            metadata: { case: 'chatModel', value: { modelDisplayName: 'Gemini', usage: { inputTokens: tok } } },
          }],
        },
      };
    },
  };
  const dashboard = createDashboard(() => client, createLanguage());
  let mounted;
  dashboard.update({ querySelector: () => ({ after(node) { mounted = node; } }) });
  findAll(mounted, n => n.id === 'cosmic-tab-overview')[0].onclick();
  await new Promise(resolve => setTimeout(resolve, 20));

  const checkRecentCells = cells => {
    const tail = cells.slice(-6); // offsets 5, 4, 3, 2, 1, 0
    assert.deepEqual(tail.map(c => c.dataset.level), ['0', '1', '2', '3', '3', '0']);
    assert.deepEqual(tail.map(c => c.dataset.peak ?? ''), ['', '', '', '', 'true', '']);
  };

  // 30-day view: both offset-10 (50M) and offset-1 (16M) glow
  const cells30 = findAll(mounted, n => n.className === 'cosmic-heat-cell');
  checkRecentCells(cells30);
  assert.equal(cells30[cells30.length - 11].dataset.peak, 'true');

  // 7-day view: offset-1 (16M) still has identical level & glow
  findAll(mounted, n => n.className === 'cosmic-segmented')[0].children[0].onclick();
  checkRecentCells(findAll(mounted, n => n.className === 'cosmic-heat-cell'));

  // 90-day view: identical level & glow for both offset-1 and offset-10
  findAll(mounted, n => n.className === 'cosmic-segmented')[0].children[2].onclick();
  const cells90 = findAll(mounted, n => n.className === 'cosmic-heat-cell');
  checkRecentCells(cells90);
  assert.equal(cells90[cells90.length - 11].dataset.peak, 'true');
  dashboard.destroy();
});

test('composer telemetry hides based on composer card container width for split panes', async () => {
  const css = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(css, /\.surface-composer-card:has\(\.cosmic-composer-stats\)\s*\{[^}]*container:\s*cosmic-composer\s*\/\s*inline-size\s*;/);
  assert.match(css, /@container\s+cosmic-composer\s*\(max-width:\s*600px\)\s*\{[^}]*\.cosmic-composer-stats\s*\{\s*display:\s*none\s*;\s*\}/);
});

test('quota sync shares cross-window cache, throttles forceRefresh, backs off on 429, and reuses unchanged usage trajectories', async () => {
  const makeNode = tag => {
    const attrs = new Map();
    return {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: { setProperty() {}, getPropertyValue: () => '' },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'class') this.className = String(v); },
      getAttribute: k => attrs.get(k) ?? null,
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = [...items]; },
      remove() {},
      addEventListener() {},
      get lastElementChild() { return this.children.at(-1); },
    };
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const store = new Map();
  let now = 1_700_000_000_000;
  const FakeDate = class extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  };
  const timers = [];
  const createWindow = () => {
    const document = { hidden: false, createElement: makeNode, createElementNS: (_, tag) => makeNode(tag) };
    return runInNewContext(source + '\n[makeCosmicDashboard, makeCosmicLanguage];', {
      document,
      Date: FakeDate,
      localStorage: {
        getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
      },
      setTimeout(fn, delay) { const id = timers.length + 1; timers.push({ id, fn, delay, cleared: false }); return id; },
      clearTimeout(id) { const item = timers.find(t => t.id === id); if (item) item.cleared = true; },
    });
  };

  const quotaCalls = [];
  let failWith = null;
  let trajectoryReads = 0;
  const convId = '11111111-1111-1111-1111-111111111111';
  let convTime = now - 1000;
  const client = {
    async retrieveUserQuotaSummary(req) {
      quotaCalls.push({ ...req });
      if (failWith) throw failWith;
      return {
        groups: [{
          displayName: 'Gemini',
          buckets: [
            { bucketId: 'gemini-5h', window: '5h', remainingFraction: 0.92, resetTime: now + 7200_000 },
            { bucketId: 'gemini', window: 'weekly', remainingFraction: 0.8, resetTime: now + 3600_000 },
          ],
        }],
      };
    },
    async getAllCascadeTrajectories() {
      return { results: [{ cascadeId: convId, workspaceName: 'app', lastModifiedTime: convTime, sub: false }] };
    },
    async getCascadeTrajectory() {
      trajectoryReads++;
      return { trajectory: { steps: [], generatorMetadata: [] } };
    },
  };
  const flush = () => new Promise(resolve => setTimeout(resolve, 10));

  // Window 1 loads quota automatically without forceRefresh and caches across windows.
  const [createDashboard1, createLanguage1] = createWindow();
  const d1 = createDashboard1(() => client, createLanguage1());
  let panel1;
  d1.update({ querySelector: () => ({ after(node) { panel1 = node; } }) });
  await flush();
  assert.deepEqual(quotaCalls, [{}]);
  const geminiCard = findAll(panel1, n => n.className === 'cosmic-quota-card' && n.dataset.pool === 'gemini')[0];
  const geminiWindows = findAll(geminiCard, n => n.className === 'cosmic-window-head').map(h => h.children[0].textContent);
  assert.deepEqual(geminiWindows, ['5 小时窗口', '周配额']);
  assert.equal(findAll(geminiCard, n => n.className === 'cosmic-meter').length, 2);

  // Window 2 opens right away: hydrates from shared cache with zero extra cloud RPCs.
  const [createDashboard2, createLanguage2] = createWindow();
  const d2 = createDashboard2(() => client, createLanguage2());
  let panel2;
  d2.update({ querySelector: () => ({ after(node) { panel2 = node; } }) });
  await flush();
  assert.equal(quotaCalls.length, 1);

  // Manual click uses forceRefresh once, blocks clicks within 15s, and downgrades 15s..60s clicks to cached {}.
  const clickRefresh = panel => findAll(panel, n => n.tagName === 'BUTTON' && !n.id)[0].onclick();
  clickRefresh(panel2);
  await flush();
  assert.deepEqual(quotaCalls.at(-1), { forceRefresh: true });
  now += 5_000;
  clickRefresh(panel1);
  await flush();
  assert.equal(quotaCalls.length, 2);
  now += 15_000;
  clickRefresh(panel1);
  await flush();
  assert.equal(quotaCalls.length, 3);
  assert.deepEqual(quotaCalls.at(-1), {});

  // 429 RESOURCE_EXHAUSTED triggers 10-minute cross-window backoff with zero auto-retry timers.
  now += 65_000;
  failWith = Error('429 RESOURCE_EXHAUSTED');
  clickRefresh(panel1);
  await flush();
  assert.equal(quotaCalls.length, 4);
  assert.equal(timers.filter(t => !t.cleared).length, 0);
  now += 120_000;
  clickRefresh(panel2);
  await flush();
  assert.equal(quotaCalls.length, 4);

  // Manual usage refresh re-checks conversation list but reuses cached unchanged trajectories.
  findAll(panel1, n => n.id === 'cosmic-tab-overview')[0].onclick();
  await flush();
  assert.equal(trajectoryReads, 1);
  now += 15_000;
  findAll(panel1, n => n.className === 'cosmic-refresh-btn')[0].onclick();
  await flush();
  assert.equal(trajectoryReads, 1);

  // Local-only retry still runs when host client is not ready yet (no RPC sent).
  const [createDashboard3, createLanguage3] = createWindow();
  store.clear();
  const d3 = createDashboard3(() => null, createLanguage3());
  d3.update({ querySelector: () => ({ after() {} }) });
  assert.equal(timers.filter(t => !t.cleared && t.delay === 2000).length, 1);
  d1.destroy();
  d2.destroy();
  d3.destroy();
});

test('host client discovery and dashboard work via getUserStatus and searchConversations without retrieveUserQuotaSummary', async () => {
  const makeNode = tag => {
    const attrs = new Map();
    return {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: { setProperty() {}, getPropertyValue: () => '' },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'class') this.className = String(v); },
      getAttribute: k => attrs.get(k) ?? null,
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = [...items]; },
      remove() {},
      addEventListener() {},
      get lastElementChild() { return this.children.at(-1); },
    };
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const store = new Map();
  const now = Date.now();
  const convId = '33333333-3333-3333-3333-333333333333';
  const client = {
    async getUserStatus() {
      return {
        userStatus: {
          cascadeModelConfigData: {
            clientModelConfigs: [
              {
                label: 'Gemini 4 Neon (High)',
                disabled: false,
                quotaInfo: {
                  remainingFraction: 0.84,
                  resetTime: { seconds: BigInt(Math.floor(now / 1000) + 7200), nanos: 0 },
                },
              },
              {
                label: 'Claude Opus 5.5 (High)',
                disabled: false,
                quotaInfo: {
                  remainingFraction: 0.5,
                  resetTime: { seconds: BigInt(Math.floor(now / 1000) + 18000), nanos: 0 },
                },
              },
            ],
          },
        },
      };
    },
    async searchConversations() {
      return { results: [{ cascadeId: convId, workspaceName: 'Antigravity', lastModifiedTime: now }] };
    },
    async getCascadeTrajectory() {
      return {
        trajectory: {
          steps: [{ step: { case: 'userInput' }, metadata: { createdAt: now } }],
          generatorMetadata: [{
            stepIndices: [0],
            metadata: {
              case: 'chatModel',
              value: {
                modelDisplayName: 'Gemini 4 Neon',
                usage: { inputTokens: 1000, outputTokens: 200, cacheReadTokens: 100 },
              },
            },
          }],
        },
      };
    },
  };
  const storeNode = {
    memoizedProps: {
      value: {
        store: {
          getState: () => ({
            modelQuotaApi: {
              queries: {
                all: {
                  fulfilledTimeStamp: now,
                  data: {
                    groups: [
                      {
                        displayName: 'Gemini Models',
                        buckets: [
                          { bucketId: 'gemini-weekly', window: 'weekly', disabled: false, remaining: { case: 'remainingFraction', value: 0.57 }, resetTime: { seconds: BigInt(Math.floor(now / 1000) + 300000), nanos: 0 } },
                          { bucketId: 'gemini-5h', window: '5h', disabled: false, remaining: { case: 'remainingFraction', value: 0.84 }, resetTime: { seconds: BigInt(Math.floor(now / 1000) + 7200), nanos: 0 } },
                        ],
                      },
                      {
                        displayName: 'Claude and GPT models',
                        buckets: [
                          { bucketId: '3p-weekly', window: 'weekly', disabled: false, remaining: { case: 'remainingFraction', value: 0.5 }, resetTime: { seconds: BigInt(Math.floor(now / 1000) + 400000), nanos: 0 } },
                          { bucketId: '3p-5h', window: '5h', disabled: false, remaining: { case: 'remainingFraction', value: 1 } },
                        ],
                      },
                    ],
                  },
                },
              },
            },
          }),
        },
      },
    },
  };
  const fiberRoot = {
    stateNode: {
      current: {
        child: {
          memoizedProps: { value: client },
          sibling: storeNode,
        },
      },
    },
  };
  const rootEl = { __reactContainer$test: fiberRoot };
  const [hostClient, createDashboard, createLanguage] = runInNewContext(
    source + '\n[cosmicHostClient, makeCosmicDashboard, makeCosmicLanguage];',
    {
      document: {
        hidden: false,
        getElementById: id => id === 'root' ? rootEl : null,
        createElement: makeNode,
        createElementNS: (_, tag) => makeNode(tag),
      },
      localStorage: {
        getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
      },
      setTimeout,
      clearTimeout,
    },
  );
  const discovered = hostClient();
  assert.equal(typeof discovered.getCascadeTrajectory, 'function');
  assert.equal(typeof discovered.getModelQuotaStore, 'function');

  const dashboard = createDashboard(hostClient, createLanguage());
  let panel;
  dashboard.update({ querySelector: () => ({ after(node) { panel = node; } }) });
  await new Promise(resolve => setTimeout(resolve, 25));

  const meters = findAll(panel, n => n.className === 'cosmic-meter');
  assert.equal(meters.length, 4);
  assert.ok(store.get('cosmic-origin:quota-state')?.includes('"gemini-weekly"'));
  assert.ok(store.get('cosmic-origin:quota-state')?.includes('"3p-weekly"'));

  findAll(panel, n => n.id === 'cosmic-tab-overview')[0].onclick();
  await new Promise(resolve => setTimeout(resolve, 25));
  const statCards = findAll(panel, n => n.className === 'cosmic-stat');
  assert.equal(statCards.length, 6);
  assert.equal(findAll(statCards[0], n => n.className === 'cosmic-stat-value')[0].textContent, '1');
  dashboard.destroy();
});

test('cosmicHostClient discovers core.cloudCodeService and upgrades stale 5h-only cache with weekly buckets', async () => {
  const makeNode = tag => {
    const attrs = new Map();
    return {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: { setProperty() {}, getPropertyValue: () => '' },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'class') this.className = String(v); },
      getAttribute: k => attrs.get(k) ?? null,
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = [...items]; },
      remove() {},
      addEventListener() {},
      get lastElementChild() { return this.children.at(-1); },
    };
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const now = Date.now();
  const store = new Map([
    ['cosmic-origin:quota-state', JSON.stringify({
      at: now - 10_000,
      backoffUntil: 0,
      rateLimitUntil: 0,
      failCount: 0,
      groups: [{ displayName: 'Gemini', buckets: [{ bucketId: 'gemini_5h', window: '5h', remainingFraction: 1 }] }],
    })],
  ]);
  const calls = [];
  const cloudCodeService = {
    async retrieveUserQuotaSummary(forceRefresh) {
      calls.push(forceRefresh);
      return {
        response: {
          groups: [
            {
              displayName: 'Gemini Models',
              buckets: [
                { bucketId: 'gemini-weekly', window: 'weekly', disabled: false, remaining: { case: 'remainingFraction', value: 0.55 }, resetTime: { seconds: BigInt(Math.floor(now / 1000) + 300000), nanos: 0 } },
                { bucketId: 'gemini-5h', window: '5h', disabled: false, remaining: { case: 'remainingFraction', value: 1 } },
              ],
            },
            {
              displayName: 'Claude and GPT models',
              buckets: [
                { bucketId: '3p-weekly', window: 'weekly', disabled: false, remaining: { case: 'remainingFraction', value: 0.5 }, resetTime: { seconds: BigInt(Math.floor(now / 1000) + 400000), nanos: 0 } },
                { bucketId: '3p-5h', window: '5h', disabled: false, remaining: { case: 'remainingFraction', value: 1 } },
              ],
            },
          ],
        },
      };
    },
  };
  const baseClient = {
    async getCascadeTrajectory() { return { trajectory: { steps: [], generatorMetadata: [] } }; },
    async searchConversations() { return { results: [] }; },
  };
  const fiberRoot = {
    stateNode: {
      current: {
        child: {
          memoizedProps: { value: baseClient },
          sibling: { memoizedProps: { value: { core: { cloudCodeService } } } },
        },
      },
    },
  };
  const rootEl = { __reactContainer$test: fiberRoot };
  const [hostClient, createDashboard, createLanguage] = runInNewContext(
    source + '\n[cosmicHostClient, makeCosmicDashboard, makeCosmicLanguage];',
    {
      document: {
        hidden: false,
        getElementById: id => id === 'root' ? rootEl : null,
        createElement: makeNode,
        createElementNS: (_, tag) => makeNode(tag),
      },
      localStorage: {
        getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
      },
      setTimeout,
      clearTimeout,
    },
  );
  const dashboard = createDashboard(hostClient, createLanguage());
  let panel;
  dashboard.update({ querySelector: () => ({ after(node) { panel = node; } }) });
  await new Promise(resolve => setTimeout(resolve, 25));

  assert.deepEqual(calls, [false]);
  assert.equal(findAll(panel, n => n.className === 'cosmic-meter').length, 4);

  // Manual click passes boolean true to cloudCodeService.retrieveUserQuotaSummary
  findAll(panel, n => n.tagName === 'BUTTON' && !n.id)[0].onclick();
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.deepEqual(calls, [false, true]);
  dashboard.destroy();
});

test('composer telemetry renders a context usage ring with level thresholds when context metadata is present', async () => {
  const makeNode = tag => {
    const attrs = new Map();
    return {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: {},
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'class') this.className = String(v); },
      getAttribute: k => attrs.get(k) ?? null,
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = [...items]; },
      remove() { this.isConnected = false; },
    };
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const document = new EventTarget();
  document.createElement = makeNode;
  document.createElementNS = (_, tag) => makeNode(tag);
  const timers = new Map();
  let seq = 0;
  const [create, createLanguage] = runInNewContext(source + '\n[makeCosmicComposerTelemetry, makeCosmicLanguage];', {
    document,
    AbortController,
    setTimeout(callback, delay) { timers.set(++seq, { callback, delay }); return seq; },
    clearTimeout(id) { timers.delete(id); },
  });
  let chip;
  const toolbar = {
    contains: el => Boolean(el.isConnected),
    querySelector: () => null,
    append(el) { chip = el; el.isConnected = true; },
  };
  const card = {
    isConnected: true,
    querySelector: sel => sel.includes('bottom-toolbar') ? toolbar : null,
  };
  let ctxRatio = 0.25;
  const telemetry = create(() => ({
    async getCascadeTrajectory() {
      return {
        trajectory: {
          generatorMetadata: [{
            metadata: {
              case: 'chatModel',
              value: {
                usage: { inputTokens: 100, cacheReadTokens: 20 },
                chatStartMetadata: { contextWindowMetadata: { estimatedTokensUsed: Math.round(ctxRatio * 1000), maxContextTokens: 1000 } },
              },
            },
          }],
        },
      };
    },
  }), createLanguage());

  const runNext = () => {
    const [id, task] = timers.entries().next().value;
    timers.delete(id);
    return task.callback();
  };

  telemetry.update({ getAttribute: () => 'c1' }, card, false);
  await runNext();
  const meter = findAll(chip, n => n.className === 'cosmic-context-meter')[0];
  assert.ok(meter);
  assert.equal(meter.getAttribute('data-level'), 'normal');
  const arc = findAll(meter, n => n.className === 'cosmic-context-arc')[0];
  const label = findAll(meter, n => n.className === 'cosmic-context-label')[0];
  assert.equal(label.textContent, '上下文 25%');
  assert.ok(parseFloat(arc.getAttribute('stroke-dashoffset')) > 25);

  ctxRatio = 0.7;
  telemetry.update({ getAttribute: () => 'c1' }, card, true);
  await runNext();
  assert.equal(meter.getAttribute('data-level'), 'warn');

  ctxRatio = 0.9;
  telemetry.update({ getAttribute: () => 'c1' }, card, false);
  await runNext();
  assert.equal(meter.getAttribute('data-level'), 'high');
  assert.ok(parseFloat(arc.getAttribute('stroke-dashoffset')) < 6);
  telemetry.destroy();
});

test('smooth caret glides smoothly, thickens while typing, and hides on static mode or blur', async () => {
  const caretSource = await readFile(new URL('../src/caret.js', import.meta.url), 'utf8');
  const attrs = new Map();
  const caretNode = {
    className: '',
    isConnected: false,
    style: {},
    offsetWidth: 2,
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute: k => attrs.get(k) ?? null,
    removeAttribute(k) { attrs.delete(k); },
    remove() { this.isConnected = false; },
  };
  const editorAttrs = new Map();
  const editor = {
    nodeType: 1,
    isConnected: true,
    closest: sel => sel.includes('contenteditable') ? editor : null,
    contains: () => true,
    getBoundingClientRect: () => ({ left: 100, top: 200, right: 500, bottom: 260, width: 400, height: 60 }),
    setAttribute(k, v) { editorAttrs.set(k, String(v)); },
    removeAttribute(k) { editorAttrs.delete(k); },
  };
  let caretRect = { left: 120, top: 210, height: 18 };
  const docAttrs = new Map([['data-cosmic-motion', 'balanced']]);
  const document = new EventTarget();
  document.hidden = false;
  document.activeElement = editor;
  document.documentElement = { getAttribute: k => docAttrs.get(k) ?? null };
  document.body = { append(el) { el.isConnected = true; } };
  document.createElement = () => caretNode;
  document.getSelection = () => ({
    rangeCount: 1,
    isCollapsed: true,
    focusNode: editor,
    getRangeAt: () => ({
      cloneRange: () => ({
        collapse() {},
        startContainer: editor,
        startOffset: 0,
        getClientRects: () => [caretRect],
      }),
    }),
  });
  let rafQueue = [];
  const timers = new Map();
  let tseq = 0;
  const makeCaret = runInNewContext(caretSource + '\nmakeCosmicCaret;', {
    document,
    AbortController,
    addEventListener() {},
    getComputedStyle: () => ({ fontSize: '14px', lineHeight: '20px', paddingLeft: '0px', paddingTop: '0px' }),
    requestAnimationFrame(fn) { rafQueue.push(fn); return rafQueue.length; },
    cancelAnimationFrame() { rafQueue = []; },
    setTimeout(fn) { timers.set(++tseq, fn); return tseq; },
    clearTimeout(id) { timers.delete(id); },
  });
  const instance = makeCaret();
  const flushRaf = () => { const q = rafQueue; rafQueue = []; q.forEach(fn => fn()); };

  // Focus mounts and positions caret cleanly.
  const focusEvent = new Event('focusin');
  Object.defineProperty(focusEvent, 'target', { value: editor });
  document.dispatchEvent(focusEvent);
  flushRaf();
  assert.equal(caretNode.getAttribute('data-visible'), 'true');
  assert.equal(caretNode.style.transform, 'translate3d(120.0px, 210.0px, 0)');
  assert.equal(editorAttrs.has('data-cosmic-caret-active'), true);

  // Typing thickens caret and glides to the new position.
  caretRect = { left: 132, top: 210, height: 18 };
  const inputEvent = new Event('input');
  Object.defineProperty(inputEvent, 'target', { value: editor });
  document.dispatchEvent(inputEvent);
  flushRaf();
  assert.equal(caretNode.getAttribute('data-typing'), 'true');
  assert.equal(caretNode.getAttribute('data-snap'), null);
  assert.equal(caretNode.style.transform, 'translate3d(132.0px, 210.0px, 0)');

  // IME composition updates keep caret visible, thickened, and smoothly tracking pre-edit letters.
  const compStart = new Event('compositionstart');
  Object.defineProperty(compStart, 'target', { value: editor });
  document.dispatchEvent(compStart);
  caretRect = { left: 148, top: 210, height: 18 };
  const compUpdate = new Event('compositionupdate');
  Object.defineProperty(compUpdate, 'target', { value: editor });
  document.dispatchEvent(compUpdate);
  flushRaf();
  assert.equal(caretNode.getAttribute('data-visible'), 'true');
  assert.equal(caretNode.getAttribute('data-typing'), 'true');
  assert.equal(caretNode.style.transform, 'translate3d(148.0px, 210.0px, 0)');
  const compEnd = new Event('compositionend');
  Object.defineProperty(compEnd, 'target', { value: editor });
  document.dispatchEvent(compEnd);
  flushRaf();

  // Static mode hides custom caret and restores native caret.
  docAttrs.set('data-cosmic-motion', 'static');
  instance.update();
  assert.equal(caretNode.getAttribute('data-visible'), null);
  assert.equal(editorAttrs.has('data-cosmic-caret-active'), false);

  instance.destroy();
  assert.equal(caretNode.isConnected, false);
});

test('composer telemetry renders icon-only split-half quota ring with hover popover showing 5h and weekly usage', async () => {
  const makeNode = tag => {
    const attrs = new Map();
    const listeners = new Map();
    const node = {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      style: {},
      isConnected: false,
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'class') this.className = String(v); },
      getAttribute: k => attrs.get(k) ?? null,
      removeAttribute(k) { attrs.delete(k); },
      addEventListener(type, fn) {
        const list = listeners.get(type) || [];
        list.push(fn);
        listeners.set(type, list);
      },
      dispatch(type) {
        for (const fn of listeners.get(type) || []) fn({});
      },
      append(...items) {
        for (const item of items) { item.isConnected = true; this.children.push(item); }
      },
      replaceChildren(...items) {
        this.children = [...items];
        for (const item of items) item.isConnected = true;
      },
      remove() { this.isConnected = false; },
    };
    return node;
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const now = Date.now();
  const initialGroups = [
    {
      displayName: 'Gemini Models',
      buckets: [
        { bucketId: 'gemini-5h', window: '5h', remainingFraction: 0.84, resetTime: now + 3600_000 },
        { bucketId: 'gemini-weekly', window: 'weekly', remainingFraction: 0.57, resetTime: now + 86400_000 },
      ],
    },
    {
      displayName: 'Claude and GPT models',
      buckets: [
        { bucketId: '3p-5h', window: '5h', remainingFraction: 0.25, resetTime: now + 3600_000 },
        { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 0.0, resetTime: now + 86400_000 },
      ],
    },
  ];
  const store = new Map([
    ['cosmic-origin:quota-state', JSON.stringify({ at: now, groups: initialGroups })],
  ]);
  const document = new EventTarget();
  document.body = makeNode('body');
  document.createElement = makeNode;
  document.createElementNS = (_, tag) => makeNode(tag);
  const timers = new Map();
  let seq = 0;
  let quotaRpcCalls = 0;
  const [create, createLanguage] = runInNewContext(source + '\n[makeCosmicComposerTelemetry, makeCosmicLanguage];', {
    document,
    AbortController,
    localStorage: {
      getItem: k => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, String(v)),
    },
    setTimeout(callback, delay) { timers.set(++seq, { callback, delay }); return seq; },
    clearTimeout(id) { timers.delete(id); },
  });
  let chip;
  const modelTrigger = { dataset: { modelLabel: 'Gemini 4 Neon (High)' } };
  const toolbar = {
    contains: el => Boolean(el.isConnected),
    querySelector: () => null,
    append(el) { chip = el; el.isConnected = true; },
  };
  const card = {
    isConnected: true,
    querySelector(sel) {
      if (sel.includes('bottom-toolbar')) return toolbar;
      if (sel.includes('model-selector-trigger')) return modelTrigger;
      return null;
    },
  };
  const telemetry = create(() => ({
    async retrieveUserQuotaSummary() { quotaRpcCalls++; return {}; },
    async getCascadeTrajectory() {
      return {
        trajectory: {
          generatorMetadata: [{
            metadata: {
              case: 'chatModel',
              value: {
                usage: { inputTokens: 100, cacheReadTokens: 20 },
                chatStartMetadata: { contextWindowMetadata: { estimatedTokensUsed: 430, maxContextTokens: 1000 } },
              },
            },
          }],
        },
      };
    },
  }), createLanguage());

  const runNext = () => {
    const [id, task] = timers.entries().next().value;
    timers.delete(id);
    return task.callback();
  };

  telemetry.update({ getAttribute: () => 'c-quota' }, card, false);
  await runNext();

  // Order: quotaMeter (leftmost) -> sep -> meta -> sep -> contextMeter
  assert.equal(chip.children[0].className, 'cosmic-quota-meter');
  assert.equal(chip.children[1].className, 'cosmic-composer-sep');
  assert.equal(chip.children[2].className, 'cosmic-composer-meta');
  assert.equal(chip.children[4].className, 'cosmic-context-meter');

  // Icon-only: no inline numeric label inside quotaMeter
  const qMeter = chip.children[0];
  assert.equal(qMeter.children.length, 1);
  assert.equal(qMeter.children[0].className, 'cosmic-quota-ring');
  assert.equal(findAll(qMeter, n => n.className === 'cosmic-quota-label').length, 0);
  assert.equal(qMeter.getAttribute('title'), null);

  const topArc = findAll(qMeter, n => n.className.includes('cosmic-quota-arc-5h'))[0];
  const bottomArc = findAll(qMeter, n => n.className.includes('cosmic-quota-arc-weekly'))[0];
  assert.equal(qMeter.getAttribute('data-level'), 'normal');
  assert.equal(topArc.getAttribute('data-level'), 'normal');
  assert.equal(bottomArc.getAttribute('data-level'), 'normal');
  assert.ok(parseFloat(topArc.getAttribute('stroke-dashoffset')) < parseFloat(bottomArc.getAttribute('stroke-dashoffset')));

  // Hover opens themed popover showing 5h & weekly quotas
  qMeter.dispatch('pointerenter');
  const popover = document.body.children.find(n => n.className === 'cosmic-quota-popover');
  assert.ok(popover, 'hover should mount popover on document.body');
  assert.equal(popover.dataset.open, 'true');
  const row5h = findAll(popover, n => n.getAttribute('data-window') === '5h')[0];
  const rowW = findAll(popover, n => n.getAttribute('data-window') === 'weekly')[0];
  assert.equal(row5h.getAttribute('data-level'), 'normal');
  assert.equal(rowW.getAttribute('data-level'), 'normal');
  assert.ok(row5h.children[2].textContent.includes('84%'));
  assert.ok(rowW.children[2].textContent.includes('57%'));
  qMeter.dispatch('pointerleave');
  assert.equal(popover.dataset.open, undefined);

  // Switch active model to Claude -> updates arcs and popover (5h=25% warn, weekly=0% critical + empty) without RPC
  modelTrigger.dataset.modelLabel = 'Claude Opus 5.5';
  telemetry.update({ getAttribute: () => 'c-quota' }, card, false);
  assert.equal(qMeter.getAttribute('data-level'), 'critical');
  assert.equal(topArc.getAttribute('data-level'), 'warn');
  assert.equal(bottomArc.getAttribute('data-level'), 'critical');
  assert.equal(bottomArc.getAttribute('data-empty'), 'true');
  assert.equal(row5h.getAttribute('data-level'), 'warn');
  assert.equal(rowW.getAttribute('data-level'), 'critical');
  assert.ok(row5h.children[2].textContent.includes('25%'));
  assert.ok(rowW.children[2].textContent.includes('0%'));
  assert.equal(quotaRpcCalls, 0, 'composer quota ring must never trigger cloud RPCs');

  // Verify theme CSS defines distinct 5h/weekly colors and warn/critical colors in dark and cosmic-dawn themes
  const css = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(css, /\.cosmic-quota-arc-5h\s*\{[^}]*stroke:\s*#67d4ef;/);
  assert.match(css, /\.cosmic-quota-arc-weekly\s*\{[^}]*stroke:\s*#b295ff;/);
  assert.match(css, /\.cosmic-quota-arc\[data-level="warn"\]\s*\{[^}]*stroke:\s*#f0b963;/);
  assert.match(css, /\.cosmic-quota-arc\[data-level="critical"\]\s*\{[^}]*stroke:\s*#f2747a;/);
  assert.match(css, /html\[data-theme="cosmic-dawn"\] \.cosmic-quota-arc-5h\s*\{[^}]*stroke:\s*#7ea8e8;/);
  assert.match(css, /html\[data-theme="cosmic-dawn"\] \.cosmic-quota-arc-weekly\s*\{[^}]*stroke:\s*#ba96df;/);
  assert.match(css, /html\[data-theme="cosmic-dawn"\] \.cosmic-quota-arc\[data-level="warn"\]\s*\{[^}]*stroke:\s*#e2a568;/);
  assert.match(css, /html\[data-theme="cosmic-dawn"\] \.cosmic-quota-arc\[data-level="critical"\]\s*\{[^}]*stroke:\s*#de6f8a;/);

  telemetry.destroy();
  assert.equal(popover.isConnected, false);
});
