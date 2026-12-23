// The eight Cinder Cup racers and the arcade kart physics they share:
// acceleration, speed-scaled steering, drift with three charge tiers,
// off-road drag on the meadow, and spin-outs from items and lava.
(function (g) {
  "use strict";
  var ROSTER = [
    { name: "Cinder",  critter: "salamander", color: "#FF4D3D", accent: "#FFD166", top: 244, accel: 172, grip: 3.1 },
    { name: "Mint",    critter: "axolotl",    color: "#2EC4B6", accent: "#E0FFF8", top: 238, accel: 168, grip: 3.5 },
    { name: "Bramble", critter: "badger",     color: "#8FE33C", accent: "#2E5B1E", top: 235, accel: 164, grip: 3.3 },
    { name: "Nix",     critter: "frog",       color: "#8A5CFF", accent: "#FF8FAB", top: 241, accel: 193, grip: 3.0 },
    { name: "Wren",    critter: "bird",       color: "#FFD23F", accent: "#FF7B00", top: 253, accel: 160, grip: 2.9 },
    { name: "Tock",    critter: "beetle",     color: "#3A86FF", accent: "#BDE0FE", top: 243, accel: 166, grip: 3.2 },
    { name: "Rook",    critter: "fox",        color: "#FF8C42", accent: "#FFF3E2", top: 247, accel: 171, grip: 3.4 },
    { name: "Zephyr",  critter: "hare",       color: "#F2F2F2", accent: "#FF5D8F", top: 249, accel: 182, grip: 3.0 }
  ];
  function makeKart(spec, slot) {
    var back = Math.floor(slot / 2), side = slot % 2 === 0 ? -42 : 42;
    var pos = g.Track.at(g.Track.START - 6 - back * 5, side);
    return {
      spec: spec, slot: slot, x: pos.x, y: pos.y, angle: pos.angle,
      vx: 0, vy: 0, speed: 0, steerVis: 0,
      sample: g.Track.START - 6 - back * 5, progress: -6 - back * 5,
      lap: 1, finished: false, finishTime: 0, place: slot + 1,
      drift: 0, driftDir: 0, boost: 0, spin: 0, invuln: 0,
      item: null, meter: slot === 0 ? 2 : 0, offroad: false,
      aiSkill: 0.9 + ((slot * 37) % 10) / 55, aiOffset: (slot % 3 - 1) * 34,
      lapStart: 0, bestLap: 0, lastLap: 0, wrongWay: 0
    };
  }
  // input: {throttle -1..1, steer -1..1, drift bool}
  function stepKart(k, input, dt) {
    var top = k.spec.top * (k.boost > 0 ? 1.45 : 1);
    if (k.offroad && k.boost <= 0) top *= 0.55;
    if (k.spin > 0) {
      k.spin -= dt; k.angle += dt * 11; k.speed *= Math.pow(0.12, dt);
    } else {
      var accel = k.spec.accel * (k.boost > 0 ? 1.7 : 1);
      if (input.throttle > 0) k.speed += accel * dt * (1 - Math.max(0, k.speed) / (top * 1.25));
      else if (input.throttle < 0) k.speed -= (k.speed > 8 ? 320 : 130) * dt;
      k.speed -= k.speed * (k.offroad ? 0.9 : 0.32) * dt;
      if (k.speed > top) k.speed = Math.max(top, k.speed - 260 * dt);
      if (k.speed < -95) k.speed = -95;
      var steerAuthority = k.spec.grip * Math.min(1, Math.abs(k.speed) / 130) *
        (k.speed < 0 ? -1 : 1);
      var drifting = input.drift && Math.abs(k.speed) > 112 && input.steer !== 0;
      if (drifting) {
        if (k.driftDir === 0) k.driftDir = Math.sign(input.steer);
        k.drift += dt;
        k.angle += k.driftDir * steerAuthority * 1.28 * dt;
        k.speed -= k.speed * 0.16 * dt;
      } else {
        if (k.drift > 0.45) { // release: mini-turbo by charge tier
          k.boost = Math.max(k.boost, k.drift > 1.4 ? 1.15 : k.drift > 0.9 ? 0.75 : 0.42);
          k.meter = Math.min(3, k.meter + (k.drift > 0.9 ? 1 : 0.5));
        }
        k.drift = 0; k.driftDir = 0;
        k.angle += input.steer * steerAuthority * dt;
      }
      k.steerVis += ((input.steer || 0) - k.steerVis) * Math.min(1, dt * 10);
    }
    if (k.boost > 0) k.boost -= dt;
    if (k.invuln > 0) k.invuln -= dt;
    // Velocity lags the nose while drifting: that slide is the feel.
    var slide = k.drift > 0 ? 0.45 : 0.12;
    var tx = Math.cos(k.angle) * k.speed, ty = Math.sin(k.angle) * k.speed;
    k.vx += (tx - k.vx) * Math.min(1, dt / slide * 0.55);
    k.vy += (ty - k.vy) * Math.min(1, dt / slide * 0.55);
    k.x += k.vx * dt; k.y += k.vy * dt;
    k.x = Math.max(30, Math.min(g.Track.WORLD.w - 30, k.x));
    k.y = Math.max(30, Math.min(g.Track.WORLD.h - 30, k.y));
    var near = g.Track.nearest(k.x, k.y, k.sample);
    var n = g.Track.SAMPLES.length;
    var delta = near.index - k.sample;
    if (delta > n / 2) delta -= n; if (delta < -n / 2) delta += n;
    k.progress += delta; k.sample = near.index;
    k.offroad = near.dist > g.Track.WIDTH / 2 - 6;
    k.wrongWay = (Math.cos(k.angle) * g.Track.SAMPLES[k.sample].tx +
                  Math.sin(k.angle) * g.Track.SAMPLES[k.sample].ty) < -0.35 &&
                  Math.abs(k.speed) > 60 ? k.wrongWay + dt : 0;
    return near;
  }
  // AI: chase a lookahead point on the racing line, brake for curvature,
  // drift the hairpin, and rubber-band gently so the pack stays a race.
  function aiInput(k, playerProgress, time) {
    var look = 9 + Math.abs(k.speed) / 26;
    var wobble = Math.sin(time * 0.7 + k.slot * 2.1) * 16;
    var target = g.Track.at(k.sample + Math.round(look), k.aiOffset + wobble);
    var want = Math.atan2(target.y - k.y, target.x - k.x);
    var diff = want - k.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    var gap = playerProgress - k.progress; // samples behind the player
    var pace = k.aiSkill + Math.max(-0.045, Math.min(0.075, gap / 2600));
    var throttle = Math.abs(diff) > 1.05 && k.speed > 145 ? -0.4 : pace;
    return { throttle: throttle,
             steer: Math.max(-1, Math.min(1, diff * 2.4)),
             drift: Math.abs(diff) > 0.52 && k.speed > 158 };
  }
  g.Racers = { ROSTER: ROSTER, makeKart: makeKart, stepKart: stepKart, aiInput: aiInput };
  if (typeof module !== "undefined") module.exports = g.Racers;
})(typeof window !== "undefined" ? window : globalThis);
