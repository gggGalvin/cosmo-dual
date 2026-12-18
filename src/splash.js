const COSMIC_SPLASH_DURATION = 5;
const COSMIC_SPLASH_VIEW = { x: 35, y: 31, width: 368, height: 243 };

function cosmicEase(start, end, time) {
  const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return progress * progress * (3 - 2 * progress);
}

function makeCosmicBrand(doc, initialDawn = false) {
  function svg(name, attributes, parent) {
    const node = doc.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
  }
  function setStops(node, stops) {
    const existing = Array.from(node.children || []);
    for (let i = 0; i < stops.length; i++) {
      const [offset, color, opacity = 1] = stops[i];
      const stop = existing[i] || svg('stop', {}, node);
      stop.setAttribute('offset', offset);
      stop.setAttribute('stop-color', color);
      stop.setAttribute('stop-opacity', opacity);
    }
    for (let i = existing.length - 1; i >= stops.length; i--) existing[i].remove();
  }
  function gradient(parent, name, attributes, stops) {
    const node = svg(name, attributes, parent);
    setStops(node, stops);
    return node;
  }

  const { x, y, width, height } = COSMIC_SPLASH_VIEW;
  const art = svg('svg', { viewBox: [x, y, width, height].join(' '), 'aria-hidden': 'true' });
  const defs = svg('defs', {}, art);
  const inkGrad = gradient(defs, 'linearGradient', { id: 'cosmic-splash-ink', x1: '.18', y1: '0', x2: '.82', y2: '1' }, []);
  const rimGrad = gradient(defs, 'linearGradient', { id: 'cosmic-splash-rim', x1: '0', y1: '0', x2: '1', y2: '1' }, [
    [0, '#ffffff', .76], [.48, '#b9dcff', .34], [1, '#ffffff', .64],
  ]);
  const orbitGrad = gradient(defs, 'linearGradient', { id: 'cosmic-splash-orbit', x1: '0', x2: '1', y1: '0', y2: '0' }, []);
  const typeGrad = gradient(defs, 'linearGradient', { id: 'cosmic-splash-type', x1: '0', x2: '1' }, []);
  const haloGrad = gradient(defs, 'radialGradient', { id: 'cosmic-splash-halo' }, []);
  const sparkGrad = gradient(defs, 'radialGradient', { id: 'cosmic-splash-spark' }, []);

  const floating = svg('g', {}, art);
  const halo = svg('ellipse', { cx: 219, cy: 106, rx: 157, ry: 101, fill: 'url(#cosmic-splash-halo)' }, floating);
  const orbital = svg('g', { transform: 'rotate(-26 219 102)' }, floating);
  const orbit = svg('path', {
    d: 'M83 102 A136 28 0 1 1 355 102 A136 28 0 1 1 83 102',
    pathLength: 1, fill: 'none', stroke: 'url(#cosmic-splash-orbit)', 'stroke-width': 1.45,
    'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'stroke-linecap': 'round',
  }, orbital);
  const orbitBloom = svg('path', {
    d: orbit.getAttribute('d'), fill: 'none', pathLength: 1, stroke: '#c9bdff',
    'stroke-width': 4.8, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1,
    'stroke-linecap': 'round', class: 'cosmic-splash-orbit-bloom',
  }, orbital);
  const spark = svg('g', { opacity: 0 }, orbital);
  const trail = Array.from({ length: 6 }, (_, index) => svg('circle', {
    r: 1.05 * (1 - index / 7), fill: '#ecdfff', opacity: .72 * (1 - index / 6) ** 2,
  }, spark));
  const sparkGlow = svg('ellipse', { rx: 15, ry: 6, fill: 'url(#cosmic-splash-spark)' }, spark);
  const mark = svg('path', {
    d: 'M173 147 C185 133 190 108 195 91 C200 74 206 66 218 66 C231 66 237 79 242 96 C247 116 252 133 264 147 C267 151 264 155 259 152 C243 144 232 113 218 113 C202 112 193 142 178 152 C174 155 169 152 173 147 Z',
    fill: 'url(#cosmic-splash-ink)', stroke: '#d8c7fc', 'stroke-width': .65, 'stroke-opacity': 0,
  }, floating);
  const scanGradient = gradient(defs, 'linearGradient', {
    id: 'cosmic-splash-scan', gradientUnits: 'userSpaceOnUse', x1: 171, y1: 78, x2: 230, y2: 140,
  }, [[0, '#fbf5ff', 0], [.48, '#fbf5ff', .57], [.55, '#e5dcff', .22], [1, '#d4dcff', 0]]);
  const scan = svg('path', { d: mark.getAttribute('d'), fill: 'url(#cosmic-splash-scan)' }, floating);
  const word = svg('text', {
    x: 219, y: 256, 'text-anchor': 'middle', 'font-size': 72, 'font-weight': 430,
    'font-family': 'system-ui, sans-serif', textLength: 344, lengthAdjust: 'spacingAndGlyphs',
    fill: 'url(#cosmic-splash-type)', class: 'cosmic-splash-wordmark',
  }, art);
  word.textContent = 'Antigravity';

  let dawnMode = Boolean(initialDawn);
  function setTheme(dawn) {
    dawnMode = Boolean(dawn);
    setStops(inkGrad, dawnMode
      ? [[0, '#7668E8'], [.48, '#5146A8'], [1, '#70C9FF']]
      : [[0, '#f4ecff'], [.38, '#e3d7fa'], [1, '#8f79bf']]);
    setStops(orbitGrad, dawnMode
      ? [[0, '#A99BFF', .24], [.36, '#A99BFF', .68], [.70, '#B9DCFF', .88], [.90, '#FFFFFF', .96], [1, '#B9DCFF', .72]]
      : [[0, '#b9a5e8', .13], [.54, '#b9a5e8', .42], [1, '#e5d6ff', .78]]);
    setStops(typeGrad, dawnMode
      ? [[0, '#5146A8'], [.50, '#7668E8'], [1, '#6289ED']]
      : [[0, '#f1e8ff'], [1, '#b7a4e0']]);
    setStops(haloGrad, dawnMode
      ? [[0, '#ffffff', .68], [.34, '#ebf6ff', .36], [.68, '#dfdafa', .12], [1, '#d6e6fb', 0]]
      : [[0, '#dfceff', .49], [.26, '#b39aef', .26], [.65, '#8896ef', .075], [1, '#8896ef', 0]]);
    setStops(sparkGrad, dawnMode
      ? [[0, '#ffffff', .98], [.24, '#d8f0ff', .72], [.58, '#b9dcff', .32], [1, '#a99bff', 0]]
      : [[0, '#fff3ff', .95], [.24, '#dbc7ff', .56], [1, '#c0a4ff', 0]]);
    orbitBloom.setAttribute('stroke', dawnMode ? '#B9DCFF' : '#c9bdff');
    mark.setAttribute('stroke', dawnMode ? 'url(#cosmic-splash-rim)' : '#d8c7fc');
    mark.setAttribute('stroke-width', dawnMode ? '1.05' : '.65');
    for (const dot of trail) dot.setAttribute('fill', dawnMode ? '#B9DCFF' : '#ecdfff');
  }
  setTheme(initialDawn);

  const orbitLength = orbit.getTotalLength();
  const positions = Array.from({ length: 360 }, (_, index) => orbit.getPointAtLength(index / 360 * orbitLength));
  const outlineLength = mark.getTotalLength();
  const outline = Array.from({ length: 96 }, (_, index) => mark.getPointAtLength(index / 96 * outlineLength));

  let lastLift = '';
  let lastHalo = '';
  let lastSolid = -1;
  let lastMarkStroke = -1;
  let lastOrbitOpacity = -1;
  let lastOrbitDash = -1;
  let lastBloomOpacity = -1;
  let lastScanOpacity = -1;
  let lastSparkOpacity = -1;
  let lastLettering = -1;

  function draw(time) {
    const outlineAlpha = cosmicEase(1.86, 2.23, time);
    const solidAlpha = cosmicEase(2.25, 3.01, time);
    const orbitProgress = cosmicEase(1.89, 2.98, time);
    const lift = time >= 2.9 ? cosmicEase(2.9, 3.5, time) * 4.3 * Math.sin((time - 2.75) * 2.3) : 0;
    const pulse = time >= 1.8 && time <= 3.6 ? Math.exp(-((time - 2.66) ** 2) / .14) * outlineAlpha : 0;

    const liftStr = (Math.round(lift * 5) / 5).toFixed(1);
    if (liftStr !== lastLift) {
      lastLift = liftStr;
      floating.setAttribute('transform', 'translate(0 ' + liftStr + ')');
    }
    const haloStr = (.67 * pulse + solidAlpha * (.22 + .08 * Math.sin(time * 2.1))).toFixed(2);
    if (haloStr !== lastHalo) {
      lastHalo = haloStr;
      halo.style.opacity = haloStr;
    }
    if (solidAlpha !== lastSolid) {
      lastSolid = solidAlpha;
      mark.style.fillOpacity = solidAlpha;
    }
    const strokeOpacity = .82 * outlineAlpha * (1 - solidAlpha) + (dawnMode ? .62 : .10) * solidAlpha;
    if (Math.abs(strokeOpacity - lastMarkStroke) > .002) {
      lastMarkStroke = strokeOpacity;
      mark.setAttribute('stroke-opacity', strokeOpacity.toFixed(3));
    }
    const orbitOpacity = cosmicEase(1.89, 2.1, time);
    if (orbitOpacity !== lastOrbitOpacity) {
      lastOrbitOpacity = orbitOpacity;
      orbit.style.opacity = orbitOpacity;
    }
    const dashOffset = 1 - orbitProgress;
    if (dashOffset !== lastOrbitDash) {
      lastOrbitDash = dashOffset;
      orbit.setAttribute('stroke-dashoffset', dashOffset);
      orbitBloom.setAttribute('stroke-dashoffset', dashOffset);
    }
    const bloomOpacity = .34 * pulse + .09 * solidAlpha;
    if (Math.abs(bloomOpacity - lastBloomOpacity) > .002) {
      lastBloomOpacity = bloomOpacity;
      orbitBloom.style.opacity = bloomOpacity.toFixed(3);
    }
    const scanOpacity = time <= 3.6 ? solidAlpha * (1 - cosmicEase(3.22, 3.57, time)) : 0;
    if (scanOpacity > 0.001) {
      scanGradient.setAttribute('gradientTransform', 'translate(' + (-74 + 161 * cosmicEase(2.63, 3.57, time)).toFixed(1) + ' 0)');
    }
    if (scanOpacity !== lastScanOpacity) {
      lastScanOpacity = scanOpacity;
      scan.style.opacity = scanOpacity;
    }
    const sparkOpacity = cosmicEase(2.02, 2.30, time);
    if (sparkOpacity !== lastSparkOpacity) {
      lastSparkOpacity = sparkOpacity;
      spark.setAttribute('opacity', sparkOpacity);
    }
    if (sparkOpacity > 0.001) {
      const distance = orbitProgress * .92 + Math.max(0, time - 2.98) * .15;
      for (let i = 0; i < trail.length; i++) {
        const offset = distance - i * .0031;
        const sample = ((offset % 1 + 1) % 1) * positions.length;
        const index = Math.floor(sample);
        const point = positions[index];
        const next = positions[(index + 1) % positions.length];
        const frac = sample - index;
        const px = point.x + (next.x - point.x) * frac;
        const py = point.y + (next.y - point.y) * frac;
        trail[i].setAttribute('cx', px.toFixed(1));
        trail[i].setAttribute('cy', py.toFixed(1));
        if (i === 0) {
          const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
          sparkGlow.setAttribute('transform', 'translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ') rotate(' + angle.toFixed(1) + ')');
        }
      }
    }
    const lettering = cosmicEase(2.85, 3.46, time);
    if (lettering !== lastLettering) {
      lastLettering = lettering;
      word.style.opacity = lettering;
      word.setAttribute('transform', 'translate(0 ' + (10 * (1 - lettering)).toFixed(2) + ')');
    }
  }
  draw(0);
  return { art, outline, draw, setTheme };
}

