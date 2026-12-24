import fs from 'node:fs/promises';
import { homedir, userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Script } from 'node:vm';

const run = promisify(execFile);
const source = path.dirname(fileURLToPath(import.meta.url));
const home = homedir();
const support = path.join(home, 'Library/Application Support/Cosmo Dual');
const legacySupport = path.join(home, 'Library/Application Support/Cosmic Origin');
const target = path.join(support, 'runtime');
const legacySupportTarget = path.join(legacySupport, 'runtime');
const legacyTarget = path.join(home, '.gemini/config/plugins/cosmic-origin');
const splashMarker = path.join(support, 'cold-start');
const configFile = path.join(support, 'config.json');
const prefAllowlist = {
  'cosmic-origin:motion': new Set(['static', 'balanced', 'immersive']),
  'cosmic-origin:splash': new Set(['on', 'off']),
  'cosmic-origin:splash-sound': new Set(['on', 'off']),
  'cosmic-origin:enabled': new Set(['on', 'off']),
  'cosmic-origin:host-light': new Set(['light', 'dark']),
  'cosmic-origin:language': new Set(['auto', 'zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']),
};

function sanitizePrefs(input) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  for (const [key, allowed] of Object.entries(prefAllowlist)) {
    const val = input[key];
    if (typeof val === 'string' && allowed.has(val)) out[key] = val;
  }
  return out;
}

