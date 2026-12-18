const COSMIC_MODEL_PANEL = '[data-testid="model-selector-panel"]';
const COSMIC_MODEL_TRIGGER = '[data-testid="model-selector-trigger"]';
const COSMIC_EFFORT_HEADER = '[data-testid="model-selector-effort-header"]';
const COSMIC_EFFORT_GROUP = '[data-testid="model-selector-effort-group"]';
const COSMIC_OPEN_MENU = '[role="menu"][data-open]';

// Per tile: particle count, time to cross the track, and longest tail.
const COSMIC_EFFORT_STREAKS = [
  { count: 11, crossingMs: 1280, trailPx: 17, sizePx: 1.45, color: '#e6d9ff' },
  { count: 8, crossingMs: 740, trailPx: 31, sizePx: 2.1, color: '#fcfaff' },
];

const COSMIC_AMBIENT_MAX = 36;

function cosmicEffortAmbientCount(position, max) {
  if (!(max > 0)) return 0;
  const ratio = Math.max(0, Math.min(1, position / max));
  return Math.round(3 + (COSMIC_AMBIENT_MAX - 3) * Math.pow(ratio, 1.35));
}

function cosmicEffortAmbient(doc) {
  const field = doc.createElement('span');
  field.className = 'cosmic-effort-ambient';
  field.setAttribute('aria-hidden', 'true');
  const cols = 12;
  const rows = 3;
  // Stratified 12x3 cells with random jitter prevent both clumping and empty gaps.
  const order = [];
  for (let row = 0; row < rows; row++) {
    const lane = Array.from({ length: cols }, (_, col) => [col, row]);
    for (let i = lane.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lane[i], lane[j]] = [lane[j], lane[i]];
    }
    order.push(lane);
  }
  const cells = [];
  for (let step = 0; step < cols; step++) {
    for (let row = 0; row < rows; row++) cells.push(order[row][step]);
  }
  for (const [col, row] of cells) {
    const particle = doc.createElement('i');
    const x = (col + .16 + Math.random() * .68) / cols;
    const y = (row + .18 + Math.random() * .64) / rows;
    const size = 1.3 + Math.random() * 1.35;
    const duration = 1.9 + Math.random() * 2.0;
    const driftX = (Math.random() - .5) * 18;
    const driftY = (Math.random() - .5) * 8;
    particle.style.left = (3 + x * 90).toFixed(2) + '%';
    particle.style.top = (16 + y * 68).toFixed(2) + '%';
    particle.style.setProperty('--cosmic-float-size', size.toFixed(2) + 'px');
    particle.style.setProperty('--cosmic-float-x', driftX.toFixed(1) + 'px');
    particle.style.setProperty('--cosmic-float-y', driftY.toFixed(1) + 'px');
    particle.style.setProperty('--cosmic-float-opacity', (.5 + Math.random() * .35).toFixed(2));
    particle.style.setProperty('--cosmic-float-duration', duration.toFixed(2) + 's');
    particle.style.setProperty('--cosmic-float-delay', (-duration * Math.random()).toFixed(2) + 's');
    field.append(particle);
  }
  return field;
}

function cosmicEffortStreaks(doc) {
  const field = doc.createElement('span');
  field.className = 'cosmic-effort-streaks';
  field.setAttribute('aria-hidden', 'true');
  for (const [layerIndex, preset] of COSMIC_EFFORT_STREAKS.entries()) {
    const strip = doc.createElement('span');
    strip.className = 'cosmic-effort-streak-strip';
    strip.dataset.layer = String(layerIndex);
    strip.style.setProperty('--cosmic-streak-crossing', preset.crossingMs + 'ms');
    strip.style.setProperty('--cosmic-streak-color', preset.color);
    const tile = doc.createElement('span');
    tile.className = 'cosmic-effort-streak-tile';
    for (let index = 0; index < preset.count; index++) {
      const particle = doc.createElement('i');
      const variation = ((index * 37 + layerIndex * 19) % 97) / 97;
      particle.dataset.tint = String((index + layerIndex) % 3);
      particle.style.left = (index + .23 + variation * .52) / preset.count * 100 + '%';
      particle.style.top = 17 + ((index * 47 + layerIndex * 23) % 100) * .66 + '%';
      particle.style.opacity = String(.36 + variation * .58);
      particle.style.setProperty('--cosmic-streak-size', preset.sizePx * (.64 + variation * .36) + 'px');
      particle.style.setProperty('--cosmic-streak-tail', preset.trailPx * (.55 + variation * .45) + 'px');
      tile.append(particle);
    }
    // Moving over the middle tile keeps neighboring tails present on both sides of the loop boundary.
    strip.append(tile, tile.cloneNode(true), tile.cloneNode(true));
    field.append(strip);
  }
  return field;
}