function makeCosmicEnergy(outline, initialDawn = false, doc = typeof document !== 'undefined' ? document : null) {
  let dawn = Boolean(initialDawn);
  const tau = 2 * Math.PI;
  const tilt = -26 * Math.PI / 180;
  const ribbons = [
    { start: .46, end: 2.72, from: -.08, bend: .25, angle: 3.6, turn: 4.9, dark: '#a7a9ff', dawn: '#5146A8' },
    { start: .63, end: 2.66, from: .92, bend: -.24, angle: .15, turn: -4.5, dark: '#c5adfb', dawn: '#7668E8' },
    { start: .77, end: 2.80, from: .39, bend: .25, angle: 4.56, turn: 4.15, dark: '#e3b3dd', dawn: '#70C9FF' },
    { start: .88, end: 2.92, from: .18, bend: .19, angle: 1.84, turn: -4.8, dark: '#a1b4fb', dawn: '#6289ED' },
    { start: .99, end: 2.88, from: 1.03, bend: -.34, angle: 5.15, turn: 4.3, dark: '#c2a6f1', dawn: '#A99BFF' },
  ];
  const strokes = [
    { width: 20, reach: 1, alpha: .07, step: 3 },
    { width: 8.5, reach: .82, alpha: .18, step: 2 },
    { width: 1.8, reach: .58, alpha: .85, step: 1 },
  ];
  let scale = 1;
  const headSprites = new Map();

  function headGlow(ink) {
    const key = (dawn ? 'd:' : 'n:') + ink;
    let sprite = headSprites.get(key);
    if (sprite) return sprite;
    if (typeof doc?.createElement !== 'function') return null;
    sprite = doc.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const gctx = sprite.getContext?.('2d');
    if (!gctx) return null;
    const grad = gctx.createRadialGradient(16, 16, 0, 16, 16, 15);
    grad.addColorStop(0, dawn ? '#ffffff' : '#ffefff');
    grad.addColorStop(.24, ink + 'a5');
    grad.addColorStop(1, ink + '00');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 32, 32);
    headSprites.set(key, sprite);
    return sprite;
  }

  const particles = Array.from({ length: 108 }, (_, i) => ({
    point: outline[Math.floor(Math.random() * outline.length)],
    start: 1.36 + Math.random() * .58,
    duration: .7 + Math.random() * .51,
    x: .12 + Math.random() * .76,
    y: .87 + Math.random() * .13,
    bend: (Math.random() - .5) * .42,
    size: .43 + Math.random() * 1.05,
    opacity: .30 + Math.random() * .52,
    gold: i % 4 === 0,
    fromX: 0, fromY: 0, dx: 0, dy: 0, bendPx: 0, liftPx: 0,
  }));

  function resize(width, height, box) {
    scale = box.width / COSMIC_SPLASH_VIEW.width;
    const axisX = box.left + (219 - COSMIC_SPLASH_VIEW.x) * scale;
    const axisY = box.top + (102 - COSMIC_SPLASH_VIEW.y) * scale;
    const cosTilt = Math.cos(tilt);
    const sinTilt = Math.sin(tilt);
    function orbitPoint(angle, radius) {
      const x = Math.cos(angle) * 144 * scale * radius;
      const y = Math.sin(angle) * 35 * scale * radius;
      return { x: axisX + x * cosTilt - y * sinTilt, y: axisY + x * sinTilt + y * cosTilt };
    }
    const join = .57;
    for (const ribbon of ribbons) {
      const origin = { x: ribbon.from * width, y: height * 1.02 };
      const first = { x: (ribbon.from + ribbon.bend) * width, y: height * .60 };
      const entry = orbitPoint(ribbon.angle, 1.29);
      const before = orbitPoint(ribbon.angle - Math.sign(ribbon.turn) * .52, 1.40);
      const approach = {
        x: entry.x + (before.x - entry.x) * 2.3,
        y: entry.y + (before.y - entry.y) * 2.3,
      };
      ribbon.points = Array.from({ length: 113 }, (_, i) => {
        const distance = i / 112;
        if (distance >= join) {
          const arc = (distance - join) / (1 - join);
          return orbitPoint(ribbon.angle + ribbon.turn * arc, 1.29 - .32 * arc);
        }
        const t = distance / join, u = 1 - t;
        return {
          x: u ** 3 * origin.x + 3 * u * u * t * first.x + 3 * u * t * t * approach.x + t ** 3 * entry.x,
          y: u ** 3 * origin.y + 3 * u * u * t * first.y + 3 * u * t * t * approach.y + t ** 3 * entry.y,
        };
      });
    }
    for (const ribbon of ribbons) {
      headGlow(dawn ? ribbon.dawn : ribbon.dark);
    }
    const minDim = Math.min(width, height);
    const liftPx = height * .07;
    for (const p of particles) {
      p.fromX = p.x * width;
      p.fromY = p.y * height;
      const toX = box.left + (p.point.x - COSMIC_SPLASH_VIEW.x) * scale;
      const toY = box.top + (p.point.y - COSMIC_SPLASH_VIEW.y) * scale;
      p.dx = toX - p.fromX;
      p.dy = toY - p.fromY;
      p.bendPx = p.bend * minDim;
      p.liftPx = liftPx;
    }
  }

  function drawRibbons(ctx, time, reducedQuality) {
    ctx.lineCap = 'round';
    const clampedScale = Math.max(.7, scale);
    const glowRadius = 13 * clampedScale;
    for (let i = 0; i < ribbons.length; i++) {
      const ribbon = ribbons[i];
      if (time <= ribbon.start || time >= ribbon.end + .51 || (reducedQuality && i > 2)) continue;
      const points = ribbon.points;
      if (!points) continue;
      const age = Math.min(1, (time - ribbon.start) / (ribbon.end - ribbon.start));
      const head = Math.min(112, 112 * (.6 * age + .4 * cosmicEase(0, 1, age)));
      const tail = 27 + 31 * age;
      const power = cosmicEase(0, .20, age) * (1 - cosmicEase(ribbon.end - .12, ribbon.end + .51, time));
      const end = Math.floor(head);
      const a = points[end];
      const b = points[Math.min(112, end + 1)];
      const x = a.x + (b.x - a.x) * (head - end);
      const y = a.y + (b.y - a.y) * (head - end);
      const ribbonInk = dawn ? ribbon.dawn : ribbon.dark;
      for (let pass = 0; pass < strokes.length; pass++) {
        if (reducedQuality && pass === 0) continue;
        const stroke = strokes[pass];
        const start = Math.max(0, Math.ceil(head - tail * stroke.reach));
        if (start > end) continue;
        ctx.lineJoin = stroke.step > 1 ? 'bevel' : 'round';
        ctx.strokeStyle = pass === strokes.length - 1 ? (dawn ? '#ffffff' : '#f6edff') : ribbonInk;
        ctx.globalAlpha = power * stroke.alpha * (dawn && pass < 2 ? 1.35 : 1);
        ctx.lineWidth = stroke.width * clampedScale;
        ctx.beginPath();
        ctx.moveTo(points[start].x, points[start].y);
        for (let j = start + stroke.step; j <= end; j += stroke.step) ctx.lineTo(points[j].x, points[j].y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      const sprite = headGlow(ribbonInk);
      ctx.globalAlpha = power * .83;
      if (sprite) {
        ctx.drawImage(sprite, x - glowRadius, y - glowRadius, glowRadius * 2, glowRadius * 2);
      }
    }
  }

  const bucketAlphas = [.26, .56, .86];
  const buckets = Array.from({ length: 6 }, () => []);

  function draw(ctx, time, width, height, box, reducedQuality) {
    if (!ctx || !box?.width || time < .46 || time > 3.43) return;
    ctx.save();
    ctx.globalCompositeOperation = dawn ? 'source-over' : 'lighter';
    drawRibbons(ctx, time, reducedQuality);
    if (time >= 1.36) {
      const primaryInk = dawn ? '#7668E8' : '#b9a5e8';
      const goldInk = dawn ? '#70C9FF' : '#9d9fda';
      for (let b = 0; b < 6; b++) buckets[b].length = 0;
      const step = reducedQuality ? 2 : 1;
      for (let i = 0; i < particles.length; i += step) {
        const particle = particles[i];
        const age = (time - particle.start) / particle.duration;
        if (age <= 0 || age >= 1.16) continue;
        const progress = cosmicEase(0, 1, age);
        const previous = cosmicEase(0, 1, age - .044);
        const arc = Math.sin(Math.PI * progress);
        const prevArc = Math.sin(Math.PI * previous);
        const x = particle.fromX + particle.dx * progress + particle.bendPx * arc;
        const y = particle.fromY + particle.dy * progress - particle.liftPx * arc;
        const px = particle.fromX + particle.dx * previous + particle.bendPx * prevArc;
        const py = particle.fromY + particle.dy * previous - particle.liftPx * prevArc;
        const opacity = particle.opacity * cosmicEase(0, .19, age) * (1 - cosmicEase(.81, 1.16, age));
        if (opacity <= 0.02) continue;
        const tier = opacity < .36 ? 0 : opacity < .66 ? 1 : 2;
        buckets[(particle.gold ? 3 : 0) + tier].push(px, py, x, y, particle.size);
      }
      ctx.lineWidth = 1.15;
      for (let b = 0; b < 6; b++) {
        const list = buckets[b];
        if (!list.length) continue;
        const ink = b < 3 ? primaryInk : goldInk;
        const alpha = bucketAlphas[b % 3];
        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
        ctx.globalAlpha = alpha * .39;
        ctx.beginPath();
        for (let k = 0; k < list.length; k += 5) {
          ctx.moveTo(list[k], list[k + 1]);
          ctx.lineTo(list[k + 2], list[k + 3]);
        }
        ctx.stroke();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (let k = 0; k < list.length; k += 5) {
          const x = list[k + 2], y = list[k + 3], r = list[k + 4];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, tau);
        }
        ctx.fill();
      }
    }
    ctx.restore();
  }
  return { resize, draw, setTheme(next) { dawn = Boolean(next); } };
}

