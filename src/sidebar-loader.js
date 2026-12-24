const COSMIC_DOT_ACTIVE_STATUSES = new Set(['thinking', 'streaming', 'running']);
const COSMIC_DOT_IDLE_STATUSES = new Set(['idle', 'done']);
const COSMIC_DOT_ROW_SELECTOR = '[data-testid="conversation-row-sidebar"], .agy-sidebar-row';
const COSMIC_DOT_TIME_RE = /^\s*(?:\d+\s*[smhdw]|now|just now|刚刚|\d+\s*(?:秒|分钟?|小时|天|周)(?:前)?)\s*$/i;
const COSMIC_DOT_SPINNER_SELECTOR = 'svg.animate-spin, [class*="animate-spin"], [class*="animate-pulse"], [class*="animate-bounce"], [class*="animate-ping"], [role="progressbar"], [role="status"], [data-testid*="spinner"], [data-testid*="loading"], [data-testid*="thinking"], [data-testid*="running"], [data-testid*="indicator"], [data-agent-state-dot]';
const COSMIC_DOT_ERROR_SELECTOR = '[data-testid*="error"], [data-error="true"], [data-status="error"], [aria-invalid="true"], .text-destructive';
const COSMIC_DOT_SIDEBAR_SELECTOR = '[data-testid="sidebar-split"] > :first-child';
const COSMIC_DOT_FRAME_MS = 32;
const COSMIC_DOT_STATIC_TIME = 1.25;

const COSMIC_DOT_FALLBACK_DARK = {
  surface: [0, 0, 0, 0],
  border: [0, 0, 0, 0],
  idle: [148, 158, 198, 0.18],
  low: [93, 100, 168, 1],
  mid: [137, 124, 242, 1],
  high: [189, 175, 255, 1],
  peak: [245, 242, 255, 1],
  glow: [154, 134, 255, 0.52],
  glowOpacity: 0.72,
  errorBase: [242, 114, 114, 0.16],
  errorActive: [245, 118, 120, 1],
  errorGlow: [245, 118, 120, 0.42],
};

const COSMIC_DOT_FALLBACK_LIGHT = {
  surface: [0, 0, 0, 0],
  border: [0, 0, 0, 0],
  idle: [156, 174, 210, 0.22],
  low: [200, 218, 245, 1],
  mid: [150, 183, 236, 1],
  high: [122, 162, 230, 1],
  peak: [94, 134, 216, 1],
  glow: [154, 204, 255, 0.42],
  glowOpacity: 0.56,
  errorBase: [185, 58, 72, 0.16],
  errorActive: [217, 63, 82, 1],
  errorGlow: [217, 63, 82, 0.24],
};

const COSMIC_DOT_FALLBACK_AMBER = {
  surface: [0, 0, 0, 0],
  border: [0, 0, 0, 0],
  idle: [168, 92, 54, 0.24],
  low: [163, 59, 34, 1],
  mid: [232, 93, 56, 1],
  high: [255, 148, 102, 1],
  peak: [255, 243, 228, 1],
  glow: [255, 118, 66, 0.58],
  glowOpacity: 0.76,
  errorBase: [242, 114, 114, 0.16],
  errorActive: [245, 118, 120, 1],
  errorGlow: [245, 118, 120, 0.42],
};

function cosmicIsActiveStatus(status) {
  return COSMIC_DOT_ACTIVE_STATUSES.has(status);
}

function cosmicNormalizeRowStatus(raw) {
  if (raw == null) return 'idle';
  const value = String(raw).trim().toLowerCase();
  if (!value) return 'idle';
  if (COSMIC_DOT_ACTIVE_STATUSES.has(value)) return value;
  if (COSMIC_DOT_IDLE_STATUSES.has(value)) return value;
  if (value === 'error') return 'error';
  if (value.includes('thinking') || value.includes('reasoning')) return 'thinking';
  if (value.includes('streaming') || value.includes('generating')) return 'streaming';
  if (value.includes('running') || value.includes('pending') || value.includes('working')
    || value.includes('loading') || value.includes('in_progress') || value.includes('active')) {
    return 'running';
  }
  if (value.includes('error') || value.includes('fail') || value.includes('crash')
    || value.includes('broken') || value.includes('invalid')) {
    return 'error';
  }
  if (value.includes('done') || value.includes('complete') || value.includes('finish')
    || value.includes('success') || value.includes('cancel')) {
    return 'done';
  }
  if (value.includes('idle') || value.includes('ready') || value.includes('inactive')) {
    return 'idle';
  }
  return 'idle';
}

function cosmicParseDotColor(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  const s = raw.trim();
  if (!s) return fallback;
  if (s[0] === '#') {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      if (!Number.isNaN(r + g + b + a)) return [r, g, b, a];
    } else if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if (!Number.isNaN(r + g + b + a)) return [r, g, b, a];
    }
    return fallback;
  }
  const match = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
  if (match) {
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    const a = match[4] !== undefined ? Number(match[4]) : 1;
    if (!Number.isNaN(r + g + b + a)) return [r, g, b, a];
  }
  return fallback;
}

