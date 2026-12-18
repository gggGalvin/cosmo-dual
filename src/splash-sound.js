function scheduleCosmicSplashSound(context, output, start) {
  function voice(source, at, attack, decay, level, pan = 0) {
    const gain = context.createGain();
    const stereo = context.createStereoPanner();
    const begin = start + at;
    gain.gain.setValueAtTime(0, begin);
    gain.gain.linearRampToValueAtTime(level, begin + attack * .6);
    gain.gain.linearRampToValueAtTime(level * .88, begin + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, begin + attack + decay);
    gain.gain.linearRampToValueAtTime(0, begin + attack + decay + .02);
    stereo.pan.value = pan;
    source.connect(gain).connect(stereo).connect(output);
    return begin;
  }

  function tone(at, attack, decay, level, from, to, pan) {
    const oscillator = context.createOscillator();
    const begin = voice(oscillator, at, attack, decay, level, pan);
    oscillator.frequency.setValueAtTime(from, begin);
    oscillator.frequency.exponentialRampToValueAtTime(to, begin + attack + decay);
    oscillator.start(begin);
    oscillator.stop(begin + attack + decay + .022);
  }

  function glass(at, pitch, level, pan) {
    tone(at, .036, .57, level, pitch * 1.003, pitch, pan);
    tone(at + .006, .018, .32, level * .24, pitch * 2.03, pitch * 2.02, pan);
    tone(at + .011, .012, .19, level * .11, pitch * 2.78, pitch * 2.77, pan);
    tone(at + .118, .075, .36, level * .15, pitch, pitch, -pan);
  }

  glass(.45, 493.88, .091, -.14);
  glass(1.22, 659.25, .106, .16);

  tone(2.39, .075, .76, .066, 154, 101, .04);
  tone(2.52, .12, 1.12, .049, 220, 220, -.16);
  tone(2.63, .10, 1.08, .032, 329.63, 329.63, .24);
  tone(2.77, .13, 1.1, .022, 493.88, 493.88, -.24);
  tone(2.93, .10, 1.04, .012, 659.25, 659.25, .34);
}

function playCosmicSplashSound() {
  if (typeof AudioContext !== 'function') return;
  let context;
  try { context = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
  let bus;
  let timer;
  let stopped = false;

  function close() {
    stopped = true;
    clearTimeout(timer);
    if (context.state !== 'closed') void context.close().catch(() => {});
  }

  timer = setTimeout(close, 1200);
  void context.resume().then(() => {
    if (stopped) return;
    clearTimeout(timer);
    bus = context.createGain();
    bus.gain.value = .78;
    bus.connect(context.destination);
    scheduleCosmicSplashSound(context, bus, context.currentTime + .025);
    timer = setTimeout(close, 4300);
  }).catch(close);

  return () => {
    if (stopped) return;
    if (!bus) { close(); return; }
    stopped = true;
    clearTimeout(timer);
    bus.gain.setTargetAtTime(0, context.currentTime, .035);
    timer = setTimeout(close, 160);
  };
}