async function readConfig() {
  try {
    const value = JSON.parse(await fs.readFile(configFile, 'utf8'));
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

let configQueue = Promise.resolve();
function savePrefsPatch(patch) {
  const task = async () => {
    await fs.mkdir(support, { recursive: true, mode: 0o700 });
    const current = await readConfig();
    const next = {
      ...current,
      prefs: { ...sanitizePrefs(current.prefs), ...patch },
      updatedAt: new Date().toISOString(),
    };
    const temporary = configFile + '.new-' + process.pid + '-' + Date.now();
    await fs.writeFile(temporary, JSON.stringify(next, null, 2) + '\n', { mode: 0o600 });
    await fs.rename(temporary, configFile);
  };
  configQueue = configQueue.then(task, task);
  return configQueue;
}
const label = 'io.cosmo-dual.antigravity';
const legacyLabel = 'io.cosmic-origin.antigravity';
const launchDir = path.join(home, 'Library/LaunchAgents');
const plist = path.join(launchDir, label + '.plist');
const legacyPlist = path.join(launchDir, legacyLabel + '.plist');
const ownedNames = new Set(['cosmo-dual', 'cosmic-origin']);
const ownedLauncherIds = ['<string>io.cosmo-dual.launcher</string>', '<string>io.cosmic-origin.launcher</string>'];
const uid = userInfo().uid;
const service = 'gui/' + uid;
const devPortFile = path.join(home, 'Library/Application Support/Antigravity/DevToolsActivePort');
const launcher = path.join(home, 'Applications/Cosmo Dual.app');
const legacyLaunchers = [
  path.join(home, 'Applications/Cosmic Origin.app'),
  path.join(home, 'Applications/Antigravity Cosmic.app'),
];
const appPaths = ['/Applications/Antigravity.app', path.join(home, 'Applications/Antigravity.app')];
const coldStartSeconds = 5;
const manifest = JSON.parse(await fs.readFile(path.join(source, 'plugin.json'), 'utf8'));
const read = name => fs.readFile(path.join(source, 'src', name), 'utf8');
const exists = p => fs.access(p).then(() => true, () => false);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function bundle() {
  const names = ['theme.css', 'space.glsl', 'language.js', 'dashboard.js', 'localization.js', 'effort.js',
    'caret.js', 'sidebar-loader.js', 'code-rain.js', 'splash-sound.js', 'splash.js', 'scene.js', 'renderer.js'];
  const [icon, css, glsl, ...scripts] = await Promise.all([
    fs.readFile(path.join(source, 'src', 'settings-icon.png')), ...names.map(read),
  ]);
  const result = '(() => {\n if (window.top !== window) return;\n'
    + 'const version=' + JSON.stringify(manifest.version) + ';\n'
    + 'const themeCSS=' + JSON.stringify(css) + ';\n'
    + 'const settingsIcon=' + JSON.stringify('data:image/png;base64,' + icon.toString('base64')) + ';\n'
    + 'const spaceShader=' + JSON.stringify(glsl) + ';\n'
    + scripts.join('\n') + '\n})();';
  new Script(result, { filename: 'cosmo-dual-bundle.js' });
  return result;
}

async function pages() {
  try {
    const [rawPort] = (await fs.readFile(devPortFile, 'utf8')).split('\n');
    const port = Number(rawPort);
    if (!Number.isInteger(port) || port <= 0 || port > 65535) return [];
    const url = 'http://127.0.0.1:' + port;
    const response = await fetch(url + '/json/list', { signal: AbortSignal.timeout(1800) });
    if (!response.ok) return [];
    const list = await response.json();
    return list.flatMap(page => {
      if (page.type !== 'page' || !page.webSocketDebuggerUrl || !page.url) return [];
      try {
        const hub = new URL(page.url);
        const socket = new URL(page.webSocketDebuggerUrl);
        return ['https:', 'http:'].includes(hub.protocol) && /Antigravity/i.test(page.title || '') && hub.hostname === '127.0.0.1' && hub.port && /^\/(?:c\/[a-f0-9-]{36})?$/i.test(hub.pathname)
          && socket.protocol === 'ws:' && socket.hostname === '127.0.0.1' && socket.port === rawPort
          && socket.pathname === '/devtools/page/' + page.id
          ? [{ id: page.id, origin: hub.origin, socket: socket.href }] : [];
      } catch { return []; }
    });
  } catch { return []; }
}

async function connect(socket, onEvent = null) {
  const ws = new WebSocket(socket);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ws.close(); reject(Error('connect timeout')); }, 2800);
    ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener('error', () => { clearTimeout(timer); reject(Error('connect error')); }, { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  ws.addEventListener('message', event => {
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (!message.id && message.method) {
      try { onEvent?.(message); } catch {}
      return;
    }
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    if (message.error) request.reject(Error(message.error.message));
    else request.resolve(message.result);
  });
  ws.addEventListener('close', () => {
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(Error('Antigravity window disconnected'));
    }
    pending.clear();
  });
  return {
    open: () => ws.readyState === WebSocket.OPEN,
    close: () => ws.close(),
    send(method, params = {}) {
      if (ws.readyState !== WebSocket.OPEN) return Promise.reject(Error('window disconnected'));
      const id = ++sequence;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { pending.delete(id); reject(Error('timeout for ' + method)); }, 4000);
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
  };
}

async function detach(session) {
  if (!session.open()) return;
  if (session.scriptId) {
    await session.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: session.scriptId }).catch(() => {});
  }
  await session.send('Runtime.removeBinding', { name: '__cosmicSavePrefs' }).catch(() => {});
  await session.send('Runtime.evaluate', { expression: 'delete globalThis.__cosmicSavePrefs; globalThis.__cosmicOrigin?.destroy()' }).catch(() => {});
  session.close();
}