function cosmicDotRgba(color, alphaScale = 1) {
  const a = Math.max(0, Math.min(1, color[3] * alphaScale));
  return 'rgba(' + Math.round(color[0]) + ',' + Math.round(color[1]) + ',' + Math.round(color[2]) + ',' + a.toFixed(3) + ')';
}

function cosmicDotMixColor(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
    a[3] + (b[3] - a[3]) * k,
  ];
}

function cosmicIsLightContext(el, doc) {
  const html = doc?.documentElement;
  if (html?.getAttribute?.('data-theme') === 'cosmic-dawn'
    || html?.getAttribute?.('data-theme') === 'light') {
    return true;
  }
  if (el?.closest?.('[data-theme="cosmic-dawn"], [data-theme="light"]')) return true;
  return false;
}

function cosmicReadDotTokens(el, doc) {
  const palette = el?.getAttribute?.('data-cosmic-dot-palette')
    || doc?.documentElement?.getAttribute?.('data-cosmic-dot-palette')
    || '';
  const isLight = cosmicIsLightContext(el, doc);
  const base = palette === 'amber'
    ? COSMIC_DOT_FALLBACK_AMBER
    : (isLight ? COSMIC_DOT_FALLBACK_LIGHT : COSMIC_DOT_FALLBACK_DARK);
  if (typeof getComputedStyle !== 'function' || !el) return base;
  let style;
  try {
    style = getComputedStyle(el);
  } catch {
    return base;
  }
  if (!style || typeof style.getPropertyValue !== 'function') return base;
  const readColor = (name, fallback) => cosmicParseDotColor(style.getPropertyValue(name), fallback);
  const rawGlowOpacity = parseFloat(style.getPropertyValue('--cosmic-dot-glow-opacity'));
  return {
    surface: readColor('--cosmic-dot-surface', base.surface),
    border: readColor('--cosmic-dot-surface-border', base.border),
    idle: readColor('--cosmic-dot-idle', base.idle),
    low: readColor('--cosmic-dot-low', base.low),
    mid: readColor('--cosmic-dot-mid', base.mid),
    high: readColor('--cosmic-dot-high', base.high),
    peak: readColor('--cosmic-dot-peak', base.peak),
    glow: readColor('--cosmic-dot-glow', base.glow),
    glowOpacity: Number.isFinite(rawGlowOpacity) ? Math.max(0, Math.min(1, rawGlowOpacity)) : base.glowOpacity,
    errorBase: readColor('--cosmic-dot-error-base', base.errorBase),
    errorActive: readColor('--cosmic-dot-error-active', base.errorActive),
    errorGlow: readColor('--cosmic-dot-error-glow', base.errorGlow),
  };
}

function cosmicIsButtonLike(el) {
  if (!el) return false;
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'BUTTON') return true;
  if (el.getAttribute?.('role') === 'button') return true;
  if (el.closest?.('button, [role="button"]')) return true;
  return false;
}

function cosmicHasButtonDescendant(el) {
  if (!el) return false;
  if (cosmicIsButtonLike(el)) return true;
  if (typeof el.querySelector === 'function' && el.querySelector('button, [role="button"]')) return true;
  return false;
}

function cosmicIsDotGridEl(el) {
  if (!el || el.hasAttribute?.('data-cosmic-owned') || cosmicIsButtonLike(el)) return false;
  const checkSvg = svg => {
    if (!svg || svg.closest?.('[data-cosmic-owned]') || cosmicIsButtonLike(svg)) return false;
    const primitives = typeof svg.querySelectorAll === 'function'
      ? Array.from(svg.querySelectorAll('circle, rect'))
      : Array.from(svg.children || []).filter(c => {
          const t = String(c?.tagName || '').toUpperCase();
          return t === 'CIRCLE' || t === 'RECT';
        });
    return primitives.length >= 3 && primitives.length <= 9;
  };
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'SVG' && checkSvg(el)) return true;
  if (typeof el.querySelectorAll === 'function') {
    const svgs = Array.from(el.querySelectorAll('svg'));
    if (svgs.some(checkSvg)) return true;
  }
  const checkDotBox = box => {
    if (!box || box.hasAttribute?.('data-cosmic-owned') || cosmicIsButtonLike(box)) return false;
    if ((box.textContent || '').trim() !== '') return false;
    const kids = Array.from(box.children || []).filter(c => c && !c.hasAttribute?.('data-cosmic-owned'));
    if (kids.length < 3 || kids.length > 9) return false;
    return kids.every(c => {
      const t = String(c.tagName || '').toUpperCase();
      return (t === 'SPAN' || t === 'DIV' || t === 'I') && (c.textContent || '').trim() === '';
    });
  };
  if (checkDotBox(el)) return true;
  if (el.children) {
    const stack = Array.from(el.children);
    let visited = 0;
    while (stack.length && visited < 8) {
      const cur = stack.shift();
      visited++;
      if (!cur || cur.hasAttribute?.('data-cosmic-owned') || cosmicIsButtonLike(cur)) continue;
      if (String(cur.tagName || '').toUpperCase() === 'SVG' && checkSvg(cur)) return true;
      if (checkDotBox(cur)) return true;
      if (cur.children && cur.children.length) {
        for (const ch of cur.children) stack.push(ch);
      }
    }
  }
  return false;
}

