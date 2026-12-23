// Cinder Loop: a closed Catmull-Rom circuit resampled to uniform arc
// length. Progress, off-road and the racing line all read from these
// samples, so lap counting can never disagree with the picture.
(function (g) {
  "use strict";
  var CONTROL = [
    [300, 780], [700, 820], [1150, 800], [1420, 700], [1460, 500],
    [1300, 360], [1050, 420], [850, 300], [620, 380], [420, 280],
    [220, 380], [180, 600]
  ];
  function catmull(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return [
      0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }
  function buildSamples() {
    var raw = [], n = CONTROL.length, i, j;
    for (i = 0; i < n; i++) {
      for (j = 0; j < 60; j++) {
        raw.push(catmull(CONTROL[(i + n - 1) % n], CONTROL[i],
          CONTROL[(i + 1) % n], CONTROL[(i + 2) % n], j / 60));
      }
    }
    // Resample to near-uniform spacing (~14 world units).
    var pts = [raw[0]], acc = 0;
    for (i = 1; i <= raw.length; i++) {
      var a = raw[i - 1], b = raw[i % raw.length];
      acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (acc >= 14) { pts.push(b); acc = 0; }
    }
    return pts.map(function (p, k) {
      var q = pts[(k + 1) % pts.length], r = pts[(k + pts.length - 1) % pts.length];
      var dx = q[0] - r[0], dy = q[1] - r[1], len = Math.hypot(dx, dy) || 1;
      return { x: p[0], y: p[1], tx: dx / len, ty: dy / len, nx: -dy / len, ny: dx / len };
    });
  }
  var SAMPLES = buildSamples();
  var WIDTH = 176;
  // Nearest sample near a hint index (karts never teleport, so a local
  // window search is exact and cheap).
  function nearest(x, y, hint) {
    var best = hint || 0, bd = Infinity, n = SAMPLES.length;
    for (var o = -40; o <= 40; o++) {
      var i = ((hint || 0) + o + n * 2) % n, s = SAMPLES[i];
      var d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bd) { bd = d; best = i; }
    }
    if (hint === undefined) { // full search for spawns/tests
      for (var k = 0; k < n; k++) {
        var s2 = SAMPLES[k], d2 = (s2.x - x) * (s2.x - x) + (s2.y - y) * (s2.y - y);
        if (d2 < bd) { bd = d2; best = k; }
      }
    }
    return { index: best, dist: Math.sqrt(bd) };
  }
  function at(index, lateral) {
    var n = SAMPLES.length, s = SAMPLES[((index % n) + n) % n];
    return { x: s.x + s.nx * (lateral || 0), y: s.y + s.ny * (lateral || 0),
             angle: Math.atan2(s.ty, s.tx), sample: s };
  }
  // Start/finish sits on the bottom straight, sample nearest (700,820).
  var START = nearest(700, 820).index;
  g.Track = { SAMPLES: SAMPLES, WIDTH: WIDTH, START: START,
              nearest: nearest, at: at, WORLD: { w: 1640, h: 1040 } };
  if (typeof module !== "undefined") module.exports = g.Track;
})(typeof window !== "undefined" ? window : globalThis);
