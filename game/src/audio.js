// All sound is synthesized: engine hum that tracks speed, drift hiss,
// crate chime, item zaps, countdown beeps and a little finish fanfare.
(function (g) {
  "use strict";
  var ctx = null, engine = null, engineGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { return null; }
    engine = ctx.createOscillator(); engine.type = "sawtooth";
    var filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 620;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
    engine.start();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    var o = ctx.createOscillator(), gn = ctx.createGain(), t = ctx.currentTime;
    o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gn.gain.setValueAtTime(vol || 0.08, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  g.AudioFX = {
    unlock: ensure,
    engine: function (speed01, racing) {
      if (!ctx || !engine) return;
      engine.frequency.value = 55 + speed01 * 165;
      engineGain.gain.value = racing ? 0.016 + speed01 * 0.02 : 0;
    },
    beep: function (go) { tone(go ? 880 : 440, go ? 0.42 : 0.16, "square", 0.09); },
    crate: function () { tone(1180, 0.12, "triangle", 0.1, 1760); },
    boost: function () { tone(320, 0.4, "sawtooth", 0.07, 980); },
    zap: function () { tone(1400, 0.18, "square", 0.07, 240); },
    spin: function () { tone(700, 0.5, "triangle", 0.09, 140); },
    bump: function () { tone(120, 0.14, "sine", 0.12, 60); },
    lap: function () { tone(660, 0.14, "triangle", 0.1); setTimeout(function () { tone(990, 0.2, "triangle", 0.1); }, 130); },
    fanfare: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.34, "triangle", 0.11); }, i * 150);
      });
    }
  };
})(window);