function cosmicHasCssAnimation(el) {
  if (!el || typeof getComputedStyle !== 'function') return false;
  const checkOne = node => {
    if (!node || node.hasAttribute?.('data-cosmic-owned') || cosmicIsButtonLike(node)) return false;
    try {
      const st = getComputedStyle(node);
      const name = String(st?.animationName || '').trim().toLowerCase();
      return Boolean(name && name !== 'none');
    } catch {
      return false;
    }
  };
  if (checkOne(el)) return true;
  if (!el.children) return false;
  const stack = Array.from(el.children);
  let visited = 0;
  while (stack.length && visited < 8) {
    const cur = stack.shift();
    visited++;
    if (!cur || cur.hasAttribute?.('data-cosmic-owned') || cosmicIsButtonLike(cur)) continue;
    if (checkOne(cur)) return true;
    if (cur.children && cur.children.length) {
      for (const ch of cur.children) stack.push(ch);
    }
  }
  return false;
}

function cosmicIsIndicatorEl(el) {
  if (!el || el.hasAttribute?.('data-cosmic-owned') || el.closest?.('[data-cosmic-owned]')) return false;
  if (cosmicIsButtonLike(el)) return false;
  if (el.matches?.(COSMIC_DOT_SPINNER_SELECTOR)) return true;
  if (typeof el.querySelector === 'function') {
    const match = el.querySelector(COSMIC_DOT_SPINNER_SELECTOR);
    if (match && !match.closest?.('[data-cosmic-owned]') && !cosmicIsButtonLike(match)) return true;
  }
  if (cosmicIsDotGridEl(el)) return true;
  if (cosmicHasCssAnimation(el)) return true;
  return false;
}

function cosmicRowFlexHost(row) {
  if (!row || !row.children) return row;
  let current = row;
  for (let depth = 0; depth < 3; depth++) {
    const kids = Array.from(current.children || []).filter(node =>
      node && !node.hasAttribute?.('data-cosmic-owned')
      && !node.classList?.contains?.('cosmic-dot-matrix'));
    if (kids.length !== 1) break;
    const only = kids[0];
    const nested = Array.from(only.children || []).filter(node =>
      node && !node.hasAttribute?.('data-cosmic-owned')
      && !node.classList?.contains?.('cosmic-dot-matrix'));
    if (nested.length === 0) break;
    current = only;
  }
  return current;
}

function cosmicInspectStatusObject(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (obj.hasError === true || Boolean(obj.error)) return 'error';
  for (const field of ['status', 'runStatus', 'cascadeStatus', 'state']) {
    if (typeof obj[field] === 'string' && obj[field].trim()) {
      const normalized = cosmicNormalizeRowStatus(obj[field]);
      if (normalized !== 'idle' || /idle|ready|done|complete/i.test(obj[field])) {
        return normalized;
      }
    }
  }
  if (obj.isThinking === true) return 'thinking';
  if (obj.isStreaming === true || obj.isGenerating === true) return 'streaming';
  if (obj.isRunning === true || obj.isLoading === true || obj.working === true) return 'running';
  return null;
}