async function watch() {
  const payload = await bundle();
  let savedPrefs = sanitizePrefs((await readConfig()).prefs);
  const windows = new Map();
  let running = true;
  let attemptedPid;
  let retryAfter = 0;
  const handleEvent = message => {
    if (message.method !== 'Runtime.bindingCalled' || message.params?.name !== '__cosmicSavePrefs') return;
    let parsed;
    try { parsed = JSON.parse(String(message.params.payload || '')); } catch { return; }
    const patch = sanitizePrefs(parsed);
    if (!Object.keys(patch).length) return;
    savedPrefs = { ...savedPrefs, ...patch };
    savePrefsPatch(savedPrefs).catch(() => {});
  };
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => { running = false; });
  console.log('Cosmo Dual ' + manifest.version + ' 等待 Antigravity。');
  while (running) {
    const found = await pages();
    for (const [id, session] of windows) {
      if (!session.open()) windows.delete(id);
    }
    if (found.length) retryAfter = 0;
    else if (running && !windows.size && Date.now() >= retryAfter) {
      try {
        const host = await antigravityProcess();
        if (running && host?.bare && host.age <= coldStartSeconds && host.pid !== attemptedPid) {
          attemptedPid = host.pid;
          retryAfter = Date.now() + 30000;
          await requestQuit(host, coldStartSeconds);
          await waitForExit(host, () => running);
          if (running && !await antigravityProcess()) {
            await openWithBridge(host.app);
            console.log('已从 Antigravity 原图标启动并启用本机桥接。');
          }
        }
      } catch (error) {
        console.error('自动启用本机桥接失败：' + error.message);
      }
    }
    for (const page of found) {
      if (!running || windows.has(page.id)) continue;
      let session;
      try {
        session = await connect(page.socket, handleEvent);
        await session.send('Runtime.enable').catch(() => {});
        await session.send('Runtime.addBinding', { name: '__cosmicSavePrefs' }).catch(() => {});
        const prefsHeader = 'const cosmicSavedPrefs = ' + JSON.stringify(savedPrefs) + ';\n';
        const expression = 'if (location.origin === ' + JSON.stringify(page.origin) + ') { ' + prefsHeader + payload + ' }';
        const add = await session.send('Page.addScriptToEvaluateOnNewDocument', { source: expression });
        session.scriptId = add.identifier;
        const marked = await fs.stat(splashMarker).catch(() => null);
        const coldStart = marked && Date.now() - marked.mtimeMs < 45000;
        const initial = coldStart ? '{ const cosmicColdStart = true; ' + expression + ' }' : expression;
        const result = await session.send('Runtime.evaluate', { expression: initial, returnByValue: true });
        if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || 'renderer error');
        if (marked) await fs.rm(splashMarker, { force: true }).catch(() => {});
        windows.set(page.id, session);
        console.log('Cosmo Dual 已挂载到 Antigravity 窗口。');
      } catch (error) {
        if (session) await detach(session);
        console.error('挂载等待重试。' + error.message);
      }
    }
    if (running) await pause(1750);
  }
  await Promise.all(Array.from(windows.values(), detach));
}