function cosmicModelFiber(row) {
  const key = Object.keys(row).find(key => key.startsWith('__reactFiber$'));
  return key && row[key];
}

function cosmicNativeEffort(row, model, requireSelected = true) {
  // The native submenu's React children already describe its radio options before it opens.
  for (let node = cosmicModelFiber(row), depth = 0; node && depth < 14; node = node.return, depth++) {
    const children = node.memoizedProps?.children;
    if (!Array.isArray(children)) continue;
    const trigger = children[0]?.props;
    const rawContent = children[1]?.props?.children;
    const content = Array.isArray(rawContent) ? rawContent : rawContent ? [rawContent] : null;
    if (!trigger || (requireSelected && trigger.selected !== true) || trigger.disabled
      || !Array.isArray(trigger.children) || !content) continue;
    const badge = trigger.children.find(child => child?.props?.['data-testid'] === 'model-selector-effort-group');
    if (badge?.props['data-model-base'] !== model) continue;
    const radio = content.find(child => typeof child?.props?.onValueChange === 'function')?.props;
    if (!radio || radio.disabled || !Array.isArray(radio.children)) continue;
    const choices = radio.children.flatMap(child => {
      const option = child?.props;
      const label = option?.children?.props;
      if (option?.disabled || label?.['data-testid'] !== 'model-selector-effort-option'
        || typeof option.value !== 'string' || label['data-effort'] !== option.value
        || typeof label.children !== 'string') return [];
      return [{ id: option.value, label: label.children }];
    });
    if (choices.length < 2 || !choices.some(choice => choice.id === radio.value)) continue;
    const context = cosmicEffortMenuContext(node);
    return {
      choices, selected: radio.value, row, canKeepOpen: Boolean(context),
      choose(effort) {
        radio.onValueChange(effort);
        // Keep the controlled menu open in the same update as native selection.
        context?.setIsOpen(true);
      },
    };
  }
}

function cosmicEffortMenuContext(fiber) {
  for (let node = fiber, depth = 0; node && depth < 12; node = node.return, depth++) {
    for (let link = node.dependencies?.firstContext; link; link = link.next) {
      const context = link.memoizedValue;
      if (context?.effortIndex && typeof context.setIsOpen === 'function') return context;
    }
  }
}

// Never select a model the host marks as unavailable for the current plan.
function cosmicModelLocked(model) {
  return Boolean(model.disabled || model.locked || model.unavailable || model.requiresUpgrade
    || model.available === false || model.isAvailable === false || model.enabled === false);
}

function cosmicChooseModel(row) {
  if (row.disabled || row.hasAttribute('disabled') || row.hasAttribute('data-disabled') || row.getAttribute('aria-disabled') === 'true') return;
  const base = row.querySelector(COSMIC_EFFORT_GROUP)?.dataset.modelBase;
  if (base) {
    const effort = cosmicNativeEffort(row, base, false);
    if (effort?.canKeepOpen) return () => {
      if (!cosmicNativeEffort(row, base)) effort.choose(effort.selected);
    };
    return;
  }
  if (!row.matches('[data-testid="model-selector-item"]') || row.getAttribute('aria-haspopup') === 'menu') return;
  const rowLabel = row.dataset.modelLabel;
  for (let node = cosmicModelFiber(row), depth = 0; node && depth < 10; node = node.return, depth++) {
    const model = node.memoizedProps?.model;
    if (!model || typeof model.label !== 'string' || cosmicModelLocked(model)) continue;
    if (rowLabel && model.label !== rowLabel && model.value === undefined && model.modelId === undefined) continue;
    const context = cosmicEffortMenuContext(node);
    if (typeof context?.setSelectedModel !== 'function') continue;
    return () => {
      if (context.selectedModel?.label === model.label) return;
      context.setSelectedModel(model);
      context.setIsOpen(true);
    };
  }
}

