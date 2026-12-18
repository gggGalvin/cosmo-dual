function makeCosmicCaret() {
  const COMPOSER_EDITOR = '.surface-composer-card [contenteditable="true"], [data-testid="agent-input-box"] [contenteditable="true"]';
  const caret = document.createElement('span');
  caret.className = 'cosmic-smooth-caret';
  caret.setAttribute('data-cosmic-owned', '');
  caret.setAttribute('aria-hidden', 'true');
  const listener = new AbortController();
  const signal = listener.signal;
  let activeEditor = null;
  let activeHost = null;
  let visible = false;
  let raf = 0;
  let typingTimer = 0;
  let snapNext = true;
  let composing = false;

  function isStatic() {
    return document.documentElement.getAttribute('data-cosmic-motion') === 'static';
  }

  function findEditor(node) {
    if (!node) return null;
    const el = node.nodeType === 1 ? node : node.parentElement;
    return el?.closest?.(COMPOSER_EDITOR) || null;
  }

  function resolveHost(editor) {
    const card = editor?.closest?.('.surface-composer-card');
    if (card && card.isConnected && getComputedStyle(card).position !== 'static') return card;
    return document.body;
  }

  function ensureMounted(editor) {
    const host = resolveHost(editor);
    if (!host) return null;
    if (caret.parentElement !== host) {
      host.append(caret);
      activeHost = host;
      caret.style.position = host === document.body ? 'fixed' : 'absolute';
      snapNext = true;
    }
    return host;
  }

  function clearTyping() {
    clearTimeout(typingTimer);
    typingTimer = 0;
    caret.removeAttribute('data-typing');
  }

  function markTyping() {
    if (isStatic()) return;
    caret.setAttribute('data-typing', 'true');
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      typingTimer = 0;
      caret.removeAttribute('data-typing');
    }, 260);
  }

  function hide() {
    if (activeEditor) {
      activeEditor.removeAttribute('data-cosmic-caret-active');
      activeEditor = null;
    }
    if (visible) {
      visible = false;
      caret.removeAttribute('data-visible');
    }
    snapNext = true;
  }

  function measureCaret(editor) {
    const sel = document.getSelection?.();
    if (!sel || sel.rangeCount === 0) return null;
    if (!sel.isCollapsed && !composing) return null;
    if (!sel.focusNode || !editor.contains(sel.focusNode)) return null;

    const range = sel.getRangeAt(0).cloneRange();
    range.collapse(!composing);

    let rect = null;
    const rects = range.getClientRects?.();
    if (rects && rects.length > 0) {
      const candidate = rects[rects.length - 1];
      if (candidate.height > 0 && (candidate.left > 0 || candidate.top > 0)) rect = candidate;
    }

    if (!rect) {
      const container = range.startContainer;
      const offset = range.startOffset;
      if (container.nodeType === 3) {
        const probe = document.createRange();
        const len = container.nodeValue?.length || 0;
        if (offset > 0 && len > 0) {
          probe.setStart(container, offset - 1);
          probe.setEnd(container, offset);
          const list = probe.getClientRects?.();
          const last = list?.[list.length - 1];
          if (last && last.height > 0) {
            rect = { left: last.right, top: last.top, height: last.height };
          }
        } else if (len > 0) {
          probe.setStart(container, 0);
          probe.setEnd(container, 1);
          const first = probe.getClientRects?.()?.[0];
          if (first && first.height > 0) {
            rect = { left: first.left, top: first.top, height: first.height };
          }
        }
      } else if (container.nodeType === 1) {
        const child = container.childNodes?.[offset] || container.childNodes?.[offset - 1];
        if (child && child.nodeType === 1) {
          const childRect = child.getBoundingClientRect?.();
          if (childRect && childRect.height > 0) {
            rect = { left: childRect.left, top: childRect.top, height: childRect.height };
          }
        }
      }
    }

    if (!rect) {
      const anchor = range.startContainer.nodeType === 1
        ? range.startContainer
        : range.startContainer.parentElement || editor;
      const box = anchor.getBoundingClientRect?.();
      if (!box || (box.width === 0 && box.height === 0)) return null;
      const style = getComputedStyle(anchor);
      const padLeft = parseFloat(style.paddingLeft) || 0;
      const padTop = parseFloat(style.paddingTop) || 0;
      const fontSize = parseFloat(style.fontSize) || 14;
      const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.4;
      const caretH = Math.max(14, Math.min(30, fontSize * 1.28));
      const lineBox = Math.min(box.height - padTop, lineHeight) || lineHeight;
      const centerOffset = Math.max(0, (lineBox - caretH) * 0.5);
      rect = {
        left: box.left + padLeft,
        top: box.top + padTop + centerOffset,
        height: caretH,
      };
    }

    const hostBox = (editor.closest?.('.surface-composer-card') || editor).getBoundingClientRect?.();
    const editorBox = editor.getBoundingClientRect?.();
    const clip = editorBox && editorBox.height > 0 ? editorBox : hostBox;
    if (clip) {
      if (rect.top + rect.height < clip.top + 1 || rect.top > clip.bottom - 1
        || rect.left < clip.left - 2 || rect.left > clip.right + 4) {
        return null;
      }
    }

    const style = getComputedStyle(editor);
    const fontSize = parseFloat(style.fontSize) || 14;
    const height = Math.max(14, Math.min(30, rect.height > 4 ? rect.height : fontSize * 1.28));
    const topOffset = rect.height > height ? (rect.height - height) * 0.5 : 0;
    return { x: rect.left, y: rect.top + topOffset, height };
  }

  function sync() {
    raf = 0;
    if (document.hidden || isStatic()) {
      hide();
      return;
    }
    const editor = findEditor(document.activeElement);
    if (!editor || !editor.isConnected) {
      hide();
      return;
    }
    const pos = measureCaret(editor);
    if (!pos) {
      hide();
      return;
    }
    const host = ensureMounted(editor);
    if (!host) {
      hide();
      return;
    }
    if (activeEditor && activeEditor !== editor) {
      activeEditor.removeAttribute('data-cosmic-caret-active');
      snapNext = true;
    }
    activeEditor = editor;
    editor.setAttribute('data-cosmic-caret-active', '');

    let x = pos.x;
    let y = pos.y;
    if (host !== document.body) {
      const hostRect = host.getBoundingClientRect?.();
      if (hostRect) {
        x -= hostRect.left + (host.clientLeft || 0);
        y -= hostRect.top + (host.clientTop || 0);
      }
    }

    const shouldSnap = snapNext || !visible;
    if (shouldSnap) caret.setAttribute('data-snap', 'true');
    else caret.removeAttribute('data-snap');

    caret.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    caret.style.height = `${pos.height.toFixed(1)}px`;

    if (!visible) {
      visible = true;
      caret.setAttribute('data-visible', 'true');
    }
    if (shouldSnap) {
      snapNext = false;
      // Flush layout before re-enabling smooth glide on subsequent moves.
      void caret.offsetWidth;
      caret.removeAttribute('data-snap');
    }
  }

  function schedule(snap = false) {
    if (snap) snapNext = true;
    if (raf) return;
    raf = requestAnimationFrame(sync);
  }

  document.addEventListener('focusin', event => {
    if (findEditor(event.target)) schedule(true);
    else hide();
  }, { capture: true, signal });

  document.addEventListener('focusout', event => {
    if (findEditor(event.target)) schedule(true);
  }, { capture: true, signal });

  document.addEventListener('input', event => {
    if (!findEditor(event.target)) return;
    markTyping();
    schedule(false);
  }, { capture: true, signal });

  document.addEventListener('keydown', event => {
    if (!findEditor(event.target)) return;
    if (!event.metaKey && !event.ctrlKey && !event.altKey) {
      if (event.key.length === 1 || event.key === 'Backspace' || event.key === 'Delete' || event.key === 'Enter') {
        markTyping();
      }
    }
    schedule(false);
  }, { capture: true, signal });

  document.addEventListener('compositionstart', event => {
    if (!findEditor(event.target)) return;
    composing = true;
    markTyping();
    schedule(false);
  }, { capture: true, signal });

  document.addEventListener('compositionupdate', event => {
    if (!findEditor(event.target)) return;
    composing = true;
    markTyping();
    schedule(false);
  }, { capture: true, signal });

  document.addEventListener('compositionend', event => {
    if (!findEditor(event.target)) return;
    composing = false;
    markTyping();
    schedule(false);
  }, { capture: true, signal });

  document.addEventListener('selectionchange', () => {
    if (findEditor(document.activeElement)) schedule(false);
    else if (visible) hide();
  }, { signal });

  document.addEventListener('pointerup', event => {
    if (findEditor(event.target)) schedule(false);
  }, { capture: true, signal });

  document.addEventListener('scroll', () => {
    if (visible || activeEditor) schedule(true);
  }, { capture: true, passive: true, signal });

  addEventListener('resize', () => {
    if (visible || activeEditor) schedule(true);
  }, { passive: true, signal });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hide();
    else schedule(true);
  }, { signal });

  return {
    update() {
      if (isStatic()) hide();
      else if (activeEditor && !activeEditor.isConnected) hide();
      else if (visible && activeEditor) schedule(true);
    },
    destroy() {
      listener.abort();
      cancelAnimationFrame(raf);
      clearTyping();
      hide();
      activeHost = null;
      caret.remove();
    },
  };
}
