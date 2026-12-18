const COSMIC_CODE_RAIN = {
  baseOpacity: 0.18,
  dawnBaseOpacity: 0.15,
  breathing: {
    minPeriod: 11, periodRange: 16, duration: 2.2, probability: .72, peakOpacity: .58, dawnPeakOpacity: .68,
    minLength: 3, maxLength: 7, stepDelay: .24,
  },
  layers: [
    { columnGap: 30, rowGap: 22, font: 8, maxColumns: 76, maxGlyphs: 1280, speed: 19,
      ink: '#8176a1', glow: '#d5c8f4', dawnInk: '#58628a', dawnGlow: '#ffffff', dawnGlowShadow: '#ffffff',
      blur: 1.2, dawnBlur: .35, opacity: .87, dawnOpacity: 1, onRows: 11, cycle: 19 },
    { columnGap: 61, rowGap: 30, font: 11, maxColumns: 38, maxGlyphs: 480, speed: 27,
      ink: '#7393aa', glow: '#bce3f0', dawnInk: '#58628a', dawnGlow: '#ffffff', dawnGlowShadow: '#ffffff',
      blur: 0, dawnBlur: 0, opacity: 1.08, dawnOpacity: 1, onRows: 8, cycle: 16 },
  ],
  ripple: {
    durationMs: 660, intervalMs: 126, spacing: 23, maxWaves: 4,
    maxRadius: 148, fadeFrom: 82, aspect: .67, bandWidth: 34,
    peakOpacity: .74, dawnPeakOpacity: .92, stiffness: 196, damping: 17,
  },
};