function cosmicResolveRowStatus(row, options = {}) {
  if (!row) return 'idle';
  // Priority 1: explicit attributes on row
  for (const attr of ['data-cosmic-status', 'data-status', 'data-run-status', 'data-state']) {
    const raw = row.getAttribute?.(attr);
    if (raw) {
      const normalized = cosmicNormalizeRowStatus(raw);
      if (raw.trim().length > 0) return normalized;
    }
  }
  if (row.getAttribute?.('aria-busy') === 'true') return 'running';

  // Priority 2: lightweight React fiber inspection (up to depth 10, including nested conversation/item/summary)
  const fiberKey = Object.keys(row).find(k => k.startsWith('__reactFiber$'));
  if (fiberKey) {
    let node = row[fiberKey];
    for (let depth = 0; node && depth < 10; depth++, node = node.return) {
      const props = node.memoizedProps;
      if (!props || typeof props !== 'object') continue;
      const direct = cosmicInspectStatusObject(props);
      if (direct) return direct;
      for (const nestedKey of ['conversation', 'item', 'summary']) {
        const nested = cosmicInspectStatusObject(props[nestedKey]);
        if (nested) return nested;
      }
    }
  }

  // Priority 3: DOM signals inside row (ignoring Cosmic-owned nodes and buttons)
  if (typeof row.querySelector === 'function') {
    const errEl = row.querySelector(COSMIC_DOT_ERROR_SELECTOR);
    if (errEl && !errEl.closest?.('[data-cosmic-owned]') && !cosmicIsButtonLike(errEl)) return 'error';
  }
  const trailing = cosmicFindTrailingStatusEl(row, false);
  if (trailing && cosmicIsIndicatorEl(trailing)) return 'thinking';
  if (typeof row.querySelectorAll === 'function') {
    const spinEl = row.querySelector?.(COSMIC_DOT_SPINNER_SELECTOR);
    if (spinEl && !spinEl.closest?.('[data-cosmic-owned]') && !cosmicIsButtonLike(spinEl)) return 'thinking';
  }
  const host = cosmicRowFlexHost(row);
  if (host?.children) {
    const kids = Array.from(host.children).filter(node =>
      node && !node.hasAttribute?.('data-cosmic-owned')
      && !node.classList?.contains?.('cosmic-dot-matrix'));
    for (let i = kids.length - 1; i >= 1; i--) {
      if (!cosmicHasButtonDescendant(kids[i]) && cosmicIsDotGridEl(kids[i])) return 'thinking';
    }
  }

  // Priority 4: active selected row synced with composer working state
  const isSelected = row.getAttribute?.('data-selected') === 'true'
    || row.getAttribute?.('aria-selected') === 'true'
    || row.getAttribute?.('aria-current') === 'page';
  if (isSelected && options.working === true) {
    return 'thinking';
  }

  return 'idle';
}

function cosmicDotEnergy(col, row, n, t, status) {
  const cx = (n - 1) * 0.5;
  const cy = (n - 1) * 0.5;
  const maxDist = Math.hypot(cx, cy) || 1;
  const dist = Math.hypot(col - cx, row - cy) / maxDist;
  const breathing = 0.72 + 0.28 * Math.sin(t * 1.9);

  let speed = 1.65;
  let rippleFreq = 2.6;
  let ax = 0;
  let ay = 0;
  let bx = 0;
  let by = 0;
  if (status === 'streaming') {
    speed = 2.55;
    rippleFreq = 3.6;
    ax = cx + Math.sin(t * speed) * cx * 0.85;
    ay = cy + Math.cos(t * speed * 0.78) * cy * 0.82;
    bx = cx + Math.sin(t * speed + 2.5) * cx * 0.65;
    by = cy + Math.cos(t * speed * 0.78 + 2.5) * cy * 0.62;
  } else if (status === 'running') {
    speed = 2.15;
    rippleFreq = 3.0;
    ax = cx + Math.cos(t * speed) * cx * 0.72;
    ay = cy + Math.sin(t * speed) * cy * 0.72;
    bx = cx + Math.cos(t * speed + Math.PI) * cx * 0.52;
    by = cy + Math.sin(t * speed + Math.PI) * cy * 0.52;
  } else {
    // thinking: organic figure-8 serpentine drift matching reference Image 1
    speed = 1.45;
    rippleFreq = 2.35;
    ax = cx + Math.sin(t * speed) * cx * 0.78;
    ay = cy + Math.sin(t * speed * 2.0) * cy * 0.76;
    bx = cx + Math.sin(t * speed - 0.85) * cx * 0.74;
    by = cy + Math.sin((t * speed - 0.85) * 2.0) * cy * 0.72;
  }

  const dA = Math.hypot(col - ax, row - ay) / (n * 0.42);
  const dB = Math.hypot(col - bx, row - by) / (n * 0.48);
  const comet = Math.max(Math.exp(-dA * dA * 2.2), Math.exp(-dB * dB * 2.5) * 0.78);
  const ripple = Math.max(0, Math.sin(dist * Math.PI * 2.2 - t * rippleFreq)) * 0.42;
  const shimmerSeed = Math.sin(col * 12.9898 + row * 78.233 + Math.floor(t * 2.8) * 0.71);
  const shimmer = (0.5 + 0.5 * shimmerSeed) * 0.24;

  const raw = (comet * 0.88 + ripple * 0.58 + shimmer * (comet > 0.25 ? 1 : 0.3)) * breathing;
  return Math.max(0, Math.min(1, raw));
}

function cosmicDotAlertCoords(n) {
  if (n >= 7) {
    return new Set(['3,1', '3,2', '3,3', '3,5']);
  }
  return new Set(['2,0', '2,1', '2,2', '2,4']);
}