function mountCosmicSplash(doc, scene, invalidate, onFinish, soundEnabled = false, dawn = false) {
  const html = doc.documentElement;
  const overlay = doc.createElement('div');
  overlay.id = 'cosmic-origin-splash';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('data-ag-no-i18n', '');
  const brand = makeCosmicBrand(doc, dawn);
  const energy = makeCosmicEnergy(brand.outline, dawn, doc);
  overlay.append(brand.art);
  html.setAttribute('data-cosmic-splash', 'playing');
  scene.style.setProperty('--cosmic-space-reveal', '0');
  doc.body.append(overlay);

  const listeners = new AbortController();
  const focusBefore = doc.activeElement;
  const capture = { capture: true, signal: listeners.signal };
  let state = 'playing';
  let clock = 0;
  let box;
  let timer;
  let departure;
  let stopSound;
  let soundAttempted = false;
  let lastReveal = '0';

  function restoreFocus() {
    if (doc.activeElement === doc.body && focusBefore?.isConnected) {
      focusBefore.focus({ preventScroll: true });
    }
  }

  function finish() {
    if (state === 'done') return;
    const wasPlaying = state === 'playing';
    state = 'done';
    clearTimeout(timer);
    listeners.abort();
    stopSound?.();
    overlay.remove();
    html.removeAttribute('data-cosmic-splash');
    scene.style.removeProperty('--cosmic-space-reveal');
    if (wasPlaying) restoreFocus();
    onFinish();
  }

  function leave() {
    if (state !== 'playing') return;
    state = 'leaving';
    departure = performance.now();
    listeners.abort();
    stopSound?.();
    html.setAttribute('data-cosmic-splash', 'leaving');
    scene.style.removeProperty('--cosmic-space-reveal');
    restoreFocus();
    timer = setTimeout(finish, 680);
    invalidate(true);
  }

  overlay.addEventListener('click', leave, capture);
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) stopSound?.();
  }, capture);
  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || state !== 'playing') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    leave();
  }, capture);

  return {
    get playing() { return state === 'playing'; },
    get cameraBlend() {
      if (state === 'done') return 0;
      return state === 'playing' ? 1 : 1 - cosmicEase(0, 650, performance.now() - departure);
    },
    get cameraRise() { return cosmicEase(.61, 2.96, clock); },
    get interfaceOpacity() {
      if (state === 'done') return 1;
      return state === 'leaving' ? cosmicEase(120, 650, performance.now() - departure) : 0;
    },
    resize(width, height) {
      box = brand.art.getBoundingClientRect();
      energy.resize(width, height, box);
    },
    advance(elapsed, ready) {
      if (state === 'done') return;
      clock += elapsed;
      if (state !== 'playing') return;
      if (clock >= 1.8) brand.draw(clock);
      if (soundEnabled && !soundAttempted) {
        soundAttempted = true;
        stopSound = playCosmicSplashSound();
      }
      if (clock - elapsed < 1.02) {
        const quantized = Math.round(.87 * cosmicEase(0, 1.02, clock) * 50) / 50;
        const nextReveal = quantized.toFixed(2);
        if (nextReveal !== lastReveal) {
          lastReveal = nextReveal;
          scene.style.setProperty('--cosmic-space-reveal', nextReveal);
        }
      }
      if (ready && clock >= COSMIC_SPLASH_DURATION) leave();
    },
    paint(ctx, width, height, reducedQuality) {
      if (state === 'playing') energy.draw(ctx, clock, width, height, box, reducedQuality);
    },
    setTheme(next) {
      brand.setTheme(next);
      energy.setTheme(next);
    },
    destroy: finish,
  };
}
