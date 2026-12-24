if (!globalThis.__cosmicOrigin) {
  let scene;
  let dashboard;
  let localization;
  let telemetry;
  let effort;
  let caret;
  let sidebarLoader;
  let style;
  let observer;
  const client = cosmicHostClient;
  const ui = makeCosmicLanguage();
  const coldStart = typeof cosmicColdStart !== 'undefined' && cosmicColdStart;
  const enabledKey = 'cosmic-origin:enabled';
  const splashKey = 'cosmic-origin:splash';
  const readPref = typeof cosmicReadPref === 'function'
    ? cosmicReadPref
    : key => { try { return localStorage.getItem(key); } catch { return null; } };
  const writePref = typeof cosmicWritePref === 'function'
    ? cosmicWritePref
    : (key, value) => { try { localStorage.setItem(key, String(value)); } catch {} };
  let enabled = readPref(enabledKey) !== 'off';
  let splashEnabled = readPref(splashKey) !== 'off';
  function syncLanguage() {
    localization?.destroy();
    localization = enabled && ui.code !== 'en'
      ? makeCosmicLocalization(ui.code, {
          autoYield: ui.autoYield,
          onYield() { delete document.documentElement.dataset.cosmicLanguage; },
        })
      : undefined;
    if (enabled && !localization?.yielded) document.documentElement.dataset.cosmicLanguage = ui.code;
    else delete document.documentElement.dataset.cosmicLanguage;
    dashboard?.localize();
    telemetry?.localize();
    effort?.update();
  }
  function activate() {
    if (!dashboard) dashboard = makeCosmicDashboard(client, ui);
    if (!telemetry) telemetry = makeCosmicComposerTelemetry(client, ui);
    if (!effort) effort = makeCosmicEffortSlider(ui);
    if (!caret && typeof makeCosmicCaret === 'function') caret = makeCosmicCaret();
    if (!sidebarLoader && typeof makeCosmicSidebarLoader === 'function') sidebarLoader = makeCosmicSidebarLoader();
    syncLanguage();
  }
  function deactivate() {
    localization?.destroy();
    localization = undefined;
    dashboard?.destroy();
    dashboard = undefined;
    telemetry?.destroy();
    telemetry = undefined;
    effort?.destroy();
    effort = undefined;
    caret?.destroy();
    caret = undefined;
    sidebarLoader?.destroy();
    sidebarLoader = undefined;
    delete document.documentElement.dataset.cosmicLanguage;
  }
  function setEnabled(next) {
    next = Boolean(next);
    if (next === enabled) return;
    enabled = next;
    writePref(enabledKey, enabled ? 'on' : 'off');
    if (enabled) activate();
    else deactivate();
  }
  function start() {
    if (scene || !document.body || (!(coldStart && enabled && splashEnabled)
      && !document.querySelector('.agy-shell, .agy-home, [data-testid="conversation-view"]'))) return;
    observer?.disconnect();
    style = document.createElement('style');
    style.id = 'cosmic-origin-css';
    style.textContent = themeCSS;
    document.head.append(style);
    const deferActivate = Boolean(coldStart && enabled && splashEnabled);
    if (enabled && !deferActivate) activate();
    scene = mountCosmicOrigin(spaceShader, (home, chat, inputCard, working) => {
      if (!enabled) return;
      if (!dashboard) activate();
      dashboard?.update(home);
      telemetry?.update(chat, inputCard, working);
      effort?.update();
      caret?.update();
      sidebarLoader?.update(working);
    }, deferActivate, ui, code => {
      if (ui.set(code)) syncLanguage();
    }, enabled, setEnabled);
  }
  Object.defineProperty(globalThis, '__cosmicOrigin', {
    configurable: true,
    value: {
      version: version,
      destroy() {
        observer?.disconnect();
        scene?.();
        dashboard?.destroy();
        localization?.destroy();
        telemetry?.destroy();
        effort?.destroy();
        caret?.destroy();
        sidebarLoader?.destroy();
        style?.remove();
        delete document.documentElement.dataset.cosmicLanguage;
        delete globalThis.__cosmicOrigin;
      },
    },
  });
  const safeStart = () => { try { start(); } catch {} };
  observer = new MutationObserver(safeStart);
  observer.observe(document, { childList: true, subtree: true });
  safeStart();
}