function cosmicDetectSystemReducedMotion() {
  try {
    return typeof matchMedia === 'function'
      && Boolean(matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

function createCosmicDotMatrix(options = {}) {
  const doc = options.doc || document;
  let gridSize = options.gridSize === 7 ? 7 : 5;
  let customSize = Number.isFinite(options.size) && options.size > 0 ? options.size : 0;
  let currentStatus = options.status !== undefined
    ? cosmicNormalizeRowStatus(options.status)
    : (options.isLoading === true ? 'running' : 'idle');
  let explicitReduced = options.reducedMotion;
  let tokens = null;

  const el = doc.createElement('span');
  el.className = 'cosmic-dot-matrix';
  el.setAttribute('data-cosmic-owned', '');
  el.setAttribute('aria-hidden', 'true');
  const canvas = doc.createElement('canvas');
  canvas.className = 'cosmic-dot-matrix-canvas';
  el.append(canvas);
  const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

  if (options.palette) el.setAttribute('data-cosmic-dot-palette', options.palette);

  function isReducedMotion() {
    if (explicitReduced !== undefined) return Boolean(explicitReduced);
    if (doc?.documentElement?.getAttribute?.('data-cosmic-motion') === 'static') return true;
    return cosmicDetectSystemReducedMotion();
  }

  function boxPx() {
    if (customSize > 0) return customSize;
    return gridSize === 7 ? 22 : 20;
  }

  function syncCanvasSize() {
    const px = boxPx();
    const dpr = Math.max(1, Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));
    const target = Math.round(px * dpr);
    if (canvas.width !== target || canvas.height !== target) {
      canvas.width = target;
      canvas.height = target;
    }
    if (canvas.style) {
      canvas.style.width = px + 'px';
      canvas.style.height = px + 'px';
    }
    return { px, dpr };
  }

  function syncAttributes() {
    const active = cosmicIsActiveStatus(currentStatus);
    const isError = currentStatus === 'error';
    el.setAttribute('data-grid', String(gridSize));
    el.setAttribute('data-status', currentStatus);
    el.setAttribute('data-active', String(active || isError));
    el.setAttribute('data-reduced-motion', String(isReducedMotion()));
  }

  function refreshTokens() {
    tokens = cosmicReadDotTokens(el, doc);
    return tokens;
  }

  function renderFrame(timeSec = COSMIC_DOT_STATIC_TIME) {
    if (!ctx) return 0;
    const { px, dpr } = syncCanvasSize();
    if (!tokens) refreshTokens();
    if (typeof ctx.setTransform === 'function') ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, px, px);

    const isError = currentStatus === 'error';
    const isActive = cosmicIsActiveStatus(currentStatus);
    if (!isError && !isActive) return 0;

    const pad = gridSize === 7 ? 2.1 : 2.3;
    const span = px - pad * 2;
    const step = span / (gridSize - 1);
    const baseR = gridSize === 7 ? Math.max(0.75, step * 0.27) : Math.max(0.95, step * 0.29);
    const t = isReducedMotion() ? COSMIC_DOT_STATIC_TIME : timeSec;
    const tau = Math.PI * 2;
    let drawnDots = 0;

    if (isError) {
      const alertCoords = cosmicDotAlertCoords(gridSize);
      for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
          const x = pad + col * step;
          const y = pad + row * step;
          const hit = alertCoords.has(col + ',' + row);
          if (hit) {
            ctx.fillStyle = cosmicDotRgba(tokens.errorGlow, 0.72);
            ctx.beginPath();
            ctx.arc(x, y, baseR * 1.95, 0, tau);
            ctx.fill();
            ctx.fillStyle = cosmicDotRgba(tokens.errorActive, 1);
            ctx.beginPath();
            ctx.arc(x, y, baseR * 1.15, 0, tau);
            ctx.fill();
          } else {
            ctx.fillStyle = cosmicDotRgba(tokens.errorBase, 1);
            ctx.beginPath();
            ctx.arc(x, y, baseR * 0.9, 0, tau);
            ctx.fill();
          }
          drawnDots++;
        }
      }
      return drawnDots;
    }

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const x = pad + col * step;
        const y = pad + row * step;
        const energy = cosmicDotEnergy(col, row, gridSize, t, currentStatus);
        if (energy <= 0.14) {
          ctx.fillStyle = cosmicDotRgba(tokens.idle, 1);
          ctx.beginPath();
          ctx.arc(x, y, baseR * 0.88, 0, tau);
          ctx.fill();
          drawnDots++;
          continue;
        }
        if (energy > 0.34) {
          const glowStrength = ((energy - 0.34) / 0.66) * tokens.glowOpacity;
          ctx.fillStyle = cosmicDotRgba(tokens.glow, glowStrength * 0.09);
          ctx.beginPath();
          ctx.arc(x, y, baseR * (1.92 + energy * 0.24), 0, tau);
          ctx.fill();
          ctx.fillStyle = cosmicDotRgba(tokens.glow, glowStrength * 0.18);
          ctx.beginPath();
          ctx.arc(x, y, baseR * (1.56 + energy * 0.20), 0, tau);
          ctx.fill();
          ctx.fillStyle = cosmicDotRgba(tokens.glow, glowStrength * 0.30);
          ctx.beginPath();
          ctx.arc(x, y, baseR * (1.28 + energy * 0.16), 0, tau);
          ctx.fill();
        }
        let dotColor;
        if (energy < 0.45) {
          dotColor = cosmicDotMixColor(tokens.idle, tokens.low, (energy - 0.14) / 0.31);
        } else if (energy < 0.72) {
          dotColor = cosmicDotMixColor(tokens.low, tokens.mid, (energy - 0.45) / 0.27);
        } else if (energy < 0.9) {
          dotColor = cosmicDotMixColor(tokens.mid, tokens.high, (energy - 0.72) / 0.18);
        } else {
          dotColor = cosmicDotMixColor(tokens.high, tokens.peak, (energy - 0.9) / 0.1);
        }
        const radius = baseR * (0.88 + 0.18 * energy);
        ctx.fillStyle = cosmicDotRgba(dotColor, 1);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, tau);
        ctx.fill();
        if (energy > 0.72) {
          const glintAlpha = ((energy - 0.72) / 0.28) * 0.68;
          ctx.fillStyle = 'rgba(255,255,255,' + glintAlpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(x, y, baseR * 0.38, 0, tau);
          ctx.fill();
        }
        drawnDots++;
      }
    }
    return drawnDots;
  }

  function setStatus(nextStatus) {
    const normalized = cosmicNormalizeRowStatus(nextStatus);
    if (normalized === currentStatus && el.getAttribute('data-status') === normalized) {
      return currentStatus;
    }
    currentStatus = normalized;
    syncAttributes();
    renderFrame(COSMIC_DOT_STATIC_TIME);
    return currentStatus;
  }

  function setGridSize(nextSize) {
    const size = nextSize === 7 ? 7 : 5;
    if (size === gridSize) return gridSize;
    gridSize = size;
    syncAttributes();
    renderFrame(COSMIC_DOT_STATIC_TIME);
    return gridSize;
  }

  function setPalette(palette) {
    if (palette) el.setAttribute('data-cosmic-dot-palette', palette);
    else el.removeAttribute('data-cosmic-dot-palette');
    refreshTokens();
    renderFrame(COSMIC_DOT_STATIC_TIME);
  }

  function setReducedMotion(value) {
    explicitReduced = value;
    syncAttributes();
    renderFrame(COSMIC_DOT_STATIC_TIME);
  }

  syncAttributes();
  renderFrame(COSMIC_DOT_STATIC_TIME);

  return {
    el,
    canvas,
    setStatus,
    setGridSize,
    setPalette,
    setReducedMotion,
    getStatus: () => currentStatus,
    isLoading: () => cosmicIsActiveStatus(currentStatus),
    refreshTokens() {
      const next = refreshTokens();
      renderFrame(COSMIC_DOT_STATIC_TIME);
      return next;
    },
    renderFrame,
    destroy() {
      if (ctx && typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, canvas.width || 0, canvas.height || 0);
      el.remove?.();
      tokens = null;
    },
  };
}

