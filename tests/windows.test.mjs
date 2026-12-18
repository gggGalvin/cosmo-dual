import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { bundle as macBundle } from '../cosmo-dual.mjs';
import {
  appendDebugPortArg,
  bundle as winBundle,
  classifyWindowsMainProcess,
  extractProcessPorts,
  isLoopback,
  matchPageTarget,
  parseDevToolsActivePort,
  parseTasklistPids,
  restoreDebugPortArg,
  sanitizePrefs,
  stripDebugPortArg,
} from '../windows/cosmo-dual-windows.mjs';

test('Windows bundle matches all macOS renderer sources and compiles cleanly', async () => {
  const [macCode, winCode, winManifest] = await Promise.all([
    macBundle(),
    winBundle(),
    readFile(new URL('../windows/plugin.json', import.meta.url), 'utf8').then(JSON.parse),
  ]);
  assert.ok(winCode.includes('const version=' + JSON.stringify(winManifest.version)));
  assert.ok(winCode.includes('mountCosmicSplash'));
  assert.ok(winCode.includes('createCosmicCodeRain'));
  assert.ok(winCode.includes('makeCosmicEffortSlider'));
  assert.ok(winCode.includes('makeCosmicDashboard'));
  assert.ok(winCode.includes('makeCosmicLocalization'));
  assert.ok(winCode.includes('cosmic-dawn'));
  assert.ok(Math.abs(Buffer.byteLength(winCode) - Buffer.byteLength(macCode)) < 128);
});

test('Windows extractProcessPorts parses both equals and space-separated debugging port flags', () => {
  const stdout = [
    '"C:\\Users\\Alice\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe" --remote-debugging-port=9222',
    '"C:\\Program Files\\Antigravity\\Antigravity.exe" --remote-debugging-port 9333 --foo=bar',
    '"C:\\Program Files\\Antigravity\\Antigravity.exe" --remote-debugging-port=0',
    '"C:\\Program Files\\Antigravity\\Antigravity.exe" --remote-debugging-port=70000',
  ].join('\r\n');
  assert.deepEqual(extractProcessPorts(stdout), [9222, 9333]);
});

test('Windows matchPageTarget enforces loopback, http/https protocol, path, title, and socket boundary', () => {
  const validHome = {
    id: 'PAGE123',
    type: 'page',
    title: 'Antigravity',
    url: 'http://127.0.0.1:41234/',
    webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/page/PAGE123',
  };
  assert.deepEqual(matchPageTarget(validHome, 9222), {
    id: 'PAGE123',
    port: 9222,
    origin: 'http://127.0.0.1:41234',
    socket: 'ws://127.0.0.1:9222/devtools/page/PAGE123',
  });

  const validChat = {
    ...validHome,
    url: 'https://localhost:41234/c/12345678-1234-1234-1234-123456789abc',
  };
  assert.ok(matchPageTarget(validChat, 9222));

  assert.equal(isLoopback('127.0.0.1'), true);
  assert.equal(isLoopback('localhost'), true);
  assert.equal(isLoopback('[::1]'), true);
  assert.equal(isLoopback('example.com'), false);

  // Reject non-loopback, wrong protocol, wrong port, or unrelated page paths
  assert.equal(matchPageTarget({ ...validHome, url: 'http://192.168.1.5:41234/' }, 9222), null);
  assert.equal(matchPageTarget({ ...validHome, url: 'file:///C:/Users/Alice/index.html' }, 9222), null);
  assert.equal(matchPageTarget({ ...validHome, url: 'http://127.0.0.1:41234/settings' }, 9222), null);
  assert.equal(matchPageTarget({ ...validHome, title: 'Chrome DevTools' }, 9222), null);
  assert.equal(matchPageTarget(validHome, 9999), null);

  // Accept Chromium's pre-<title> loopback placeholder title and /home route during initial cold-start load
  assert.ok(matchPageTarget({ ...validHome, title: '127.0.0.1:41234/' }, 9222));
  assert.ok(matchPageTarget({ ...validHome, title: 'http://127.0.0.1:41234/' }, 9222));
  assert.ok(matchPageTarget({ ...validHome, url: 'http://127.0.0.1:41234/home' }, 9222));

  // Parse DevToolsActivePort (both port and browser-level CDP WebSocket path)
  assert.deepEqual(
    parseDevToolsActivePort('55555\r\n/devtools/browser/9724f7ec-dcbc-47ba-b992-09a9fa668db2\r\n'),
    { port: 55555, browserSocket: 'ws://127.0.0.1:55555/devtools/browser/9724f7ec-dcbc-47ba-b992-09a9fa668db2' },
  );
  assert.deepEqual(parseDevToolsActivePort('55555\n'), { port: 55555, browserSocket: null });
  assert.equal(parseDevToolsActivePort('0\n/devtools/browser/abc'), null);
});