function createCosmicCodeRain() {
  const config = COSMIC_CODE_RAIN;
  const ripple = config.ripple;
  const glyphs = '01A3456789BCDEFHJKLMNPQRSUVWXYZ.:;{}+*';
  const tile = 18;
  const atlas = document.createElement('canvas');
  const ink = atlas.getContext('2d');
  let atlasScale = 0;
  let dawnMode = false;
  let layers = [];
  let cursor = null;
  let lastTick = 0;
  const waves = [];

  function unit(seed) {
    seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d);
    return ((Math.imul(seed ^ seed >>> 12, 0x297a2d39) ^ seed >>> 15) >>> 0) / 4294967296;
  }

  function buildAtlas(scale) {
    atlasScale = scale;
    atlas.width = glyphs.length * tile * scale;
    atlas.height = config.layers.length * 2 * tile * scale;
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    for (let i = 0; i < config.layers.length; i++) {
      const style = config.layers[i];
      const y = (i * 2 + .5) * tile;
      const baseColor = dawnMode ? style.dawnInk : style.ink;
      const glowColor = dawnMode ? style.dawnGlow : style.glow;
      const glowShadow = dawnMode ? style.dawnGlowShadow : style.glow;
      const blur = dawnMode ? style.dawnBlur : style.blur;
      ink.font = style.font + 'px SFMono-Regular, Menlo, "Cascadia Mono", Consolas, monospace';
      ink.shadowColor = baseColor;
      ink.shadowBlur = blur * scale;
      ink.fillStyle = baseColor;
      for (let j = 0; j < glyphs.length; j++) ink.fillText(glyphs[j], (j + .5) * tile, y);
      ink.fillStyle = glowColor;
      ink.shadowColor = glowShadow;
      ink.shadowBlur = (dawnMode ? 4.2 : 2.5) * scale;
      for (let j = 0; j < glyphs.length; j++) ink.fillText(glyphs[j], (j + .5) * tile, y + tile);
    }
  }

  function resize(width, height, ratio) {
    const scale = Math.ceil(ratio);
    if (scale !== atlasScale) buildAtlas(scale);
    layers = config.layers.map((style, layer) => {
      const count = Math.min(style.maxColumns, Math.max(1, Math.round(width / style.columnGap)));
      const columnGap = width / count;
      const visible = style.onRows / style.cycle;
      const rowGap = Math.max(style.rowGap, height * count * visible / (style.maxGlyphs * .88));
      const columns = Array.from({ length: count }, (_, index) => {
        const seed = (layer + 1) * 65537 + index * 127;
        return {
          seed,
          x: (index + .5 + (unit(seed) - .5) * .64) * columnGap,
          speed: style.speed * (.70 + unit(seed + 5) * .52),
          phase: unit(seed + 17) * style.cycle,
          variance: .90 + unit(seed + 27) * .20,
        };
      });
      return { style, columns, rowGap, height };
    });
  }

  function emit(now) {
    const speed = Math.hypot(cursor.vx, cursor.vy);
    const angle = speed > 12 ? Math.atan2(cursor.vy, cursor.vx) * .78 : 0;
    const aspect = ripple.aspect / (1 + Math.min(.26, speed / 2100));
    waves.push({ x: cursor.x, y: cursor.y, at: now, aspect,
      sin: Math.sin(angle), cos: Math.cos(angle), front: 0, reach: 0, energy: 0 });
    if (waves.length > ripple.maxWaves) waves.shift();
    cursor.emittedX = cursor.x;
    cursor.emittedY = cursor.y;
    cursor.emittedAt = now;
  }

  function move(x, y, now) {
    if (!cursor?.inside) {
      cursor = { x, y, tx: x, ty: y, vx: 0, vy: 0, inside: true };
      lastTick = now;
      emit(now);
    } else {
      cursor.tx = x;
      cursor.ty = y;
    }
  }

  function advance(now) {
    if (!cursor) return;
    // Substeps keep the damped spring stable at the background frame rate.
    const elapsed = Math.min(.12, Math.max(0, (now - lastTick) / 1000));
    const steps = Math.max(1, Math.ceil(elapsed / .016));
    const dt = elapsed / steps;
    const drag = Math.exp(-ripple.damping * dt);
    for (let i = 0; i < steps; i++) {
      cursor.vx = (cursor.vx + (cursor.tx - cursor.x) * ripple.stiffness * dt) * drag;
      cursor.vy = (cursor.vy + (cursor.ty - cursor.y) * ripple.stiffness * dt) * drag;
      cursor.x += cursor.vx * dt;
      cursor.y += cursor.vy * dt;
    }
    lastTick = now;
    if (cursor.inside && now - cursor.emittedAt >= ripple.intervalMs
      && Math.hypot(cursor.x - cursor.emittedX, cursor.y - cursor.emittedY) >= ripple.spacing) emit(now);
    while (waves.length && now - waves[0].at >= ripple.durationMs) waves.shift();
    for (const wave of waves) {
      const progress = Math.min(1, Math.max(0, (now - wave.at) / ripple.durationMs));
      wave.front = (ripple.maxRadius + ripple.bandWidth) * (1 - (1 - progress) ** 1.4);
      wave.reach = Math.min(ripple.maxRadius, wave.front + ripple.bandWidth);
      wave.energy = Math.min(1, .3 + progress * 12);
    }
    if (!cursor.inside && !waves.length) cursor = null;
  }

  function glowAt(x, y) {
    let glow = 0;
    for (const wave of waves) {
      const dx = x - wave.x;
      const dy = y - wave.y;
      if (Math.abs(dx) >= wave.reach || Math.abs(dy) >= wave.reach) continue;
      const along = dx * wave.cos + dy * wave.sin;
      const across = (-dx * wave.sin + dy * wave.cos) / wave.aspect;
      const distance = Math.hypot(along, across);
      if (distance >= wave.reach) continue;
      const band = 1 - Math.abs(distance - wave.front) / ripple.bandWidth;
      if (band <= 0) continue;
      const t = Math.min(1, (ripple.maxRadius - distance) / (ripple.maxRadius - ripple.fadeFrom));
      const falloff = t * t * (3 - 2 * t);
      glow = Math.max(glow, wave.energy * falloff * band * band * (3 - 2 * band));
    }
    return glow;
  }

  function draw(ctx, now, time, attenuation, reducedQuality) {
    advance(now);
    const sprite = tile * atlasScale;
    const breathing = config.breathing;
    const baseOpacity = dawnMode ? config.dawnBaseOpacity : config.baseOpacity;
    const breathingPeak = dawnMode ? breathing.dawnPeakOpacity : breathing.peakOpacity;
    const ripplePeak = dawnMode ? ripple.dawnPeakOpacity : ripple.peakOpacity;
    for (let i = 0; i < layers.length; i++) {
      const { style, columns, rowGap, height } = layers[i];
      const layerOpacity = dawnMode ? style.dawnOpacity : style.opacity;
      const atlasY = i * 2 * sprite;
      let drawn = 0;
      for (let index = 0; index < columns.length; index += reducedQuality ? 2 : 1) {
        const column = columns[index];
        const colAlpha = baseOpacity * layerOpacity * column.variance;
        const offset = -time * column.speed / rowGap + column.phase;
        const first = Math.floor(offset);
        const yStart = (offset - first) * rowGap;
        const x = column.x + Math.sin(time * .19 + column.phase) * (i + 2);
        let lastGroup;
        let flowStart = 0;
        let flowLength = 0;
        let flowAge = 0;
        let flowDelay = 0;
        for (let y = yStart, row = -first; y < height; y += rowGap, row++) {
          const trail = ((row % style.cycle) + style.cycle) % style.cycle;
          if (trail >= style.onRows) continue;
          const group = Math.floor(row / style.cycle);
          if (group !== lastGroup) {
            lastGroup = group;
            const groupSeed = column.seed + Math.imul(group, 3571);
            const period = breathing.minPeriod + unit(groupSeed + 227) * breathing.periodRange;
            const clock = time + unit(groupSeed + 431) * period;
            const cycle = Math.floor(clock / period);
            const eventSeed = groupSeed + Math.imul(cycle, 719);
            const maxLength = Math.min(style.onRows, breathing.maxLength);
            flowLength = breathing.minLength
              + Math.floor(unit(eventSeed + 97) * (maxLength - breathing.minLength + 1));
            flowStart = Math.floor(unit(eventSeed + 193) * (style.onRows - flowLength + 1));
            flowAge = unit(eventSeed + 631) < breathing.probability ? clock % period : -1;
            flowDelay = breathing.stepDelay * (.8 + unit(eventSeed + 317) * .6);
          }
          const seed = column.seed + Math.imul(row, 3571);
          const life = 2.4 + 7 * unit(seed + 83);
          const clock = time / life + unit(seed + 79);
          const cycle = Math.floor(clock);
          const fade = Math.sin((clock - cycle) * Math.PI) ** 1.4;
          const atlasX = Math.floor(unit(seed + Math.imul(cycle, 109)) * glyphs.length) * sprite;
          const left = x - tile / 2;
          const top = y - tile / 2;
          const opacity = attenuation(x, y) * fade * Math.min(1, y / 24, (height - y) / 24);
          ctx.globalAlpha = colAlpha * Math.max(0, opacity);
          ctx.drawImage(atlas, atlasX, atlasY, sprite, sprite, left, top, tile, tile);
          const glow = waves.length && glowAt(x, y);
          const position = trail - flowStart;
          const phase = (flowAge - position * flowDelay) / breathing.duration;
          const pulse = position >= 0 && position < flowLength && phase > 0 && phase < 1
            ? Math.sin(phase * Math.PI) ** 2 : 0;
          const highlight = Math.max((breathingPeak - colAlpha) * pulse,
            (ripplePeak - colAlpha) * glow);
          if (highlight > .002) {
            ctx.globalAlpha = highlight / (1 - colAlpha) * opacity;
            ctx.drawImage(atlas, atlasX, atlasY + sprite, sprite, sprite, left, top, tile, tile);
            ctx.globalAlpha = colAlpha;
          }
          if (++drawn >= style.maxGlyphs) break;
        }
        if (drawn >= style.maxGlyphs) break;
      }
    }
    ctx.globalAlpha = 1;
  }

  return {
    resize, draw, move,
    setTheme(dawn) {
      dawn = Boolean(dawn);
      if (dawn === dawnMode) return;
      dawnMode = dawn;
      if (atlasScale > 0) buildAtlas(atlasScale);
    },
    leave() { if (cursor) cursor.inside = false; },
    clear() { cursor = null; waves.length = 0; },
  };
}
