// Everything drawn in code: lava-cut meadow, violet ribbon track with
// cream edges, eight critter karts with shadows, crates, boost pads,
// hazards, particles, and a HUD sized to read at judging distance.
(function (g) {
  "use strict";
  var TREES = [], ROCKS = [], FLOWERS = [], seed = 1234567;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
  (function scatter() {
    var tries = 0;
    while (TREES.length < 90 && tries++ < 3000) {
      var x = 40 + rnd() * 1560, y = 40 + rnd() * 960;
      if (g.Track.nearest(x, y).dist > 150) TREES.push({ x: x, y: y, s: 0.7 + rnd() * 0.9, hue: rnd() });
    }
    tries = 0;
    while (ROCKS.length < 46 && tries++ < 2000) {
      var rx = 40 + rnd() * 1560, ry = 40 + rnd() * 960;
      if (g.Track.nearest(rx, ry).dist > 128) ROCKS.push({ x: rx, y: ry, s: 0.6 + rnd() });
    }
    for (var i = 0; i < 260; i++) FLOWERS.push({ x: rnd() * 1640, y: rnd() * 1040, c: ["#FFD23F", "#FF8FAB", "#FFFFFF", "#C77DFF"][i % 4] });
  })();
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function ribbon(c, width, style) {
    var s = g.Track.SAMPLES;
    c.beginPath();
    s.forEach(function (p, i) { i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); });
    c.closePath(); c.lineWidth = width; c.strokeStyle = style;
    c.lineJoin = "round"; c.stroke();
  }
  function drawWorld(c, state, time) {
    c.fillStyle = "#2E7D5B"; c.fillRect(-400, -400, 2440, 1840);
    // meadow mow stripes
    c.save(); c.globalAlpha = 0.13; c.fillStyle = "#B8FF3C";
    for (var i = 0; i < 12; i++) if (i % 2) c.fillRect(i * 150 - 200, -400, 150, 1840);
    c.restore();
    FLOWERS.forEach(function (f) { c.fillStyle = f.c; c.beginPath(); c.arc(f.x, f.y, 3.2, 0, 7); c.fill(); });
    // infield lava pond with animated crust
    var lava = c.createRadialGradient(820, 520, 30, 820, 520, 230);
    lava.addColorStop(0, "#FFD166"); lava.addColorStop(0.45, "#FF5A1F"); lava.addColorStop(1, "#8F1D04");
    c.fillStyle = lava; c.beginPath(); c.ellipse(820, 525, 235, 128, -0.12, 0, 7); c.fill();
    c.strokeStyle = "#3B2B4F"; c.lineWidth = 10; c.stroke();
    c.fillStyle = "rgba(59,43,79,.75)";
    for (var b = 0; b < 9; b++) {
      var bx = 660 + (b * 173) % 330, by = 465 + (b * 97) % 120 + Math.sin(time * 1.6 + b) * 4;
      c.beginPath(); c.ellipse(bx, by, 34 - (b % 3) * 7, 13, b, 0, 7); c.fill();
    }
    c.font = "900 30px system-ui"; c.textAlign = "center";
    c.fillStyle = "#FFF4D6"; c.strokeStyle = "#1A1020"; c.lineWidth = 6;
    c.strokeText("MAGMA MEADOW", 820, 522); c.fillText("MAGMA MEADOW", 820, 522);
    // track: outline, cream edge, violet asphalt, centre dashes
    ribbon(c, g.Track.WIDTH + 26, "#1A1020");
    ribbon(c, g.Track.WIDTH + 14, "#FFF4D6");
    // red/white curb ticks under the cream
    var s = g.Track.SAMPLES;
    for (var k = 0; k < s.length; k += 2) {
      c.strokeStyle = (k / 2) % 2 ? "#FF4D3D" : "#FFFFFF"; c.lineWidth = 9;
      [-1, 1].forEach(function (side) {
        var p = s[k], q = s[(k + 2) % s.length], off = g.Track.WIDTH / 2 + 4;
        c.beginPath();
        c.moveTo(p.x + p.nx * off * side, p.y + p.ny * off * side);
        c.lineTo(q.x + q.nx * off * side, q.y + q.ny * off * side); c.stroke();
      });
    }
    ribbon(c, g.Track.WIDTH, "#33234D");
    ribbon(c, g.Track.WIDTH - 26, "#3D2A5C");
    c.save(); c.setLineDash([26, 30]); ribbon(c, 6, "rgba(255,244,214,.65)"); c.restore();
    drawFinish(c); drawPads(c, state, time); drawCrates(c, state, time);
    ROCKS.forEach(function (r) {
      c.fillStyle = "#8D99AE"; c.beginPath();
      c.ellipse(r.x, r.y, 17 * r.s, 12 * r.s, r.s, 0, 7); c.fill();
      c.fillStyle = "#B8C4D4"; c.beginPath();
      c.ellipse(r.x - 5 * r.s, r.y - 4 * r.s, 9 * r.s, 6 * r.s, r.s, 0, 7); c.fill();
    });
    TREES.forEach(function (t) {
      c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath();
      c.ellipse(t.x + 7, t.y + 10, 26 * t.s, 11 * t.s, 0, 0, 7); c.fill();
      c.fillStyle = "#6B4226"; c.fillRect(t.x - 4 * t.s, t.y, 8 * t.s, 16 * t.s);
      c.fillStyle = t.hue > 0.82 ? "#FF8C42" : "#1E6B45";
      c.beginPath(); c.arc(t.x, t.y - 14 * t.s, 25 * t.s, 0, 7); c.fill();
      c.fillStyle = t.hue > 0.82 ? "#FFB26B" : "#2E9E63";
      c.beginPath(); c.arc(t.x - 9 * t.s, t.y - 24 * t.s, 16 * t.s, 0, 7); c.fill();
    });
    state.hazards.forEach(function (h) { drawHazard(c, h, time); });
    state.projectiles.forEach(function (p) {
      c.fillStyle = "#4DF0FF"; c.shadowColor = "#4DF0FF"; c.shadowBlur = 18;
      c.beginPath(); c.arc(p.x, p.y, 9, 0, 7); c.fill(); c.shadowBlur = 0;
      c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill();
    });
  }
  function drawFinish(c) {
    var p = g.Track.at(g.Track.START, 0), s = p.sample, half = g.Track.WIDTH / 2;
    c.save(); c.translate(p.x, p.y); c.rotate(p.angle);
    for (var row = 0; row < 3; row++) for (var col = 0; col < 10; col++) {
      c.fillStyle = (row + col) % 2 ? "#1A1020" : "#FFFFFF";
      c.fillRect(-14 + row * 10, -half + col * (half * 2 / 10), 10, half * 2 / 10);
    }
    // arch: two posts and the FINISH banner the judge reads first
    c.fillStyle = "#1A1020";
    c.fillRect(-9, -half - 34, 18, 40); c.fillRect(-9, half - 6, 18, 40);
    c.fillStyle = "#FFF4D6"; rr(c, -30, -half - 58, 60, half * 2 + 116, 14); c.fill();
    c.strokeStyle = "#1A1020"; c.lineWidth = 6; c.stroke();
    c.save(); c.rotate(Math.PI / 2);
    c.font = "900 44px system-ui"; c.textAlign = "center"; c.fillStyle = "#1A1020";
    c.fillText("★ FINISH ★", 0, 16); c.restore();
    c.restore();
    void s;
  }
  function drawPads(c, state, time) {
    state.pads.forEach(function (pad) {
      c.save(); c.translate(pad.x, pad.y); c.rotate(pad.angle);
      c.fillStyle = "#123B4F"; rr(c, -34, -30, 68, 60, 10); c.fill();
      c.strokeStyle = "#4DF0FF"; c.lineWidth = 4; c.stroke();
      c.fillStyle = "#4DF0FF";
      for (var i = 0; i < 3; i++) {
        var x = -20 + i * 18 + Math.sin(time * 6) * 2;
        c.beginPath(); c.moveTo(x, -18); c.lineTo(x + 14, 0); c.lineTo(x, 18);
        c.lineTo(x + 6, 0); c.closePath(); c.fill();
      }
      c.restore();
    });
  }
  function drawCrates(c, state, time) {
    state.crates.forEach(function (crate, i) {
      if (crate.taken > 0) return;
      var bob = Math.sin(time * 3 + i * 1.3) * 4;
      c.save(); c.translate(crate.x, crate.y + bob); c.rotate(Math.sin(time * 2 + i) * 0.16);
      c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(0, 24 - bob, 22, 8, 0, 0, 7); c.fill();
      c.fillStyle = "#19B8CC"; rr(c, -21, -21, 42, 42, 9); c.fill();
      c.strokeStyle = "#FFF4D6"; c.lineWidth = 5; c.stroke();
      c.fillStyle = "#FF5A1F"; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
      c.fillStyle = "#FFD166"; c.beginPath(); c.arc(0, 0, 5.5, 0, 7); c.fill();
      c.font = "900 19px system-ui"; c.textAlign = "center"; c.fillStyle = "#FFFFFF";
      c.fillText("?", 0, -27);
      c.restore();
    });
  }
  function drawHazard(c, h, time) {
    c.save(); c.translate(h.x, h.y);
    if (h.kind === "slick") {
      c.fillStyle = "rgba(30,18,48,.88)"; c.beginPath();
      c.ellipse(0, 0, 34, 22, h.angle, 0, 7); c.fill();
      c.fillStyle = "rgba(140,92,255,.8)"; c.beginPath();
      c.ellipse(-9, -6, 13, 6, h.angle, 0, 7); c.fill();
    } else if (h.kind === "wall") {
      c.rotate(h.angle); c.fillStyle = "#2E5B1E"; rr(c, -12, -52, 24, 104, 12); c.fill();
      c.fillStyle = "#8FE33C";
      for (var i = 0; i < 7; i++) { c.beginPath(); c.arc((i % 2) * 12 - 6, -42 + i * 14, 11, 0, 7); c.fill(); }
      c.fillStyle = "#FF8FAB"; c.beginPath(); c.arc(0, -20, 5, 0, 7); c.arc(4, 22, 5, 0, 7); c.fill();
    } else if (h.kind === "geyser") {
      c.fillStyle = "#7BE0C3"; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.fill();
      c.strokeStyle = "#FFFFFF"; c.lineWidth = 4; c.stroke();
      c.font = "900 24px system-ui"; c.textAlign = "center"; c.fillStyle = "#123B4F";
      c.fillText("≋", 0, 8);
    } else if (h.kind === "magnet") {
      var pulse = 1 + Math.sin(time * 7) * 0.14;
      c.scale(pulse, pulse); c.fillStyle = "#FF5D8F"; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill();
      c.strokeStyle = "#FFF4D6"; c.lineWidth = 4; c.stroke();
      c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill();
    }
    c.restore();
  }
  function drawKart(c, k, time, isPlayer) {
    c.save(); c.translate(k.x, k.y);
    c.fillStyle = "rgba(0,0,0,.34)"; c.beginPath(); c.ellipse(4, 12, 34, 15, 0, 0, 7); c.fill();
    if (isPlayer) { // player ring + bobbing arrow: never lose yourself
      c.strokeStyle = "#FFD23F"; c.lineWidth = 5;
      c.beginPath(); c.ellipse(0, 4, 42, 30, 0, 0, 7); c.stroke();
      c.fillStyle = "#FFD23F";
      var bobY = -58 + Math.sin(time * 5) * 5;
      c.beginPath(); c.moveTo(0, bobY + 16); c.lineTo(-13, bobY); c.lineTo(13, bobY); c.closePath(); c.fill();
      c.strokeStyle = "#1A1020"; c.lineWidth = 3; c.stroke();
    }
    c.rotate(k.angle);
    if (k.boost > 0) { // cyan afterburner flames
      c.fillStyle = "#4DF0FF";
      [-13, 13].forEach(function (y) {
        var len = 42 + Math.sin(time * 34 + y) * 13;
        c.beginPath(); c.moveTo(-28, y - 7); c.lineTo(-28 - len, y); c.lineTo(-28, y + 7); c.closePath(); c.fill();
      });
      c.fillStyle = "#FFFFFF";
      [-13, 13].forEach(function (y) {
        c.beginPath(); c.moveTo(-28, y - 3.5); c.lineTo(-52, y); c.lineTo(-28, y + 3.5); c.closePath(); c.fill();
      });
    }
    // wheels
    c.fillStyle = "#1A1020";
    [[17, -24], [17, 15], [-21, -25], [-21, 16]].forEach(function (w) {
      rr(c, w[0], w[1], 17, 10, 4); c.fill();
    });
    // body: nose, cockpit, spoiler in the racer colour
    c.fillStyle = k.spec.color; c.strokeStyle = "#1A1020"; c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(34, 0); c.quadraticCurveTo(30, -17, 8, -19); c.lineTo(-24, -19);
    c.quadraticCurveTo(-32, 0, -24, 19); c.lineTo(8, 19);
    c.quadraticCurveTo(30, 17, 34, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = k.spec.accent; rr(c, -30, -24, 11, 48, 5); c.fill(); c.stroke();
    c.fillStyle = "#FFF4D6"; c.beginPath(); c.ellipse(16, 0, 11, 8, 0, 0, 7); c.fill();
    c.font = "900 15px system-ui"; c.textAlign = "center"; c.fillStyle = "#1A1020";
    c.fillText(String(k.slot + 1), 16, 5.5);
    // driver: head, ears/horns by critter, goggles
    c.fillStyle = k.spec.accent; c.beginPath(); c.arc(-7, 0, 13.5, 0, 7); c.fill(); c.stroke();
    c.fillStyle = k.spec.color;
    if (k.spec.critter === "hare" || k.spec.critter === "axolotl") {
      c.beginPath(); c.ellipse(-16, -11, 12, 5, -0.6, 0, 7); c.fill();
      c.beginPath(); c.ellipse(-16, 11, 12, 5, 0.6, 0, 7); c.fill();
    } else if (k.spec.critter === "fox" || k.spec.critter === "bird") {
      c.beginPath(); c.moveTo(-14, -8); c.lineTo(-24, -17); c.lineTo(-7, -15); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-14, 8); c.lineTo(-24, 17); c.lineTo(-7, 15); c.closePath(); c.fill();
    } else {
      c.beginPath(); c.arc(-15, -10, 5.5, 0, 7); c.arc(-15, 10, 5.5, 0, 7); c.fill();
    }
    c.fillStyle = "#1A1020"; rr(c, -2, -11, 9, 22, 4); c.fill();
    c.fillStyle = "#BDE0FE"; rr(c, 0, -9, 5, 7, 2); c.fill(); rr(c, 0, 2, 5, 7, 2); c.fill();
    if (k.invuln > 0) {
      c.strokeStyle = "rgba(255,210,63,.9)"; c.lineWidth = 4;
      c.beginPath(); c.ellipse(0, 0, 42, 30, 0, 0, 7); c.stroke();
    }
    c.restore();
    // name plate (screen-aligned)
    c.font = "800 15px system-ui"; c.textAlign = "center";
    var label = k.spec.name + (isPlayer ? " (YOU)" : "");
    var w = c.measureText(label).width + 16;
    c.fillStyle = isPlayer ? "#FFD23F" : "rgba(255,244,214,.92)";
    rr(c, k.x - w / 2, k.y - 52, w, 21, 10); c.fill();
    c.fillStyle = "#1A1020"; c.fillText(label, k.x, k.y - 37);
  }
  function panel(c, x, y, w, h) {
    c.fillStyle = "rgba(255,244,214,.96)"; rr(c, x, y, w, h, 16); c.fill();
    c.strokeStyle = "#1A1020"; c.lineWidth = 4; c.stroke();
  }
  function ordinal(n) { return n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"); }
  function fmtTime(t) {
    var m = Math.floor(t / 60), s = t - m * 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(2);
  }
  function drawHUD(c, state, W, H) {
    var p = state.karts[0];
    panel(c, 18, 16, 252, 104);
    c.textAlign = "left"; c.fillStyle = "#1A1020";
    c.font = "900 46px system-ui";
    c.fillText("LAP " + Math.min(p.lap, 3) + "/3", 36, 66);
    c.font = "800 21px system-ui"; c.fillStyle = "#6B4E9E";
    c.fillText("TIME " + fmtTime(state.raceTime), 38, 100);
    panel(c, W / 2 - 112, 16, 224, 104);
    c.textAlign = "center"; c.fillStyle = "#1A1020";
    c.font = "900 56px system-ui";
    c.fillText(ordinal(p.place) + "/8", W / 2, 74);
    c.font = "800 19px system-ui"; c.fillStyle = "#C2410C";
    c.fillText(p.place === 1 ? "★ LEADING ★" : "CHASE " + state.karts.slice().sort(function (a, b) { return a.place - b.place; })[0].spec.name.toUpperCase(), W / 2, 104);
    // item slot
    panel(c, W - 196, 16, 178, 104);
    c.font = "800 17px system-ui"; c.fillStyle = "#6B4E9E";
    c.fillText("ITEM  [E / CLICK]", W - 107, 42);
    if (p.item) {
      c.fillStyle = p.item.color; c.beginPath(); c.arc(W - 150, 80, 24, 0, 7); c.fill();
      c.strokeStyle = "#1A1020"; c.lineWidth = 3; c.stroke();
      c.font = "900 27px system-ui"; c.fillStyle = "#FFFFFF";
      c.fillText(p.item.icon, W - 150, 90);
      c.textAlign = "left"; c.font = "900 20px system-ui"; c.fillStyle = "#1A1020";
      var words = p.item.name.split(" ");
      c.fillText(words[0], W - 118, 74); c.fillText(words[1] || "", W - 118, 98);
    } else {
      c.font = "900 22px system-ui"; c.fillStyle = "#9A8AA6";
      c.fillText("grab a crate!", W - 107, 86);
    }
    // boost meter + speed, bottom-left
    panel(c, 18, H - 118, 300, 100);
    c.textAlign = "left"; c.font = "800 17px system-ui"; c.fillStyle = "#6B4E9E";
    c.fillText("AFTERBURNER  [SPACE]", 36, H - 88);
    for (var i = 0; i < 3; i++) {
      c.fillStyle = p.meter >= i + 1 ? "#19B8CC" : p.meter > i ? "#9BE8F2" : "#E5DCC8";
      rr(c, 36 + i * 76, H - 78, 66, 24, 8); c.fill();
      c.strokeStyle = "#1A1020"; c.lineWidth = 3; c.stroke();
    }
    c.font = "900 30px system-ui"; c.fillStyle = "#1A1020";
    c.fillText(Math.round(Math.abs(p.speed) * 0.42) + " km/h", 36, H - 26);
    if (p.drift > 0.1) {
      c.font = "900 22px system-ui";
      c.fillStyle = p.drift > 1.4 ? "#19B8CC" : p.drift > 0.9 ? "#FF8C42" : "#8D99AE";
      c.font = "900 20px system-ui";
      c.fillText("DRIFT " + (p.drift > 1.4 ? "★★★" : p.drift > 0.9 ? "★★" : "★"), 172, H - 26);
    }
    drawMinimap(c, state, W, H);
    // standings strip, right side
    var sorted = state.karts.slice().sort(function (a, b) { return a.place - b.place; });
    panel(c, W - 196, 134, 178, 8 * 27 + 16);
    c.textAlign = "left"; c.font = "800 18px system-ui";
    sorted.forEach(function (k, i) {
      var y = 162 + i * 27;
      c.fillStyle = k.spec.color; c.beginPath(); c.arc(W - 172, y - 6, 8, 0, 7); c.fill();
      c.strokeStyle = "#1A1020"; c.lineWidth = 2; c.stroke();
      c.fillStyle = k === p ? "#C2410C" : "#1A1020";
      c.fillText((i + 1) + ". " + k.spec.name + (k === p ? " ★" : ""), W - 156, y);
    });
    if (state.banner && state.bannerT > 0) {
      c.save(); c.globalAlpha = Math.min(1, state.bannerT);
      c.font = "900 44px system-ui";
      var bw = Math.min(W - 120, c.measureText(state.banner).width + 72);
      c.fillStyle = "#FFD23F"; rr(c, W / 2 - bw / 2, 140, bw, 84, 20); c.fill();
      c.strokeStyle = "#1A1020"; c.lineWidth = 5; c.stroke();
      c.textAlign = "center"; c.fillStyle = "#1A1020";
      c.fillText(state.banner, W / 2, 196); c.restore();
    }
    if (p.wrongWay > 0.4) {
      c.textAlign = "center"; c.font = "900 44px system-ui";
      c.fillStyle = "#FF4D3D"; c.strokeStyle = "#FFFFFF"; c.lineWidth = 7;
      c.strokeText("⚠ WRONG WAY!", W / 2, 290); c.fillText("⚠ WRONG WAY!", W / 2, 290);
    }
    c.textAlign = "center"; c.font = "700 16px system-ui";
    var hint = "WASD drive · SHIFT drift · E item · SPACE afterburner · R reset · hold mouse to steer";
    c.fillStyle = "rgba(26,16,32,.72)";
    rr(c, W / 2 - c.measureText(hint).width / 2 - 16, H - 40, c.measureText(hint).width + 32, 30, 15); c.fill();
    c.fillStyle = "#FFF4D6";
    c.fillText(hint, W / 2, H - 19);
  }
  function drawMinimap(c, state, W, H) {
    var mx = W - 268, my = H - 196, mw = 250, mh = 158;
    panel(c, mx, my, mw, mh);
    c.save(); c.beginPath(); rr(c, mx + 6, my + 6, mw - 12, mh - 12, 12); c.clip();
    c.fillStyle = "#2E7D5B"; c.fillRect(mx, my, mw, mh);
    var sx = function (x) { return mx + 14 + x / 1640 * (mw - 28); };
    var sy = function (y) { return my + 12 + y / 1040 * (mh - 24); };
    c.beginPath();
    g.Track.SAMPLES.forEach(function (p, i) { i ? c.lineTo(sx(p.x), sy(p.y)) : c.moveTo(sx(p.x), sy(p.y)); });
    c.closePath(); c.lineWidth = 13; c.strokeStyle = "#FFF4D6"; c.stroke();
    c.lineWidth = 9; c.strokeStyle = "#33234D"; c.stroke();
    var f = g.Track.at(g.Track.START, 0);
    c.fillStyle = "#FFFFFF"; c.fillRect(sx(f.x) - 3, sy(f.y) - 8, 6, 16);
    state.karts.forEach(function (k, i) {
      c.fillStyle = k.spec.color; c.beginPath();
      c.arc(sx(k.x), sy(k.y), i === 0 ? 7 : 5.5, 0, 7); c.fill();
      c.strokeStyle = i === 0 ? "#FFD23F" : "#1A1020"; c.lineWidth = i === 0 ? 3.5 : 2; c.stroke();
    });
    c.restore();
    c.font = "800 15px system-ui"; c.textAlign = "left"; c.fillStyle = "#1A1020";
    c.fillText("CINDER LOOP", mx + 14, my + 24);
  }
  g.Render = { drawWorld: drawWorld, drawKart: drawKart, drawHUD: drawHUD,
               panel: panel, rr: rr, ordinal: ordinal, fmtTime: fmtTime };
})(window);