const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function launchAgent() {
  const args = [process.execPath, path.join(target, 'cosmo-dual.mjs'), 'watch'];
  const strings = args.map(arg => '<string>' + escape(arg) + '</string>').join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array>${strings}</array>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><true/>
<key>StandardOutPath</key><string>${escape(path.join(support, 'watch.log'))}</string>
<key>StandardErrorPath</key><string>${escape(path.join(support, 'watch.error.log'))}</string>
</dict></plist>\n`;
}

async function bootOutAgent(agentLabel, agentPlist) {
  if (!await exists(agentPlist)) return;
  const active = await run('/bin/launchctl', ['print', service + '/' + agentLabel]).then(() => true, () => false);
  if (!active) return;
  // SIGTERM lets the renderer restore its DOM before launchd reaps the watcher.
  await run('/bin/launchctl', ['bootout', service, agentPlist]);
}

async function bootOut() {
  await bootOutAgent(label, plist);
  await bootOutAgent(legacyLabel, legacyPlist);
}

async function isOwnedInstall(dir) {
  try {
    if ((await fs.lstat(dir)).isSymbolicLink()) return false;
    const old = JSON.parse(await fs.readFile(path.join(dir, 'plugin.json'), 'utf8'));
    return ownedNames.has(old.name);
  } catch {
    return false;
  }
}

async function removeOwnedLauncher(appPath) {
  const infoPath = path.join(appPath, 'Contents/Info.plist');
  if (!(await exists(infoPath))) return;
  const info = await fs.readFile(infoPath, 'utf8');
  if (ownedLauncherIds.some(id => info.includes(id))) {
    await fs.rm(appPath, { recursive: true });
  }
}

async function install() {
  if (process.platform !== 'darwin') throw Error('当前安装器面向 macOS。');
  if (!(await Promise.all(appPaths.map(exists))).some(Boolean)) throw Error('没有找到 Antigravity.app。');
  await bundle();
  await Promise.all([launchDir, support].map(p => fs.mkdir(p, { recursive: true, mode: 0o700 })));
  let backup;
  let legacySupportBackup;
  let legacyBackup;
  let movedLegacySupport = false;
  let movedLegacy = false;
  const timestamp = new Date().toISOString().replaceAll(':', '-');
  const staging = await fs.mkdtemp(path.join(support, '.cosmo-dual-stage-'));
  const plistBefore = await fs.readFile(plist).catch(error => { if (error.code !== 'ENOENT') throw error; return null; });
  let installed = false;
  try {
    for (const name of ['cosmo-dual.mjs', 'cosmo-dual.command', 'plugin.json', 'cosmo-dual.icns', 'src']) {
      await fs.cp(path.join(source, name), path.join(staging, name), { recursive: true });
    }
    const hasLegacySupport = await isOwnedInstall(legacySupportTarget);
    const hasLegacy = await isOwnedInstall(legacyTarget);
    const configCandidates = [
      path.join(target, 'config.json'),
      hasLegacySupport ? path.join(legacySupportTarget, 'config.json') : null,
      hasLegacy ? path.join(legacyTarget, 'config.json') : null,
    ].filter(Boolean);
    let configBefore = null;
    for (const candidate of configCandidates) {
      if (await exists(candidate)) { configBefore = candidate; break; }
    }
    if (configBefore) await fs.copyFile(configBefore, path.join(staging, 'config.json'));
    if (await exists(target)) {
      if ((await fs.lstat(target)).isSymbolicLink()) throw Error('独立插件的目标目录是符号链接。');
      const old = JSON.parse(await fs.readFile(path.join(target, 'plugin.json'), 'utf8'));
      if (!ownedNames.has(old.name)) throw Error('目标位置已由另一个项目使用。');
      backup = path.join(support, 'backup-' + timestamp);
    }
    if (hasLegacySupport) legacySupportBackup = path.join(support, 'backup-' + timestamp + '-cosmic-origin');
    if (hasLegacy) legacyBackup = path.join(support, 'backup-' + timestamp + '-legacy');
    await bootOut();
    await fs.rm(legacyPlist, { force: true }).catch(() => {});
    if (backup) await fs.rename(target, backup);
    if (legacySupportBackup) {
      await fs.rename(legacySupportTarget, legacySupportBackup);
      movedLegacySupport = true;
    }
    if (legacyBackup) {
      await fs.rename(legacyTarget, legacyBackup);
      movedLegacy = true;
    }
    await fs.rename(staging, target);
    installed = true;
    const newPlist = plist + '.new-' + process.pid;
    await fs.writeFile(newPlist, launchAgent(), { mode: 0o600, flag: 'wx' });
    await fs.rename(newPlist, plist);
    await run('/bin/launchctl', ['bootstrap', service, plist]);
  } catch (error) {
    try {
      if (installed) await fs.rename(target, path.join(support, 'failed-' + timestamp));
      if (backup && await exists(backup)) await fs.rename(backup, target);
      if (movedLegacySupport && legacySupportBackup && await exists(legacySupportBackup)) {
        await fs.rename(legacySupportBackup, legacySupportTarget);
      }
      if (movedLegacy && legacyBackup && await exists(legacyBackup)) await fs.rename(legacyBackup, legacyTarget);
      if (plistBefore) {
        await fs.writeFile(plist, plistBefore);
        await run('/bin/launchctl', ['bootstrap', service, plist]).catch(() => {});
      } else await fs.rm(plist, { force: true });
    } finally {
      await fs.rm(staging, { recursive: true, force: true });
    }
    throw error;
  }
  const migrated = backup || legacySupportBackup || legacyBackup;
  console.log('已安装独立扩展到 ' + target + '。' + (migrated ? '旧版备份于 ' + migrated : ''));
  await installLauncher();
  if (!(await pages()).length) console.log('使用 cosmo-dual.command open 可通过本机桥接打开 Antigravity。');
}

async function installLauncher() {
  const contents = path.join(launcher, 'Contents');
  const launcherInfo = path.join(contents, 'Info.plist');
  if (await exists(launcher)) {
    const info = await fs.readFile(launcherInfo, 'utf8');
    if (!ownedLauncherIds.some(id => info.includes(id))) {
      throw Error('启动器路径已由其他应用使用。');
    }
  }
  await fs.mkdir(path.join(contents, 'MacOS'), { recursive: true });
  await fs.mkdir(path.join(contents, 'Resources'), { recursive: true });
  const shellQuote = value => "'" + value.replaceAll("'", "'\\''") + "'";
  await fs.writeFile(path.join(contents, 'MacOS/cosmo-dual-launcher'),
    '#!/bin/sh\nif message=$(' + shellQuote(path.join(target, 'cosmo-dual.command')) + ` open 2>&1); then
  exit 0