function cosmicFindNativeStatusSlot(row) {
  if (!row) return null;
  if (typeof row.querySelector === 'function') {
    const direct = row.querySelector('.agy-row-status');
    if (direct && !direct.closest?.('[data-cosmic-owned]') && !cosmicHasButtonDescendant(direct)) {
      return direct;
    }
  }
  const stack = Array.from(row.children || []);
  let visited = 0;
  while (stack.length && visited < 32) {
    const cur = stack.shift();
    visited++;
    if (!cur || cur.hasAttribute?.('data-cosmic-owned')) continue;
    if (cur.classList?.contains?.('agy-row-status') && !cosmicHasButtonDescendant(cur)) {
      return cur;
    }
    if (cur.children?.length) {
      for (const ch of cur.children) stack.push(ch);
    }
  }
  return null;
}

function cosmicFindNestedIndicatorEl(container) {
  if (!container || container.hasAttribute?.('data-cosmic-owned') || cosmicIsButtonLike(container)) return null;
  const stack = Array.from(container.children || []);
  let visited = 0;
  while (stack.length && visited < 24) {
    const cur = stack.shift();
    visited++;
    if (!cur || cur.hasAttribute?.('data-cosmic-owned') || cosmicIsButtonLike(cur)) continue;
    if (!cosmicHasButtonDescendant(cur) && cosmicIsIndicatorEl(cur)) return cur;
    if (cur.children?.length) {
      for (const ch of cur.children) stack.push(ch);
    }
  }
  return null;
}

