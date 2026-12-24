const COSMIC_QUOTA_STATE_KEY = 'cosmic-origin:quota-state';
const COSMIC_QUOTA_CACHE_MAX_MS = 3600000;
const cosmicQuotaListeners = new Set();

function cosmicNormalizeResetTime(value) {
  if (value && typeof value === 'object' && value.seconds != null) {
    return { seconds: Number(value.seconds), nanos: Number(value.nanos ?? 0) };
  }
  return value ?? null;
}

function cosmicMapQuotaGroups(groups) {
  return groups.map(group => ({
    displayName: group.displayName,
    buckets: group.buckets?.map(bucket => ({
      bucketId: bucket.bucketId, window: bucket.window, disabled: bucket.disabled,
      remaining: bucket.remaining, remainingFraction: bucket.remainingFraction,
      resetTime: cosmicNormalizeResetTime(bucket.resetTime),
    })),
  }));
}

function cosmicReadStoreQuota(client) {
  try {
    const store = client?.getModelQuotaStore?.();
    const queries = store?.getState?.()?.modelQuotaApi?.queries;
    if (!queries || typeof queries !== 'object') return null;
    let best = null;
    for (const entry of Object.values(queries)) {
      const groups = entry?.data?.groups;
      if (!Array.isArray(groups) || !groups.length) continue;
      const ts = Number(entry.fulfilledTimeStamp || entry.startedTimeStamp || 0);
      if (!best || ts >= best.ts) best = { ts, groups };
    }
    return best ? { ts: best.ts, groups: cosmicMapQuotaGroups(best.groups) } : null;
  } catch { return null; }
}

function cosmicReadCachedQuotaGroups() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const parsed = JSON.parse(localStorage.getItem(COSMIC_QUOTA_STATE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    if (Array.isArray(parsed.groups) && parsed.groups.length && Date.now() - (parsed.at || 0) < COSMIC_QUOTA_CACHE_MAX_MS) {
      return parsed.groups;
    }
    return null;
  } catch { return null; }
}

function cosmicExtractPoolQuota(groups, modelHint = '') {
  if (!Array.isArray(groups) || !groups.length) return null;
  const pools = [
    { name: 'Gemini', match: /gemini|orchestrator/i },
    { name: 'Claude / GPT', match: /claude|gpt|3p-/i },
  ];
  const extractPool = pool => {
    const candidates = groups.filter(group =>
      pool.match.test(group.displayName || '') || group.buckets?.some(bucket => pool.match.test(bucket.bucketId || '')));
    const buckets = candidates.flatMap(group => group.buckets || []);
    const findBucket = key => buckets.find(item => !item.disabled && item.window === key)
      || buckets.find(item => !item.disabled && (key === '5h'
        ? /^5\s*h(?:ours?|r)?$/i.test(item.window || '') || /(?:^|[_:-])5h(?:$|[_:-])/i.test(item.bucketId || '')
        : /^week(?:ly)?$/i.test(item.window || '') || /(?:^|[_:-])weekly(?:$|[_:-])/i.test(item.bucketId || '')));
    const readFraction = bucket => {
      if (!bucket) return null;
      const raw = bucket.remaining?.case === 'remainingFraction' ? bucket.remaining.value : bucket.remainingFraction;
      return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : null;
    };
    const b5 = findBucket('5h');
    const bw = findBucket('weekly');
    const fiveHour = readFraction(b5);
    const weekly = readFraction(bw);
    if (fiveHour === null && weekly === null) return null;
    return {
      poolName: pool.name,
      fiveHour,
      weekly,
      fiveHourReset: cosmicDate(b5?.resetTime),
      weeklyReset: cosmicDate(bw?.resetTime),
    };
  };
  const preferThirdParty = /claude|gpt|3p-/i.test(String(modelHint || ''));
  const order = preferThirdParty ? [pools[1], pools[0]] : [pools[0], pools[1]];
  for (const pool of order) {
    const result = extractPool(pool);
    if (result) return result;
  }
  return null;
}

function cosmicQuotaSeverity(fraction) {
  if (fraction === null || fraction === undefined) return 'missing';
  if (fraction <= 0.15) return 'critical';
  if (fraction <= 0.35) return 'warn';
  return 'normal';
}

function cosmicWorstQuotaLevel(a, b) {
  const rank = { missing: 0, normal: 1, warn: 2, critical: 3 };
  return (rank[b] || 0) > (rank[a] || 0) ? b : a;
}

function cosmicDate(value) {
  if (value && typeof value === 'object' && value.seconds != null) {
    return Number(value.seconds) * 1000 + Number(value.nanos ?? 0) / 1e6;
  }
  return typeof value === 'number' ? value : Date.parse(value || '');
}

function cosmicHostClient() {
  const root = document.getElementById('root');
  const rootKey = root && Object.keys(root).find(key => key.startsWith('__reactContainer$'));
  if (!rootKey) return null;
  const start = root[rootKey];
  const pending = [start.stateNode?.current || start];
  const visited = new Set();
  let client = null;
  let cloudCode = null;
  let store = null;
  while (pending.length && visited.size < 5500) {
    const node = pending.pop();
    if (!node || visited.has(node)) continue;
    visited.add(node);
    const val = node.memoizedProps?.value;
    if (val && typeof val === 'object') {
      if (!store && typeof val.store?.getState === 'function') store = val.store;
      if (!cloudCode && typeof val.core?.cloudCodeService?.retrieveUserQuotaSummary === 'function') {
        cloudCode = val.core.cloudCodeService;
      }
      if (!client && typeof val.getCascadeTrajectory === 'function'
        && (typeof val.retrieveUserQuotaSummary === 'function'
          || typeof val.getUserStatus === 'function'
          || typeof val.searchConversations === 'function'
          || typeof val.getAllCascadeTrajectories === 'function')) {
        client = val;
      }
      if (client && cloudCode && store) break;
    }
    pending.push(node.sibling, node.child);
  }
  if (!client) return null;
  const extras = {};
  if (store && typeof client.getModelQuotaStore !== 'function') {
    extras.getModelQuotaStore = () => store;
  }
  if (cloudCode && typeof client.retrieveUserQuotaSummary !== 'function') {
    extras.retrieveUserQuotaSummary = req => cloudCode.retrieveUserQuotaSummary(Boolean(req?.forceRefresh));
  }
  return Object.keys(extras).length ? Object.assign(Object.create(client), extras) : client;
}

function cosmicTrajectory(trajectory, fallbackDate) {
  const tokens = value => {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? number : 0;
  };
  const steps = trajectory.steps || [];
  const stat = { calls: [], messages: [], children: [] };
  for (const step of steps) {
    const type = step.step?.case;
    const date = cosmicDate(step.metadata?.createdAt || step.metadata?.startedAt || step.metadata?.completedAt) || fallbackDate;
    if (type === 'userInput' || type === 'plannerResponse') stat.messages.push(date);
    if (type === 'invokeSubagent') {
      const delegation = step.step.value;
      stat.children.push(delegation?.conversationId, ...(delegation?.results || []).map(result => result.conversationId));
    }
  }
  const seen = new Set();
  for (const generator of trajectory.generatorMetadata || []) {
    if (generator.metadata?.case !== 'chatModel') continue;
    const model = generator.metadata.value;
    const usage = model?.usage;
    if (!usage) continue;
    const id = usage.responseId || usage.messageId;
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    const step = steps[generator.stepIndices?.[0]];
    const date = cosmicDate(step?.metadata?.createdAt || step?.metadata?.startedAt) || fallbackDate;
    const cached = tokens(usage.cacheReadTokens);
    const input = tokens(usage.inputTokens) + cached + tokens(usage.cacheWriteTokens);
    const output = tokens(usage.outputTokens) || (tokens(usage.responseOutputTokens) + tokens(usage.thinkingOutputTokens));
    const name = model.modelDisplayName || model.responseModel || model.responseModelFull || '';
    const duration = Number(model.streamingDuration?.seconds || 0) + Number(model.streamingDuration?.nanos || 0) / 1e9;
    const context = model.chatStartMetadata?.contextWindowMetadata;
    const used = tokens(context?.estimatedTokensUsed ?? context?.tokenBreakdown?.totalTokens);
    const limit = tokens(context?.maxContextTokens);
    stat.calls.push({ date, cached, input, output, name, speed: duration > 0 && output > 0 ? output / duration : null, context: limit > 0 ? used / limit : null });
  }
  return stat;
}

