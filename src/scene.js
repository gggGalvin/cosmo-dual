function mountCosmicOrigin(shaderSource, updateInterface, coldStart, ui, changeLanguage, initialEnabled = true, changeEnabled = () => {}) {
  const doc = document;
  const html = doc.documentElement;
  const preference = 'cosmic-origin:motion';
  const hostLightKey = 'cosmic-origin:host-light';
  const splashPreference = 'cosmic-origin:splash';
  const soundPreference = 'cosmic-origin:splash-sound';
  const readPref = typeof cosmicReadPref === 'function'
    ? cosmicReadPref
    : key => { try { return localStorage.getItem(key); } catch { return null; } };
  const writePref = typeof cosmicWritePref === 'function'
    ? cosmicWritePref
    : (key, value) => { try { localStorage.setItem(key, String(value)); } catch {} };
  const modes = ['static', 'balanced', 'immersive'];
  const namespace = 'http://www.w3.org/2000/svg';
  const selectors = {
    home: '.agy-home',
    conversation: '[data-testid="conversation-view"]',
    input: '.surface-composer-card',
    greeting: '[data-testid="home-greeting"]',
    stop: '[data-testid="input-cancel-button"],[data-testid="stop-button"]',
    settings: '.settings-modal-container [data-testid="theme-code-preview-toggle"]',
  };
  const owned = '[data-cosmic-owned], #cosmic-origin-scene, #cosmic-origin-splash';
  const sceneAnchors = [...Object.values(selectors), '.settings-modal-container', '[data-testid="sidebar-split"]',
    '[data-main-content-header]',
    '[data-testid="input-box-bottom-toolbar"]', '.agy-composer-footer', '#ag-pulse-status-bar', '[data-ag-prism-pulse-bar]',
    '[data-testid="location-selector-trigger"]', '[data-testid="project-selector-trigger"]',
    COSMIC_MODEL_PANEL, COSMIC_MODEL_TRIGGER, COSMIC_EFFORT_HEADER].join(',');
  const messageContent = '[data-testid="planner-response-text"],[data-testid="user-message-content"],[data-testid="agent-response"]';
  const layer = doc.createElement('div');
  layer.id = 'cosmic-origin-scene';
  layer.setAttribute('aria-hidden', 'true');
  layer.setAttribute('data-ag-no-i18n', '');
  let space = doc.createElement('canvas');
  const details = doc.createElement('canvas');
  layer.append(space, details);
  const ctx = details.getContext('2d');
  const codeSurface = doc.createElement('canvas');
  const code = codeSurface.getContext('2d');
  const rain = createCosmicCodeRain();
  const listeners = new AbortController();
  const signal = listeners.signal;
  let selection = readPref(preference) || 'balanced';
  let splashEnabled = readPref(splashPreference) !== 'off';
  let soundEnabled = readPref(soundPreference) !== 'off';
  let pluginEnabled = initialEnabled !== false;
  let allowSplash = Boolean(coldStart && pluginEnabled && splashEnabled);
  let mode = modes.includes(selection) ? selection : 'balanced';
  function hostLightMode() {
    const body = doc.body;
    if (body?.hasAttribute?.('data-agy-theme')) {
      return !body.classList?.contains?.('dark') && !html.classList?.contains?.('dark');
    }
    if (html.getAttribute('data-theme') === 'cosmic-dawn') return true;
    return readPref(hostLightKey) === 'light';
  }
  let isDawn = hostLightMode();
  let gradientDawn = null;
  rain.setTheme?.(isDawn);
  let page = '';
  let creationRoot;
  let passage = 0;
  let inputCard;
  let sidebar;
  let locationRow;
  let drawing;
  let width = 1;
  let height = 1;
  let sidebarWidth = 0;
  let sidebarTarget = 0;
  let mask = [0.28, 0.89];
  let ratio = 1;
  let time = 8.35;
  let codeTime = 3.2;
  let last = 0;
  let codeAt = -Infinity;
  let skyAt = -Infinity;
  let webglAt = -Infinity;
  let awakeUntil = 0;
  let frame = 0;
  let wait = 0;
  let scan = 0;
  let transitionWait = 0;
  let hasPage = false;
  let typing = 0;
  let needsSize = true;
  let dirty = true;
  let pointer;
  let composerBounds;
  let pointerX = 0;
  let pointerY = 0;
  let driftX = 0;
  let driftY = 0;
  let settings;
  let themeToggle;
  let themeToggleSvg;
  let themeModeProvider;
  let gradient;
  let logoStar;
  let logoRingFront;
  let active = false;
  let browserHole = false;
  let gone = false;
  let splash;
  let ready = false;
  let reducedQuality = false;
  let slowFrames = 0;
  let intro = 0;
  let ascent = 0;
  let lastResizeW = 0;
  let lastResizeH = 0;
  let lastResizeRatio = 0;
  let splashSized = false;
  let lastSplashing = false;
  const glowSprites = new Map();
  function glowSprite(rgb) {
    let sprite = glowSprites.get(rgb);
    if (sprite) return sprite;
    if (typeof doc.createElement !== 'function') return null;
    sprite = doc.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const gctx = sprite.getContext?.('2d');
    if (!gctx) return null;
    const grad = gctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(' + rgb + ',1)');
    grad.addColorStop(0.24, 'rgba(' + rgb + ',0.68)');
    grad.addColorStop(0.55, 'rgba(' + rgb + ',0.22)');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 32, 32);
    glowSprites.set(rgb, sprite);
    return sprite;
  }
  function drawGlow(x, y, radius, rgb, alpha) {
    const a = clamp(alpha, 0, 1);
    if (a <= 0.005) return;
    const sprite = glowSprite(rgb);
    if (!sprite) return;
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * a;
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = prev;
  }

  // Deferred callbacks must never surface errors in the host's own error reporting.
  const quietly = fn => { try { fn(); } catch {} };
  const rand = (a, b) => a + Math.random() * (b - a);
  const wrap = (n, max) => ((n % max) + max) % max;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (min, max, n) => {
    const p = clamp((n - min) / (max - min), 0, 1);
    return p * p * (3 - 2 * p);
  };
  const tau = Math.PI * 2;
  const galaxyBrightness = () => .89 + .11 * Math.sin(time * tau / 36);
  const lowMotion = () => mode === 'static';
  const color = (from, to, alpha) =>
    'rgba(' + from.map((v, i) => Math.round(mix(v, to[i], passage))).join(',') + ',' + clamp(alpha, 0, 1) + ')';
  const dots = Array.from({ length: 410 }, () => ({
    x: Math.random(), y: Math.random(), radius: rand(0.35, 1.22),
    light: rand(0.12, 0.57), phase: rand(0, tau), beat: rand(0.1, 0.96),
  }));
  const dust = Array.from({ length: 108 }, (_, i) => ({
    arm: (i % 2) * Math.PI + rand(-.42, .30),
    outer: rand(1.25, 2.22), period: rand(18, 32), delay: Math.random(),
    alpha: rand(.24, .80), phase: rand(0, tau), radius: rand(.42, 1.24), beat: rand(.6, 1.45),
  }));
  const glints = Array.from({ length: 17 }, (_, i) => ({
    x: [.25, .18, .90, .74, .96, .05, .34, .80, .15, .66, .93, .43, .29, .86, .09, .55, .76][i],
    y: [.15, .34, .56, .72, .40, .86, .64, .09, .58, .20, .83, .07, .46, .66, .29, .78, .48][i],
    period: rand(7, 17), phase: rand(0, tau),
  }));
  const dawnDust = Array.from({ length: 36 }, (_, i) => ({
    x: .06 + (i + rand(.15, .85)) / 36 * .88,
    lift: i % 4 === 0 ? rand(-.022, .006) : rand(.004, .078),
    radius: rand(.8, 2.0),
    phase: rand(0, tau),
    speed: rand(.10, .30),
    drift: rand(10, 26),
    tint: i % 3,
    sparkle: i % 6 === 0,
  }));
  const chatOrbits = [
    [-.03, .27, .08, .10, .26, .065, .58, .038],
    [-.075, .66, .065, .39, .27, .34, .65, .31],
    [.51, .81, .69, .59, .86, .70, 1.03, .85],
  ];
  const scope = [
    [
      ['// Cosmo Dual Runtime', 0], ['const light = orbit.tick();', 1], ['', 0],
      ['function illuminate(scene) {', 2], ['  scene.apply(light.normal);', 1],
      ['  return scene.render();', 2], ['}', 0], ['', 0], ['> light field synchronized', 1],
    ],
    [
      ['# Deep-field observer', 0], ['def sample(field, phase):', 2],
      ['    return field.trace(phase)', 1], ['', 0], ['> orbit initialized', 1],
    ],
    [
      ['// Stellar drift', 0], ['let frame = SkyFrame(time)', 2],
      ['let flux = frame.radiance', 1], ['', 0], ['> awaiting telemetry', 1],
    ],
  ];

  function gpu(canvas) {
    const gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
    });
    if (!gl) return null;
    const shaders = [];
    const programs = [];
    let vertices;
    let relief;
    let skyTexture;
    let codeTexture;
    let buffer;
    function dispose() {
      shaders.forEach(s => gl.deleteShader(s));
      programs.forEach(p => gl.deleteProgram(p));
      gl.deleteBuffer(vertices);
      gl.deleteTexture(relief);
      gl.deleteTexture(skyTexture);
      gl.deleteTexture(codeTexture);
      gl.deleteFramebuffer(buffer);
    }
    function compile(kind, source) {
      const shader = gl.createShader(kind);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    try {
      const vertex = compile(gl.VERTEX_SHADER,
        'attribute vec2 a_point; void main() { gl_Position = vec4(a_point, 0.0, 1.0); }');
      function program(source) {
        const compiled = compile(gl.FRAGMENT_SHADER, source);
        const p = gl.createProgram();
        programs.push(p);
        gl.attachShader(p, vertex);
        gl.attachShader(p, compiled);
        gl.bindAttribLocation(p, 0, 'a_point');
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
        return p;
      }
      const terrain = program('#define RELIEF\n' + shaderSource);
      const sky = program('#define SKY\n' + shaderSource);
      const planets = program(shaderSource);
      vertices = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
      const maxDimension = Math.min(maxTextureSize, ...maxViewport);
      const reliefWidth = Math.min(512, maxTextureSize);
      const reliefHeight = reliefWidth / 2;
      relief = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, relief);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, reliefWidth, reliefHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

      buffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, relief, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Relief framebuffer unavailable');
      gl.viewport(0, 0, reliefWidth, reliefHeight);
      gl.useProgram(terrain);
      gl.uniform2f(gl.getUniformLocation(terrain, 'u_size'), reliefWidth, reliefHeight);
      gl.disable(gl.DITHER);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.generateMipmap(gl.TEXTURE_2D);
      const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
        || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
      if (anisotropy) {
        const limit = gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
        gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, limit));
      }
      gl.deleteProgram(programs.shift());
      shaders.splice(0).forEach(shader => gl.deleteShader(shader));

      skyTexture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, skyTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skyTexture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      codeTexture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, codeTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

      gl.useProgram(planets);
      gl.uniform1i(gl.getUniformLocation(planets, 'u_relief'), 0);
      gl.uniform1i(gl.getUniformLocation(planets, 'u_sky'), 1);
      gl.uniform1i(gl.getUniformLocation(planets, 'u_code'), 2);
      gl.uniform2f(gl.getUniformLocation(planets, 'u_texel'), 1 / reliefWidth, 1 / reliefHeight);
      function makePass(program) {
        const size = gl.getUniformLocation(program, 'u_size');
        const side = gl.getUniformLocation(program, 'u_sidebar');
        const phase = gl.getUniformLocation(program, 'u_page');
        const dawn = gl.getUniformLocation(program, 'u_dawn');
        const clock = gl.getUniformLocation(program, 'u_time');
        const cursor = gl.getUniformLocation(program, 'u_pointer');
        const galaxyLight = gl.getUniformLocation(program, 'u_galaxy_light');
        const startup = gl.getUniformLocation(program, 'u_splash');
        return (w, h) => {
          gl.useProgram(program);
          gl.viewport(0, 0, w, h);
          gl.uniform2f(size, w, h);
          gl.uniform1f(side, sidebarWidth / width);
          gl.uniform1f(phase, passage);
          if (dawn) gl.uniform1f(dawn, isDawn ? 1 : 0);
          gl.uniform1f(clock, time);
          gl.uniform2f(cursor, driftX, driftY);
          gl.uniform2f(startup, intro, ascent);
          if (galaxyLight) gl.uniform1f(galaxyLight, galaxyBrightness());
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
      }
      const drawSky = makePass(sky);
      const drawPlanets = makePass(planets);
      let skyWidth = 0;
      let skyHeight = 0;
      let codeWidth = 0;
      let codeHeight = 0;
      return {
        maxDimension,
        resizeSky(w, h) {
          if (w === skyWidth && h === skyHeight) return true;
          skyWidth = w;
          skyHeight = h;
          gl.activeTexture(gl.TEXTURE1);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
          const ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          return ready;
        },
        draw(refreshCode, refreshSky) {
          if (refreshCode) {
            gl.activeTexture(gl.TEXTURE2);
            if (codeWidth !== codeSurface.width || codeHeight !== codeSurface.height) {
              codeWidth = codeSurface.width;
              codeHeight = codeSurface.height;
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, codeSurface);
            } else {
              gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, codeSurface);
            }
          }
          if (refreshSky) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
            drawSky(skyWidth, skyHeight);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          }
          drawPlanets(canvas.width, canvas.height);
        },
        dispose,
      };
    } catch {
      dispose();
      return null;
    }
  }

  function useFallback() {
    drawing?.dispose();
    drawing = null;
    const fallback = doc.createElement('canvas');
    space.replaceWith(fallback);
    space = fallback;
    layer.setAttribute('data-renderer', 'fallback');
  }

  function drawFallback() {
    const c = space.getContext('2d');
    if (!c) return;
    const sw = space.width, sh = space.height;
    if (isDawn) {
      const bg = c.createLinearGradient(0, 0, sw, sh);
      bg.addColorStop(0, '#cec6f7');
      bg.addColorStop(.50, '#eeeefe');
      bg.addColorStop(1, '#c1dbfa');
      c.fillStyle = bg;
      c.fillRect(0, 0, sw, sh);
      const blush = c.createRadialGradient(sw * .22, sh * .66, 0, sw * .22, sh * .66, sw * .48);
      blush.addColorStop(0, 'rgba(242,218,239,0.82)');
      blush.addColorStop(1, 'transparent');
      c.fillStyle = blush;
      c.fillRect(0, 0, sw, sh);
    } else {
      const cold = [11, 16, 23], violet = [13, 14, 21];
      c.fillStyle = color(violet, cold, 1);
      c.fillRect(0, 0, sw, sh);
    }
    const sx = sidebarWidth / width;
    c.save();
    c.translate(mix(sx + mix(.117, .083, passage), .29 + .05 * ascent, intro) * sw - driftX * sw * .025,
      (mix(mix(.138, .115, passage), .42 + .24 * ascent, intro) - driftY * .025) * sh);
    c.rotate(mix(-.51, -.27, intro));
    c.scale(mix(1, 1.9, intro), mix(.42, .26, intro));
    c.globalAlpha = galaxyBrightness();
    const core = c.createRadialGradient(0, 0, 0, 0, 0, sh * 0.25);
    core.addColorStop(0, isDawn ? '#ffffff' : '#dfd6e6');
    core.addColorStop(0.14, isDawn ? 'rgba(146,134,234,0.44)' : color([164, 137, 218], [151, 161, 213], 0.68));
    core.addColorStop(1, 'transparent');
    c.fillStyle = core;
    c.fillRect(-sh * 0.25, -sh * 0.25, sh * 0.5, sh * 0.5);
    for (let arm = 0; arm < 3; arm++) {
      c.beginPath();
      for (let i = 0; i <= 100; i++) {
        const a = i / 100 * 8 + arm * tau / 3 + time * 0.01;
        const r = sh * 0.19 * (i / 100) ** 1.7;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.strokeStyle = isDawn ? 'rgba(124,114,224,0.22)' : color([174, 150, 231], [157, 178, 213], 0.14);
      c.stroke();
    }
    c.restore();
    c.drawImage(codeSurface, 0, 0, sw, sh);
    function globe(x, y, r, phase, rings = false, horizon = false) {
      const turn = time / 94 * tau + phase;
      const lx = x + r * (-0.29 + 0.38 * Math.cos(turn));
      const ly = y - r * (0.98 + 0.06 * Math.sin(turn));
      const g = c.createRadialGradient(lx, ly, 0, lx, ly, r * (isDawn ? 1.18 : 0.69));
      if (isDawn) {
        if (horizon) {
          g.addColorStop(0, '#fffdf9');
          g.addColorStop(0.24, '#f4f2fd');
          g.addColorStop(1, '#d8dff8');
        } else {
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.45, '#d7d5f4');
          g.addColorStop(1, '#a6acd9');
        }
      } else {
        g.addColorStop(0, color([156, 143, 197], [153, 186, 208], 1));
        g.addColorStop(0.15, color([61, 55, 91], [47, 70, 91], 1));
        g.addColorStop(1, '#10131c');
      }
      if (rings) {
        c.save();
        c.translate(x, y);
        c.rotate(-0.31);
        if (isDawn) {
          c.shadowColor = 'rgba(255,255,255,0.92)';
          c.shadowBlur = 8;
        }
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.ellipse(0, 0, r * (1.7 + i * 0.24), r * (0.29 + i * 0.05), 0, 0, tau);
          c.strokeStyle = isDawn
            ? 'rgba(255,255,255,' + (0.78 - i * 0.11) + ')'
            : color([169, 154, 220], [145, 184, 208], 0.26 - i * 0.035);
          c.lineWidth = isDawn ? 1.5 : 1;
          c.stroke();
        }
        c.restore();
      }
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fillStyle = g;
      c.fill();
      c.beginPath();
      c.arc(x, y, r, 4.15 + 0.25 * Math.cos(turn), 5.28 + 0.27 * Math.cos(turn));
      const rim = .52 + .11 * Math.sin(time * .29 + phase);
      c.strokeStyle = isDawn
        ? (horizon ? 'rgba(253,230,184,' + clamp(rim + .32, 0, 1) + ')' : 'rgba(255,255,255,' + clamp(rim + .25, 0, 1) + ')')
        : color(horizon ? [190, 203, 251] : [181, 168, 222], [160, 201, 220], rim);
      c.shadowColor = isDawn
        ? (horizon ? 'rgba(214,174,110,0.65)' : 'rgba(124,114,224,0.45)')
        : color([158, 132, 220], [143, 182, 217], rim);
      c.shadowBlur = Math.max(3, sh * (.013 + (horizon ? .021 * intro : 0)));
      c.lineWidth = (isDawn && horizon ? 2 : 1) + (horizon ? 2.2 * intro : 0);
      c.stroke();
      c.shadowBlur = 0;
      c.lineWidth = 1;
    }
    globe(sw * mix(.973, .965 + .028 * ascent, intro), sh * mix(.16, .08 + .25 * ascent, intro),
      sh * mix(.084, Math.min(.217, .24 * width / height), intro), .34, true);
    globe(sw * mix(sx - 0.029, sx * 0.375, passage), sh * 0.69, sh * 0.068, 2.1);
    globe(sw * 0.845, sh * 0.254, sh * 0.014, 0.39);
    globe(sw * .55, sh * (1.885 + mix(mix(.784, .731, passage), .752 + .17 * ascent, intro)),
      sh * 1.885, .18, false, true);
  }

  function resize() {
    const rect = layer.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    sidebarTarget = sidebar?.getBoundingClientRect().width ?? 0;
    if (!last || lowMotion()) sidebarWidth = sidebarTarget;
    const bounds = composerBounds = inputCard?.getBoundingClientRect();
    mask = bounds ? [bounds.left / width, bounds.right / width] : [0.28, 0.89];
    const splashing = Boolean(splash);
    const rich = mode === 'immersive' && !reducedQuality && !splashing;
    const budget = splashing ? 640 : reducedQuality ? 720 : rich ? 1200 : 960;
    const skyScale = Math.min(1, budget / Math.max(width, height), Math.sqrt((splashing ? 360000 : 760000) / (width * height)));
    const skyWidth = Math.max(1, Math.round(width * skyScale));
    const skyHeight = Math.max(1, Math.round(height * skyScale));
    if (drawing && !drawing.resizeSky(skyWidth, skyHeight)) useFallback();
    const pixels = splashing ? 1050000 : reducedQuality ? 1500000 : rich ? 5400000 : 3800000;
    const dprCap = (splashing || reducedQuality) ? 1 : rich ? 1.75 : 1.5;
    const scale = drawing ? Math.min(devicePixelRatio || 1, dprCap, drawing.maxDimension / Math.max(width, height),
      Math.sqrt(pixels / (width * height))) : skyScale;
    ratio = Math.min(devicePixelRatio || 1, (splashing || reducedQuality) ? 1 : 1.5, Math.sqrt((splashing ? 960000 : 2600000) / (width * height)));
    const outputWidth = Math.max(1, Math.round(width * scale));
    const outputHeight = Math.max(1, Math.round(height * scale));
    if (space.width !== outputWidth || space.height !== outputHeight) {
      space.width = outputWidth;
      space.height = outputHeight;
    }
    const detailsW = Math.max(1, Math.round(width * ratio));
    const detailsH = Math.max(1, Math.round(height * ratio));
    if (details.width !== detailsW || details.height !== detailsH) {
      details.width = detailsW;
      details.height = detailsH;
    }
    // Glyphs are low-contrast, so their texture upload can stay below the Retina planet pass.
    const codeRatio = Math.min(1, Math.sqrt((reducedQuality ? 380000 : 720000) / (width * height)));
    const codeW = Math.max(1, Math.round(width * codeRatio));
    const codeH = Math.max(1, Math.round(height * codeRatio));
    if (codeSurface.width !== codeW || codeSurface.height !== codeH) {
      codeSurface.width = codeW;
      codeSurface.height = codeH;
    }
    const geomChanged = width !== lastResizeW || height !== lastResizeH || ratio !== lastResizeRatio;
    if (geomChanged) {
      lastResizeW = width;
      lastResizeH = height;
      lastResizeRatio = ratio;
      rain.resize(width, height, ratio);
      splash?.resize(width, height);
      splashSized = Boolean(splash);
    } else if (splash && !splashSized) {
      splash.resize(width, height);
      splashSized = true;
    }
    needsSize = false;
  }

  function decorOpacity(x, y) {
    const fade = smooth(mask[0] - 0.04, mask[0] + 0.05, x)
      * (1 - smooth(mask[1] - 0.05, mask[1] + 0.035, x));
    return (1 - fade * mix(0.62, 0.92, passage)) * (y > 0.78 ? 0.48 : 1);
  }

  function drawDetails() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const splashing = Boolean(splash?.playing);
    const rich = !splashing && !reducedQuality && mode === 'immersive';
    const sx = sidebarWidth / width;
    const density = width < 680 ? 0.65 : 1;
    const count = Math.floor((splashing ? 110 : reducedQuality ? 158 : rich ? dots.length : 277) * density);
    for (let i = 0; i < count; i++) {
      const s = dots[i];
      const x = s.x * width + Math.sin(time * 0.08 + s.phase) * 4 + driftX * 4;
      const y = s.y * height + Math.sin(time * 0.049 + s.phase) * 6;
      const terrain = mix(mix(.784, .731, passage), .752 + .17 * ascent, intro) + (s.x - .55) ** 2 * width / height * .53;
      if (s.y > terrain - 0.006 && i % 4 !== 0) continue;
      const alpha = s.light * (0.60 + 0.32 * Math.sin(time * s.beat + s.phase)) * (s.x < sx ? 0.63 : 1);
      const visibility = alpha * (0.36 + 0.64 * decorOpacity(s.x, s.y));
      if (isDawn) {
        const bright = clamp(visibility * 1.45, 0, 1);
        if (s.radius > 0.82) {
          ctx.fillStyle = 'rgba(255,255,255,' + clamp(bright * .34, 0, 1) + ')';
          ctx.beginPath();
          ctx.arc(x, y, s.radius * 2.4, 0, tau);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,' + bright + ')';
      } else {
        ctx.fillStyle = color([196, 181, 237], [183, 214, 240], visibility);
      }
      ctx.beginPath();
      ctx.arc(x, y, s.radius, 0, tau);
      ctx.fill();
    }

    const glintRgb = isDawn ? '255,255,255' : (passage > 0.5 ? '146,214,255' : '175,142,246');
    const glintLimit = splashing ? Math.min(8, glints.length) : glints.length;
    for (let idx = 0; idx < glintLimit; idx++) {
      const star = glints[idx];
      const x = star.x * width, y = star.y * height;
      const pulse = (.5 + .5 * Math.sin(time * tau / star.period + star.phase)) ** 3;
      const alpha = (.13 + pulse * .73) * decorOpacity(star.x, star.y);
      drawGlow(x, y, 7 + pulse * 8.5, glintRgb, isDawn ? alpha * 0.95 : alpha * 0.82);
      if (isDawn) {
        ctx.fillStyle = 'rgba(255,255,255,' + clamp(alpha * 1.25, 0, 1) + ')';
        ctx.beginPath();
        ctx.arc(x, y, .8 + pulse * .9, 0, tau);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + clamp(alpha * pulse * .92, 0, 1) + ')';
      } else {
        ctx.fillStyle = color([211, 191, 255], [194, 230, 255], alpha);
        ctx.beginPath();
        ctx.arc(x, y, .65 + pulse * .8, 0, tau);
        ctx.fill();
        ctx.strokeStyle = color([228, 210, 255], [212, 243, 255], alpha * pulse * .55);
      }
      ctx.lineWidth = .65;
      ctx.beginPath();
      ctx.moveTo(x - 3 - pulse * 3, y);
      ctx.lineTo(x + 3 + pulse * 3, y);
      ctx.moveTo(x, y - 2 - pulse * 2);
      ctx.lineTo(x, y + 2 + pulse * 2);
      ctx.stroke();
    }

    ctx.save();
    const galaxyParallax = drawing ? .33 : 0;
    ctx.translate(
      mix(sx + mix(.117, .083, passage), .29 + .05 * ascent, intro) * width - galaxyParallax * driftX * height / 210,
      mix(mix(.138, .115, passage), .42 + .24 * ascent, intro) * height - galaxyParallax * driftY * height / 170,
    );
    ctx.rotate(mix(drawing ? mix(-.51, -.63, passage) : -.51, -.27, intro));
    const galaxyLight = galaxyBrightness();
    const dustLimit = splashing ? 42 : rich ? dust.length : 76;
    for (let i = 0; i < dustLimit; i++) {
      const star = dust[i];
      const progress = wrap(time / star.period + star.delay, 1);
      const radius = mix(star.outer, .14, progress);
      // Use the same logarithmic spiral and projection as the galaxy shader.
      const angle = star.arm + 2.58 * Math.log(radius + .085) - time * .010;
      const x = Math.cos(angle) * radius * mix(.153, .282, intro) * height;
      const y = Math.sin(angle) * radius * mix(.062, .047, intro) * height;
      const fade = smooth(0, .17, progress) * (1 - smooth(.80, 1, progress));
      const shine = galaxyLight * star.alpha * fade * (.82 + .18 * Math.sin(time * star.beat + star.phase));
      if (i % 6 === 0) {
        ctx.fillStyle = isDawn
          ? 'rgba(255,255,255,' + clamp(shine * .44, 0, 1) + ')'
          : color([183, 153, 255], [154, 211, 255], shine * .16);
        ctx.beginPath();
        ctx.arc(x, y, star.radius * 2.4, 0, tau);
        ctx.fill();
      }
      ctx.fillStyle = isDawn
        ? 'rgba(255,255,255,' + clamp(shine * 1.05, 0, 1) + ')'
        : color([225, 201, 255], [194, 224, 255], shine);
      ctx.beginPath();
      ctx.arc(x, y, star.radius, 0, tau);
      ctx.fill();
    }
    ctx.restore();

    const orbitCount = splashing ? 0 : rich ? 5 : isDawn ? 4 : 3;
    for (let i = 0; i < orbitCount; i++) {
      const visibility = (1 - passage) * (1 - intro * .84);
      if (visibility === 0) continue;
      const cy = mix([0.72, 0.42, 1.12, 0.23, 0.61][i], [0.69, 0.50, 1.10, 0.26, 0.66][i], passage);
      const rx = [0.51, 0.43, 0.54, 0.45, 0.39][i] * width;
      const ry = [0.30, 0.21, 0.37, 0.14, 0.18][i] * height;
      const cx = [0.53, 0.44, 0.74, 0.61, 0.41][i] * width;
      const tilt = mix([-0.045, -0.20, -0.04, -0.18, -0.09][i], [-0.38, -0.28, 0.13, -0.24, -0.07][i], passage);
      const start = [3.36, 3.5, 3.43, 3.30, 3.55][i];
      const end = [5.93, 5.27, 5.88, 5.89, 5.46][i];
      const goldOrbit = isDawn && i % 2 === 0;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.strokeStyle = isDawn
        ? (goldOrbit
            ? 'rgba(205,165,100,' + clamp(visibility * (i === 0 ? 0.36 : 0.32), 0, 1) + ')'
            : 'rgba(124,114,224,' + clamp(visibility * 0.26, 0, 1) + ')')
        : color([147, 123, 210], [140, 182, 216], visibility * (i === 0 ? 0.48 : 0.30));
      ctx.lineWidth = i === 0 ? 0.95 : 0.65;
      ctx.setLineDash(passage > 0.6 && i !== 0 ? [1, 2] : []);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, start, end);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isDawn && i < 3) {
        const ticks = i === 0 ? 24 : 16;
        ctx.strokeStyle = goldOrbit
          ? 'rgba(205,165,100,' + clamp(visibility * 0.32, 0, 1) + ')'
          : 'rgba(124,114,224,' + clamp(visibility * 0.24, 0, 1) + ')';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let k = 1; k < ticks; k++) {
          const angle = mix(start, end, k / ticks);
          const ca = Math.cos(angle), sa = Math.sin(angle);
          const x = ca * rx, y = sa * ry;
          const nx = ca / rx, ny = sa / ry;
          const inv = 1 / Math.hypot(nx, ny);
          const half = k % 5 === 0 ? 4.5 : 2.3;
          ctx.moveTo(x - nx * inv * half, y - ny * inv * half);
          ctx.lineTo(x + nx * inv * half, y + ny * inv * half);
        }
        ctx.stroke();
      }
      for (let j = 0; j < (i === 0 ? 3 : 2); j++) {
        const t = wrap(0.13 + i * 0.17 + j * 0.27 + time / (107 + 19 * i + 13 * j), 1);
        const angle = mix(start, end, t);
        const x = Math.cos(angle) * rx, y = Math.sin(angle) * ry;
        const glow = smooth(0, 0.10, t) * (1 - smooth(0.90, 1, t));
        drawGlow(x, y, i === 0 ? 10 : 7, glintRgb, visibility * glow * (isDawn ? 0.92 : 0.85));
        ctx.fillStyle = isDawn
          ? 'rgba(255,255,255,' + clamp(visibility * 0.98 * glow, 0, 1) + ')'
          : color([224, 210, 255], [211, 239, 255], visibility * 0.96 * glow);
        ctx.beginPath();
        ctx.ellipse(x, y, i === 0 ? 2.3 : 1.35, 1.1, 0, 0, tau);
        ctx.fill();
      }
      ctx.restore();
    }

    if (passage > 0) {
      const origin = sx * width;
      const span = width - origin;
      for (const [index, path] of chatOrbits.entries()) {
        const points = path.map((v, i) => i % 2 ? v * height : origin + v * span);
        const gradient = ctx.createLinearGradient(points[0], points[1], points[6], points[7]);
        gradient.addColorStop(0, 'transparent');
        if (isDawn) {
          const gold = index === 1;
          gradient.addColorStop(.20, gold ? 'rgba(205,165,100,' + (.34 * passage) + ')' : 'rgba(124,114,224,' + (.26 * passage) + ')');
          gradient.addColorStop(.75, gold ? 'rgba(205,165,100,' + (.26 * passage) + ')' : 'rgba(124,114,224,' + (.22 * passage) + ')');
        } else {
          gradient.addColorStop(.20, color([173, 155, 222], [159, 206, 233], .37 * passage));
          gradient.addColorStop(.75, color([184, 170, 234], [179, 216, 239], .28 * passage));
        }
        gradient.addColorStop(1, 'transparent');
        ctx.strokeStyle = gradient;
        ctx.lineWidth = .75;
        ctx.setLineDash(isDawn && index === 0 ? [] : [.8, 2]);
        ctx.beginPath();
        ctx.moveTo(points[0], points[1]);
        ctx.bezierCurveTo(...points.slice(2));
        ctx.stroke();
        ctx.setLineDash([]);
        for (let j = 0; j < (index === 2 ? 2 : 3); j++) {
          const t = wrap(.22 + j * .27 + time / (165 + index * 41 + j * 17), 1);
          const u = 1 - t;
          const x = u ** 3 * points[0] + 3 * u * u * t * points[2] + 3 * u * t * t * points[4] + t ** 3 * points[6];
          const y = u ** 3 * points[1] + 3 * u * u * t * points[3] + 3 * u * t * t * points[5] + t ** 3 * points[7];
          const glow = passage * smooth(0, .17, t) * (1 - smooth(.84, 1, t));
          drawGlow(x, y, isDawn ? 10 : 11, glintRgb, glow * 0.88);
          ctx.fillStyle = isDawn
            ? 'rgba(255,255,255,' + clamp(glow * 1.0, 0, 1) + ')'
            : color([230, 213, 255], [218, 246, 255], glow * .95);
          ctx.beginPath();
          ctx.arc(x, y, 1.55, 0, tau);
          ctx.fill();
        }
      }
    }

    if (isDawn && !splashing) {
      const dustCount = reducedQuality ? 18 : dawnDust.length;
      const baseHorizon = mix(mix(.784, .731, passage), .752 + .17 * ascent, intro);
      for (let i = 0; i < dustCount; i++) {
        const mote = dawnDust[i];
        const rise = wrap(time * mote.speed * .16 + mote.phase / tau, 1);
        const fade = smooth(0, .20, rise) * (1 - smooth(.74, 1, rise));
        const px = mote.x * width + Math.sin(time * mote.speed + mote.phase) * mote.drift;
        const curveY = baseHorizon + (px / width - .55) ** 2 * width / height * .53;
        const py = (curveY - mote.lift * (.35 + rise * .95)) * height;
        const twinkle = .48 + .38 * Math.sin(time * 1.15 + mote.phase);
        const alpha = fade * twinkle * (1 - intro * .5);
        drawGlow(px, py, mote.sparkle ? 7.5 : 5.5, '255,255,255', alpha * 0.92);
        ctx.fillStyle = 'rgba(255,255,255,' + clamp(alpha * 1.35, 0, 1) + ')';
        ctx.beginPath();
        ctx.arc(px, py, mote.radius, 0, tau);
        ctx.fill();
        if (mote.sparkle) {
          ctx.strokeStyle = 'rgba(255,255,255,' + clamp(alpha * .92, 0, 1) + ')';
          ctx.lineWidth = .65;
          const arm = 2.8 + mote.radius * 1.4;
          ctx.beginPath();
          ctx.moveTo(px - arm, py);
          ctx.lineTo(px + arm, py);
          ctx.moveTo(px, py - arm * .85);
          ctx.lineTo(px, py + arm * .85);
          ctx.stroke();
        }
      }
    }

    const meteorPhase = wrap(time + 17, rich ? 28 : 55);
    if (meteorPhase < 1.4) {
      const x = width * 0.80 - meteorPhase * 92;
      const y = height * 0.30 + meteorPhase * 49;
      const g = ctx.createLinearGradient(x, y, x + 66, y - 35);
      const peak = Math.sin(meteorPhase / 1.4 * Math.PI) * 0.42;
      g.addColorStop(0, isDawn ? 'rgba(255,255,255,' + clamp(peak * 1.7, 0, 1) + ')' : color([218, 203, 248], [189, 232, 250], peak));
      g.addColorStop(1, 'transparent');
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 66, y - 35);
      ctx.stroke();
    }
  }

  function drawCodeRain(now) {
    const ctx = code;
    if (!ctx) return;
    ctx.setTransform(codeSurface.width / width, 0, 0, codeSurface.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const mono = 'SFMono-Regular, Menlo, "Cascadia Mono", Consolas, monospace';
    ctx.font = (width > 1100 ? 10 : 8) + 'px ' + mono;
    const lineHeight = width > 1100 ? 14 : 12;
    rain.draw(ctx, now, codeTime, (x, y) => decorOpacity(x / width, y / height), reducedQuality);

    const hudReveal = splash?.interfaceOpacity ?? 1;
    if (width > 850 && hudReveal > 0) {
      const step = codeTime + 3;
      const cycle = Math.floor(step / 24);
      const fragment = scope[cycle % scope.length];
      const len = fragment.reduce((sum, entry) => sum + entry[0].length + 4, 0);
      const t = wrap(step, 24);
      const charCount = Math.floor(len * Math.min(1, t / 8, (24 - t) / 4));
      const homeX = width * Math.max(0.82, Math.min(mask[1] + 0.017, 0.885)) - 4;
      const hudX = Math.max(width * 0.81, mask[1] * width + 15);
      const room = width - hudX - 12;
      const hud = smooth(0.05, 0.9, passage);
      const widestLine = Math.max(...fragment.map(([text]) => text.length));
      const fits = room >= Math.max(116, widestLine * 8 * 0.61 + 16);
      const opacity = fits ? 1 : 1 - hud;
      const font = clamp((room - 16) / (widestLine * 0.61), 8, 11);
      const leading = mix(lineHeight + 1, font + 5, hud);
      const x = mix(homeX, fits ? hudX + 8 : homeX, hud);
      const y = height * (0.34 + (cycle % 3) * 0.052);
      ctx.save();
      if (hud > .001 && fits) {
        const wash = ctx.createLinearGradient(hudX, y, hudX + room, y + 18);
        wash.addColorStop(0, isDawn ? 'rgba(255,255,255,' + .44 * hud * hudReveal + ')' : 'rgba(76, 101, 141,' + .12 * hud * hudReveal + ')');
        wash.addColorStop(1, isDawn ? 'rgba(244,243,252,' + .12 * hud * hudReveal + ')' : 'rgba(22, 29, 47,' + .025 * hud * hudReveal + ')');
        ctx.fillStyle = wash;
        ctx.beginPath();
        ctx.roundRect(hudX, y - 15, room, leading * fragment.length + 13, 6);
        ctx.fill();
        ctx.strokeStyle = isDawn ? 'rgba(94, 84, 232,' + .26 * hud * hudReveal + ')' : 'rgba(150, 193, 224,' + .24 * hud * hudReveal + ')';
        ctx.lineWidth = .75;
        ctx.beginPath();
        ctx.moveTo(hudX, y + 15);
        ctx.lineTo(hudX, y - 10);
        ctx.quadraticCurveTo(hudX, y - 15, hudX + 5, y - 15);
        ctx.lineTo(hudX + 31, y - 15);
        ctx.stroke();
      }
      ctx.globalAlpha = opacity * hudReveal;
      ctx.font = mix(width > 1100 ? 10 : 8, font, hud) + 'px ' + mono;
      ctx.translate(x, y);
      ctx.rotate(-0.035 * (1 - hud));
      let left = charCount;
      for (const [text, type] of fragment) {
        if (left < 0) break;
        const alpha = mix(isDawn ? 0.28 : 0.18, isDawn ? 0.50 : 0.68, passage) * decorOpacity(x / width, y / height);
        ctx.fillStyle = isDawn
          ? color([88, 98, 138], [[83, 93, 122], [74, 91, 184], [102, 82, 214]][type], alpha)
          : color([168, 152, 213], [[180, 191, 221], [149, 210, 223], [209, 182, 231]][type], alpha);
        ctx.fillText(text.slice(0, left), 0, 0);
        if (left <= text.length && Math.floor(codeTime * 1.2) % 2 === 0) {
          ctx.fillRect(ctx.measureText(text.slice(0, left)).width + 2, -7, 3, 8);
        }
        left -= text.length + 4;
        ctx.translate(0, leading);
      }
      ctx.restore();
    }
  }

  function shouldDraw() { return Boolean(pluginEnabled && (splash || (page && !browserHole)) && active && !doc.hidden && !gone); }

  function queue() {
    const now = performance.now();
    const focused = doc.hasFocus();
    const visible = shouldDraw();
    const motion = visible && !lowMotion() && (splash || (focused && (
      mode === 'immersive' || now < awakeUntil || passage !== Number(page === 'chat')
      || sidebarWidth !== sidebarTarget
    )));
    html.toggleAttribute('data-cosmic-animating', Boolean(motion && focused));
    if (frame || wait || !visible) return;
    if (!dirty && !motion && !pointer) {
      last = 0;
      slowFrames = 0;
      return;
    }
    const cap30 = reducedQuality;
    if (!cap30) {
      frame = requestAnimationFrame(now => quietly(() => draw(now)));
      return;
    }
    const gap = last ? Math.max(0, 1000 / 30 - (now - last) - 4) : 0;
    const request = () => {
      wait = 0;
      if (shouldDraw()) frame = requestAnimationFrame(now => quietly(() => draw(now)));
    };
    if (gap > 6) wait = setTimeout(request, gap);
    else request();
  }

  function draw(now) {
    frame = 0;
    if (!shouldDraw()) return;
    const interval = last ? Math.max(0, (now - last) / 1000) : 0;
    const elapsed = splash?.playing ? Math.min(interval, .05) : Math.min(interval, .12);
    const focused = doc.hasFocus();
    if (!lowMotion() && !reducedQuality && focused && !needsSize && !splash && interval < .18) {
      slowFrames = interval > .028 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 16) {
        reducedQuality = true;
        needsSize = true;
      }
    }
    const refreshAll = needsSize || dirty;
    if (needsSize) resize();
    if (pointer) {
      lightComposer(pointer.x, pointer.y);
      rain.move(pointer.x, pointer.y, now);
      pointer = undefined;
    }
    last = now;
    const goal = Number(page === 'chat' && !splash?.playing);
    if (lowMotion() || (!focused && !splash)) {
      passage = goal;
      sidebarWidth = sidebarTarget;
      driftX = driftY = 0;
    } else {
      time += elapsed;
      codeTime += elapsed * mix(1, 0.67, passage);
      passage += clamp(goal - passage, -elapsed / 1.2, elapsed / 1.2);
      const delta = Math.min(elapsed * 3.4, 1);
      sidebarWidth += (sidebarTarget - sidebarWidth) * delta;
      if (Math.abs(sidebarTarget - sidebarWidth) < .5) sidebarWidth = sidebarTarget;
      const depthX = .12 * Math.sin(time * .11);
      const depthY = .07 * Math.sin(time * .081 + .6);
      driftX += (depthX + (mode === 'immersive' ? pointerX : 0) - driftX) * delta;
      driftY += (depthY + (mode === 'immersive' ? pointerY : 0) - driftY) * delta;
    }
    splash?.advance(elapsed, ready);
    const isSplashing = Boolean(splash?.playing);
    if (lastSplashing && !isSplashing) {
      quietly(update);
    }
    lastSplashing = isSplashing;
    intro = splash?.cameraBlend ?? 0;
    ascent = splash?.cameraRise ?? 0;
    const splashMoving = Boolean(splash && (!isSplashing || (ascent > 0 && ascent < 1)));
    const codeStep = isSplashing ? Infinity : 45;
    const skyStep = splashMoving ? (reducedQuality ? 32 : 0) : (isSplashing ? 50 : (passage !== goal ? 34 : 50));
    const webglStep = 0;
    const refreshCode = isSplashing ? refreshAll : (refreshAll || now - codeAt >= codeStep);
    const refreshSky = refreshAll || now - skyAt >= skyStep;
    const refreshWebgl = refreshAll || refreshSky || now - webglAt >= webglStep;
    if (refreshCode) {
      if (isSplashing) code?.clearRect(0, 0, codeSurface.width, codeSurface.height);
      else drawCodeRain(now);
      codeAt = now;
    }
    if (refreshSky) skyAt = now;
    if (refreshWebgl) {
      webglAt = now;
      if (drawing) drawing.draw(refreshCode, refreshSky);
      else drawFallback();
    }
    if (ctx) drawDetails();
    splash?.paint(ctx, width, height, reducedQuality);
    dirty = false;
    queue();
  }

  function invalidate(size = false) {
    needsSize = needsSize || size;
    dirty = true;
    queue();
  }

  function wake() {
    awakeUntil = performance.now() + 1200;
    if (!frame && !wait) queue();
  }

  function lightComposer(clientX, clientY) {
    const style = inputCard?.style;
    if (!style) return;
    const bounds = composerBounds ??= inputCard.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = clientX - bounds.left;
    const y = clientY - bounds.top;
    const glowX = clamp(x, 0, bounds.width);
    const glowY = clamp(y, 0, bounds.height);
    const distance = x === glowX && y === glowY
      ? Math.min(x, bounds.width - x, y, bounds.height - y)
      : Math.hypot(x - glowX, y - glowY);
    const strength = 1 - smooth(0, 75, distance);
    inputCard.toggleAttribute('data-cosmic-glow-active', strength > 0);
    if (strength === 0) {
      style.removeProperty('--cosmic-glow-strength');
      return;
    }
    style.setProperty('--cosmic-glow-x', 100 * glowX / bounds.width + '%');
    style.setProperty('--cosmic-glow-y', 100 * glowY / bounds.height + '%');
    style.setProperty('--cosmic-glow-strength', String(strength));
  }

  function resetComposerLight() {
    pointer = undefined;
    inputCard?.removeAttribute('data-cosmic-glow-active');
    for (const name of ['--cosmic-glow-strength', '--cosmic-glow-x', '--cosmic-glow-y']) {
      inputCard?.style.removeProperty(name);
    }
  }

  let titleBarOverlayTimer = 0;
  let lastOverlayKey = '';

  function syncTitleBarOverlay(restore = false) {
    const api = globalThis.electronNative;
    if (typeof api?.setTitleBarOverlay !== 'function' || api.customWindowControls === true) return;
    if (/Mac/i.test(globalThis.navigator?.userAgent || '')) return;
    const transparent = !restore && pluginEnabled && Boolean(page);
    const color = transparent ? 'rgba(0, 0, 0, 0)' : (isDawn ? '#ffffff' : '#131313');
    const symbolColor = transparent
      ? (isDawn ? '#363e5c' : '#eceff4')
      : (isDawn ? '#000000' : '#fafafa');
    const key = `${color}|${symbolColor}`;
    if (!restore && key === lastOverlayKey) return;
    lastOverlayKey = key;
    try {
      Promise.resolve(api.setTitleBarOverlay({ color, symbolColor })).catch(() => {});
    } catch {}
  }

  function scheduleTitleBarOverlay(delay = 150) {
    clearTimeout(titleBarOverlayTimer);
    if (gone || !pluginEnabled || !page) return;
    titleBarOverlayTimer = setTimeout(() => {
      titleBarOverlayTimer = 0;
      if (gone || !pluginEnabled || !page) return;
      lastOverlayKey = '';
      syncTitleBarOverlay(false);
    }, delay);
  }

  function refreshTitleBarOverlay(force = false) {
    if (force) lastOverlayKey = '';
    syncTitleBarOverlay(false);
    scheduleTitleBarOverlay(150);
  }

  function suspendScene() {
    clearTimeout(titleBarOverlayTimer);
    titleBarOverlayTimer = 0;
    syncTitleBarOverlay(true);
    splash?.destroy();
    splash = undefined;
    splashSized = false;
    resizeObserver.disconnect();
    clearTimeout(wait);
    clearTimeout(typing);
    clearTimeout(transitionWait);
    cancelAnimationFrame(frame);
    frame = wait = typing = transitionWait = 0;
    awakeUntil = 0;
    last = 0;
    slowFrames = 0;
    rain.clear();
    resetComposerLight();
    gradient?.remove();
    gradient = undefined;
    logoStar?.remove();
    logoStar = undefined;
    logoRingFront?.remove();
    logoRingFront = undefined;
    themeToggle?.remove();
    locationRow?.removeAttribute('data-cosmic-location-row');
    locationRow = undefined;
    inputCard?.removeAttribute('data-cosmic-typing');
    inputCard?.removeAttribute('data-cosmic-working');
    inputCard = undefined;
    sidebar = undefined;
    creationRoot = undefined;
    page = '';
    hasPage = false;
    layer.remove();
    html.removeAttribute('data-cosmic-page');
    html.removeAttribute('data-cosmic-motion');
    html.removeAttribute('data-cosmic-animating');
    if (html.getAttribute('data-theme') === 'cosmic-dawn') html.removeAttribute('data-theme');
  }

  function syncHostTheme() {
    const next = hostLightMode();
    const changed = next !== isDawn;
    isDawn = next;
    if (doc.body?.hasAttribute?.('data-agy-theme')) {
      const nextLight = isDawn ? 'light' : 'dark';
      if (readPref(hostLightKey) !== nextLight) writePref(hostLightKey, nextLight);
    }
    if (pluginEnabled) {
      if (isDawn) {
        if (html.getAttribute('data-theme') !== 'cosmic-dawn') html.setAttribute('data-theme', 'cosmic-dawn');
      } else if (html.getAttribute('data-theme') === 'cosmic-dawn') {
        html.removeAttribute('data-theme');
      }
    }
    rain.setTheme?.(isDawn);
    splash?.setTheme?.(isDawn);
    setGradient(doc.querySelector(selectors.greeting), changed);
    syncThemeToggle();
    if (pluginEnabled) refreshTitleBarOverlay(true);
    if (pluginEnabled && changed) invalidate();
  }

  function findThemeModeProvider() {
    if (themeModeProvider && typeof themeModeProvider.pushUpdate === 'function') return themeModeProvider;
    const root = doc.querySelector('#root');
    if (!root) return null;
    const key = Object.keys(root).find(k => k.startsWith('__reactContainer$') || k.startsWith('__reactFiber$'));
    if (!key) return null;
    const seen = new Set();
    const stack = [[root[key], 0]];
    while (stack.length) {
      const [fiber, depth] = stack.pop();
      if (!fiber || depth > 90 || seen.has(fiber)) continue;
      seen.add(fiber);
      const val = fiber.memoizedProps?.value;
      if (val && typeof val === 'object' && typeof val.themeModeProvider?.pushUpdate === 'function') {
        themeModeProvider = val.themeModeProvider;
        return themeModeProvider;
      }
      if (fiber.sibling) stack.push([fiber.sibling, depth + 1]);
      if (fiber.child) stack.push([fiber.child, depth + 1]);
    }
    return null;
  }

  function toggleHostTheme() {
    const wantLight = !isDawn;
    const provider = findThemeModeProvider();
    if (provider) {
      try {
        // Host ThemeMode enum: 1 = System, 2 = Light, 3 = Dark.
        provider.pushUpdate(wantLight ? 2 : 3);
        return;
      } catch {}
    }
    if (doc.body?.hasAttribute?.('data-agy-theme')) {
      doc.body.classList?.toggle?.('dark', !wantLight);
      html.classList?.toggle?.('dark', !wantLight);
    } else {
      if (wantLight) html.setAttribute('data-theme', 'cosmic-dawn');
      else if (html.getAttribute('data-theme') === 'cosmic-dawn') html.removeAttribute('data-theme');
      writePref(hostLightKey, wantLight ? 'light' : 'dark');
    }
    syncHostTheme();
  }

  function buildThemeIcon(dawn) {
    const svg = doc.createElementNS(namespace, 'svg');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.85');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (dawn) {
      const circle = doc.createElementNS(namespace, 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', '12');
      circle.setAttribute('r', '4');
      svg.append(circle);
      for (const [x1, y1, x2, y2] of [
        ['12', '2', '12', '4.2'], ['12', '19.8', '12', '22'],
        ['4.93', '4.93', '6.49', '6.49'], ['17.51', '17.51', '19.07', '19.07'],
        ['2', '12', '4.2', '12'], ['19.8', '12', '22', '12'],
        ['4.93', '19.07', '6.49', '17.51'], ['17.51', '6.49', '19.07', '4.93'],
      ]) {
        const line = doc.createElementNS(namespace, 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        svg.append(line);
      }
    } else {
      const path = doc.createElementNS(namespace, 'path');
      path.setAttribute('d', 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401');
      svg.append(path);
    }
    return svg;
  }

  function syncThemeToggle() {
    if (!themeToggle) return;
    const modeName = isDawn ? 'light' : 'dark';
    const label = ui.t(isDawn ? 'switchToDark' : 'switchToLight');
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
    themeToggle.dataset.mode = modeName;
    if (themeToggleSvg?.dataset?.mode !== modeName) {
      const nextSvg = buildThemeIcon(isDawn);
      nextSvg.dataset.mode = modeName;
      themeToggle.replaceChildren(nextSvg);
      themeToggleSvg = nextSvg;
    }
  }

  function putThemeToggle() {
    if (!pluginEnabled) return;
    const header = doc.querySelector('[data-main-content-header]');
    const anchor = header?.querySelector(
      '[data-testid="titlebar-more-actions"], [data-testid="toggle-overview-panel"], [data-testid="toggle-auxiliary-side-panel"]',
    );
    if (!anchor?.parentElement) return;
    if (!themeToggle) {
      themeToggle = doc.createElement('button');
      themeToggle.type = 'button';
      themeToggle.className = 'cosmic-theme-toggle';
      themeToggle.setAttribute('data-cosmic-owned', '');
      themeToggle.setAttribute('data-testid', 'cosmic-theme-toggle');
      themeToggle.setAttribute('translate', 'no');
      themeToggle.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        quietly(toggleHostTheme);
      });
    }
    syncThemeToggle();
    if (themeToggle.parentElement !== anchor.parentElement || themeToggle.nextElementSibling !== anchor) {
      anchor.before(themeToggle);
    }
  }

  function setMode(value) {
    if (mode !== value) {
      reducedQuality = false;
      slowFrames = 0;
    }
    mode = value;
    if (lowMotion()) {
      splash?.destroy();
      rain.clear();
      resetComposerLight();
    }
    if (!pluginEnabled) return;
    html.setAttribute('data-cosmic-motion', lowMotion() ? 'static' : mode);
    invalidate(true);
  }

  function putSettings() {
    const anchor = doc.querySelector(selectors.settings);
    const appearance = anchor?.closest('.max-w-2xl, [role="tabpanel"]');
    const owner = appearance?.querySelector(':scope > .gap-8') || appearance;
    if (!owner || settings?.parentElement === owner) return;
    if (settings) {
      owner.prepend(settings);
      return;
    }
    settings = doc.createElement('details');
    settings.className = 'cosmic-settings';
    settings.setAttribute('data-cosmic-owned', '');
    settings.setAttribute('translate', 'no');
    const heading = doc.createElement('summary');
    const icon = doc.createElement('img');
    icon.src = settingsIcon;
    icon.alt = '';
    const title = doc.createElement('span');
    const badge = doc.createElement('span');
    badge.className = 'cosmic-settings-badge';
    heading.append(icon, title, badge);
    const controls = doc.createElement('div');
    controls.className = 'cosmic-settings-controls';
    const enabledSetting = doc.createElement('label');
    enabledSetting.className = 'cosmic-motion-setting cosmic-enable-setting';
    const enabledLabel = doc.createElement('span');
    const enabledToggle = doc.createElement('input');
    enabledToggle.type = 'checkbox';
    enabledToggle.className = 'cosmic-switch';
    enabledToggle.setAttribute('role', 'switch');
    enabledToggle.checked = pluginEnabled;
    enabledSetting.append(enabledLabel, enabledToggle);
    const languageSetting = doc.createElement('label');
    languageSetting.className = 'cosmic-motion-setting';
    const languageLabel = doc.createElement('span');
    const language = doc.createElement('select');
    const autoOption = doc.createElement('option');
    autoOption.value = 'auto';
    language.append(autoOption);
    for (const [code, name] of Object.entries(COSMIC_LANGUAGES)) {
      const option = doc.createElement('option');
      option.value = code;
      option.lang = code;
      option.textContent = name;
      language.append(option);
    }
    languageSetting.append(languageLabel, language);
    const languageHint = doc.createElement('p');
    languageHint.className = 'cosmic-setting-hint';
    const motionSetting = doc.createElement('label');
    motionSetting.className = 'cosmic-motion-setting';
    const motionLabel = doc.createElement('span');
    motionSetting.append(motionLabel);
    const menu = doc.createElement('select');
    for (const value of modes) {
      const option = doc.createElement('option');
      option.value = value;
      menu.append(option);
    }
    menu.value = mode;
    menu.addEventListener('change', () => {
      if (!modes.includes(menu.value)) return;
      writePref(preference, menu.value);
      setMode(menu.value);
    });
    motionSetting.append(menu);

    const splashGroup = doc.createElement('div');
    splashGroup.className = 'cosmic-setting-group';
    const splashSetting = doc.createElement('label');
    splashSetting.className = 'cosmic-motion-setting';
    const splashLabel = doc.createElement('span');
    const splashToggle = doc.createElement('input');
    splashToggle.type = 'checkbox';
    splashToggle.className = 'cosmic-switch';
    splashToggle.setAttribute('role', 'switch');
    splashToggle.checked = splashEnabled;
    splashSetting.append(splashLabel, splashToggle);

    const soundSettings = doc.createElement('label');
    soundSettings.className = 'cosmic-motion-setting cosmic-sub-setting';
    const soundLabel = doc.createElement('span');
    const toggle = doc.createElement('input');
    toggle.type = 'checkbox';
    toggle.checked = soundEnabled;
    toggle.addEventListener('change', () => {
      soundEnabled = toggle.checked;
      writePref(soundPreference, soundEnabled ? 'on' : 'off');
    });
    soundSettings.append(soundLabel, toggle);
    splashGroup.append(splashSetting, soundSettings);
    function syncSettingsState() {
      settings.dataset.disabled = String(!pluginEnabled);
      enabledToggle.checked = pluginEnabled;
      badge.hidden = pluginEnabled;
      language.disabled = !pluginEnabled;
      menu.disabled = !pluginEnabled;
      splashToggle.checked = splashEnabled;
      splashToggle.disabled = !pluginEnabled;
      const soundDisabled = !pluginEnabled || !splashEnabled;
      toggle.disabled = soundDisabled;
      soundSettings.dataset.disabled = String(soundDisabled);
    }
    function localizeSettings() {
      settings.lang = ui.code;
      autoOption.textContent = ui.t('autoYield');
      language.value = ui.selection || ui.code;
      title.textContent = ui.t('brand');
      badge.textContent = ui.t('disabled');
      enabledLabel.textContent = ui.t('enablePlugin');
      languageLabel.textContent = ui.t('language');
      languageHint.textContent = ui.t('autoYieldHint');
      motionLabel.textContent = ui.t('motion');
      splashLabel.textContent = ui.t('startupAnimation');
      soundLabel.textContent = ui.t('startupSound');
      for (const option of menu.options) option.textContent = ui.t(option.value);
    }
    splashToggle.addEventListener('change', () => {
      splashEnabled = splashToggle.checked;
      if (!splashEnabled) allowSplash = false;
      writePref(splashPreference, splashEnabled ? 'on' : 'off');
      syncSettingsState();
    });
    enabledToggle.addEventListener('change', () => {
      pluginEnabled = enabledToggle.checked;
      allowSplash = false;
      changeEnabled(pluginEnabled);
      if (pluginEnabled) {
        syncHostTheme();
        setMode(mode);
        update();
        invalidate(true);
      } else {
        suspendScene();
      }
      syncSettingsState();
    });
    language.addEventListener('change', () => {
      changeLanguage(language.value);
      localizeSettings();
      syncThemeToggle();
    });
    localizeSettings();
    syncSettingsState();
    controls.append(enabledSetting, languageSetting, languageHint, motionSetting, splashGroup);
    settings.append(heading, controls);
    owner.prepend(settings);
  }

  function setGradient(greeting, force = false) {
    const svg = greeting?.querySelector('svg.home-greeting-mark');
    if (greeting) {
      if (!logoRingFront) {
        logoRingFront = doc.createElement('span');
        logoRingFront.className = 'cosmic-logo-ring-front';
        logoRingFront.setAttribute('data-cosmic-owned', '');
        logoRingFront.setAttribute('aria-hidden', 'true');
      }
      if (logoRingFront.parentElement !== greeting) greeting.append(logoRingFront);
    } else if (logoRingFront) {
      logoRingFront.remove();
    }
    if (greeting && isDawn) {
      if (!logoStar) {
        logoStar = doc.createElement('span');
        logoStar.className = 'cosmic-logo-star';
        logoStar.setAttribute('data-cosmic-owned', '');
        logoStar.setAttribute('aria-hidden', 'true');
      }
      if (logoStar.parentElement !== greeting) greeting.append(logoStar);
    } else if (logoStar) {
      logoStar.remove();
    }
    if (!svg || (!force && gradient?.parentElement === svg && gradientDawn === isDawn)) return;
    gradient?.remove();
    gradientDawn = isDawn;
    gradient = doc.createElementNS(namespace, 'defs');
    const linear = doc.createElementNS(namespace, 'linearGradient');
    linear.id = 'cosmic-logo-ink';
    linear.setAttribute('x1', isDawn ? '.18' : '0');
    linear.setAttribute('y1', '0');
    linear.setAttribute('x2', isDawn ? '.82' : '.8');
    linear.setAttribute('y2', '1');
    const stops = isDawn
      ? [['0%', '#7668E8'], ['48%', '#5146A8'], ['100%', '#70C9FF']]
      : [['0%', '#fcf7ff'], ['38%', '#e0d5fa'], ['100%', '#8171b0']];
    for (const [offset, stopColor] of stops) {
      const stop = doc.createElementNS(namespace, 'stop');
      stop.setAttribute('offset', offset);
      stop.setAttribute('stop-color', stopColor);
      linear.append(stop);
    }
    gradient.append(linear);
    if (isDawn) {
      const rim = doc.createElementNS(namespace, 'linearGradient');
      rim.id = 'cosmic-logo-rim';
      rim.setAttribute('x1', '0');
      rim.setAttribute('y1', '0');
      rim.setAttribute('x2', '1');
      rim.setAttribute('y2', '1');
      for (const [offset, stopColor, opacity] of [
        ['0%', '#ffffff', '.74'],
        ['48%', '#b9dcff', '.30'],
        ['100%', '#ffffff', '.62'],
      ]) {
        const stop = doc.createElementNS(namespace, 'stop');
        stop.setAttribute('offset', offset);
        stop.setAttribute('stop-color', stopColor);
        stop.setAttribute('stop-opacity', opacity);
        rim.append(stop);
      }
      gradient.append(rim);
    }
    svg.prepend(gradient);
  }

  const resizeObserver = new ResizeObserver(() => {
    if (!splash?.playing) quietly(() => invalidate(true));
  });
  // Base UI hides the background from assistive technology while leaving it on screen.
  const isVisible = node => node.getClientRects().length > 0
    && !node.closest('[hidden],[aria-hidden="true"]:not([data-base-ui-inert])');
  function update(allowEmpty = false) {
    scan = 0;
    if (gone || !doc.body) return;
    if (!pluginEnabled) {
      putSettings();
      return;
    }
    composerBounds = undefined;
    if (!layer.isConnected) {
      doc.body.prepend(layer);
      if (!active) {
        if (allowSplash && !lowMotion()) {
          splash = mountCosmicSplash(doc, layer, invalidate, () => {
            splash = undefined;
            invalidate(true);
          }, soundEnabled, isDawn);
        }
        allowSplash = false;
        drawing = gpu(space);
        if (!drawing) {
          useFallback();
        } else {
          space.addEventListener('webglcontextlost', event => {
            event.preventDefault();
            useFallback();
            invalidate(true);
          }, { signal, once: true });
        }
        layer.setAttribute('data-renderer', drawing ? 'webgl' : 'fallback');
        active = true;
      }
    }
    const home = Array.from(doc.querySelectorAll(selectors.home)).find(isVisible);
    const chat = home ? undefined : Array.from(doc.querySelectorAll(selectors.conversation))
      .find(node => !node.closest('[data-testid="subagent-tab-conversation"]') && isVisible(node));
    const nextPage = home ? 'home' : chat ? 'chat' : '';
    if (!nextPage && page && !allowEmpty) {
      if (!transitionWait) transitionWait = setTimeout(() => { transitionWait = 0; quietly(() => update(true)); }, 280);
      return;
    }
    if (transitionWait) {
      clearTimeout(transitionWait);
      transitionWait = 0;
    }
    const nextSidebar = doc.querySelector('[data-testid="sidebar-split"] > :first-child');
    const scopedInput = (home || chat)?.querySelector(selectors.input);
    const nextInput = scopedInput || Array.from(doc.querySelectorAll(selectors.input)).find(isVisible);
    const changed = nextPage !== page;
    const creationChanged = creationRoot !== home;
    const nextBrowserHole = doc.body.dataset.hasBrowserHole === 'true'
      || doc.body.dataset.hasDrawerBrowserHole === 'true'
      || doc.body.dataset.hasThreeLayerBrowserHole === 'true'
      || Boolean(doc.querySelector('[data-main-content-body][data-has-browser-hole="true"]'));
    const browserChanged = nextBrowserHole !== browserHole;
    browserHole = nextBrowserHole;
    if (creationChanged) {
      creationRoot = home;
      rain.clear();
    }
    if (!hasPage && nextPage) {
      if (!splash?.playing) passage = Number(nextPage === 'chat');
      hasPage = true;
    }
    page = nextPage;
    if (changed) {
      if (page) html.setAttribute('data-cosmic-page', page);
      else html.removeAttribute('data-cosmic-page');
      refreshTitleBarOverlay(true);
    }
    if (nextSidebar !== sidebar || nextInput !== inputCard) {
      resizeObserver.disconnect();
      clearTimeout(typing);
      inputCard?.removeAttribute('data-cosmic-typing');
      inputCard?.removeAttribute('data-cosmic-working');
      resetComposerLight();
      sidebar = nextSidebar;
      inputCard = nextInput;
      if (sidebar) resizeObserver.observe(sidebar);
      if (inputCard) resizeObserver.observe(inputCard);
      needsSize = true;
    }
    let working = false;
    if (inputCard) {
      const input = inputCard.closest('[data-testid="agent-input-box"]');
      const busy = input?.querySelector(selectors.stop);
      working = Boolean(busy && isVisible(busy));
      inputCard.toggleAttribute('data-cosmic-working', working);
    }
    const location = home?.querySelector('[data-testid="location-selector-trigger"]');
    const project = home?.querySelector('[data-testid="project-selector-trigger"]');
    let row = location?.parentElement;
    while (row && project && !row.contains(project) && !row.matches('[data-testid="agent-input-box"]')) row = row.parentElement;
    if (row?.matches('[data-testid="agent-input-box"]')) row = null;
    if (row !== locationRow) {
      locationRow?.removeAttribute('data-cosmic-location-row');
      row?.setAttribute('data-cosmic-location-row', '');
      locationRow = row;
    }
    if (!splash?.playing) {
      setGradient(home?.querySelector(selectors.greeting));
      putThemeToggle();
      putSettings();
      updateInterface(home, chat, inputCard, working);
    }
    ready = Boolean(nextPage && nextInput && isVisible(nextInput));
    if (splash?.playing && !ready) {
      ready = Array.from(doc.querySelectorAll(
        '[data-testid="onboarding-brand-glow"], dialog[open], [role="dialog"][aria-modal="true"]',
      )).some(isVisible);
    }
    if (changed || creationChanged || browserChanged || needsSize) invalidate();
  }

  function changesScene(node) {
    return node.nodeType === 1 && !node.matches(owned)
      && (node.matches(sceneAnchors) || Boolean(node.querySelector(sceneAnchors)));
  }

  function scheduleUpdate(records) {
    if (scan) return;
    if (splash?.playing && ready) return;
    const relevant = records.some(({ target, type, addedNodes, removedNodes, attributeName }) => {
      if (target.closest(owned) || target.closest(messageContent)) return false;
      if (type === 'attributes') {
        if (attributeName === 'data-open') {
          return target.matches('[role="menu"]') && Boolean(target.querySelector(COSMIC_MODEL_PANEL + ',' + COSMIC_EFFORT_HEADER));
        }
        if (attributeName === 'data-model-label') return target.matches(COSMIC_MODEL_TRIGGER);
        return attributeName === 'data-cascade-id' || attributeName?.startsWith('data-has-')
          || changesScene(target) || Boolean(splash);
      }
      return target.matches(selectors.greeting) || [...addedNodes, ...removedNodes].some(changesScene)
        || Boolean(splash?.playing && !ready && addedNodes.length);
    });
    if (relevant) scan = setTimeout(() => quietly(update), splash?.playing ? 450 : 70);
  }

  const observer = new MutationObserver(records => quietly(() => scheduleUpdate(records)));
  observer.observe(html, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['hidden', 'aria-hidden', 'data-base-ui-inert', 'data-testid', 'open', 'aria-modal',
      'data-cascade-id', 'data-has-browser-hole', 'data-has-drawer-browser-hole',
      'data-has-three-layer-browser-hole', 'data-open', 'data-model-label'],
  });
  const hostThemeObserver = new MutationObserver(() => {
    if (pluginEnabled) quietly(syncHostTheme);
  });
  hostThemeObserver.observe(html, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  if (doc.body) hostThemeObserver.observe(doc.body, { attributes: true, attributeFilter: ['class', 'data-agy-theme'] });
  addEventListener('resize', () => {
    if (!pluginEnabled) return;
    invalidate(true);
    scheduleTitleBarOverlay(160);
  }, { signal });
  doc.addEventListener('scroll', () => { composerBounds = undefined; }, { signal, capture: true, passive: true });
  addEventListener('focus', () => { if (pluginEnabled) invalidate(); }, { signal });
  addEventListener('blur', () => {
    if (!pluginEnabled) return;
    awakeUntil = 0;
    rain.clear();
    resetComposerLight();
    invalidate();
  }, { signal });
  addEventListener('pointermove', event => {
    if (!pluginEnabled || lowMotion() || splash?.playing || !page || browserHole) return;
    if (mode === 'immersive') {
      pointerX = clamp(event.clientX / width * 2 - 1, -1, 1);
      pointerY = clamp(event.clientY / height * 2 - 1, -1, 1);
    }
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
      if (pointer) {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      } else {
        pointer = { x: event.clientX, y: event.clientY };
      }
      wake();
    }
  }, { signal, passive: true, capture: true });
  doc.addEventListener('pointerout', event => {
    if (!pluginEnabled) return;
    if ((event.pointerType === 'mouse' || event.pointerType === 'pen') && event.relatedTarget === null) {
      rain.leave();
      resetComposerLight();
    }
  }, { signal, passive: true, capture: true });
  doc.addEventListener('visibilitychange', () => {
    if (!pluginEnabled) return;
    last = 0;
    cancelAnimationFrame(frame);
    clearTimeout(wait);
    frame = wait = 0;
    if (doc.hidden) {
      awakeUntil = 0;
      rain.clear();
      resetComposerLight();
      queue();
    }
    else invalidate();
  }, { signal });
  doc.addEventListener('input', event => {
    if (!pluginEnabled || !inputCard?.contains(event.target)) return;
    const card = inputCard;
    card.setAttribute('data-cosmic-typing', '');
    if (!lowMotion()) wake();
    clearTimeout(typing);
    typing = setTimeout(() => card.removeAttribute('data-cosmic-typing'), 900);
  }, { signal });
  if (pluginEnabled) {
    syncHostTheme();
    setMode(mode);
  }
  update();

  return () => {
    gone = true;
    splash?.destroy();
    observer.disconnect();
    hostThemeObserver.disconnect();
    resizeObserver.disconnect();
    listeners.abort();
    clearTimeout(scan);
    clearTimeout(wait);
    clearTimeout(typing);
    clearTimeout(transitionWait);
    clearTimeout(titleBarOverlayTimer);
    cancelAnimationFrame(frame);
    syncTitleBarOverlay(true);
    drawing?.dispose();
    gradient?.remove();
    logoStar?.remove();
    logoRingFront?.remove();
    themeToggle?.remove();
    settings?.remove();
    locationRow?.removeAttribute('data-cosmic-location-row');
    layer.remove();
    inputCard?.removeAttribute('data-cosmic-typing');
    inputCard?.removeAttribute('data-cosmic-working');
    resetComposerLight();
    html.removeAttribute('data-cosmic-page');
    html.removeAttribute('data-cosmic-motion');
    html.removeAttribute('data-cosmic-animating');
    if (html.getAttribute('data-theme') === 'cosmic-dawn') html.removeAttribute('data-theme');
  };
}