function makeCosmicEffortSlider(ui) {
  const names = { minimal: 'minimal', low: 'low', medium: 'medium', high: 'high',
    xhigh: 'extra', 'extra-high': 'extra', veryhigh: 'veryHigh', 'very-high': 'veryHigh',
    extra: 'extra', max: 'max', auto: 'auto' };
  const sliderKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);
  const mounted = new Map();

  function bindModelMenu(menu, panel) {
    const controller = new AbortController();
    const signal = controller.signal;
    const inlineRows = new Map();
    const hiddenPopups = new Set();
    const findRow = event => event.target.closest?.('[role="menuitem"]');
    const stopHover = event => {
      if (inlineRows.has(findRow(event))) event.stopPropagation();
    };
    for (const event of ['pointerover', 'pointerenter', 'pointermove', 'pointerdown',
      'mouseover', 'mouseenter', 'mousemove', 'mousedown']) {
      panel.addEventListener(event, stopHover, { capture: true, signal });
    }
    function choose(event) {
      const row = findRow(event);
      if (!row || row.closest('[role="menu"]') !== menu) return;
      const keyboard = event.type === 'keydown';
      if (keyboard && !['Enter', ' ', 'ArrowRight'].includes(event.key)) return;
      if (event.key === 'ArrowRight' && !inlineRows.has(row)) return;
      const select = cosmicChooseModel(row);
      if (!select) return;
      event.preventDefault();
      event.stopPropagation();
      try { select(); } catch { return; }
      if (!menu.contains(document.activeElement)) row.focus({ preventScroll: true });
    }
    panel.addEventListener('click', choose, { capture: true, signal });
    panel.addEventListener('keydown', choose, { capture: true, signal });

    function restoreRow(row, popupRole) {
      if (popupRole !== null && !row.hasAttribute('aria-haspopup')) row.setAttribute('aria-haspopup', popupRole);
      row.removeAttribute('data-cosmic-effort-inline');
    }

    return {
      panel,
      update() {
        const next = new Set();
        for (const badge of panel.querySelectorAll(COSMIC_EFFORT_GROUP)) {
          const row = badge.closest('[role="menuitem"]');
          if (!row || !cosmicChooseModel(row)) continue;
          next.add(row);
          if (!inlineRows.has(row)) inlineRows.set(row, row.getAttribute('aria-haspopup'));
          row.setAttribute('data-cosmic-effort-inline', '');
          row.removeAttribute('aria-haspopup');
          const popup = document.getElementById(row.getAttribute('aria-controls'));
          if (!hiddenPopups.has(popup) && popup?.matches(COSMIC_OPEN_MENU) && popup.querySelector(COSMIC_EFFORT_HEADER)) {
            hiddenPopups.add(popup);
            popup.setAttribute('data-cosmic-effort-hidden', '');
            popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
          }
        }
        for (const [row, popupRole] of inlineRows) if (!next.has(row)) {
          restoreRow(row, popupRole);
          inlineRows.delete(row);
        }
        for (const popup of hiddenPopups) if (!popup.isConnected || !popup.hasAttribute('data-open')) {
          popup.removeAttribute('data-cosmic-effort-hidden');
          hiddenPopups.delete(popup);
        }
      },
      destroy() {
        controller.abort();
        for (const [row, popupRole] of inlineRows) restoreRow(row, popupRole);
        for (const popup of hiddenPopups) popup.removeAttribute('data-cosmic-effort-hidden');
        this.slider?.destroy();
      },
    };
  }

  function mount(menu, header) {
    const box = document.createElement('div');
    box.className = 'cosmic-effort';
    box.setAttribute('data-cosmic-owned', '');
    box.setAttribute('translate', 'no');
    const track = document.createElement('div');
    track.className = 'cosmic-effort-track';
    const rail = document.createElement('span');
    rail.className = 'cosmic-effort-rail';
    rail.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.className = 'cosmic-effort-fill';
    const ambient = cosmicEffortAmbient(document);
    rail.append(fill, ambient);
    const range = document.createElement('input');
    range.type = 'range';
    range.min = '0';
    range.step = 'any';
    const scale = document.createElement('div');
    scale.className = 'cosmic-effort-scale';
    scale.setAttribute('aria-hidden', 'true');
    track.append(rail, scale, range);
    box.append(track);
    header.after(box);
    const eventController = new AbortController();
    let labels = [];
    let effortIds = [];
    let signature = '';
    let read;
    let dragPointer;
    let dragStartX = 0;
    let dragTarget = 0;
    let dragged = false;
    let clickedThumb = false;
    let previewing = false;
    let animFrame;
    let animTarget;
    let animSettle = false;
    let streaks;
    let lastActiveParticles = 0;
    let lastIndex = -1;
    let lastReached = -1;
    const particles = Array.from(ambient.children);

    function syncVisibility() { track.toggleAttribute('data-paused', document.hidden); }
    document.addEventListener('visibilitychange', syncVisibility, { signal: eventController.signal });
    syncVisibility();

    function thumbWidth() {
      const raw = typeof getComputedStyle === 'function'
        ? parseFloat(getComputedStyle(track).getPropertyValue('--cosmic-effort-thumb')) : NaN;
      return Number.isFinite(raw) && raw > 0 ? raw : 32;
    }

    function pointerToValue(clientX) {
      const rect = range.getBoundingClientRect();
      const max = Number(range.max);
      const thumb = thumbWidth();
      const travel = rect.width - thumb;
      if (!(travel > 0) || !(max > 0)) return 0;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left - thumb / 2) / travel));
      return ratio * max;
    }

    function stopAnimation() {
      if (animFrame !== undefined && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(animFrame);
      animFrame = undefined;
      animTarget = undefined;
      animSettle = false;
    }

    function isStaticMotion() {
      return document.documentElement?.getAttribute?.('data-cosmic-motion') === 'static';
    }

    function paint(settled) {
      previewing = !settled;
      const position = range.valueAsNumber;
      const index = Math.round(position);
      const max = Number(range.max);
      if (index !== lastIndex) {
        lastIndex = index;
        range.setAttribute('aria-valuetext', labels[index]);
      }
      track.style.setProperty('--cosmic-effort-position', String(position / max));
      const highest = settled && index === max;
      track.toggleAttribute('data-maximum', highest);
      const activeParticles = highest ? 0 : cosmicEffortAmbientCount(position, max);
      if (activeParticles !== lastActiveParticles) {
        const lo = Math.min(activeParticles, lastActiveParticles);
        const hi = Math.max(activeParticles, lastActiveParticles);
        for (let step = lo; step < hi; step++) particles[step].toggleAttribute('data-active', step < activeParticles);
        lastActiveParticles = activeParticles;
      }
      if (highest && !streaks) {
        streaks = cosmicEffortStreaks(document);
        fill.append(streaks);
      } else if (!highest && streaks) {
        streaks.remove();
        streaks = undefined;
      }
      const reached = Math.floor(position);
      if (reached !== lastReached) {
        lastReached = reached;
        Array.from(scale.children).forEach((dot, step) => dot.toggleAttribute('data-reached', step <= reached));
      }
    }

    function animateTo(target, settle) {
      const max = Number(range.max);
      const clamped = Math.max(0, Math.min(max, target));
      if (animFrame !== undefined && Math.abs(animTarget - clamped) < 0.001) {
        if (settle) animSettle = true;
        return;
      }
      const from = range.valueAsNumber;
      stopAnimation();
      if (isStaticMotion() || typeof requestAnimationFrame !== 'function' || Math.abs(clamped - from) < 0.001) {
        range.value = String(clamped);
        paint(settle);
        return;
      }
      const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const start = now();
      const distance = Math.abs(clamped - from) / Math.max(1, max);
      const duration = Math.round(140 + 140 * Math.min(1, distance));
      animTarget = clamped;
      animSettle = settle;
      const step = () => {
        if (!range.isConnected || range.disabled || !menu.hasAttribute('data-open')) {
          stopAnimation();
          return;
        }
        const t = Math.min(1, (now() - start) / duration);
        if (t >= 1) {
          const finalSettle = animSettle;
          stopAnimation();
          range.value = String(clamped);
          paint(finalSettle);
          return;
        }
        const eased = 1 - Math.pow(1 - t, 3);
        range.value = String(from + (clamped - from) * eased);
        paint(false);
        animFrame = requestAnimationFrame(step);
      };
      animFrame = requestAnimationFrame(step);
    }

    function commitIndex(index, animate = true) {
      if (range.disabled || !menu.hasAttribute('data-open')) return;
      const max = Number(range.max);
      const clamped = Math.max(0, Math.min(max, Math.round(index)));
      if (animate) animateTo(clamped, true);
      else {
        stopAnimation();
        range.value = String(clamped);
        paint(true);
      }
      const effort = effortIds[clamped];
      const current = read?.();
      if (current && current.selected !== effort && current.choices.some(choice => choice.id === effort)) {
        const restoreFocus = document.activeElement === range;
        try { current.choose(effort); } catch { return; }
        if (restoreFocus && document.activeElement !== range) range.focus({ preventScroll: true });
      }
    }

    range.addEventListener('input', () => {
      if (range.disabled) return;
      stopAnimation();
      paint(false);
    });
    range.addEventListener('change', () => commitIndex(range.valueAsNumber, false));
    range.addEventListener('pointerdown', event => {
      if (range.disabled || !event.isPrimary || event.button !== 0) return;
      dragPointer = event.pointerId;
      dragStartX = event.clientX;
      dragged = false;
      if (typeof range.getBoundingClientRect !== 'function') return;
      event.preventDefault();
      try { range.setPointerCapture?.(event.pointerId); } catch {}
      range.focus?.({ preventScroll: true });
      const rect = range.getBoundingClientRect();
      const max = Number(range.max);
      const thumb = thumbWidth();
      const travel = rect.width - thumb;
      const thumbCenter = rect.left + thumb / 2 + (max > 0 ? (range.valueAsNumber / max) * travel : 0);
      clickedThumb = Math.abs(event.clientX - thumbCenter) <= thumb / 2;
      dragTarget = Math.round(pointerToValue(event.clientX));
      if (!clickedThumb) animateTo(dragTarget, false);
    });
    addEventListener('pointermove', event => {
      if (event.pointerId !== dragPointer || range.disabled || typeof range.getBoundingClientRect !== 'function') return;
      if (!dragged && !clickedThumb && Math.abs(event.clientX - dragStartX) < 4) return;
      dragged = true;
      stopAnimation();
      range.value = String(pointerToValue(event.clientX));
      paint(false);
    }, { capture: true, signal: eventController.signal });
    addEventListener('pointerup', event => {
      if (event.pointerId !== dragPointer) return;
      const wasDragged = dragged;
      const target = dragTarget;
      dragPointer = undefined;
      dragged = false;
      clickedThumb = false;
      if (typeof range.getBoundingClientRect === 'function') {
        if (range.isConnected && !range.disabled) commitIndex(wasDragged ? range.valueAsNumber : target, true);
        return;
      }
      // A drag back to its starting value may not emit a native change event.
      setTimeout(() => {
        if (range.isConnected && !range.disabled && dragPointer === undefined && previewing) commitIndex(range.valueAsNumber, true);
      }, 0);
    }, { capture: true, signal: eventController.signal });
    addEventListener('pointercancel', event => {
      if (event.pointerId !== dragPointer) return;
      dragPointer = undefined;
      dragged = false;
      clickedThumb = false;
      stopAnimation();
      if (range.disabled) return;
      const index = effortIds.indexOf(read?.()?.selected);
      if (index < 0) return;
      range.value = String(index);
      paint(true);
    }, { capture: true, signal: eventController.signal });
    range.addEventListener('keydown', event => {
      if (range.disabled || !sliderKeys.has(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const forward = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(event.key);
      const base = animTarget !== undefined ? animTarget : Math.round(range.valueAsNumber);
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? Number(range.max)
        : base + (forward ? 1 : -1);
      commitIndex(index, true);
    });
    menu.addEventListener('keydown', event => {
      if (range.disabled || event.key !== 'Tab' || event.target.closest('[role="menu"]') !== menu) return;
      const row = read?.()?.row;
      if (event.target === range && row) {
        event.preventDefault();
        event.stopPropagation();
        row.focus();
      } else if (event.shiftKey && row?.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
        range.focus();
      }
    }, { capture: true, signal: eventController.signal });

    return {
      follows: node => box.previousElementSibling === node,
      sync(source, readSource) {
        read = readSource;
        effortIds = source.choices.map(choice => choice.id);
        const selected = effortIds.indexOf(source.selected);
        const next = source.choices.map(({ id, label }) => Object.hasOwn(names, id) ? ui.t(names[id]) : label);
        const state = JSON.stringify(['open', ui.code, selected, effortIds, next]);
        if (signature === state) return;
        signature = state;
        labels = next;
        box.lang = ui.code;
        range.disabled = false;
        range.removeAttribute('aria-disabled');
        track.removeAttribute('data-locked');
        range.setAttribute('aria-label', ui.t('effort'));
        const dragging = dragPointer !== undefined;
        const animatingToSelected = animFrame !== undefined && animTarget === selected;
        range.max = String(next.length - 1);
        if (!dragging && !animatingToSelected) {
          stopAnimation();
          range.value = String(selected);
        }
        if (scale.children.length !== next.length) {
          scale.replaceChildren(...next.map((_, step) => {
            const dot = document.createElement('span');
            dot.style.left = 100 * step / (next.length - 1) + '%';
            return dot;
          }));
          lastReached = -1;
        }
        lastIndex = -1;
        if (!animatingToSelected) paint(!dragging);
      },
      syncLocked() {
        read = undefined;
        const state = JSON.stringify(['locked', ui.code]);
        if (signature === state) return;
        signature = state;
        labels = [];
        effortIds = [];
        dragPointer = undefined;
        dragged = false;
        clickedThumb = false;
        previewing = false;
        stopAnimation();
        lastIndex = -1;
        lastReached = -1;
        box.lang = ui.code;
        range.disabled = true;
        range.setAttribute('aria-disabled', 'true');
        range.setAttribute('aria-label', ui.t('effort'));
        range.removeAttribute('aria-valuetext');
        range.max = '1';
        range.value = '0';
        track.setAttribute('data-locked', '');
        track.removeAttribute('data-maximum');
        track.style.setProperty('--cosmic-effort-position', '0');
        for (let step = 0; step < lastActiveParticles; step++) particles[step].removeAttribute('data-active');
        lastActiveParticles = 0;
        if (streaks) {
          streaks.remove();
          streaks = undefined;
        }
        scale.replaceChildren();
      },
      destroy() { stopAnimation(); eventController.abort(); box.remove(); },
    };
  }

  function primaryEffort(panel, trigger) {
    if (!trigger?.matches(COSMIC_MODEL_TRIGGER)) return;
    const current = trigger.dataset.modelLabel;
    for (const badge of panel.querySelectorAll(COSMIC_EFFORT_GROUP)) {
      const model = badge.dataset.modelBase;
      const row = badge.closest('[role="menuitem"]');
      if (!row || !model || !(current === model || current?.startsWith(model + ' '))) continue;
      const source = cosmicNativeEffort(row, model);
      if (source) return source;
    }
  }

  function isOrchestratorSelected(panel, trigger) {
    const label = trigger?.dataset?.modelLabel || trigger?.textContent?.trim() || '';
    if (/^(?:orchestrator|编排器)(?:\b|[\s(（]|$)/i.test(label)) return true;
    const context = cosmicEffortMenuContext(cosmicModelFiber(trigger) || cosmicModelFiber(panel));
    if (!context) return false;
    if (context.hideThinkingEffort === true) return true;
    return /^(?:orchestrator|编排器)(?:\b|[\s(（]|$)/i.test(String(context.selectedModel?.label || '').trim());
  }

  function update() {
    const visible = new Set();
    for (const panel of document.querySelectorAll(COSMIC_MODEL_PANEL)) {
      const menu = panel.closest(COSMIC_OPEN_MENU);
      if (!menu) continue;
      const trigger = document.getElementById(menu.getAttribute('aria-labelledby'));
      if (!trigger?.matches(COSMIC_MODEL_TRIGGER)) continue;
      visible.add(menu);
      let binding = mounted.get(menu);
      if (binding?.panel !== panel) {
        binding?.destroy();
        binding = bindModelMenu(menu, panel);
        mounted.set(menu, binding);
      }
      binding.update();
      const header = panel.querySelector('[data-testid="model-selector-header"]');
      const showSlider = Boolean(header && !isOrchestratorSelected(panel, trigger) && !panel.querySelector(
        '[data-testid="model-selector-loading"], [data-testid="model-selector-empty"], [role="menuitemcheckbox"]',
      ));
      const read = () => primaryEffort(panel, trigger);
      const source = showSlider && read();
      if (binding.slider && (!showSlider || !binding.slider.follows(header))) {
        binding.slider.destroy();
        binding.slider = undefined;
      }
      if (showSlider) {
        binding.slider ??= mount(menu, header);
        if (source) binding.slider.sync(source, read);
        else binding.slider.syncLocked();
      }
    }
    for (const [menu, binding] of mounted) if (!visible.has(menu)) {
      binding.destroy();
      mounted.delete(menu);
    }
  }

  return {
    update,
    destroy() {
      for (const binding of mounted.values()) binding.destroy();
      mounted.clear();
    },
  };
}
