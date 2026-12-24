import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Script } from 'node:vm';

const run = promisify(execFile);
const source = path.dirname(fileURLToPath(import.meta.url));
const home = os.homedir();
const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
const support = path.join(localAppData, 'Cosmo Dual');
const legacySupport = path.join(localAppData, 'Cosmic Origin');
const target = path.join(support, 'runtime');
const legacySupportTarget = path.join(legacySupport, 'runtime');
const legacyTarget = path.join(home, '.gemini', 'config', 'plugins', 'cosmic-origin');
const ownedNames = new Set(['cosmo-dual', 'cosmic-origin']);
const splashMarker = path.join(support, 'cold-start');
const configFile = path.join(support, 'config.json');
const watcherPidFile = path.join(support, 'watcher.pid');
const watchLog = path.join(support, 'watch.log');
const watchErrorLog = path.join(support, 'watch.error.log');
const openLog = path.join(support, 'open.log');
const openErrorLog = path.join(support, 'open.error.log');
const watchScript = path.join(support, 'watch-hidden.vbs');
const openScript = path.join(support, 'open-hidden.vbs');
const programsDir = path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs');
const startupDir = path.join(programsDir, 'Startup');
const startupEntry = path.join(startupDir, 'Cosmo Dual.vbs');
const startupFallbackEntry = path.join(startupDir, 'Cosmo Dual.lnk');
const legacyStartupEntries = [
  path.join(startupDir, 'Cosmic Origin.vbs'),
  path.join(startupDir, 'Cosmic Origin.lnk'),
];
const startMenuShortcut = path.join(programsDir, 'Cosmo Dual.lnk');
const legacyStartMenuShortcuts = [
  path.join(programsDir, 'Cosmic Origin.lnk'),
  path.join(programsDir, 'Antigravity Cosmic.lnk'),
];
const manifest = JSON.parse(await fs.readFile(path.join(source, 'plugin.json'), 'utf8'));
const sourceAssets = await fs.access(path.join(source, 'src')).then(
  () => path.join(source, 'src'), () => path.join(source, '..', 'src'),
);
const read = name => fs.readFile(path.join(sourceAssets, name), 'utf8');
const exists = file => fs.access(file).then(() => true, () => false);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const marker = 'COSMO_DUAL_WINDOWS_LAUNCHER';

export async function bundle() {
  const names = ['theme.css', 'space.glsl', 'language.js', 'dashboard.js', 'localization.js', 'effort.js',
    'caret.js', 'sidebar-loader.js', 'code-rain.js', 'splash-sound.js', 'splash.js', 'scene.js', 'renderer.js'];
  const [icon, css, glsl, ...scripts] = await Promise.all([
    fs.readFile(path.join(sourceAssets, 'settings-icon.png')), ...names.map(read),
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

function ensureWindows() {
  if (process.platform !== 'win32') {
    throw Error('This installer is for Windows 10 or Windows 11.');
  }
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22 || typeof WebSocket !== 'function') {
    throw Error('Node.js 22 or newer is required. Run install.cmd to install a compatible version.');
  }
}

async function moveDir(from, to) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await fs.rename(from, to);
      return;
    } catch (error) {
      if (error.code === 'EXDEV') {
        await fs.cp(from, to, { recursive: true });
        await fs.rm(from, { recursive: true, force: true });
        return;
      }
      if ((error.code === 'EPERM' || error.code === 'EBUSY') && attempt < 2) {
        await pause(250 * (attempt + 1));
        continue;
      }
      throw error;
    }
  }
}

const prefAllowlist = {
  'cosmic-origin:motion': new Set(['static', 'balanced', 'immersive']),
  'cosmic-origin:splash': new Set(['on', 'off']),
  'cosmic-origin:splash-sound': new Set(['on', 'off']),
  'cosmic-origin:enabled': new Set(['on', 'off']),
  'cosmic-origin:host-light': new Set(['light', 'dark']),
  'cosmic-origin:language': new Set(['auto', 'zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']),
};