test('Windows CSS includes fallback composer glow, option contrast, scrollbar, and monospace fonts', async () => {
  const [css, glsl, codeRain, scene] = await Promise.all([
    readFile(new URL('../src/theme.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/space.glsl', import.meta.url), 'utf8'),
    readFile(new URL('../src/code-rain.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/scene.js', import.meta.url), 'utf8'),
  ]);
  assert.match(css, /@supports not \(background-clip: border-area\)/);
  assert.match(css, /mask-composite:\s*exclude/);
  assert.match(css, /\.cosmic-filters select option,\s*\.cosmic-motion-setting select option/);
  assert.match(css, /scrollbar-width:\s*thin/);
  assert.match(css, /"Cascadia Mono",Consolas,monospace/);
  assert.match(codeRain, /"Cascadia Mono", Consolas, monospace/);
  assert.match(scene, /"Cascadia Mono", Consolas, monospace/);
  assert.ok(!glsl.includes('pow(1.0-n.z,'), 'GLSL should clamp 1.0 - n.z before pow() for D3D11 safety');
  assert.ok(!glsl.includes('atan(q.y,q.x) +'), 'GLSL should guard atan(0, 0) for D3D11 safety');
});

test('dashboard extracts Windows workspace names from backslash, trailing-slash, and percent-encoded URIs', async () => {
  const [langSrc, dashSrc] = await Promise.all([
    readFile(new URL('../src/language.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/dashboard.js', import.meta.url), 'utf8'),
  ]);
  const makeNode = tag => {
    const attrs = new Map();
    const node = {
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
    return node;
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const child of root.children || []) findAll(child, pred, out);
    return out;
  };
  const document = { createElement: makeNode, createElementNS: (_, tag) => makeNode(tag) };
  const [createDashboard, createLanguage] = runInNewContext(
    langSrc + '\n' + dashSrc + '\n[makeCosmicDashboard, makeCosmicLanguage];',
    { document, setTimeout, clearTimeout },
  );
  const now = Date.now();
  const id1 = '11111111-1111-1111-1111-111111111111';
  const id2 = '22222222-2222-2222-2222-222222222222';
  const id3 = '33333333-3333-3333-3333-333333333333';
  const client = {
    async getAllCascadeTrajectories() {
      return {
        trajectorySummaries: {
          [id1]: {
            lastModifiedTime: now,
            workspaces: [{ workspaceFolderAbsoluteUri: 'file:///C:/Users/Alice/My%20App/' }],
          },
          [id2]: {
            lastModifiedTime: now,
            workspaces: [{ workspaceFolderAbsoluteUri: 'C:\\Users\\Alice\\WinProject\\' }],
          },
          [id3]: {
            lastModifiedTime: now,
            workspaces: [{ workspaceFolderAbsoluteUri: 'file:///Users/Alice/%25E5%25B0%258F%25E7%25BA%25A2%25E4%25B9%25A6%25E7%25B1%25BB%25E7%259B%25AE' }],
          },
        },
      };
    },
    async getCascadeTrajectory() {
      return { trajectory: { steps: [], generatorMetadata: [] } };
    },
  };
  const dashboard = createDashboard(() => client, createLanguage());
  let mounted;
  dashboard.update({ querySelector: () => ({ after(node) { mounted = node; } }) });
  findAll(mounted, n => n.id === 'cosmic-tab-overview')[0].onclick();
  await new Promise(resolve => setTimeout(resolve, 25));
  const select = findAll(mounted, n => n.tagName === 'SELECT')[0];
  const values = select.children.map(option => option.value);
  assert.deepEqual(values, ['', 'My App', 'WinProject', '小红书类目']);
  dashboard.destroy();
});

test('macOS and Windows installers stay outside Antigravity plugins dir and use Cosmo Dual launcher names', async () => {
  const [macSrc, winSrc] = await Promise.all([
    readFile(new URL('../cosmo-dual.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../windows/cosmo-dual-windows.mjs', import.meta.url), 'utf8'),
  ]);
  assert.match(macSrc, /const support = path\.join\(home, 'Library\/Application Support\/Cosmo Dual'\);/);
  assert.match(macSrc, /const target = path\.join\(support, 'runtime'\);/);
  assert.match(macSrc, /const launcher = path\.join\(home, 'Applications\/Cosmo Dual\.app'\);/);
  assert.match(winSrc, /const support = path\.join\(localAppData, 'Cosmo Dual'\);/);
  assert.match(winSrc, /const target = path\.join\(support, 'runtime'\);/);
  assert.match(winSrc, /const startMenuShortcut = path\.join\(programsDir, 'Cosmo Dual\.lnk'\);/);
});