fi
/usr/bin/osascript - "$message" <<'APPLESCRIPT'
on run argv
  display alert "Cosmo Dual" message (item 1 of argv) as warning
end run
APPLESCRIPT
`, { mode: 0o755 });
  await fs.copyFile(path.join(target, 'cosmo-dual.icns'), path.join(contents, 'Resources/icon.icns'));
  await fs.writeFile(launcherInfo, `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>io.cosmo-dual.launcher</string>
<key>CFBundleName</key><string>Cosmo Dual</string>
<key>CFBundleDisplayName</key><string>Cosmo Dual</string>
<key>CFBundleExecutable</key><string>cosmo-dual-launcher</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>icon.icns</string>
<key>CFBundleVersion</key><string>4</string>
<key>LSUIElement</key><true/>
</dict></plist>\n`);
  const modified = new Date();
  await fs.utimes(launcher, modified, modified);
  for (const legacy of legacyLaunchers) await removeOwnedLauncher(legacy);
  console.log('固定启动器：' + launcher);
}

async function uninstall() {
  const hasLegacySupport = await isOwnedInstall(legacySupportTarget);
  const hasLegacy = await isOwnedInstall(legacyTarget);
  if (!(await exists(target)) && !hasLegacySupport && !hasLegacy && !(await exists(plist)) && !(await exists(legacyPlist))) {
    console.log('Cosmo Dual 未安装。');
    return;
  }
  await bootOut();
  for (const page of await pages()) {
    const session = await connect(page.socket).catch(() => null);
    if (session) await detach(session);
  }
  await fs.rm(plist, { force: true });
  await fs.rm(legacyPlist, { force: true });
  await removeOwnedLauncher(launcher);
  for (const legacy of legacyLaunchers) await removeOwnedLauncher(legacy);
  const stamp = new Date().toISOString().replaceAll(':', '-');
  if (await exists(target)) {
    const old = JSON.parse(await fs.readFile(path.join(target, 'plugin.json'), 'utf8'));
    if (!ownedNames.has(old.name) || (await fs.lstat(target)).isSymbolicLink()) {
      throw Error('Cosmo Dual 目录身份不匹配。');
    }
    await fs.mkdir(support, { recursive: true, mode: 0o700 });
    await fs.rename(target, path.join(support, 'removed-' + stamp));
  }
  if (hasLegacySupport) {
    await fs.mkdir(support, { recursive: true, mode: 0o700 });
    await fs.rename(legacySupportTarget, path.join(support, 'removed-' + stamp + '-cosmic-origin'));
  }
  if (hasLegacy) {
    await fs.mkdir(support, { recursive: true, mode: 0o700 });
    await fs.rename(legacyTarget, path.join(support, 'removed-' + stamp + '-legacy'));
  }
  console.log('Cosmo Dual 已卸载并恢复原界面。');
}

export function findAntigravityProcess(output, apps, owner) {
  for (const line of output.split('\n')) {
    const match = line.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.+)$/);
    if (!match || Number(match[1]) !== owner) continue;
    const [, , pid, elapsed, command] = match;
    const app = apps.find(candidate => {
      const executable = candidate + '/Contents/MacOS/Antigravity';
      return command === executable || command.startsWith(executable + ' ');
    });
    if (!app) continue;
    const args = command.slice((app + '/Contents/MacOS/Antigravity').length).trim();
    return {
      app,
      pid: Number(pid),
      age: /^00:\d{2}$/.test(elapsed) ? Number(elapsed.slice(3)) : Infinity,
      bare: !args || /^-psn_\d+_\d+$/.test(args),
    };
  }
  return null;
}

async function antigravityProcess(app) {
  const { stdout } = await run('/bin/ps', ['-axww', '-o', 'uid=,pid=,etime=,command=']);
  return findAntigravityProcess(stdout, app ? [app] : appPaths, uid);
}

async function requestQuit(host, maxAge = 0) {
  const script = `
    ObjC.import('AppKit');
    function run([pid, path, maxAge]) {
      const app = $.NSRunningApplication.runningApplicationWithProcessIdentifier(Number(pid));
      if (!app || app.isNil() || app.terminated) return;
      if (ObjC.unwrap(app.bundleIdentifier) !== 'com.google.antigravity'
          || ObjC.unwrap(app.bundleURL.path) !== path)
        throw Error('Antigravity 进程身份发生变化。');
      if (Number(maxAge) && Date.now() / 1000 - app.launchDate.timeIntervalSince1970 > Number(maxAge))
        throw Error('Antigravity 已过冷启动阶段。');
      if (!app.terminate) throw Error('Antigravity 未接受正常退出请求。');
    }`;
  await run('/usr/bin/osascript', ['-l', 'JavaScript', '-e', script, String(host.pid), host.app, String(maxAge)],
    { timeout: 4000 });
}

async function waitForExit(host, running = () => true) {
  const deadline = Date.now() + 12000;
  while (running() && (await antigravityProcess(host.app))?.pid === host.pid) {
    if (Date.now() >= deadline) throw Error('Antigravity 尚未退出。请处理保存或退出确认后重试。');
    await pause(200);
  }
}

async function openApp(restart = false) {
  const app = (await Promise.all(appPaths.map(async p => await exists(p) ? p : null))).find(Boolean);
  if (!app) throw Error('没有找到 Antigravity.app。');
  const host = restart && await antigravityProcess(app);
  if (host) {
    await requestQuit(host);
    await waitForExit(host);
  }
  // The bridge can close before Electron finishes a normal quit.
  for (let attempt = 0; ; attempt++) {
    if ((await pages()).length) {
      await run('/usr/bin/open', ['-a', app]);
      return;
    }
    if (!await antigravityProcess(app)) break;
    if (attempt === 8) {
      throw Error('Antigravity 当前还未启用本机桥接。保存任务后可用 cosmo-dual.command restart 恢复挂载。');
    }
    await pause(175);
  }
  await openWithBridge(app);
}

async function openWithBridge(app) {
  await fs.writeFile(splashMarker, '', { mode: 0o600 }).catch(() => {});
  try {
    await run('/usr/bin/open', ['-a', app, '--args', '--remote-debugging-port=0']);
  } catch (error) {
    await fs.rm(splashMarker, { force: true }).catch(() => {});
    throw error;
  }
}

async function status() {
  const result = { installed: await exists(target), watcher: false, windows: [] };
  result.watcher = await run('/bin/launchctl', ['print', service + '/' + label])
    .then(output => /state = running/.test(output.stdout), () => false);
  const app = (await Promise.all(appPaths.map(async p => await exists(p) ? p : null))).find(Boolean);
  result.appRunning = Boolean(app && await antigravityProcess(app));
  result.launcher = await exists(launcher) ? launcher : null;
  for (const page of await pages()) {
    const session = await connect(page.socket).catch(() => null);
    if (!session) continue;
    try {
      const answer = await session.send('Runtime.evaluate', {
        expression: `(() => ({ version: globalThis.__cosmicOrigin?.version || null,
          page: document.documentElement.getAttribute('data-cosmic-page'),
          renderer: document.querySelector('#cosmic-origin-scene')?.getAttribute('data-renderer'),
          mode: document.documentElement.getAttribute('data-cosmic-motion'),
          quotaWindows: document.querySelectorAll('.cosmic-quota-card .cosmic-meter').length }))()`,
        returnByValue: true,
      });
      result.windows.push(answer.result.value);
    } finally { session.close(); }
  }
  result.bridgeReady = result.windows.length > 0;
  if (result.appRunning && !result.bridgeReady) {
    result.message = 'Antigravity 的本机桥接尚未就绪。如果主题没有出现，可保存任务后运行 cosmo-dual.command restart。';
  }
  console.log(JSON.stringify(result, null, 2));
}

const command = process.argv[2];
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    if (command === 'watch') await watch();
    else if (command === 'install') await install();
    else if (command === 'uninstall') await uninstall();
    else if (command === 'open') await openApp();
    else if (command === 'restart') await openApp(true);
    else if (command === 'status') await status();
    else if (command === 'check') { await bundle(); console.log('插件脚本语法校验通过。'); }
    else console.log('用法：cosmo-dual.command install | open | restart | status | uninstall');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