function cosmicFindTrailingStatusEl(row, allowFallback = false) {
  const nativeSlot = cosmicFindNativeStatusSlot(row);
  if (nativeSlot) {
    if (cosmicIsIndicatorEl(nativeSlot)) return nativeSlot;
    const text = (nativeSlot.textContent || '').trim();
    if (COSMIC_DOT_TIME_RE.test(text) || allowFallback) return nativeSlot;
  }

  const host = cosmicRowFlexHost(row);
  if (!host || !host.children) return null;
  const kids = Array.from(host.children).filter(node =>
    node && !node.hasAttribute?.('data-cosmic-owned')
    && !node.classList?.contains?.('cosmic-dot-matrix'));
  if (kids.length < 2) return null;

  // Priority 1: non-button active indicator (spinner, 2x2 dot grid, animated element)
  for (let i = kids.length - 1; i >= 1; i--) {
    const child = kids[i];
    if (cosmicHasButtonDescendant(child)) {
      const nested = cosmicFindNestedIndicatorEl(child);
      if (nested) return nested;
      continue;
    }
    if (cosmicIsIndicatorEl(child)) return child;
  }

  // Priority 2: trailing relative timestamp (e.g. "15m")
  for (let i = kids.length - 1; i >= 1; i--) {
    const child = kids[i];
    if (cosmicHasButtonDescendant(child)) continue;
    const text = (child.textContent || '').trim();
    if (COSMIC_DOT_TIME_RE.test(text)) return child;
  }

  // Priority 3: when row is already known to be active/error, hide rightmost short/empty non-button child
  if (allowFallback) {
    for (let i = kids.length - 1; i >= 1; i--) {
      const child = kids[i];
      if (cosmicHasButtonDescendant(child)) continue;
      const text = (child.textContent || '').trim();
      if (text.length <= 16) return child;
    }
  }
  return null;
}