function makeCosmicDashboard(host, ui) {
  const e = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value != null) node.textContent = value;
    return node;
  };
  const add = (node, ...children) => { node.append(...children); return node; };
  const { t } = ui;
  let format, percentFormat, dateFormat, dayDateFormat, duration;
  const idPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
  const tabs = [['overview', '▥'], ['models', '◇'], ['quotas', '▱']];
  const palette = ['#a495dc','#8faed9','#84b7bd','#c7a4c6','#b9b6dc','#a4b1c1'];
  const since = days => { const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - days + 1); return date.getTime(); };
  const dayKey = time => { const d = new Date(time); return [d.getFullYear(), d.getMonth(), d.getDate()].join('-'); };
  const compactTokens = value => {
    if (value < 1000) return format.format(value);
    const units = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (let i = 0; i < units.length; i++) {
      const [unit, suffix] = units[i];
      if (value < unit) continue;
      const scaled = value / unit;
      const rounded = Number(scaled.toFixed(scaled >= 100 ? 1 : 2));
      if (rounded >= 1000 && i > 0) return '1' + units[i - 1][1];
      return rounded + suffix;
    }
    return format.format(value);
  };
  const refreshIcon = () => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'cosmic-refresh-icon');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M13.5 8a5.5 5.5 0 1 1-1.3-3.5M12.2 1.8v2.7H9.5');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.4');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    return svg;
  };
  const summaryCache = new Map();
  const quotaStateKey = COSMIC_QUOTA_STATE_KEY;
  const quotaAutoMs = 300000;
  const quotaManualMs = 15000;
  const quotaForceMs = 60000;
  const quotaCacheMaxMs = COSMIC_QUOTA_CACHE_MAX_MS;
  const quotaLimitBackoffMs = 600000;
  const quotaBaseBackoffMs = 30000;
  const quotaMaxBackoffMs = 300000;
  const quotaRateLimitRe = /429|403|401|resource_exhausted|permission_denied|unauthenticated|rate.?limit|too.?many.?requests/i;
  let tab = 'quotas';
  let days = 30;
  let workspace = '';
  let quotas;
  let quotaPending = false;
  let quotaError = false;
  let quotaAt = 0;
  let quotaForceAt = 0;
  let quotaBackoffUntil = 0;
  let quotaRateLimitUntil = 0;
  let quotaFailCount = 0;
  let hostRetries = 0;
  let usageAt = 0;
  let usageForcedAt = 0;
  let usagePending = false;
  let usageError = false;
  let partial = false;
  let records;
  let stopped = false;
  let retry = 0;
  let refreshed = 0;
  let unsubscribeStore = null;
  let subscribedStore = null;
  let lastStoreQuotaTs = 0;

  function readSharedQuota() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const parsed = JSON.parse(localStorage.getItem(quotaStateKey) || 'null');
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch { return null; }
  }
  function syncSharedQuota() {
    const shared = readSharedQuota();
    if (!shared) return;
    const fresher = Number.isFinite(shared.at) && shared.at > quotaAt;
    if (fresher) {
      quotaAt = shared.at;
      quotaBackoffUntil = Number.isFinite(shared.backoffUntil) ? shared.backoffUntil : 0;
      quotaRateLimitUntil = Number.isFinite(shared.rateLimitUntil) ? shared.rateLimitUntil : 0;
      quotaFailCount = Number.isFinite(shared.failCount) ? shared.failCount : 0;
    } else {
      if (Number.isFinite(shared.backoffUntil) && shared.backoffUntil > quotaBackoffUntil) quotaBackoffUntil = shared.backoffUntil;
      if (Number.isFinite(shared.rateLimitUntil) && shared.rateLimitUntil > quotaRateLimitUntil) quotaRateLimitUntil = shared.rateLimitUntil;
      if (Number.isFinite(shared.failCount) && shared.failCount > quotaFailCount) quotaFailCount = shared.failCount;
    }
    if (Number.isFinite(shared.forceAt) && shared.forceAt > quotaForceAt) quotaForceAt = shared.forceAt;
    if (Number.isFinite(shared.manualAt) && shared.manualAt > refreshed) refreshed = shared.manualAt;
    if (Array.isArray(shared.groups) && shared.groups.length && Date.now() - (shared.at || 0) < quotaCacheMaxMs
      && (!quotas || fresher)) {
      quotas = shared.groups;
    }
  }
  function writeSharedQuota(patch) {
    try {
      if (typeof localStorage !== 'undefined') {
        const current = readSharedQuota() || {};
        localStorage.setItem(quotaStateKey, JSON.stringify({ ...current, ...patch }));
      }
    } catch {}
    if (Array.isArray(patch?.groups)) {
      for (const fn of cosmicQuotaListeners) {
        try { fn(patch.groups); } catch {}
      }
    }
  }
  syncSharedQuota();
  const panel = e('section', 'cosmic-dashboard');
  panel.setAttribute('data-cosmic-owned', '');
  const nav = e('div', 'cosmic-tabs');
  nav.setAttribute('role', 'tablist');
  const screen = e('div');
  screen.id = 'cosmic-dashboard-content';
  screen.setAttribute('role', 'tabpanel');
  const buttons = tabs.map(([key, icon], index) => {
    const button = e('button');
    button.type = 'button';
    button.id = 'cosmic-tab-' + key;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', screen.id);
    const mark = e('span', 'cosmic-tab-icon', icon);
    mark.setAttribute('aria-hidden', 'true');
    button.append(mark, e('span'));
    button.onclick = () => switchTab(key);
    button.onkeydown = event => {
      const offset = { ArrowLeft: -1, ArrowRight: 1, Home: -index, End: tabs.length - index - 1 }[event.key];
      if (offset == null) return;
      event.preventDefault();
      const next = (index + offset + tabs.length) % tabs.length;
      switchTab(tabs[next][0]);
      buttons[next].focus();
    };
    nav.append(button);
    return button;
  });
  const tooltip = e('div', 'cosmic-tooltip');
  tooltip.setAttribute('role', 'tooltip');
  panel.append(nav, screen, tooltip);
  let tipTarget = null;
  function hideTooltip() {
    tipTarget = null;
    delete tooltip.dataset.open;
  }
  function showTooltip(target) {
    const text = target?.dataset?.tooltip;
    if (!text) return hideTooltip();
    tipTarget = target;
    tooltip.textContent = text;
    tooltip.dataset.open = 'true';
    if (typeof target.getBoundingClientRect !== 'function' || typeof panel.getBoundingClientRect !== 'function') return;
    const hostRect = panel.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const tipRect = tooltip.getBoundingClientRect();
    const left = Math.max(8, Math.min(hostRect.width - tipRect.width - 8, rect.left - hostRect.left + (rect.width - tipRect.width) / 2));
    const above = rect.top - hostRect.top - tipRect.height - 8;
    tooltip.style.left = left + 'px';
    tooltip.style.top = (above >= 6 ? above : rect.bottom - hostRect.top + 8) + 'px';
  }
  if (typeof screen.addEventListener === 'function') {
    screen.addEventListener('pointerover', event => {
      const target = event.target?.closest?.('[data-tooltip]');
      if (target) showTooltip(target);
    });
    screen.addEventListener('pointerout', event => {
      if (!tipTarget) return;
      if (event.relatedTarget && typeof tipTarget.contains === 'function' && tipTarget.contains(event.relatedTarget)) return;
      if (event.target?.closest?.('[data-tooltip]') === tipTarget) hideTooltip();
    });
    screen.addEventListener('focusin', event => {
      const target = event.target?.closest?.('[data-tooltip]');
      if (target) showTooltip(target);
    });
    screen.addEventListener('focusout', hideTooltip);
    screen.addEventListener('scroll', hideTooltip, true);
  }

  function status(text) { return e('p', 'cosmic-empty', text); }

  function switchTab(key) {
    tab = key;
    render();
    if (key !== 'quotas') void refreshUsage();
    else void refreshQuota();
  }

  function quotaCards() {
    const refresh = e('button', '', t(quotaPending ? 'refreshing' : 'refreshQuota'));
    refresh.type = 'button';
    refresh.disabled = quotaPending;
    refresh.onclick = () => void refreshQuota(true);
    const heading = e('span', 'cosmic-quota-heading', t('quotaRemaining'));
    screen.append(add(e('div', 'cosmic-quota-header'), heading, refresh));
    const grid = e('div', 'cosmic-quota-grid');
    const quotaWindows = [['5h', 'fiveHours'], ['weekly', 'weekly']];
    for (const [name, match] of [
      ['Gemini', /gemini/i],
      ['Claude / GPT', /claude|gpt|3p-/i],
    ]) {
      const candidates = (quotas || []).filter(group =>
        match.test(group.displayName || '') || group.buckets?.some(bucket => match.test(bucket.bucketId || '')));
      const buckets = candidates.flatMap(group => group.buckets || []);
      const data = quotaWindows.map(([key, label]) => {
        const bucket = buckets.find(item => !item.disabled && item.window === key)
          || buckets.find(item => !item.disabled && (key === '5h'
            ? /^5\s*h(?:ours?|r)?$/i.test(item.window || '') || /(?:^|[_:-])5h(?:$|[_:-])/i.test(item.bucketId || '')
            : /^week(?:ly)?$/i.test(item.window || '') || /(?:^|[_:-])weekly(?:$|[_:-])/i.test(item.bucketId || '')));
        const remaining = bucket?.remaining?.case === 'remainingFraction' ? bucket.remaining.value : bucket?.remainingFraction;
        return { label, bucket, percent: Number.isFinite(remaining) && remaining >= 0 && remaining <= 1 ? remaining : null };
      });
      const values = data.map(row => row.percent).filter(n => n !== null);
      const tight = values.length && Math.min(...values) <= 0.35;
      const badge = e('span', 'cosmic-status', t(values.length ? (tight ? 'tight' : 'ample') : 'unavailable'));
      badge.toggleAttribute('data-warning', Boolean(tight));
      const card = add(e('div', 'cosmic-quota-card'), add(e('div', 'cosmic-card-head'), e('strong', '', name), badge));
      card.dataset.pool = name === 'Gemini' ? 'gemini' : 'third-party';
      for (const { label, bucket, percent } of data) {
        const reset = cosmicDate(bucket?.resetTime);
        const remaining = Math.ceil((reset - Date.now()) / 60000);
        const hours = Math.floor(remaining / 60);
        const pct = percent === null ? null : Math.round(percent * 100);
        const amount = e('strong', '', percent === null ? '—' : percentFormat.format(percent));
        if (Number.isFinite(reset) && reset > 0) {
          const timer = remaining <= 0 ? t('awaitingReset') : hours >= 24
            ? [duration.day.format(Math.floor(hours / 24)), duration.hour.format(hours % 24)].join(' ')
            : [hours ? duration.hour.format(hours) : '', duration.minute.format(remaining % 60)].filter(Boolean).join(' ');
          if (pct !== null) amount.append(e('span', 'cosmic-window-reset', ' · ' + timer));
          amount.title = t('resetsAt', dateFormat.format(reset));
        }
        const row = add(e('div', 'cosmic-window'), add(e('div', 'cosmic-window-head'), e('span', '', t(label)), amount));
        if (pct !== null) {
          const fill = e('span');
          fill.style.width = pct + '%';
          fill.toggleAttribute('data-empty', pct === 0);
          const bar = add(e('span', 'cosmic-meter'), fill);
          bar.setAttribute('aria-hidden', 'true');
          bar.toggleAttribute('data-warning', percent <= 0.35);
          row.append(bar);
        }
        card.append(row);
      }
      grid.append(card);
    }
    screen.append(grid);
    if (!quotas && quotaError) screen.append(status(t('quotaMissing')));
    if (quotaError && quotas) screen.append(status(t('quotaStale')));
  }

  const normalizeResetTime = cosmicNormalizeResetTime;
  const mapQuotaGroups = cosmicMapQuotaGroups;
  const readStoreQuota = cosmicReadStoreQuota;
  function countBuckets(groups) {
    return (groups || []).reduce((sum, g) => sum + (g.buckets?.length || 0), 0);
  }
  function hasWeeklyBucket(groups) {
    return (groups || []).some(g => g.buckets?.some(b => !b.disabled
      && (b.window === 'weekly' || /^week(?:ly)?$/i.test(b.window || '') || /(?:^|[_:-])weekly(?:$|[_:-])/i.test(b.bucketId || ''))));
  }
  function syncFromStore(client) {
    const store = client?.getModelQuotaStore?.();
    if (store && store !== subscribedStore && typeof store.subscribe === 'function') {
      unsubscribeStore?.();
      subscribedStore = store;
      unsubscribeStore = store.subscribe(() => {
        if (stopped) return;
        const latest = readStoreQuota(client);
        if (!latest || (latest.ts && latest.ts <= lastStoreQuotaTs && hasWeeklyBucket(quotas))) return;
        lastStoreQuotaTs = latest.ts || Date.now();
        if (!quotas || latest.ts > quotaAt || countBuckets(latest.groups) > countBuckets(quotas)
          || (!hasWeeklyBucket(quotas) && hasWeeklyBucket(latest.groups))) {
          quotas = latest.groups;
          quotaAt = Math.max(quotaAt, lastStoreQuotaTs);
          quotaError = false;
          writeSharedQuota({ at: quotaAt, backoffUntil: 0, rateLimitUntil: 0, failCount: 0, groups: quotas });
          if (tab === 'quotas') render();
        }
      });
    }
    const storeQuota = readStoreQuota(client);
    if (!storeQuota) return false;
    lastStoreQuotaTs = Math.max(lastStoreQuotaTs, storeQuota.ts || 0);
    if (!quotas || storeQuota.ts > quotaAt || countBuckets(storeQuota.groups) > countBuckets(quotas)
      || (!hasWeeklyBucket(quotas) && hasWeeklyBucket(storeQuota.groups))) {
      quotas = storeQuota.groups;
      quotaAt = Math.max(quotaAt, storeQuota.ts || Date.now());
      quotaError = false;
      writeSharedQuota({ at: quotaAt, backoffUntil: 0, rateLimitUntil: 0, failCount: 0, groups: quotas });
      if (tab === 'quotas') render();
      return true;
    }
    return false;
  }

  async function refreshQuota(force = false) {
    if (stopped || quotaPending) return;
    syncSharedQuota();
    const client = host();
    const upgradedFromStore = syncFromStore(client);
    const now = Date.now();
    const missingWeekly = Boolean(quotas && !hasWeeklyBucket(quotas) && typeof client?.retrieveUserQuotaSummary === 'function');
    if (!force) {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (now < quotaBackoffUntil) return;
      if (upgradedFromStore && hasWeeklyBucket(quotas)) return;
      if (!missingWeekly && quotaAt && now - quotaAt < quotaAutoMs) return;
    } else {
      if (now < quotaRateLimitUntil) {
        quotaError = true;
        if (tab === 'quotas') render();
        return;
      }
      if (refreshed && now - refreshed < quotaManualMs) return;
    }
    if (!client) {
      quotaError = true;
      if (!stopped && !quotas && !retry && hostRetries < 2) {
        hostRetries++;
        retry = setTimeout(() => { retry = 0; void refreshQuota(); }, 2000);
      }
      if (tab === 'quotas') render();
      return;
    }
    hostRetries = 0;
    let useForceRefresh = false;
    if (force) {
      refreshed = now;
      useForceRefresh = !quotaForceAt || now - quotaForceAt >= quotaForceMs;
      if (useForceRefresh) quotaForceAt = now;
      writeSharedQuota({ manualAt: refreshed, ...(useForceRefresh ? { forceAt: quotaForceAt } : {}) });
    }
    quotaPending = true;
    if (tab === 'quotas') render();
    const groupsFromUserStatus = statusResponse => {
      const configs = statusResponse?.userStatus?.cascadeModelConfigData?.clientModelConfigs;
      if (!Array.isArray(configs) || !configs.length) return [];
      const currentMs = Date.now();
      const pools = [
        { displayName: 'Gemini', match: /gemini|orchestrator/i, buckets: new Map() },
        { displayName: 'Claude / GPT', match: /claude|gpt|3p-/i, buckets: new Map() },
      ];
      for (const config of configs) {
        if (config?.disabled || !config?.quotaInfo) continue;
        const remaining = Number(config.quotaInfo.remainingFraction);
        if (!Number.isFinite(remaining) || remaining < 0 || remaining > 1) continue;
        const label = String(config.label || '');
        const pool = pools.find(item => item.match.test(label));
        if (!pool) continue;
        const resetTime = normalizeResetTime(config.quotaInfo.resetTime);
        const resetMs = cosmicDate(resetTime);
        const windowKey = Number.isFinite(resetMs) && resetMs - currentMs > 12 * 3600 * 1000 ? 'weekly' : '5h';
        const existing = pool.buckets.get(windowKey);
        if (!existing || remaining < existing.remainingFraction) {
          pool.buckets.set(windowKey, {
            bucketId: (pool.displayName === 'Gemini' ? 'gemini_' : '3p_') + windowKey,
            window: windowKey,
            disabled: false,
            remainingFraction: remaining,
            resetTime,
          });
        }
      }
      return pools
        .filter(pool => pool.buckets.size > 0)
        .map(pool => ({ displayName: pool.displayName, buckets: Array.from(pool.buckets.values()) }));
    };
    try {
      let nextGroups = [];
      if (typeof client.retrieveUserQuotaSummary === 'function') {
        const response = await client.retrieveUserQuotaSummary(useForceRefresh ? { forceRefresh: true } : {}, { timeoutMs: 9000 });
        const data = response.response || response;
        if (Array.isArray(data.groups) && data.groups.length) nextGroups = mapQuotaGroups(data.groups);
      }
      if (!nextGroups.length) {
        const latestStore = readStoreQuota(client);
        if (latestStore?.groups?.length) nextGroups = latestStore.groups;
      }
      if (!nextGroups.length && typeof client.getUserStatus === 'function') {
        const response = await client.getUserStatus({}, { timeoutMs: 9000 });
        const fallbackGroups = groupsFromUserStatus(response.response || response);
        // Never downgrade existing weekly+5h quota data with a 5h-only getUserStatus fallback.
        if (fallbackGroups.length && (!hasWeeklyBucket(quotas) || hasWeeklyBucket(fallbackGroups))) {
          nextGroups = fallbackGroups;
        } else if (hasWeeklyBucket(quotas)) {
          nextGroups = quotas;
        }
      }
      if (!nextGroups.length) throw Error('quota not available');
      quotas = nextGroups;
      quotaAt = Date.now();
      quotaError = false;
      quotaFailCount = 0;
      quotaBackoffUntil = 0;
      quotaRateLimitUntil = 0;
      writeSharedQuota({ at: quotaAt, backoffUntil: 0, rateLimitUntil: 0, failCount: 0, groups: quotas });
    } catch (error) {
      quotaError = true;
      quotaFailCount++;
      const errText = [error?.code, error?.name, error?.message].filter(Boolean).join(' ');
      if (quotaRateLimitRe.test(errText)) {
        // Immediately stop quota RPCs across windows when upstream signals rate-limit or auth denial.
        quotaRateLimitUntil = Date.now() + quotaLimitBackoffMs;
        quotaBackoffUntil = Math.max(quotaBackoffUntil, quotaRateLimitUntil);
        writeSharedQuota({ rateLimitUntil: quotaRateLimitUntil, backoffUntil: quotaBackoffUntil, failCount: quotaFailCount });
      } else {
        const delay = Math.min(quotaMaxBackoffMs, quotaBaseBackoffMs * 2 ** Math.min(quotaFailCount - 1, 4));
        quotaBackoffUntil = Date.now() + delay;
        writeSharedQuota({ backoffUntil: quotaBackoffUntil, failCount: quotaFailCount });
      }
    } finally {
      quotaPending = false;
      if (!stopped && tab === 'quotas') render();
    }
  }

  function usageControls() {
    const range = e('div', 'cosmic-segmented');
    range.setAttribute('role', 'group');
    range.setAttribute('aria-label', t('period'));
    for (const value of [7, 30, 90]) {
      const button = e('button', '', t('lastDays', format.format(value)));
      button.type = 'button';
      button.setAttribute('aria-pressed', String(days === value));
      button.onclick = () => {
        if (days === value) return;
        days = value;
        render();
        void refreshUsage();
      };
      range.append(button);
    }
    const project = e('select');
    project.setAttribute('aria-label', t('workspace'));
    const options = ['', ...new Set((records || []).map(row => row.workspace).filter(Boolean))];
    for (const name of options) {
      const option = e('option', '', name || t('allWorkspaces'));
      option.value = name;
      project.append(option);
    }
    project.value = workspace;
    project.onchange = () => { workspace = project.value; render(); };
    const refresh = e('button', 'cosmic-refresh-btn');
    refresh.type = 'button';
    refresh.disabled = usagePending;
    refresh.dataset.loading = String(usagePending);
    refresh.onclick = () => void refreshUsage(true);
    refresh.append(refreshIcon(), e('span', '', t(usagePending ? 'reading' : 'refreshUsage')));
    screen.append(add(e('div', 'cosmic-filters'), range, project, refresh));
  }

  function usageView() {
    usageControls();
    if (!records) {
      screen.append(status(t(usageError ? 'usageMissing' : 'usageLoading')));
      return;
    }
    const from = since(days);
    const daysData = new Map();
    const models = new Map();
    let messages = 0, main = 0, sub = 0, input = 0, output = 0, cached = 0, sessions = 0;
    for (const row of records) {
      if (workspace && row.workspace !== workspace) continue;
      if (!row.sub && row.date >= from) sessions++;
      for (const date of row.messages) {
        if (date >= from) {
          const key = dayKey(date);
          const group = daysData.get(key) || { messages: 0, tokens: new Map() };
          group.messages++;
          daysData.set(key, group);
          messages++;
        }
      }
      for (const call of row.calls) {
        if (call.date < from) continue;
        input += call.input;
        output += call.output;
        cached += call.cached;
        const sum = call.input + call.output;
        if (row.sub) sub += sum;
        else main += sum;
        const model = models.get(call.name) || { name: call.name, input: 0, output: 0, cached: 0 };
        model.input += call.input;
        model.output += call.output;
        model.cached += call.cached;
        models.set(call.name, model);
        const key = dayKey(call.date);
        const group = daysData.get(key) || { messages: 0, tokens: new Map() };
        group.tokens.set(call.name, (group.tokens.get(call.name) || 0) + sum);
        daysData.set(key, group);
      }
    }
    const rank = Array.from(models.values()).sort((a, b) => b.input + b.output - a.input - a.output);
    const calendar = Array.from({ length: days }, (_, i) => {
      const date = since(days - i);
      return [date, daysData.get(dayKey(date))];
    });
    if (tab === 'overview') {
      const totalTokenCount = input + output;
      const exactTokens = format.format(totalTokenCount);
      const mainSubTotal = main + sub;
      const mainRatio = mainSubTotal > 0 ? main / mainSubTotal : null;
      const subRatio = mainSubTotal > 0 ? sub / mainSubTotal : null;
      const topModelName = rank[0] ? rank[0].name || t('unknownModel') : '—';
      const cards = [
        { key: 'sessions', value: format.format(sessions) },
        { key: 'messages', value: format.format(messages) },
        { key: 'totalTokens', value: compactTokens(totalTokenCount), tooltip: exactTokens, accent: true },
        { key: 'cacheRate', value: input ? percentFormat.format(cached / input) : '—', accent: Boolean(input) },
        { key: 'topModel', value: topModelName, tooltip: rank[0] ? topModelName : '', compact: true },
        {
          key: 'mainSub',
          value: mainRatio !== null ? percentFormat.format(mainRatio) + ' / ' + percentFormat.format(subRatio) : '—',
          split: mainRatio !== null ? [mainRatio, subRatio] : null,
        },
      ];
      const grid = e('div', 'cosmic-stat-grid');
      for (const item of cards) {
        const card = e('div', 'cosmic-stat');
        card.dataset.stat = item.key;
        const figure = e('strong', 'cosmic-stat-value', item.value);
        if (item.accent) figure.dataset.accent = 'true';
        if (item.compact) figure.dataset.compact = 'true';
        if (item.tooltip) {
          figure.dataset.tooltip = item.tooltip;
          figure.setAttribute('aria-label', t(item.key) + ' ' + item.tooltip);
          figure.tabIndex = 0;
        }
        card.append(e('span', 'cosmic-stat-label', t(item.key)), figure);
        if (item.key === 'mainSub') {
          const bar = e('div', 'cosmic-split-bar');
          bar.setAttribute('aria-hidden', 'true');
          if (item.split) {
            const mainPart = e('span', 'cosmic-split-main');
            mainPart.style.width = item.split[0] * 100 + '%';
            const subPart = e('span', 'cosmic-split-sub');
            subPart.style.width = item.split[1] * 100 + '%';
            bar.append(mainPart, subPart);
          }
          card.append(bar);
        }
        grid.append(card);
      }
      const sumTokens = map => Array.from(map?.values() || []).reduce((sum, value) => sum + value, 0);
      const activeCount = calendar.reduce((count, [, data]) => count + (data ? 1 : 0), 0);
      const dayItems = calendar.map(([date, data]) => {
        const msg = data?.messages ?? 0;
        const tok = sumTokens(data?.tokens);
        const tip = dayDateFormat.format(date) + ' · ' + t('messages') + ' ' + format.format(msg) + ' · ' + format.format(tok) + ' Token';
        return { date, data, msg, tok, tip };
      });
      const activityCard = add(
        e('div', 'cosmic-activity'),
        add(
          e('div', 'cosmic-activity-head'),
          e('span', 'cosmic-activity-title', t('dailyActivity')),
          e('span', 'cosmic-activity-count', t('activeSummary', format.format(activeCount), format.format(days))),
        ),
      );
      const tokenTiers = [5_000_000, 15_000_000, 30_000_000];
      const cellLevel = item => {
        if (!item.data || (item.msg <= 0 && item.tok <= 0)) return 0;
        if (item.tok >= tokenTiers[1]) return 3;
        if (item.tok >= tokenTiers[0]) return 2;
        return 1;
      };
      const makeCell = item => {
        const cell = e('span', 'cosmic-heat-cell');
        cell.dataset.level = String(cellLevel(item));
        if (item.tok >= tokenTiers[2]) cell.dataset.peak = 'true';
        cell.tabIndex = 0;
        cell.dataset.tooltip = item.tip;
        cell.setAttribute('aria-label', item.tip);
        return cell;
      };
      const matrix = e('div', 'cosmic-heat-matrix ' + (days === 7 ? 'cosmic-heat-week' : 'cosmic-heat-month'));
      matrix.setAttribute('aria-label', t('dailyActivity'));
      for (const item of dayItems) matrix.append(makeCell(item));
      activityCard.append(matrix);
      screen.append(grid, activityCard);
    } else {
      const graph = e('div', 'cosmic-chart');
      graph.setAttribute('aria-label', t('dailyTokens'));
      const total = map => Array.from(map?.values() || []).reduce((sum, value) => sum + value, 0);
      const max = Math.max(1, ...calendar.map(([,group]) => total(group?.tokens)));
      for (const [date, group] of calendar) {
        const col = e('span');
        const count = total(group?.tokens);
        const dayText = dayDateFormat.format(date);
        const dayTip = dayText + ' · ' + format.format(count) + ' Token';
        col.dataset.tooltip = dayTip;
        col.style.height = count / max * 100 + '%';
        if (count) rank.forEach((model, index) => {
          const value = group.tokens.get(model.name) || 0;
          if (!value) return;
          const slice = e('i');
          const modelName = model.name || t('unknownModel');
          const sliceTip = dayText + ' · ' + modelName + ' · ' + compactTokens(value) + ' Token (' + percentFormat.format(value / count) + ')';
          slice.dataset.tooltip = sliceTip;
          slice.setAttribute('aria-label', sliceTip);
          slice.tabIndex = 0;
          slice.style.height = value / count * 100 + '%';
          slice.style.backgroundColor = palette[index % palette.length];
          col.append(slice);
        });
        graph.append(col);
      }
      screen.append(graph);
      if (rank.length) {
        const list = e('div', 'cosmic-model-list');
        for (const model of rank) list.append(add(e('div', 'cosmic-model'), e('span', '', model.name || t('unknownModel')),
          e('span', '', t('tokenBreakdown', format.format(model.input), format.format(model.output),
            model.input ? percentFormat.format(model.cached / model.input) : '—')
            + ' · ' + percentFormat.format((model.input + model.output) / (input + output || 1)))));
        screen.append(list);
      } else screen.append(status(t('noUsage')));
    }
    if (partial || usageError) screen.append(status(t('partialUsage')));
  }

  async function refreshUsage(force = false) {
    if (stopped || usagePending || (!force && Date.now() - usageAt < 60000)) return;
    if (force && Date.now() - usageForcedAt < 10000) return;
    if (force) usageForcedAt = Date.now();
    usagePending = true;
    if (tab !== 'quotas') render();
    const client = host();
    try {
      if (!client) throw Error('host not ready');
      const source = typeof client.getAllCascadeTrajectories === 'function'
        ? await client.getAllCascadeTrajectories({ excludeSubtrajectories: false })
        : await client.searchConversations({ query: '' }, { timeoutMs: 9000 });
      const decodeWorkspaceName = raw => {
        if (!raw) return '';
        let name = String(raw).replace(/[\\/]+$/, '').split(/[\\/]/).pop() || '';
        for (let i = 0; i < 2 && /%[0-9a-f]{2}/i.test(name); i++) {
          try {
            const decoded = decodeURIComponent(name);
            if (decoded === name) break;
            name = decoded;
          } catch { break; }
        }
        return name;
      };
      const values = source.results
        ? source.results.map(item => ({ ...item, workspaceName: decodeWorkspaceName(item.workspaceName) }))
        : Object.entries(source.trajectorySummaries || {}).map(([id, row]) => ({
            cascadeId: id, workspaceName: decodeWorkspaceName(row.workspaces?.[0]?.workspaceFolderAbsoluteUri),
            lastModifiedTime: row.lastModifiedTime, sub: Boolean(row.trajectoryMetadata?.parentConversationId),
          }));
      const queue = [];
      const scheduled = new Set();
      const cutoff = since(90);
      function enqueue(id, date, name, sub) {
        if (!idPattern.test(id || '') || scheduled.has(id) || date < cutoff) return;
        scheduled.add(id);
        queue.push({ id, date, workspace: name || '', sub: Boolean(sub) });
      }
      for (const item of values) enqueue(item.cascadeId, cosmicDate(item.lastModifiedTime) || Date.now(), item.workspaceName, item.sub);
      const next = [];
      let misses = 0;
      const cap = 250;
      let index = 0;
      async function read() {
        while (index < queue.length && index < cap && !stopped) {
          const row = queue[index++];
          let data = summaryCache.get(row.id);
          try {
            if (!data || data.date !== row.date) {
              const result = await client.getCascadeTrajectory({ cascadeId: row.id }, { timeoutMs: 11000 });
              if (!result.trajectory) throw Error('trajectory missing');
              data = { date: row.date, result: cosmicTrajectory(result.trajectory, row.date), sub: (result.trajectory.parentReferences?.length || 0) > 0 };
              summaryCache.set(row.id, data);
            }
            next.push({ ...row, ...data.result, sub: row.sub || data.sub });
            for (const child of data.result.children) enqueue(child, row.date, row.workspace, true);
          } catch { misses++; }
        }
      }
      await Promise.all([read(), read(), read()]);
      if (stopped) return;
      records = next;
      partial = Boolean(misses || index < queue.length);
      usageAt = Date.now();
      usageError = false;
    } catch {
      usageError = true;
    } finally {
      usagePending = false;
      if (!stopped && tab !== 'quotas') render();
    }
  }

  function render() {
    hideTooltip();
    tabs.forEach(([key], index) => {
      buttons[index].setAttribute('aria-selected', String(key === tab));
      buttons[index].tabIndex = key === tab ? 0 : -1;
    });
    screen.setAttribute('aria-labelledby', 'cosmic-tab-' + tab);
    screen.replaceChildren();
    if (tab === 'quotas') quotaCards();
    else usageView();
  }

  function localize() {
    format = new Intl.NumberFormat(ui.code);
    percentFormat = new Intl.NumberFormat(ui.code, { style: 'percent' });
    dateFormat = new Intl.DateTimeFormat(ui.code, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    dayDateFormat = new Intl.DateTimeFormat(ui.code, { year: 'numeric', month: 'numeric', day: 'numeric' });
    duration = Object.fromEntries(['day', 'hour', 'minute'].map(unit =>
      [unit, new Intl.NumberFormat(ui.code, { style: 'unit', unit, unitDisplay: 'narrow' })]));
    panel.lang = ui.code;
    panel.setAttribute('aria-label', t('usage'));
    tabs.forEach(([key], index) => { buttons[index].lastElementChild.textContent = t(key); });
    render();
  }

  localize();
  return {
    localize,
    update(home) {
      const greeting = home?.querySelector?.('[data-testid="home-greeting"]');
      if (!greeting) { panel.remove(); return; }
      if (panel.previousElementSibling !== greeting) {
        greeting.after(panel);
        if (tab === 'quotas') void refreshQuota();
        else void refreshUsage();
      }
    },
    destroy() { stopped = true; clearTimeout(retry); unsubscribeStore?.(); unsubscribeStore = null; subscribedStore = null; hideTooltip(); panel.remove(); },
  };
}