export function sanitizePrefs(input) {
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

async function writeConfig(config) {
  await fs.mkdir(support, { recursive: true });
  const temporary = configFile + '.new-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  await fs.writeFile(temporary, JSON.stringify({ ...config, updatedAt: new Date().toISOString() }, null, 2) + '\n');
  await fs.rename(temporary, configFile);
}

let configQueue = Promise.resolve();
function updateConfig(mutator) {
  const task = async () => {
    const current = await readConfig();
    const next = await mutator(current);
    if (next) await writeConfig(next);
  };
  configQueue = configQueue.then(task, task);
  return configQueue;
}

async function desktopDir() {
  const saved = (await readConfig()).desktopShortcut;
  if (saved) return path.dirname(saved);
  const result = await powershell(`
    [Environment]::GetFolderPath('Desktop')
  `).catch(() => null);
  return result?.stdout?.trim().split(/\r?\n/).find(Boolean)
    || path.join(process.env.USERPROFILE || home, 'Desktop');
}

async function desktopShortcutPaths() {
  const desktop = await desktopDir();
  return {
    current: path.join(desktop, 'Cosmo Dual.lnk'),
    legacy: [
      path.join(desktop, 'Cosmic Origin.lnk'),
      path.join(desktop, 'Antigravity Cosmic.lnk'),
    ],
  };
}

export function appendDebugPortArg(args = '') {
  const trimmed = String(args || '').trim();
  if (/(?:^|\s)--remote-debugging-port(?:=|\s+)\d+(?=\s|$)/i.test(trimmed)) {
    return { changed: false, args: trimmed };
  }
  return {
    changed: true,
    args: trimmed ? trimmed + ' --remote-debugging-port=0' : '--remote-debugging-port=0',
  };
}

export function stripDebugPortArg(args = '') {
  return String(args || '')
    .replace(/(?:^|\s)--remote-debugging-port=0(?=\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function restoreDebugPortArg(currentArgs = '', originalArgs = '') {
  const current = String(currentArgs || '').trim();
  const original = String(originalArgs || '').trim();
  if (current === appendDebugPortArg(original).args) return original;
  return stripDebugPortArg(current);
}

async function patchAntigravityShortcuts(app, existingRecords = []) {
  const desktop = await desktopDir();
  const existingMap = new Map(
    (Array.isArray(existingRecords) ? existingRecords : [])
      .filter(entry => entry && typeof entry.path === 'string')
      .map(entry => [entry.path.toLowerCase(), String(entry.originalArgs ?? '')]),
  );
  const ownedShortcutNames = ['Cosmo Dual.lnk', 'Cosmic Origin.lnk', 'Antigravity Cosmic.lnk'];
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $targetExe = ${psQuote(path.resolve(app))}
    $owned = @(${ownedShortcutNames.map(psQuote).join(', ')})
    $searchRoots = @(
      @{ Path = ${psQuote(desktop)}; Recurse = $false },
      @{ Path = [Environment]::GetFolderPath('CommonDesktopDirectory'); Recurse = $false },
      @{ Path = ${psQuote(programsDir)}; Recurse = $true },
      @{ Path = [Environment]::GetFolderPath('CommonPrograms'); Recurse = $true },
      @{ Path = (Join-Path ${psQuote(appData)} 'Microsoft\\Windows\\Start Menu'); Recurse = $false },
      @{ Path = (Join-Path ${psQuote(appData)} 'Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar'); Recurse = $false },
      @{ Path = (Join-Path ${psQuote(appData)} 'Microsoft\\Internet Explorer\\Quick Launch'); Recurse = $false }
    )
    $shell = New-Object -ComObject WScript.Shell
    $seen = @{}
    $results = @()
    foreach ($root in $searchRoots) {
      if (-not $root.Path -or -not (Test-Path $root.Path)) { continue }
      $files = if ($root.Recurse) {
        Get-ChildItem -Path $root.Path -Filter '*.lnk' -File -Recurse -ErrorAction SilentlyContinue
      } else {
        Get-ChildItem -Path $root.Path -Filter '*.lnk' -File -ErrorAction SilentlyContinue
      }
      foreach ($file in $files) {
        $key = $file.FullName.ToLowerInvariant()
        if ($seen.ContainsKey($key)) { continue }
        $seen[$key] = $true
        if ($owned -contains $file.Name) { continue }
        try {
          $sc = $shell.CreateShortcut($file.FullName)
          $tp = [string]$sc.TargetPath
          if (-not $tp) { continue }
          $resolved = try { [System.IO.Path]::GetFullPath($tp) } catch { $tp }
          if ($resolved -ieq $targetExe -or ([System.IO.Path]::GetFileName($resolved) -ieq 'Antigravity.exe' -and (Test-Path $resolved))) {
            $origArgs = [string]$sc.Arguments
            $trimmed = $origArgs.Trim()
            if ($trimmed -match '(?:^|\\s)--remote-debugging-port(?:=|\\s+)\\d+(?=\\s|$)') {
              $results += [PSCustomObject]@{ path = $file.FullName; originalArgs = $trimmed; status = 'already' }
            } else {
              $nextArgs = if ($trimmed) { "$trimmed --remote-debugging-port=0" } else { '--remote-debugging-port=0' }
              $sc.Arguments = $nextArgs
              $sc.Save()
              $results += [PSCustomObject]@{ path = $file.FullName; originalArgs = $trimmed; status = 'patched' }
            }
          }
        } catch {
          # Skip read-only or protected shortcuts without failing installation.
        }
      }
    }
    $results | ConvertTo-Json -Compress
  `;
  const res = await powershell(script).catch(() => null);
  const raw = res?.stdout?.trim();
  const records = new Map(existingMap);
  const patchedNow = [];
  if (raw && raw !== 'null') {
    try {
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (!item?.path) continue;
        const key = String(item.path).toLowerCase();
        if (item.status === 'patched') {
          if (!records.has(key)) records.set(key, String(item.originalArgs ?? ''));
          patchedNow.push(item.path);
        } else if (item.status === 'already' && records.has(key)) {
          patchedNow.push(item.path);
        }
      }
    } catch {
      // Ignore malformed shortcut scan output.
    }
  }
  const merged = [];
  const emitted = new Set();
  for (const entry of Array.isArray(existingRecords) ? existingRecords : []) {
    if (!entry?.path) continue;
    const key = entry.path.toLowerCase();
    if (emitted.has(key)) continue;
    emitted.add(key);
    merged.push({ path: entry.path, originalArgs: records.get(key) ?? '' });
  }
  for (const filePath of patchedNow) {
    const key = filePath.toLowerCase();
    if (emitted.has(key)) continue;
    emitted.add(key);
    merged.push({ path: filePath, originalArgs: records.get(key) ?? '' });
  }
  return merged;
}

async function restoreAntigravityShortcuts(records = []) {
  const entries = (Array.isArray(records) ? records : []).filter(entry => entry && typeof entry.path === 'string');
  if (!entries.length) return 0;
  let restored = 0;
  for (const entry of entries) {
    const script = `
      $ErrorActionPreference = 'SilentlyContinue'
      $lnk = ${psQuote(entry.path)}
      if (-not (Test-Path $lnk)) { exit 0 }
      $shell = New-Object -ComObject WScript.Shell
      $sc = $shell.CreateShortcut($lnk)
      if (-not ($sc.TargetPath -match 'Antigravity\\.exe$')) { exit 0 }
      $current = [string]$sc.Arguments
      $expected = ${psQuote(appendDebugPortArg(entry.originalArgs || '').args)}
      $restored = if ($current.Trim() -eq $expected) {
        ${psQuote(String(entry.originalArgs || '').trim())}
      } else {
        (($current -replace '(?i)(?:^|\\s)--remote-debugging-port=0(?=\\s|$)', ' ') -replace '\\s+', ' ').Trim()
      }
      if ($current.Trim() -ne $restored) {
        $sc.Arguments = $restored
        $sc.Save()
        Write-Output 'restored'
      }
    `;
    const res = await powershell(script).catch(() => null);
    if (res?.stdout?.trim() === 'restored') restored++;
  }
  return restored;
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

const psQuote = value => "'" + String(value).replaceAll("'", "''") + "'";
const vbsQuote = value => String(value).replaceAll('"', '""');

async function powershell(command) {
  return run('powershell.exe', [
    '-NoLogo',
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-Command',
    command,
  ], { windowsHide: true, maxBuffer: 1024 * 1024 });
}

async function squirrelAntigravityCandidates() {
  const root = path.join(localAppData, 'Antigravity');
  try {
    const entries = await fs.readdir(root, { withFileTypes: true });
    return entries
      .filter(entry => entry.isDirectory() && /^app-/i.test(entry.name))
      .sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }))
      .map(entry => path.join(root, entry.name, 'Antigravity.exe'));
  } catch {
    return [];
  }
}

async function findApp() {
  const savedApp = (await readConfig()).appPath;
  const candidates = [
    process.env.ANTIGRAVITY_EXE,
    savedApp,
    path.join(localAppData, 'Programs', 'Antigravity', 'Antigravity.exe'),
    path.join(localAppData, 'Programs', 'Google', 'Antigravity', 'Antigravity.exe'),
    path.join(localAppData, 'Antigravity', 'Antigravity.exe'),
    path.join(localAppData, 'Google', 'Antigravity', 'Antigravity.exe'),
    ...(await squirrelAntigravityCandidates()),
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Antigravity', 'Antigravity.exe'),
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Antigravity', 'Antigravity.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Antigravity', 'Antigravity.exe'),
  ].filter(Boolean);
  for (const candidate of [...new Set(candidates)]) {
    if (await exists(candidate)) return path.resolve(candidate);
  }

  const discovery = `
    $ErrorActionPreference = 'SilentlyContinue'
    $running = Get-CimInstance Win32_Process |
      Where-Object { $_.ExecutablePath -and $_.ExecutablePath -match 'Antigravity.*\\.exe$' -and $_.CommandLine -notmatch '--type=' } |
      Select-Object -First 1 -ExpandProperty ExecutablePath
    if ($running) { Write-Output $running; exit 0 }
    $keys = @(
      'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\Antigravity.exe',
      'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\Antigravity.exe'
    )
    foreach ($key in $keys) {
      if (Test-Path $key) {
        $value = (Get-ItemProperty $key).'(default)'
        if ($value -and (Test-Path ($value.Trim('"')))) { Write-Output $value.Trim('"'); exit 0 }
      }
    }
    $roots = @(
      'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
    )
    foreach ($root in $roots) {
      Get-ItemProperty $root | Where-Object { $_.DisplayName -match 'Antigravity' } | ForEach-Object {
        $installLoc = [string]$_.InstallLocation
        if ($installLoc) {
          $exe = Join-Path ($installLoc.Trim().Trim('"')) 'Antigravity.exe'
          if (Test-Path $exe) { Write-Output $exe; exit 0 }
        }
        $icon = [string]$_.DisplayIcon
        $icon = $icon.Trim().Trim('"') -replace ',\\d+$', ''
        if ($icon -and $icon -match '\\.exe$' -and (Test-Path $icon)) { Write-Output $icon; exit 0 }
        $folder = Split-Path -Parent $icon
        if ($folder) {
          $file = Join-Path $folder 'Antigravity.exe'
          if (Test-Path $file) { Write-Output $file; exit 0 }
        }
      }
    }
  `;
  const result = await powershell(discovery).catch(() => null);
  const discovered = result?.stdout?.trim().split(/\r?\n/).find(Boolean);
  if (discovered && await exists(discovered)) return path.resolve(discovered);
  throw Error(
    'Antigravity.exe was not found. Install or start Antigravity once, then run install.cmd again. '
    + 'You can also set ANTIGRAVITY_EXE to the full executable path.',
  );
}

const guiMainFilter = "$_.CommandLine -notmatch '--type=' -and $_.CommandLine -notmatch '--import=' -and $_.CommandLine -notmatch 'sidecar_sdk' -and $_.CommandLine -notmatch '\\bmain\\.mjs\\b'";

export function parseTasklistPids(stdout) {
  const pids = [];
  for (const line of String(stdout || '').split(/\r?\n/)) {
    const match = line.trim().match(/^"[^"]*antigravity[^"]*\.exe","(\d+)"/i);
    if (match) pids.push(Number(match[1]));
  }
  return pids;
}

export function classifyWindowsMainProcess(item, expectedExe = null, nowMs = Date.now()) {
  const pid = Number(item?.pid ?? item?.ProcessId);
  const exe = String(item?.exe ?? item?.ExecutablePath ?? '').trim();
  const cmd = String(item?.cmd ?? item?.CommandLine ?? '').trim();
  if (!Number.isInteger(pid) || pid <= 0 || !exe || !cmd) return null;
  if (expectedExe && exe.toLowerCase() !== String(expectedExe).trim().toLowerCase()) return null;
  if (/--type=/i.test(cmd) || /--import=|sidecar_sdk|\bmain\.mjs\b/i.test(cmd)) return null;
  let rest = '';
  if (cmd.startsWith('"')) {
    const end = cmd.indexOf('"', 1);
    rest = end >= 0 ? cmd.slice(end + 1).trim() : '';
  } else if (cmd.toLowerCase().startsWith(exe.toLowerCase())) {
    rest = cmd.slice(exe.length).trim();
  } else {
    const space = cmd.search(/\s/);
    rest = space >= 0 ? cmd.slice(space + 1).trim() : '';
  }
  const hasBridge = /--remote-debugging-port(?:=|\s+)\d+/i.test(rest);
  const bare = !rest;
  const createdMs = Number(item?.createdMs ?? item?.CreatedMs);
  const ageSec = Number.isFinite(createdMs) && createdMs > 0 ? Math.max(0, (nowMs - createdMs) / 1000) : Infinity;
  return { pid, app: exe, bare, hasBridge, ageSec };
}

async function listAntigravityPids() {
  try {
    const result = await run('tasklist.exe', ['/FI', 'IMAGENAME eq Antigravity.exe', '/FO', 'CSV', '/NH'], {
      windowsHide: true,
      maxBuffer: 512 * 1024,
    });
    return parseTasklistPids(result.stdout);
  } catch {
    return [];
  }
}

async function inspectWindowsMainProcesses(expectedExe = null) {
  const command = `
    $ErrorActionPreference = 'SilentlyContinue'
    $list = @(Get-CimInstance Win32_Process -Filter "Name = 'Antigravity.exe'" |
      Where-Object { $_.ExecutablePath -and ${guiMainFilter} } |
      ForEach-Object {
        $ms = 0
        if ($_.CreationDate) {
          try { $ms = [DateTimeOffset]::new($_.CreationDate).ToUnixTimeMilliseconds() } catch {}
        }
        [PSCustomObject]@{
          pid = [int]$_.ProcessId
          exe = [string]$_.ExecutablePath
          cmd = [string]$_.CommandLine
          createdMs = [int64]$ms
        }
      })
    $list | ConvertTo-Json -Compress
  `;
  const result = await powershell(command).catch(() => null);
  const raw = result?.stdout?.trim();
  if (!raw || raw === 'null') return [];
  try {
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    const now = Date.now();
    return items.map(item => classifyWindowsMainProcess(item, expectedExe, now)).filter(Boolean);
  } catch {
    return [];
  }
}

async function requestGracefulClosePid(pid, timeoutMs = 6000) {
  const closeScript = `
    $ErrorActionPreference = 'SilentlyContinue'
    for ($i = 0; $i -lt 25; $i++) {
      $p = Get-Process -Id ${Number(pid)} -ErrorAction SilentlyContinue
      if (-not $p) { Write-Output 'exited'; exit 0 }
      if ($p.MainWindowHandle -ne [IntPtr]::Zero) {
        [void]$p.CloseMainWindow()
        Write-Output 'sent'
        exit 0
      }
      Start-Sleep -Milliseconds 150
    }
    $p = Get-Process -Id ${Number(pid)} -ErrorAction SilentlyContinue
    if (-not $p) { Write-Output 'exited'; exit 0 }
    [void]$p.CloseMainWindow()
    Write-Output 'sent'
  `;
  const res = await powershell(closeScript).catch(() => null);
  if (res?.stdout?.trim() === 'exited') return true;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      process.kill(pid, 0);
    } catch {
      return true;
    }
    await pause(200);
  }
  return false;
}

async function running(app) {
  const command = `
    $items = Get-CimInstance Win32_Process |
      Where-Object { $_.ExecutablePath -eq ${psQuote(app)} -and ${guiMainFilter} }
    if ($items) { '1' } else { '0' }
  `;
  return powershell(command).then(result => result.stdout.trim() === '1', () => false);
}

async function closeApp(app) {
  const command = `
    $items = Get-CimInstance Win32_Process |
      Where-Object { $_.ExecutablePath -eq ${psQuote(app)} -and ${guiMainFilter} }
    foreach ($item in $items) {
      $process = Get-Process -Id $item.ProcessId -ErrorAction SilentlyContinue
      if ($process) { [void]$process.CloseMainWindow() }
    }
  `;
  await powershell(command);
  for (let i = 0; i < 60; i++) {
    if (!(await running(app))) return;
    await pause(250);
  }
  throw Error('Antigravity did not close. Save any work, close it manually, then run restart again.');
}

async function startApp(app) {
  // Let Electron allocate a fresh ephemeral loopback port and write DevToolsActivePort (matching macOS).
  await updateConfig(current => {
    const next = { ...current, appPath: app };
    delete next.bridgePort;
    return next;
  });
  await fs.mkdir(support, { recursive: true });
  await fs.writeFile(splashMarker, String(Date.now()), { mode: 0o600 }).catch(() => {});
  const child = spawn(app, ['--remote-debugging-port=0'], {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  try {
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
  } catch (error) {
    await fs.rm(splashMarker, { force: true }).catch(() => {});
    throw error;
  }
  child.unref();
}

async function focusApp(app) {
  await powershell(`
    $ErrorActionPreference = 'SilentlyContinue'
    Start-Process -FilePath ${psQuote(app)}
  `).catch(() => {});
}

async function portFileCandidates() {
  const candidates = [
    path.join(appData, 'Antigravity', 'DevToolsActivePort'),
    path.join(appData, 'Antigravity', 'User', 'DevToolsActivePort'),
    path.join(localAppData, 'Antigravity', 'DevToolsActivePort'),
    path.join(localAppData, 'Antigravity', 'User', 'DevToolsActivePort'),
    path.join(home, '.antigravity', 'DevToolsActivePort'),
    path.join(home, '.gemini', 'antigravity', 'DevToolsActivePort'),
  ];
  for (const root of [appData, localAppData]) {
    try {
      for (const entry of await fs.readdir(root, { withFileTypes: true })) {
        if (!entry.isDirectory() || !/antigravity/i.test(entry.name)) continue;
        candidates.push(
          path.join(root, entry.name, 'DevToolsActivePort'),
          path.join(root, entry.name, 'User', 'DevToolsActivePort'),
        );
      }
    } catch {
      // Optional user-data locations may not exist yet.
    }
  }
  return [...new Set(candidates)];
}

export function parseDevToolsActivePort(content) {
  const lines = String(content || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const port = Number(lines[0]);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;
  const browserPath = lines[1] && /^\/devtools\/browser\/[\w-]+$/i.test(lines[1]) ? lines[1] : null;
  return {
    port,
    browserSocket: browserPath ? 'ws://127.0.0.1:' + port + browserPath : null,
  };
}

async function readDevToolsPortEntries() {
  const candidates = await portFileCandidates();
  const entries = (await Promise.all(candidates.map(async file => {
    try {
      const [content, stat] = await Promise.all([fs.readFile(file, 'utf8'), fs.stat(file)]);
      const parsed = parseDevToolsActivePort(content);
      return parsed ? { file, ...parsed, mtimeMs: stat.mtimeMs } : null;
    } catch {
      return null;
    }
  }))).filter(Boolean);
  entries.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return entries;
}

async function latestPortFileMtime() {
  const entries = await readDevToolsPortEntries();
  return entries.length ? entries[0].mtimeMs : 0;
}

async function readBridgePorts(knownPorts = []) {
  const ports = new Set();
  for (const entry of await readDevToolsPortEntries()) {
    ports.add(entry.port);
  }
  for (const port of knownPorts) {
    if (Number.isInteger(port) && port > 0 && port <= 65535) ports.add(port);
  }
  const fromEnvironment = Number(process.env.COSMO_DUAL_PORT || process.env.COSMIC_ORIGIN_PORT);
  if (Number.isInteger(fromEnvironment) && fromEnvironment > 0 && fromEnvironment <= 65535) ports.add(fromEnvironment);
  if (!ports.size) {
    const configured = Number((await readConfig()).bridgePort);
    if (Number.isInteger(configured) && configured > 0 && configured <= 65535) ports.add(configured);
  }
  return [...ports];
}

export function extractProcessPorts(stdout) {
  const ports = new Set();
  for (const match of String(stdout || '').matchAll(/--remote-debugging-port(?:=|\s+)(\d+)/gi)) {
    const port = Number(match[1]);
    if (Number.isInteger(port) && port > 0 && port <= 65535) ports.add(port);
  }
  return [...ports];
}

async function readProcessPorts() {
  const command = `
    $ErrorActionPreference = 'SilentlyContinue'
    Get-CimInstance Win32_Process |
      Where-Object { $_.Name -match '^Antigravity.*\\.exe$' -and $_.CommandLine -match '--remote-debugging-port' } |
      ForEach-Object { $_.CommandLine }
  `;
  const result = await powershell(command).catch(() => null);
  return extractProcessPorts(result?.stdout);
}

export function isLoopback(hostname) {
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]';
}

function isLoopbackPlaceholderTitle(title, hub) {
  const raw = String(title || '').trim().replace(/\/+$/, '').toLowerCase();
  if (!raw) return true;
  const host = hub.host.toLowerCase();
  const origin = hub.origin.toLowerCase();
  const href = hub.href.replace(/\/+$/, '').toLowerCase();
  return raw === host || raw === origin || raw === href || raw.startsWith(host + '/') || raw.startsWith(origin + '/');
}

export function matchPageTarget(page, port) {
  if (!page || page.type !== 'page' || !page.webSocketDebuggerUrl || !page.url) return null;
  try {
    const hub = new URL(page.url);
    const socket = new URL(page.webSocketDebuggerUrl);
    const protocolMatches = ['https:', 'http:'].includes(hub.protocol);
    const pathMatches = /^\/(?:(?:home|new|index\.html)|c\/[a-f0-9-]{36})?\/?$/i.test(hub.pathname);
    const titleMatches = !page.title || /Antigravity/i.test(page.title) || isLoopbackPlaceholderTitle(page.title, hub);
    const socketMatches = socket.protocol === 'ws:'
      && isLoopback(socket.hostname)
      && socket.port === String(port)
      && socket.pathname === '/devtools/page/' + page.id;
    return protocolMatches && isLoopback(hub.hostname) && hub.port && pathMatches && titleMatches && socketMatches
      ? { id: page.id, port, origin: hub.origin, socket: socket.href } : null;
  } catch {
    return null;
  }
}

async function pagesOnPort(port) {
  const base = 'http://127.0.0.1:' + port;
  try {
    const response = await fetch(base + '/json/list', { signal: AbortSignal.timeout(400) });
    if (!response.ok) return [];
    const list = await response.json();
    if (!Array.isArray(list)) return [];
    return list.flatMap(page => {
      const targetPage = matchPageTarget(page, port);
      return targetPage ? [targetPage] : [];
    });
  } catch {
    return [];
  }
}

async function pages(knownPorts = [], searchAll = false) {
  const ports = await readBridgePorts(knownPorts);
  const found = (await Promise.all(ports.map(pagesOnPort))).flat();
  if (found.length || !searchAll) return found;
  const fallback = (await readProcessPorts()).filter(port => !ports.includes(port));
  return found.concat((await Promise.all(fallback.map(pagesOnPort))).flat());
}

async function connect(socket, onEvent = null) {
  const ws = new WebSocket(socket);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.close();
      reject(Error('connect timeout'));
    }, 2800);
    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve();
    }, { once: true });
    ws.addEventListener('error', () => {
      clearTimeout(timer);
      reject(Error('connect error'));
    }, { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  ws.addEventListener('message', event => {
    let message;
    try {
      message = JSON.parse(String(event.data));
    } catch {
      return;
    }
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
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(Error('timeout for ' + method));
        }, 4000);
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
  await session.send('Runtime.evaluate', {
    expression: 'delete globalThis.__cosmicSavePrefs; globalThis.__cosmicOrigin?.destroy()',
  }).catch(() => {});
  session.close();
}

async function detachAll() {
  await Promise.all((await pages([], true)).map(async page => {
    const session = await connect(page.socket).catch(() => null);
    if (session) await detach(session);
  }));
}

async function watch() {
  ensureWindows();
  await fs.mkdir(support, { recursive: true });
  try {
    await fs.writeFile(watcherPidFile, String(process.pid), { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const oldPid = Number(await fs.readFile(watcherPidFile, 'utf8').catch(() => ''));
    if (Number.isInteger(oldPid) && oldPid > 0 && oldPid !== process.pid) {
      try {
        process.kill(oldPid, 0);
        console.log('Cosmo Dual watcher is already running.');
        return;
      } catch {
        await fs.rm(watcherPidFile, { force: true });
        await fs.writeFile(watcherPidFile, String(process.pid), { flag: 'wx' });
      }
    } else {
      await fs.rm(watcherPidFile, { force: true });
      await fs.writeFile(watcherPidFile, String(process.pid), { flag: 'wx' });
    }
  }

  const payload = await bundle();
  const initialConfig = await readConfig();
  let savedPrefs = sanitizePrefs(initialConfig.prefs);
  let knownAppPath = initialConfig.appPath || null;
  const windows = new Map();
  let browserSession = null;
  let knownPorts = [];
  let idleDelay = 800;
  let burstUntil = Date.now() + 5000;
  let fastPollUntil = Date.now() + 20000;
  let discoverOtherPortsAt = Date.now() + 60000;
  let bareCheckAt = Date.now() + 2500;
  let seenPids = new Set(await listAntigravityPids());
  let attemptedBarePid = null;
  let bareRetryAfter = 0;
  let runningState = true;
  let wakeTimer;
  let wakeResolve;
  const wakeNow = (burst = false) => {
    idleDelay = 800;
    const now = Date.now();
    if (burst) burstUntil = Math.max(burstUntil, now + 4500);
    fastPollUntil = Math.max(fastPollUntil, now + 20000);
    if (wakeTimer) {
      clearTimeout(wakeTimer);
      wakeTimer = undefined;
    }
    if (wakeResolve) {
      const resolve = wakeResolve;
      wakeResolve = undefined;
      resolve();
    }
  };
  const sleep = ms => new Promise(resolve => {
    wakeResolve = resolve;
    wakeTimer = setTimeout(() => {
      wakeTimer = undefined;
      wakeResolve = undefined;
      resolve();
    }, ms);
  });

  // Wake immediately when openApp writes cold-start, config.json updates, or Electron writes DevToolsActivePort.
  const fsWatchers = [];
  const watchDir = (dir, matchFn, burst = false) => {
    try {
      const w = fsSync.watch(dir, (_, filename) => {
        if (matchFn(String(filename || ''))) wakeNow(burst);
      });
      w.on('error', () => {});
      fsWatchers.push(w);
    } catch {
      // Directory may not exist yet; polling covers it.
    }
  };
  watchDir(support, name => !name || /^cold-start$/i.test(name), true);
  watchDir(support, name => /^config\.json$/i.test(name) && !windows.size, false);
  for (const dir of [path.join(appData, 'Antigravity'), path.join(localAppData, 'Antigravity')]) {
    watchDir(dir, name => !name || /DevToolsActivePort/i.test(name), true);
  }
  let lastConsumedPortMtime = 0;

  const ensureBrowserListener = async () => {
    if (browserSession && !browserSession.session.open()) browserSession = null;
    const entries = await readDevToolsPortEntries();
    const fresh = entries.find(entry => entry.browserSocket);
    if (!fresh) return;
    if (browserSession?.socket === fresh.browserSocket) return;
    try { browserSession?.session.close(); } catch {}
    browserSession = null;
    const session = await connect(fresh.browserSocket, message => {
      if (message.method === 'Target.targetCreated' || message.method === 'Target.targetInfoChanged') {
        if (message.params?.targetInfo?.type === 'page') wakeNow(true);
      } else if (message.method === 'Target.targetDestroyed') {
        const id = message.params?.targetId;
        if (id) {
          for (const [key, win] of windows) {
            if (key.endsWith(':' + id)) {
              if (!win.open()) windows.delete(key);
            }
          }
        }
      }
    }).catch(() => null);
    if (!session) return;
    const ok = await session.send('Target.setDiscoverTargets', { discover: true }).then(() => true, () => false);
    if (!ok) {
      session.close();
      return;
    }
    browserSession = { socket: fresh.browserSocket, port: fresh.port, session };
  };

  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => {
      runningState = false;
      wakeNow();
    });
  }
  const finish = async () => {
    for (const w of fsWatchers) { try { w.close(); } catch {} }
    try { browserSession?.session.close(); } catch {}
    browserSession = null;
    await Promise.all(Array.from(windows.values(), detach));
    await fs.rm(watcherPidFile, { force: true }).catch(() => {});
  };
  process.once('exit', () => {
    for (const w of fsWatchers) { try { w.close(); } catch {} }
    try { browserSession?.session.close(); } catch {}
    fs.rm(watcherPidFile, { force: true }).catch(() => {});
  });
  const handleEvent = message => {
    if (message.method !== 'Runtime.bindingCalled' || message.params?.name !== '__cosmicSavePrefs') return;
    let parsed;
    try { parsed = JSON.parse(String(message.params.payload || '')); } catch { return; }
    const patch = sanitizePrefs(parsed);
    if (!Object.keys(patch).length) return;
    savedPrefs = { ...savedPrefs, ...patch };
    updateConfig(current => ({ ...current, prefs: { ...sanitizePrefs(current.prefs), ...savedPrefs } })).catch(() => {});
  };
  console.log('Cosmo Dual ' + manifest.version + ' is waiting for Antigravity.');
  while (runningState) {
    await ensureBrowserListener();
    const browserConnected = Boolean(browserSession?.session.open());
    const discoverOtherPorts = !browserConnected && Date.now() >= discoverOtherPortsAt;
    const found = await pages(knownPorts, discoverOtherPorts);
    if (discoverOtherPorts) discoverOtherPortsAt = Date.now() + 60000;
    if (found.length) knownPorts = [...new Set(found.map(page => page.port))];
    for (const [id, session] of windows) {
      if (!session.open()) windows.delete(id);
    }
    if (found.length || browserConnected) {
      bareRetryAfter = 0;
      bareCheckAt = Date.now() + 2500;
    } else if (runningState && !windows.size && Date.now() >= burstUntil && Date.now() >= bareCheckAt) {
      bareCheckAt = Date.now() + 2000;
      const currentPids = await listAntigravityPids();
      const newPids = currentPids.filter(pid => !seenPids.has(pid));
      seenPids = new Set(currentPids);
      if (newPids.length && Date.now() >= bareRetryAfter) {
        try {
          if (!knownAppPath) knownAppPath = (await readConfig()).appPath || null;
          const mains = await inspectWindowsMainProcesses(knownAppPath);
          const alreadyBridged = mains.some(item => item.hasBridge);
          const host = !alreadyBridged && mains.find(item =>
            newPids.includes(item.pid) && item.bare && item.ageSec <= 15 && item.pid !== attemptedBarePid,
          );
          if (runningState && host) {
            attemptedBarePid = host.pid;
            bareRetryAfter = Date.now() + 30000;
            const closed = await requestGracefulClosePid(host.pid);
            if (closed && runningState) {
              const remaining = await inspectWindowsMainProcesses(host.app);
              if (!remaining.length) {
                await startApp(host.app);
                seenPids = new Set(await listAntigravityPids());
                wakeNow(true);
                console.log('Detected Antigravity launch from original shortcut; enabled local bridge.');
                continue;
              }
            }
          }
        } catch (error) {
          console.error('Auto-bridge for original shortcut skipped: ' + error.message);
        }
      }
    }
    for (const page of found) {
      const key = page.port + ':' + page.id;
      if (!runningState || windows.has(key)) continue;
      let session;
      try {
        session = await connect(page.socket, handleEvent);
        await session.send('Runtime.enable').catch(() => {});
        await session.send('Runtime.addBinding', { name: '__cosmicSavePrefs' }).catch(() => {});
        const marked = await fs.stat(splashMarker).catch(() => null);
        const portMtime = await latestPortFileMtime();
        const freshPortLaunch = portMtime > 0
          && portMtime !== lastConsumedPortMtime
          && Date.now() - portMtime < 25000
          && windows.size === 0;
        const coldStart = Boolean((marked && Date.now() - marked.mtimeMs < 45000) || freshPortLaunch);
        const prefsHeader = 'const cosmicSavedPrefs = ' + JSON.stringify(savedPrefs) + ';\n';
        const coldGuard = coldStart
          ? 'let cosmicColdStart = false; try { if (!sessionStorage.getItem("__cosmicSplash")) { sessionStorage.setItem("__cosmicSplash", "1"); cosmicColdStart = true; } } catch {}\n'
          : '';
        const newDocExpr = 'if (location.origin === ' + JSON.stringify(page.origin) + ') {\n' + coldGuard + prefsHeader + payload + '\n}';
        const add = await session.send('Page.addScriptToEvaluateOnNewDocument', { source: newDocExpr });
        session.scriptId = add.identifier;
        const evalExpr = '(() => { ' + newDocExpr + '; return Boolean(globalThis.__cosmicOrigin); })()';
        let mountedNow = false;
        for (let attempt = 0; attempt < 5; attempt++) {
          const result = await session.send('Runtime.evaluate', { expression: evalExpr, returnByValue: true });
          if (result.exceptionDetails) {
            throw Error(result.exceptionDetails.exception?.description || 'renderer error');
          }
          if (result?.result?.value === true) {
            mountedNow = true;
            break;
          }
          await pause(35);
        }
        if (!mountedNow) {
          await detach(session);
          session = null;
          wakeNow(true);
          continue;
        }
        if (marked) await fs.rm(splashMarker, { force: true }).catch(() => {});
        if (portMtime > 0) lastConsumedPortMtime = portMtime;
        windows.set(key, session);
        console.log('Cosmo Dual is mounted on an Antigravity window.');
      } catch (error) {
        if (session) await detach(session);
        console.error('Mount will be retried: ' + error.message);
      }
    }
    const now = Date.now();
    const bursting = now < burstUntil;
    const fast = now < fastPollUntil;
    if (found.length) idleDelay = 1200;
    const delay = found.length ? 1500 : bursting ? 40 : fast ? 180 : idleDelay;
    if (runningState) await sleep(delay);
    if (!found.length && !fast) idleDelay = Math.min(1600, Math.round(idleDelay * 1.25));
  }
  await finish();
}

function launcherContents(command, reportErrors = false) {
  const lines = [
    "' " + marker,
    'Option Explicit',
    'Dim shell',
    ...(reportErrors ? ['Dim code'] : []),
    'Set shell = CreateObject("WScript.Shell")',
  ];
  if (reportErrors) {
    lines.push(
      'code = shell.Run("' + vbsQuote(command) + '", 0, True)',
      'If code <> 0 Then MsgBox "Antigravity could not be opened with Cosmo Dual. See the log in %LOCALAPPDATA%\\Cosmo Dual.", 48, "Cosmo Dual"',
    );
  } else {
    lines.push('shell.Run "' + vbsQuote(command) + '", 0, False');
  }
  lines.push('');
  return lines.join('\r\n');
}

async function createShortcut({ linkPath, targetPath, args, workingDir, iconPath, description, windowStyle = 1 }) {
  const shortcutScript = `
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut(${psQuote(linkPath)})
    $shortcut.TargetPath = ${psQuote(targetPath)}
    $shortcut.Arguments = ${psQuote(args)}
    $shortcut.WorkingDirectory = ${psQuote(workingDir)}
    $shortcut.IconLocation = ${psQuote(iconPath)} + ',0'
    $shortcut.WindowStyle = ${Number(windowStyle)}
    $shortcut.Description = ${psQuote(description)}
    $shortcut.Save()
  `;
  await powershell(shortcutScript);
}

async function writeHiddenLaunchers() {
  await fs.mkdir(support, { recursive: true });
  await fs.mkdir(startupDir, { recursive: true });
  await fs.mkdir(programsDir, { recursive: true });
  const script = path.join(target, 'cosmo-dual-windows.mjs');
  const node = process.execPath;
  const iconPath = path.join(target, 'cosmo-dual.ico');
  const wscript = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'wscript.exe');
  const useWscript = await exists(wscript);
  const { current: desktopShortcut, legacy: legacyDesktopShortcuts } = await desktopShortcutPaths();

  if (useWscript) {
    const watchCommand = 'cmd.exe /d /s /c ""' + node + '" "' + script
      + '" watch 1>>"' + watchLog + '" 2>>"' + watchErrorLog + '""';
    const openCommand = 'cmd.exe /d /s /c ""' + node + '" "' + script
      + '" open 1>>"' + openLog + '" 2>>"' + openErrorLog + '""';
    await fs.writeFile(watchScript, Buffer.from('\ufeff' + launcherContents(watchCommand), 'utf16le'));
    await fs.writeFile(openScript, Buffer.from('\ufeff' + launcherContents(openCommand, true), 'utf16le'));
    await fs.copyFile(watchScript, startupEntry);
    await fs.rm(startupFallbackEntry, { force: true }).catch(() => {});

    for (const linkPath of [desktopShortcut, startMenuShortcut]) {
      await createShortcut({
        linkPath,
        targetPath: wscript,
        args: '"' + openScript + '"',
        workingDir: support,
        iconPath,
        description: 'Open Antigravity with Cosmo Dual',
      });
    }
    for (const oldPath of [...legacyStartupEntries, ...legacyDesktopShortcuts, ...legacyStartMenuShortcuts]) {
      await fs.rm(oldPath, { force: true }).catch(() => {});
    }
    return { desktopShortcut, startMenuShortcut, startupEntry };
  }

  // Fallback for Windows 11 installations where VBScript / wscript.exe is removed or disabled.
  await fs.rm(startupEntry, { force: true }).catch(() => {});
  const psExe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const psArgs = action => '-NoLogo -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -Command "& '
    + psQuote(node) + ' ' + psQuote(script) + ' ' + action + '"';
  await createShortcut({
    linkPath: startupFallbackEntry,
    targetPath: psExe,
    args: psArgs('watch'),
    workingDir: support,
    iconPath,
    description: 'Cosmo Dual background watcher',
    windowStyle: 7,
  });
  for (const linkPath of [desktopShortcut, startMenuShortcut]) {
    await createShortcut({
      linkPath,
      targetPath: psExe,
      args: psArgs('open'),
      workingDir: support,
      iconPath,
      description: 'Open Antigravity with Cosmo Dual',
      windowStyle: 7,
    });
  }
  for (const oldPath of [...legacyStartupEntries, ...legacyDesktopShortcuts, ...legacyStartMenuShortcuts]) {
    await fs.rm(oldPath, { force: true }).catch(() => {});
  }
  return { desktopShortcut, startMenuShortcut, startupEntry: startupFallbackEntry };
}

async function startWatcher() {
  await writeHiddenLaunchers();
  if (await watcherRunning()) return;
  const script = path.join(target, 'cosmo-dual-windows.mjs');
  const outHandle = await fs.open(watchLog, 'a');
  const errHandle = await fs.open(watchErrorLog, 'a');
  try {
    const child = spawn(process.execPath, [script, 'watch'], {
      detached: true,
      stdio: ['ignore', outHandle.fd, errHandle.fd],
      windowsHide: true,
    });
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
    child.unref();
  } finally {
    await outHandle.close().catch(() => {});
    await errHandle.close().catch(() => {});
  }
  for (let i = 0; i < 16; i++) {
    if (await watcherRunning()) return;
    await pause(150);
  }
}

async function stopWatcher() {
  for (const pidFile of [watcherPidFile, path.join(legacySupport, 'watcher.pid')]) {
    const pid = Number(await fs.readFile(pidFile, 'utf8').catch(() => ''));
    if (Number.isInteger(pid) && pid > 0 && pid !== process.pid) {
      try { process.kill(pid); } catch {}
    }
    await fs.rm(pidFile, { force: true }).catch(() => {});
  }
  const command = `
    $ErrorActionPreference = 'SilentlyContinue'
    Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
      Where-Object {
        $_.CommandLine -and
        ($_.CommandLine.Contains('cosmo-dual-windows.mjs') -or $_.CommandLine.Contains('cosmic-origin-windows.mjs')) -and
        $_.CommandLine -match '(?:\\s|")watch(?:\\s|"|$)'
      } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  `;
  await powershell(command).catch(() => {});
  for (let i = 0; i < 10; i++) {
    if (!(await watcherRunning())) return;
    await pause(150);
  }
}

async function watcherRunning() {
  try {
    const pid = Number(await fs.readFile(watcherPidFile, 'utf8'));
    if (!Number.isInteger(pid) || pid <= 0) return false;
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function install() {
  ensureWindows();
  const app = await findApp();
  await bundle();
  await Promise.all([support, startupDir, programsDir].map(folder => fs.mkdir(folder, { recursive: true })));
  const oldConfig = await readConfig();
  const { current: desktopShortcut, legacy: legacyDesktopShortcuts } = await desktopShortcutPaths();

  await detachAll();
  await stopWatcher();
  const timestamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
  let backup;
  let legacySupportBackup;
  let legacyBackup;
  let movedLegacySupport = false;
  let movedLegacy = false;
  const staging = await fs.mkdtemp(path.join(support, '.cosmo-dual-stage-'));
  let installed = false;
  try {
    for (const name of ['cosmo-dual-windows.mjs', 'plugin.json', 'cosmo-dual.ico']) {
      await fs.copyFile(path.join(source, name), path.join(staging, name));
    }
    await fs.cp(sourceAssets, path.join(staging, 'src'), { recursive: true });
    const hasLegacySupport = await isOwnedInstall(legacySupportTarget);
    const hasLegacy = await isOwnedInstall(legacyTarget);
    const configCandidates = [
      path.join(target, 'config.json'),
      hasLegacySupport ? path.join(legacySupportTarget, 'config.json') : null,
      hasLegacy ? path.join(legacyTarget, 'config.json') : null,
    ].filter(Boolean);
    let existingConfig = null;
    for (const candidate of configCandidates) {
      if (await exists(candidate)) { existingConfig = candidate; break; }
    }
    if (existingConfig) await fs.copyFile(existingConfig, path.join(staging, 'config.json'));
    if (await exists(target)) {
      if ((await fs.lstat(target)).isSymbolicLink()) throw Error('The install target is a symbolic link.');
      const old = JSON.parse(await fs.readFile(path.join(target, 'plugin.json'), 'utf8'));
      if (!ownedNames.has(old.name)) throw Error('The install target belongs to another project.');
      backup = path.join(support, 'backup-' + timestamp);
    }
    if (hasLegacySupport) legacySupportBackup = path.join(support, 'backup-' + timestamp + '-cosmic-origin');
    if (hasLegacy) legacyBackup = path.join(support, 'backup-' + timestamp + '-legacy');
    if (backup) await moveDir(target, backup);
    if (legacySupportBackup) {
      await moveDir(legacySupportTarget, legacySupportBackup);
      movedLegacySupport = true;
    }
    if (legacyBackup) {
      await moveDir(legacyTarget, legacyBackup);
      movedLegacy = true;
    }
    await moveDir(staging, target);
    installed = true;
    const patchedShortcuts = await patchAntigravityShortcuts(app, oldConfig.patchedShortcuts);
    const nextConfig = {
      ...oldConfig,
      appPath: app,
      installTarget: target,
      desktopShortcut,
      startMenuShortcut,
      patchedShortcuts,
    };
    delete nextConfig.bridgePort;
    await writeConfig(nextConfig);
    if (oldConfig.desktopShortcut && oldConfig.desktopShortcut !== desktopShortcut
      && /(?:Cosmo Dual|Cosmic Origin|Antigravity Cosmic)\.lnk$/i.test(oldConfig.desktopShortcut)) {
      await fs.rm(oldConfig.desktopShortcut, { force: true }).catch(() => {});
    }
    for (const oldPath of [...legacyDesktopShortcuts, ...legacyStartMenuShortcuts]) {
      await fs.rm(oldPath, { force: true }).catch(() => {});
    }
    await startWatcher();
  } catch (error) {
    try {
      if (installed) await moveDir(target, path.join(support, 'failed-' + timestamp)).catch(() => {});
      if (backup && await exists(backup)) await moveDir(backup, target).catch(() => {});
      if (movedLegacySupport && legacySupportBackup && await exists(legacySupportBackup)) {
        await moveDir(legacySupportBackup, legacySupportTarget).catch(() => {});
      }
      if (movedLegacy && legacyBackup && await exists(legacyBackup)) await moveDir(legacyBackup, legacyTarget).catch(() => {});
      if (backup || movedLegacySupport || movedLegacy) await startWatcher().catch(() => {});
    } finally {
      await fs.rm(staging, { recursive: true, force: true });
    }
    throw error;
  }

  const migrated = backup || legacySupportBackup || legacyBackup;
  const savedAfter = await readConfig();
  const patchedCount = Array.isArray(savedAfter.patchedShortcuts) ? savedAfter.patchedShortcuts.length : 0;
  console.log('Cosmo Dual ' + manifest.version + ' was installed to ' + target + '.' + (migrated ? ' Previous version: ' + migrated : ''));
  console.log('Desktop shortcut: ' + desktopShortcut);
  console.log('Start Menu shortcut: ' + startMenuShortcut);
  if (patchedCount) {
    console.log('Patched original Antigravity shortcuts (' + patchedCount + '): ' + savedAfter.patchedShortcuts.map(item => item.path).join(', '));
  }
  console.log('Watcher log: ' + watchLog);
  try {
    await openApp(false);
  } catch (error) {
    console.log(error.message);
    console.log('If Antigravity is open, save your work, close it, and run restart.cmd.');
  }
}

async function waitForMounted(timeoutMs = 4500) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const found = await pages();
    for (const page of found) {
      const session = await connect(page.socket).catch(() => null);
      if (!session) continue;
      try {
        const answer = await session.send('Runtime.evaluate', {
          expression: 'Boolean(globalThis.__cosmicOrigin?.version)',
          returnByValue: true,
        });
        if (answer?.result?.value) return true;
      } catch {
        // Retry until the watcher finishes injecting.
      } finally {
        session.close();
      }
    }
    await pause(250);
  }
  return false;
}

async function openApp(restart = false) {
  ensureWindows();
  const app = await findApp();
  if (!(await watcherRunning())) await startWatcher();
  const found = await pages();
  if (found.length && !restart) {
    await focusApp(app);
    await waitForMounted(2500);
    console.log('Antigravity is open; Cosmo Dual is connected.');
    return;
  }

  const isRunning = await running(app);
  if (isRunning && restart) await closeApp(app);
  else if (isRunning) {
    throw Error('Antigravity is already open without the local bridge. Save your work, close it, then run restart.cmd.');
  }
  if (!isRunning || restart) {
    await startApp(app);
  }
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if ((await pages()).length) {
      ready = true;
      break;
    }
    await pause(500);
  }
  if (!ready) {
    throw Error('Antigravity started, but the local bridge did not become ready. Check open.error.log, close Antigravity, and run restart again.');
  }
  await waitForMounted(4500);
  console.log('Antigravity was started. Cosmo Dual is mounted on the window.');
}

async function uninstall() {
  ensureWindows();
  await detachAll();
  await stopWatcher();
  const oldConfig = await readConfig();
  const restoredCount = await restoreAntigravityShortcuts(oldConfig.patchedShortcuts);
  if (Array.isArray(oldConfig.patchedShortcuts) && oldConfig.patchedShortcuts.length) {
    await updateConfig(current => ({ ...current, patchedShortcuts: [] })).catch(() => {});
  }
  const { current: desktopShortcut, legacy: legacyDesktopShortcuts } = await desktopShortcutPaths();
  await fs.rm(startupEntry, { force: true });
  await fs.rm(startupFallbackEntry, { force: true });
  await fs.rm(desktopShortcut, { force: true });
  for (const oldPath of [...legacyStartupEntries, ...legacyDesktopShortcuts, ...legacyStartMenuShortcuts]) {
    await fs.rm(oldPath, { force: true });
  }
  if (oldConfig.desktopShortcut && oldConfig.desktopShortcut !== desktopShortcut
    && /(?:Cosmo Dual|Cosmic Origin|Antigravity Cosmic)\.lnk$/i.test(oldConfig.desktopShortcut)) {
    await fs.rm(oldConfig.desktopShortcut, { force: true });
  }
  await fs.rm(startMenuShortcut, { force: true });
  const hasTarget = await exists(target);
  const hasLegacySupport = await isOwnedInstall(legacySupportTarget);
  const hasLegacy = await isOwnedInstall(legacyTarget);
  if (!hasTarget && !hasLegacySupport && !hasLegacy) {
    console.log('Cosmo Dual is not installed.');
    return;
  }
  const stamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
  let retired;
  if (hasTarget) {
    const old = JSON.parse(await fs.readFile(path.join(target, 'plugin.json'), 'utf8'));
    if (!ownedNames.has(old.name) || (await fs.lstat(target)).isSymbolicLink()) {
      throw Error('The install target does not belong to Cosmo Dual.');
    }
    retired = path.join(support, 'removed-' + stamp);
    await moveDir(target, retired);
  }
  if (hasLegacySupport) {
    const retiredLegacySupport = path.join(support, 'removed-' + stamp + '-cosmic-origin');
    await moveDir(legacySupportTarget, retiredLegacySupport);
    retired ??= retiredLegacySupport;
  }
  if (hasLegacy) {
    const retiredLegacy = path.join(support, 'removed-' + stamp + '-legacy');
    await moveDir(legacyTarget, retiredLegacy);
    retired ??= retiredLegacy;
  }
  console.log('Cosmo Dual was uninstalled and the original interface was restored.');
  if (restoredCount > 0) console.log('Restored ' + restoredCount + ' original Antigravity shortcut(s).');
  console.log('A copy was moved to: ' + retired);
}

async function status() {
  ensureWindows();
  const app = await findApp().catch(() => null);
  const activeStartup = (await exists(startupEntry)) ? startupEntry
    : (await exists(startupFallbackEntry)) ? startupFallbackEntry : startupEntry;
  const { current: desktopShortcut } = await desktopShortcutPaths();
  const config = await readConfig();
  const result = {
    installed: await exists(target),
    watcher: await watcherRunning(),
    appPath: app,
    appRunning: app ? await running(app) : false,
    bridgePorts: await readBridgePorts(),
    prefs: sanitizePrefs(config.prefs),
    patchedShortcuts: Array.isArray(config.patchedShortcuts) ? config.patchedShortcuts.map(item => item.path) : [],
    desktopShortcut,
    startMenuShortcut,
    startupEntry: activeStartup,
    windows: [],
  };
  for (const page of await pages(result.bridgePorts, true)) {
    if (!result.bridgePorts.includes(page.port)) result.bridgePorts.push(page.port);
    const session = await connect(page.socket).catch(() => null);
    if (!session) continue;
    try {
      const answer = await session.send('Runtime.evaluate', {
        expression: `(() => ({
          version: globalThis.__cosmicOrigin?.version || null,
          page: document.documentElement.getAttribute('data-cosmic-page'),
          renderer: document.querySelector('#cosmic-origin-scene')?.getAttribute('data-renderer'),
          mode: document.documentElement.getAttribute('data-cosmic-motion'),
          theme: document.documentElement.getAttribute('data-theme') || 'dark',
          language: document.documentElement.getAttribute('data-cosmic-language') || null,
          animating: document.documentElement.hasAttribute('data-cosmic-animating'),
          reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
          quotaWindows: document.querySelectorAll('.cosmic-quota-card .cosmic-meter').length
        }))()`,
        returnByValue: true,
      });
      result.windows.push(answer.result.value);
    } finally {
      session.close();
    }
  }
  result.bridgeReady = result.windows.length > 0;
  if (result.appRunning && !result.bridgeReady) {
    result.message = 'Antigravity is running without the local bridge. Save your work, close it, and run restart.cmd.';
  }
  console.log(JSON.stringify(result, null, 2));
}

async function main() {
  const command = process.argv[2];
  if (command === 'watch') await watch();
  else if (command === 'install') await install();
  else if (command === 'uninstall') await uninstall();
  else if (command === 'open') await openApp(false);
  else if (command === 'restart') await openApp(true);
  else if (command === 'status') await status();
  else if (command === 'check') {
    const result = await bundle();
    console.log('Plugin syntax is valid. Bundle size: ' + Buffer.byteLength(result) + ' bytes.');
  } else {
    console.log('Usage: node cosmo-dual-windows.mjs install|open|restart|status|uninstall|check');
  }
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    const self = fsSync.realpathSync(fileURLToPath(import.meta.url));
    const entry = fsSync.realpathSync(path.resolve(process.argv[1]));
    return process.platform === 'win32'
      ? self.toLowerCase() === entry.toLowerCase()
      : self === entry;
  } catch {
    return fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
  }
}

if (isMainModule()) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