test('Windows process classifier ignores sidecar/renderer children and detects bare original-shortcut launches', () => {
  const exe = 'C:\\Users\\Leo\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe';
  const now = 1_700_000_010_000;

  // Bare GUI main launch (clicked original shortcut)
  assert.deepEqual(
    classifyWindowsMainProcess({ pid: 1001, exe, cmd: `"${exe}"`, createdMs: now - 2500 }, exe, now),
    { pid: 1001, app: exe, bare: true, hasBridge: false, ageSec: 2.5 },
  );

  // Bridged GUI main launch (from Cosmo Dual shortcut or auto-relaunch)
  assert.deepEqual(
    classifyWindowsMainProcess({ pid: 57420, exe, cmd: `${exe} --remote-debugging-port=55555`, createdMs: now - 3000 }, exe, now),
    { pid: 57420, app: exe, bare: false, hasBridge: true, ageSec: 3 },
  );

  // Sidecar Node process must be ignored so closeApp / running / auto-bridge never confuse it with GUI
  assert.equal(
    classifyWindowsMainProcess({
      pid: 41372,
      exe,
      cmd: `"${exe}"  --import=file:///C:/Users/Leo/.gemini/antigravity/lib/node_modules/sidecar_sdk/register_loader.js main.mjs`,
      createdMs: now - 1000,
    }, exe, now),
    null,
  );

  // Chromium child process (--type=renderer) must be ignored
  assert.equal(
    classifyWindowsMainProcess({ pid: 2002, exe, cmd: `"${exe}" --type=renderer --remote-debugging-port=55555`, createdMs: now - 1000 }, exe, now),
    null,
  );

  // tasklist CSV parsing
  const csv = [
    '"Antigravity.exe","57420","Console","1","123,456 K"',
    '"Antigravity.exe","41372","Console","1","65,000 K"',
    'INFO: No tasks are running which match the specified criteria.',
  ].join('\r\n');
  assert.deepEqual(parseTasklistPids(csv), [57420, 41372]);

  // Preference sanitization allows only known safe keys and values
  assert.deepEqual(
    sanitizePrefs({
      'cosmic-origin:motion': 'immersive',
      'cosmic-origin:splash': 'off',
      'cosmic-origin:language': 'zh-CN',
      'cosmic-origin:unknown': 'evil',
      'cosmic-origin:enabled': 'invalid',
    }),
    {
      'cosmic-origin:motion': 'immersive',
      'cosmic-origin:splash': 'off',
      'cosmic-origin:language': 'zh-CN',
    },
  );
});

test('Windows shortcut argument patching appends --remote-debugging-port=0 idempotently and restores cleanly', () => {
  assert.deepEqual(appendDebugPortArg(''), { changed: true, args: '--remote-debugging-port=0' });
  assert.deepEqual(appendDebugPortArg('--foo=1'), { changed: true, args: '--foo=1 --remote-debugging-port=0' });
  assert.deepEqual(appendDebugPortArg('--remote-debugging-port=0'), { changed: false, args: '--remote-debugging-port=0' });
  assert.deepEqual(appendDebugPortArg('--foo=1 --remote-debugging-port=9222'), { changed: false, args: '--foo=1 --remote-debugging-port=9222' });

  // Exact restore to empty or original args
  assert.equal(restoreDebugPortArg('--remote-debugging-port=0', ''), '');
  assert.equal(restoreDebugPortArg('--foo=1 --remote-debugging-port=0', '--foo=1'), '--foo=1');
  // Preserve extra args user may have added after installation while removing our flag
  assert.equal(restoreDebugPortArg('--foo=1 --remote-debugging-port=0 --bar=2', '--foo=1'), '--foo=1 --bar=2');
  assert.equal(stripDebugPortArg('  --remote-debugging-port=0  --lang=zh-CN  '), '--lang=zh-CN');
});

test('Windows CSS styles rounded code-block surfaces without outer pre box and clears titlebar window-control backgrounds', async () => {
  const css = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(css, /pre:has\(\.md-code-surface\)\s*\{[^}]*background:\s*transparent !important;[^}]*border:\s*0 !important;/);
  assert.match(css, /:is\(\.md-code-surface,\s*pre:not\(:has\(\.md-code-surface\)\):has\(> code\)\)/);
  assert.doesNotMatch(
    css,
    /\[data-theme="cosmic-dawn"\]\[data-cosmic-page="chat"\] :is\(\[data-testid="planner-response-text"\],\s*\[data-testid="agent-response"\]\) pre\s*\{/,
    'Cosmic Dawn must not apply a rectangular border/background to outer <pre> wrapping .md-code-surface',
  );
  assert.match(css, /\[data-testid="window-controls-reserve"\]/);
  assert.match(css, /\[data-testid="legacy-window-controls-reserve"\]/);
  assert.match(css, /\[data-testid="right-cluster-fade"\]/);
  assert.match(css, /\[data-testid="custom-window-controls"\]/);
  assert.match(css, /\[data-testid="window-control-minimize"\]/);
  assert.match(css, /\[data-testid="window-control-maximize"\]/);
  assert.match(css, /\[data-testid="window-control-close"\]/);
});