function makeCosmicComposerTelemetry(host, ui) {
  const chip = document.createElement('div');
  chip.className = 'cosmic-composer-stats';
  chip.setAttribute('data-cosmic-owned', '');
  let card;
  let id = '';
  let timer = 0;
  let request;
  let followUp = false;
  let working = false;
  let suppressed = false;
  let attempts = 0;
  let snapshot;
  let label = '';
  let renderedSignature = '';
  let contextMeter;
  let contextArc;
  let contextLabel;
  let metaSpan;
  let sepSpan;
  let quotaGroups = cosmicReadCachedQuotaGroups();
  let quotaMeter;
  let quotaTopArc;
  let quotaBottomArc;
  let quotaPopover;
  let quotaPopoverHead;
  let quotaRow5h;
  let quotaRow5hLabel;
  let quotaRow5hVal;
  let quotaRowW;
  let quotaRowWLabel;
  let quotaRowWVal;
  let quotaSepSpan;
  let quotaStoreUnsub = null;
  let subscribedQuotaStore = null;
  let lastQuotaStoreTs = 0;
  let lastQuotaSig = '';
  const ringCircumference = 2 * Math.PI * 6.5;
  const quotaHalfArcLen = 6.5 * (144 * Math.PI / 180);
  const listener = new AbortController();

  function onQuotaUpdate(nextGroups) {
    if (!Array.isArray(nextGroups) || !nextGroups.length) return;
    quotaGroups = nextGroups;
    localize();
  }
  cosmicQuotaListeners.add(onQuotaUpdate);

  if (typeof addEventListener === 'function') {
    try {
      addEventListener('storage', event => {
        if (event?.key === COSMIC_QUOTA_STATE_KEY) {
          const cached = cosmicReadCachedQuotaGroups();
          if (cached) {
            quotaGroups = cached;
            localize();
          }
        }
      }, { signal: listener.signal });
    } catch {}
  }

  function syncQuotaFromHost() {
    if (!quotaGroups) {
      const cached = cosmicReadCachedQuotaGroups();
      if (cached) quotaGroups = cached;
    }
    let client = null;
    try { client = host(); } catch { client = null; }
    const store = client?.getModelQuotaStore?.();
    if (store && store !== subscribedQuotaStore && typeof store.subscribe === 'function') {
      quotaStoreUnsub?.();
      subscribedQuotaStore = store;
      quotaStoreUnsub = store.subscribe(() => {
        const latest = cosmicReadStoreQuota(client);
        if (!latest || (latest.ts && latest.ts <= lastQuotaStoreTs && quotaGroups)) return;
        lastQuotaStoreTs = latest.ts || Date.now();
        quotaGroups = latest.groups;
        localize();
      });
    }
    const storeQuota = cosmicReadStoreQuota(client);
    if (storeQuota && (!quotaGroups || (storeQuota.ts && storeQuota.ts > lastQuotaStoreTs))) {
      lastQuotaStoreTs = Math.max(lastQuotaStoreTs, storeQuota.ts || 0);
      quotaGroups = storeQuota.groups;
    }
  }

  function activeModelHint() {
    const trigger = card?.querySelector?.('[data-testid="model-selector-trigger"]');
    return trigger?.dataset?.modelLabel
      || trigger?.getAttribute?.('data-model-label')
      || trigger?.textContent
      || snapshot?.name
      || '';
  }

  function hideQuotaPopover() {
    if (quotaPopover?.dataset) delete quotaPopover.dataset.open;
  }

  function showQuotaPopover() {
    if (!quotaPopover || !quotaMeter) return;
    if (typeof document !== 'undefined' && document.body?.append && !quotaPopover.isConnected) {
      document.body.append(quotaPopover);
    }
    if (quotaPopover.dataset) quotaPopover.dataset.open = 'true';
    if (typeof quotaMeter.getBoundingClientRect !== 'function'
      || typeof quotaPopover.getBoundingClientRect !== 'function'
      || !quotaPopover.style) return;
    const anchor = quotaMeter.getBoundingClientRect();
    const pop = quotaPopover.getBoundingClientRect();
    const vw = typeof innerWidth === 'number' ? innerWidth : 1280;
    const left = Math.max(8, Math.min(vw - pop.width - 8, anchor.left + anchor.width / 2 - pop.width / 2));
    const above = anchor.top - pop.height - 8;
    quotaPopover.style.left = left + 'px';
    quotaPopover.style.top = (above >= 8 ? above : anchor.bottom + 8) + 'px';
  }

  function formatResetCompact(resetMs) {
    if (!Number.isFinite(resetMs) || resetMs <= 0) return '';
    const mins = Math.ceil((resetMs - Date.now()) / 60000);
    if (mins <= 0) return ui.t('awaitingReset');
    const hours = Math.floor(mins / 60);
    if (hours >= 24) {
      const dFmt = new Intl.NumberFormat(ui.code, { style: 'unit', unit: 'day', unitDisplay: 'narrow' });
      const hFmt = new Intl.NumberFormat(ui.code, { style: 'unit', unit: 'hour', unitDisplay: 'narrow' });
      return dFmt.format(Math.floor(hours / 24)) + ' ' + hFmt.format(hours % 24);
    }
    const hFmt = new Intl.NumberFormat(ui.code, { style: 'unit', unit: 'hour', unitDisplay: 'narrow' });
    const mFmt = new Intl.NumberFormat(ui.code, { style: 'unit', unit: 'minute', unitDisplay: 'narrow' });
    return [hours ? hFmt.format(hours) : '', mFmt.format(mins % 60)].filter(Boolean).join(' ');
  }

  function ensureQuotaMeter() {
    if (quotaMeter) return quotaMeter;
    const ns = 'http://www.w3.org/2000/svg';
    const topD = 'M 2.82 6.99 A 6.5 6.5 0 0 1 15.18 6.99';
    const bottomD = 'M 2.82 11.01 A 6.5 6.5 0 0 0 15.18 11.01';
    const dashLen = quotaHalfArcLen.toFixed(2);
    quotaSepSpan = document.createElement('span');
    quotaSepSpan.className = 'cosmic-composer-sep';
    quotaSepSpan.setAttribute('aria-hidden', 'true');
    quotaSepSpan.textContent = '·';
    quotaMeter = document.createElement('span');
    quotaMeter.className = 'cosmic-quota-meter';
    quotaMeter.tabIndex = 0;
    quotaMeter.setAttribute('role', 'status');
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'cosmic-quota-ring');
    svg.setAttribute('viewBox', '0 0 18 18');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('aria-hidden', 'true');
    const makePath = (cls, d, isArc) => {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('class', cls);
      p.setAttribute('d', d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke-width', '2.2');
      p.setAttribute('stroke-linecap', 'round');
      if (isArc) {
        p.setAttribute('stroke-dasharray', dashLen);
        p.setAttribute('stroke-dashoffset', dashLen);
      }
      return p;
    };
    const track5h = makePath('cosmic-quota-track cosmic-quota-track-5h', topD, false);
    const trackW = makePath('cosmic-quota-track cosmic-quota-track-weekly', bottomD, false);
    quotaTopArc = makePath('cosmic-quota-arc cosmic-quota-arc-5h', topD, true);
    quotaBottomArc = makePath('cosmic-quota-arc cosmic-quota-arc-weekly', bottomD, true);
    svg.append(track5h, trackW, quotaTopArc, quotaBottomArc);
    quotaMeter.append(svg);

    quotaPopover = document.createElement('div');
    quotaPopover.className = 'cosmic-quota-popover';
    quotaPopover.setAttribute('data-cosmic-owned', '');
    quotaPopover.setAttribute('role', 'tooltip');
    quotaPopoverHead = document.createElement('div');
    quotaPopoverHead.className = 'cosmic-quota-popover-head';
    const makeRow = winKey => {
      const row = document.createElement('div');
      row.className = 'cosmic-quota-popover-row';
      row.setAttribute('data-window', winKey);
      const dot = document.createElement('i');
      dot.className = 'cosmic-quota-popover-dot';
      dot.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.className = 'cosmic-quota-popover-name';
      const val = document.createElement('strong');
      val.className = 'cosmic-quota-popover-val';
      row.append(dot, name, val);
      return { row, name, val };
    };
    const r5 = makeRow('5h');
    quotaRow5h = r5.row;
    quotaRow5hLabel = r5.name;
    quotaRow5hVal = r5.val;
    const rw = makeRow('weekly');
    quotaRowW = rw.row;
    quotaRowWLabel = rw.name;
    quotaRowWVal = rw.val;
    quotaPopover.append(quotaPopoverHead, quotaRow5h, quotaRowW);

    if (typeof quotaMeter.addEventListener === 'function') {
      quotaMeter.addEventListener('pointerenter', showQuotaPopover, { signal: listener.signal });
      quotaMeter.addEventListener('pointerleave', hideQuotaPopover, { signal: listener.signal });
      quotaMeter.addEventListener('focusin', showQuotaPopover, { signal: listener.signal });
      quotaMeter.addEventListener('focusout', hideQuotaPopover, { signal: listener.signal });
    }
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('scroll', hideQuotaPopover, { capture: true, passive: true, signal: listener.signal });
    }
    return quotaMeter;
  }

  function ensureContextMeter() {
    if (contextMeter) return contextMeter;
    const ns = 'http://www.w3.org/2000/svg';
    metaSpan = document.createElement('span');
    metaSpan.className = 'cosmic-composer-meta';
    sepSpan = document.createElement('span');
    sepSpan.className = 'cosmic-composer-sep';
    sepSpan.setAttribute('aria-hidden', 'true');
    sepSpan.textContent = '·';
    contextMeter = document.createElement('span');
    contextMeter.className = 'cosmic-context-meter';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'cosmic-context-ring');
    svg.setAttribute('viewBox', '0 0 18 18');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('aria-hidden', 'true');
    const track = document.createElementNS(ns, 'circle');
    track.setAttribute('class', 'cosmic-context-track');
    track.setAttribute('cx', '9');
    track.setAttribute('cy', '9');
    track.setAttribute('r', '6.5');
    track.setAttribute('fill', 'none');
    track.setAttribute('stroke-width', '2.2');
    contextArc = document.createElementNS(ns, 'circle');
    contextArc.setAttribute('class', 'cosmic-context-arc');
    contextArc.setAttribute('cx', '9');
    contextArc.setAttribute('cy', '9');
    contextArc.setAttribute('r', '6.5');
    contextArc.setAttribute('fill', 'none');
    contextArc.setAttribute('stroke-width', '2.2');
    contextArc.setAttribute('stroke-dasharray', ringCircumference.toFixed(2));
    contextArc.setAttribute('stroke-dashoffset', ringCircumference.toFixed(2));
    svg.append(track, contextArc);
    contextLabel = document.createElement('span');
    contextLabel.className = 'cosmic-context-label';
    contextMeter.append(svg, contextLabel);
    return contextMeter;
  }

  function localize() {
    chip.lang = ui.code;
    chip.setAttribute('aria-label', ui.t('conversationUsage'));
    const leading = [];
    if (snapshot && snapshot.speed !== null) leading.push(new Intl.NumberFormat(ui.code, {
      minimumFractionDigits: 1, maximumFractionDigits: 1,
    }).format(snapshot.speed) + ' tok/s');
    if (snapshot?.input > 0) leading.push(ui.t('cache', new Intl.NumberFormat(ui.code, {
      style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
    }).format(snapshot.cached / snapshot.input)));
    const hasContext = Boolean(snapshot && snapshot.context !== null && snapshot.context !== undefined);
    const contextRatio = hasContext ? Math.max(0, Math.min(1, snapshot.context)) : null;
    const contextText = hasContext ? ui.t('context', new Intl.NumberFormat(ui.code, {
      style: 'percent',
    }).format(contextRatio)) : '';
    const texts = hasContext ? [...leading, contextText] : leading;
    label = texts.join(' · ');

    const canRenderSvg = typeof document.createElementNS === 'function'
      && typeof chip.replaceChildren === 'function';
    const quotaInfo = canRenderSvg ? cosmicExtractPoolQuota(quotaGroups, activeModelHint()) : null;
    const hasQuota = Boolean(quotaInfo);

    if (canRenderSvg && (hasQuota || hasContext)) {
      let quotaSig = '';
      if (hasQuota) {
        ensureQuotaMeter();
        const pctFmt = new Intl.NumberFormat(ui.code, { style: 'percent' });
        const pct5h = quotaInfo.fiveHour !== null ? pctFmt.format(quotaInfo.fiveHour) : null;
        const pctW = quotaInfo.weekly !== null ? pctFmt.format(quotaInfo.weekly) : null;
        const lvl5h = cosmicQuotaSeverity(quotaInfo.fiveHour);
        const lvlW = cosmicQuotaSeverity(quotaInfo.weekly);
        const worst = cosmicWorstQuotaLevel(lvl5h, lvlW);
        const applyHalfArc = (arc, fraction, lvl) => {
          arc.setAttribute('data-level', lvl);
          if (fraction === null || fraction <= 0) {
            arc.setAttribute('stroke-dashoffset', quotaHalfArcLen.toFixed(2));
            arc.setAttribute('data-empty', 'true');
          } else {
            const visible = Math.max(fraction, 0.04);
            arc.setAttribute('stroke-dashoffset', (quotaHalfArcLen * (1 - visible)).toFixed(2));
            if (typeof arc.removeAttribute === 'function') arc.removeAttribute('data-empty');
            else arc.setAttribute('data-empty', 'false');
          }
        };
        applyHalfArc(quotaTopArc, quotaInfo.fiveHour, lvl5h);
        applyHalfArc(quotaBottomArc, quotaInfo.weekly, lvlW);
        quotaMeter.setAttribute('data-level', worst);
        const fullTitle = quotaInfo.poolName + ' · ' + ui.t('fiveHours') + ' ' + (pct5h ?? '—') + ' · ' + ui.t('weekly') + ' ' + (pctW ?? '—');
        quotaMeter.setAttribute('aria-label', fullTitle);
        const reset5h = formatResetCompact(quotaInfo.fiveHourReset);
        const resetW = formatResetCompact(quotaInfo.weeklyReset);
        quotaPopoverHead.textContent = quotaInfo.poolName;
        quotaRow5h.setAttribute('data-level', lvl5h);
        quotaRow5hLabel.textContent = ui.t('fiveHours');
        quotaRow5hVal.textContent = (pct5h ?? '—') + (reset5h ? ' · ' + reset5h : '');
        quotaRowW.setAttribute('data-level', lvlW);
        quotaRowWLabel.textContent = ui.t('weekly');
        quotaRowWVal.textContent = (pctW ?? '—') + (resetW ? ' · ' + resetW : '');
        quotaSig = quotaInfo.poolName + '|' + (pct5h ?? '') + '|' + (pctW ?? '') + '|' + worst;
      }

      const level = hasContext ? (contextRatio >= 0.85 ? 'high' : contextRatio >= 0.6 ? 'warn' : 'normal') : '';
      const sig = `${label}|${hasContext ? contextRatio.toFixed(4) : ''}|${level}|${quotaSig}`;
      if (renderedSignature !== sig || lastQuotaSig !== quotaSig) {
        renderedSignature = sig;
        lastQuotaSig = quotaSig;
        const nodes = [];
        if (hasQuota) nodes.push(quotaMeter);
        if (hasQuota && (leading.length > 0 || hasContext)) nodes.push(quotaSepSpan);
        if (hasContext) {
          ensureContextMeter();
          const visibleRatio = contextRatio > 0 ? Math.max(contextRatio, 0.03) : 0;
          const offset = ringCircumference * (1 - visibleRatio);
          contextArc.setAttribute('stroke-dashoffset', offset.toFixed(2));
          contextMeter.setAttribute('data-level', level);
          contextLabel.textContent = contextText;
          if (leading.length > 0) {
            metaSpan.textContent = leading.join(' · ');
            nodes.push(metaSpan, sepSpan, contextMeter);
          } else {
            nodes.push(contextMeter);
          }
        } else if (leading.length > 0) {
          if (!metaSpan) {
            metaSpan = document.createElement('span');
            metaSpan.className = 'cosmic-composer-meta';
          }
          metaSpan.textContent = leading.join(' · ');
          nodes.push(metaSpan);
        }
        chip.replaceChildren(...nodes);
      }
    } else {
      renderedSignature = '';
      lastQuotaSig = '';
      if (chip.textContent !== label) chip.textContent = label;
    }
    render();
  }

  function render() {
    const competing = card?.querySelector('#ag-pulse-status-bar,[data-ag-prism-pulse-bar]');
    const toolbar = card?.querySelector('[data-testid="input-box-bottom-toolbar"], .agy-composer-footer');
    const canShowQuota = typeof document.createElementNS === 'function'
      && typeof chip.replaceChildren === 'function'
      && Boolean(cosmicExtractPoolQuota(quotaGroups, activeModelHint()));
    if (competing || !toolbar || (!label && !canShowQuota)) {
      chip.remove();
      return;
    }
    if (toolbar.contains(chip)) return;
    const permissions = toolbar.querySelector('[data-testid="permissions-selector-trigger"]');
    const location = permissions?.parentElement;
    if (location === toolbar) toolbar.insertBefore(chip, permissions);
    else if (location) location.prepend(chip);
    else toolbar.append(chip);
  }

  function schedule(delay = 0) {
    clearTimeout(timer);
    if (!id || document.hidden || !card?.isConnected) return;
    if (request) { followUp = true; return; }
    timer = setTimeout(refresh, delay);
  }

  async function refresh() {
    if (document.hidden || !card?.isConnected) return;
    if (card.querySelector('#ag-pulse-status-bar,[data-ag-prism-pulse-bar]')) return;
    const controller = request = new AbortController();
    let received = false;
    try {
      const client = host();
      if (!client) return;
      const response = await client.getCascadeTrajectory({ cascadeId: id }, {
        timeoutMs: 7000, signal: controller.signal,
      });
      if (request !== controller || document.hidden) return;
      const latest = cosmicTrajectory(response.trajectory || {}, Date.now()).calls.at(-1);
      if (!latest) return;
      received = true;
      snapshot = latest;
      localize();
    } catch {
      // Keep the last available readings while the host reconnects.
    } finally {
      if (request === controller) {
        request = undefined;
        if (followUp) {
          followUp = false;
          schedule();
        } else if (working) schedule(8000);
        else if (!received && attempts++ < 2) schedule(1800);
      }
    }
  }

  function pause() {
    clearTimeout(timer);
    request?.abort();
    request = undefined;
    followUp = false;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else {
      attempts = 0;
      schedule();
    }
  }, { signal: listener.signal });

  return {
    localize,
    update(chat, inputCard, busy) {
      const next = chat?.getAttribute?.('data-cascade-id') || '';
      const competing = Boolean(inputCard?.querySelector?.('#ag-pulse-status-bar,[data-ag-prism-pulse-bar]'));
      if (next === id && inputCard === card) {
        syncQuotaFromHost();
        if (working !== busy || suppressed !== competing) {
          working = busy;
          suppressed = competing;
          attempts = 0;
          if (suppressed) pause();
          else schedule();
        }
        localize();
        return;
      }
      pause();
      id = next;
      card = inputCard;
      working = busy;
      suppressed = competing;
      attempts = 0;
      snapshot = undefined;
      label = '';
      syncQuotaFromHost();
      localize();
      schedule();
    },
    destroy() {
      listener.abort();
      cosmicQuotaListeners.delete(onQuotaUpdate);
      quotaStoreUnsub?.();
      quotaStoreUnsub = null;
      subscribedQuotaStore = null;
      hideQuotaPopover();
      quotaPopover?.remove?.();
      pause();
      chip.remove();
    },
  };
}