function makeCosmicSidebarLoader(options = {}) {
  const doc = options.doc || document;
  const entries = new Map();
  let working = false;
  let rafId = 0;
  let lastFrameAt = 0;
  let destroyed = false;
  let mediaQuery = null;
  let themeObserver = null;
  let sidebarObserver = null;
  let sidebarRoot = null;
  let scanTimer = 0;
  const listener = typeof AbortController === 'function' ? new AbortController() : null;
  const signal = listener?.signal;

  try {
    if (typeof matchMedia === 'function') {
      mediaQuery = matchMedia('(prefers-reduced-motion: reduce)');
    }
  } catch {
    mediaQuery = null;
  }

  function isReducedMotion() {
    if (doc?.documentElement?.getAttribute?.('data-cosmic-motion') === 'static') return true;
    return Boolean(mediaQuery?.matches);
  }

  function hasAnimatingEntry() {
    if (doc.hidden || isReducedMotion()) return false;
    for (const entry of entries.values()) {
      if (entry.widget.isLoading()) return true;
    }
    return false;
  }

  function stopLoop() {
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
  }

  function tick(now) {
    rafId = 0;
    if (destroyed || doc.hidden || isReducedMotion()) return;
    if (!lastFrameAt || now - lastFrameAt >= COSMIC_DOT_FRAME_MS) {
      lastFrameAt = now;
      const t = (now || 0) / 1000;
      for (const entry of entries.values()) {
        if (entry.widget.isLoading()) {
          try {
            entry.widget.renderFrame(t);
          } catch {}
        }
      }
    }
    if (hasAnimatingEntry() && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(tick);
    }
  }

  function ensureLoop() {
    if (destroyed || rafId || !hasAnimatingEntry()) {
      if (!hasAnimatingEntry()) stopLoop();
      return;
    }
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(tick);
    }
  }

  function clearRowReplacement(entry) {
    if (entry.replacedEl) {
      entry.replacedEl.removeAttribute?.('data-cosmic-status-replaced');
      entry.replacedEl = null;
    }
    entry.row.removeAttribute?.('data-cosmic-row-active');
  }

  function applyRowStatus(entry, nextStatus) {
    const normalized = cosmicNormalizeRowStatus(nextStatus);
    const active = cosmicIsActiveStatus(normalized) || normalized === 'error';
    entry.widget.setStatus(normalized);
    if (active) {
      const target = cosmicFindTrailingStatusEl(entry.row, true);
      if (entry.replacedEl && entry.replacedEl !== target) {
        entry.replacedEl.removeAttribute?.('data-cosmic-status-replaced');
      }
      entry.replacedEl = target;
      if (target) target.setAttribute?.('data-cosmic-status-replaced', 'true');
      entry.row.setAttribute?.('data-cosmic-row-active', 'true');
    } else {
      clearRowReplacement(entry);
    }
    ensureLoop();
  }

  function mountRow(row) {
    const nativeSlot = cosmicFindNativeStatusSlot(row);
    const host = nativeSlot?.parentElement || cosmicRowFlexHost(row);
    let entry = entries.get(row);
    if (!entry) {
      const widget = createCosmicDotMatrix({ doc, gridSize: options.gridSize || 5, status: 'idle' });
      entry = { row, host, widget, replacedEl: null };
      entries.set(row, entry);
      if (typeof host.append === 'function') host.append(widget.el);
    } else if (entry.widget.el.parentElement !== host) {
      entry.host = host;
      if (typeof host.append === 'function') host.append(entry.widget.el);
    }
    return entry;
  }

  function isOwnedMutationNode(node) {
    if (!node) return false;
    return Boolean(node.hasAttribute?.('data-cosmic-owned') || node.closest?.('[data-cosmic-owned]'));
  }

  function scheduleScan() {
    if (destroyed || scanTimer) return;
    if (typeof setTimeout === 'function') {
      scanTimer = setTimeout(() => {
        scanTimer = 0;
        if (!destroyed) scan();
      }, 50);
    } else {
      scan();
    }
  }

  function bindSidebarObserver() {
    if (typeof MutationObserver !== 'function' || destroyed) return;
    const nextRoot = (typeof doc.querySelector === 'function' ? doc.querySelector(COSMIC_DOT_SIDEBAR_SELECTOR) : null)
      || doc.body
      || null;
    if (!nextRoot || nextRoot === sidebarRoot) return;
    sidebarObserver?.disconnect();
    sidebarRoot = nextRoot;
    try {
      sidebarObserver = new MutationObserver(records => {
        if (destroyed) return;
        const list = Array.isArray(records) ? records : [];
        const relevant = list.length === 0 || list.some(record => {
          if (isOwnedMutationNode(record.target)) return false;
          if (record.type === 'attributes') {
            if (record.attributeName === 'data-cosmic-row-active'
              || record.attributeName === 'data-cosmic-status-replaced') return false;
            return true;
          }
          const changed = [...Array.from(record.addedNodes || []), ...Array.from(record.removedNodes || [])];
          return changed.length === 0 || changed.some(n => !isOwnedMutationNode(n));
        });
        if (relevant) scheduleScan();
      });
      sidebarObserver.observe(sidebarRoot, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
          'class', 'style', 'data-selected', 'aria-selected', 'aria-current',
          'aria-busy', 'data-status', 'data-run-status', 'data-state', 'data-cosmic-status',
        ],
      });
    } catch {}
  }

  function scan() {
    if (destroyed) return;
    bindSidebarObserver();
    const rows = typeof doc.querySelectorAll === 'function'
      ? Array.from(doc.querySelectorAll(COSMIC_DOT_ROW_SELECTOR))
      : [];
    const seen = new Set(rows);
    for (const [row, entry] of entries) {
      if (!seen.has(row) || row.isConnected === false) {
        clearRowReplacement(entry);
        entry.widget.destroy();
        entries.delete(row);
      }
    }
    for (const row of rows) {
      try {
        const entry = mountRow(row);
        const status = cosmicResolveRowStatus(row, { working });
        applyRowStatus(entry, status);
      } catch {}
    }
    ensureLoop();
  }

  function setRowStatus(row, status) {
    if (destroyed || !row) return;
    try {
      const entry = mountRow(row);
      applyRowStatus(entry, status);
    } catch {}
  }

  function refreshAllTokens() {
    for (const entry of entries.values()) {
      try {
        entry.widget.setReducedMotion(isReducedMotion() ? true : undefined);
        entry.widget.refreshTokens();
      } catch {}
    }
    ensureLoop();
  }

  function onVisibilityChange() {
    if (doc.hidden) stopLoop();
    else ensureLoop();
  }

  if (typeof doc.addEventListener === 'function') {
    try {
      doc.addEventListener('visibilitychange', onVisibilityChange, signal ? { signal } : undefined);
    } catch {}
  }

  if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
    try {
      mediaQuery.addEventListener('change', refreshAllTokens, signal ? { signal } : undefined);
    } catch {}
  }

  if (typeof MutationObserver === 'function' && doc.documentElement) {
    try {
      themeObserver = new MutationObserver(() => {
        if (!destroyed) refreshAllTokens();
      });
      themeObserver.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-cosmic-motion', 'data-cosmic-dot-palette', 'class'],
      });
      if (doc.body) {
        themeObserver.observe(doc.body, {
          attributes: true,
          attributeFilter: ['class', 'data-agy-theme'],
        });
      }
    } catch {}
  }

  scan();

  return {
    update(isWorking) {
      working = Boolean(isWorking);
      scan();
    },
    scan,
    setRowStatus,
    destroy() {
      destroyed = true;
      stopLoop();
      if (scanTimer && typeof clearTimeout === 'function') {
        clearTimeout(scanTimer);
        scanTimer = 0;
      }
      listener?.abort();
      themeObserver?.disconnect();
      themeObserver = null;
      sidebarObserver?.disconnect();
      sidebarObserver = null;
      sidebarRoot = null;
      for (const entry of entries.values()) {
        clearRowReplacement(entry);
        entry.widget.destroy();
      }
      entries.clear();
    },
  };
}