test('Windows scene syncs native titleBarOverlay transparency across themes and restores on destroy', async () => {
  const [langSrc, sceneSrc] = await Promise.all([
    readFile(new URL('../src/language.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/scene.js', import.meta.url), 'utf8'),
  ]);
  const makeEl = tag => {
    const attrs = new Map();
    const classes = new Set();
    return {
      tagName: tag.toUpperCase(),
      children: [],
      dataset: {},
      style: { setProperty() {}, removeProperty() {}, getPropertyValue: () => '' },
      classList: {
        add: (...names) => names.forEach(n => classes.add(n)),
        remove: (...names) => names.forEach(n => classes.delete(n)),
        contains: n => classes.has(n),
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute: k => attrs.get(k) ?? null,
      hasAttribute: k => attrs.has(k),
      removeAttribute: k => attrs.delete(k),
      toggleAttribute(k, force) { force ? attrs.set(k, '') : attrs.delete(k); },
      append(...items) { this.children.push(...items); },
      prepend(...items) { this.children.unshift(...items); },
      remove() {},
      replaceWith() {},
      matches: () => false,
      closest: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      getClientRects: () => [{ width: 800, height: 600 }],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600 }),
      getContext: kind => (kind === '2d'
        ? {
            clearRect() {}, fillRect() {}, drawImage() {}, setTransform() {},
            save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, ellipse() {}, moveTo() {}, lineTo() {},
            createLinearGradient: () => ({ addColorStop() {} }),
            createRadialGradient: () => ({ addColorStop() {} }),
          }
        : null),
    };
  };
  const runCase = ({ userAgent, customWindowControls }) => {
    const calls = [];
    const observers = [];
    const html = makeEl('html');
    const body = makeEl('body');
    body.setAttribute('data-agy-theme', 'onyx');
    body.classList.add('dark');
    const home = makeEl('div');
    const doc = {
      documentElement: html,
      body,
      hidden: false,
      hasFocus: () => true,
      createElement: makeEl,
      createElementNS: (_, tag) => makeEl(tag),
      addEventListener() {},
      querySelector: () => null,
      querySelectorAll: sel => (sel === '.agy-home' ? [home] : []),
    };
    const [mount, createLanguage] = runInNewContext(
      langSrc + '\n' + sceneSrc + '\n[mountCosmicOrigin, makeCosmicLanguage];',
      {
        document: doc,
        navigator: { userAgent },
        electronNative: {
          customWindowControls,
          setTitleBarOverlay(opts) {
            calls.push({ color: opts.color, symbolColor: opts.symbolColor });
            return Promise.resolve();
          },
        },
        matchMedia: () => ({ matches: false, addEventListener() {} }),
        getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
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
        setTimeout: () => 0,
        clearTimeout() {},
        performance: { now: () => 0 },
        innerWidth: 1200,
        innerHeight: 800,
        devicePixelRatio: 1,
        settingsIcon: '',
        COSMIC_MODEL_PANEL: '.panel',
        COSMIC_MODEL_TRIGGER: '.trigger',
        COSMIC_EFFORT_HEADER: '.header',
        createCosmicCodeRain: () => ({ clear() {}, leave() {}, move() {}, draw() {}, resize() {}, setTheme() {} }),
      },
    );
    const destroy = mount('', () => {}, false, createLanguage(), () => {}, true, () => {});
    const themeObserver = observers.find(o => o.targets.includes(body));
    return { calls, body, themeObserver, destroy };
  };

  // Windows native titleBarOverlay: dark -> transparent + light symbol; light -> transparent + dark symbol; destroy -> opaque host restore
  const winNative = runCase({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    customWindowControls: false,
  });
  assert.deepEqual(winNative.calls.at(-1), { color: 'rgba(0, 0, 0, 0)', symbolColor: '#eceff4' });
  winNative.body.classList.remove('dark');
  winNative.themeObserver.cb();
  assert.deepEqual(winNative.calls.at(-1), { color: 'rgba(0, 0, 0, 0)', symbolColor: '#363e5c' });
  winNative.destroy();
  assert.deepEqual(winNative.calls.at(-1), { color: '#ffffff', symbolColor: '#000000' });

  // Windows custom page-drawn window controls: must not call setTitleBarOverlay
  const winCustom = runCase({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    customWindowControls: true,
  });
  winCustom.destroy();
  assert.equal(winCustom.calls.length, 0);

  // macOS: must not call setTitleBarOverlay
  const mac = runCase({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
    customWindowControls: false,
  });
  mac.destroy();
  assert.equal(mac.calls.length, 0);
});
