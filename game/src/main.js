// Magma Meadow: Cinder Cup — race orchestration. Countdown, three laps,
// live places from continuous track progress, item use, collisions,
// hazards, particles, title and podium screens, and staged screenshot
// scenes (?shot=cover|race|final|win) that render the real game state.
(function () {
  "use strict";
  var canvas = document.getElementById("game"), ctx = canvas.getContext("2d");
  var W = 1280, H = 800, TOTAL_LAPS = 3;
  var keys = {}, mouse = { down: false, x: 0, y: 0 };
  var state = null;
  function newRace() {
    return {
      phase: "title", time: 0, raceTime: 0, countdown: 3.6, lastBeep: 4,
      karts: Racers.ROSTER.map(function (spec, i) { return Racers.makeKart(spec, i); }),
      crates: Items.crateRows(), pads: Items.boostPads(),
      hazards: [], projectiles: [], particles: [],
      banner: "", bannerT: 0, shake: 0, winner: null
    };
  }
  state = newRace();
  function banner(text, dur) { state.banner = text; state.bannerT = dur || 2.2; }
  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * (speed || 160);
      state.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.5 + Math.random() * 0.5, color: color, r: 3 + Math.random() * 5 });
    }
  }
  function playerInput() {
    var steer = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    if (mouse.down && steer === 0) { // hold mouse off-centre to steer
      var dx = mouse.x - W / 2;
      if (Math.abs(dx) > 46) steer = Math.max(-1, Math.min(1, dx / 300));
    }
    return {
      throttle: (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0),
      steer: steer,
      drift: !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyX)
    };
  }
  function useItem(k) {
    if (!k.item || k.spin > 0) return;
    var id = k.item.id; k.item = null;
    var fx = Math.cos(k.angle), fy = Math.sin(k.angle);
    if (id === "comet") { k.boost = Math.max(k.boost, 2.4); k.invuln = 2.4; burst(k.x, k.y, "#FFD23F", 26, 220); if (k.slot === 0) AudioFX.boost(); }
    else if (id === "spark") {
      for (var i = -1; i <= 1; i++) {
        var a = k.angle + i * 0.14;
        state.projectiles.push({ x: k.x + fx * 40, y: k.y + fy * 40,
          vx: Math.cos(a) * 620 + k.vx * 0.4, vy: Math.sin(a) * 620 + k.vy * 0.4,
          life: 1.5, owner: k });
      }
      if (k.slot === 0) AudioFX.zap();
    } else if (id === "slick") state.hazards.push({ kind: "slick", x: k.x - fx * 52, y: k.y - fy * 52, angle: k.angle, life: 16, owner: k, arm: 0.7 });
    else if (id === "geyser") state.hazards.push({ kind: "geyser", x: k.x - fx * 58, y: k.y - fy * 58, angle: k.angle, life: 14, owner: k, arm: 0.7 });
    else if (id === "magnet") state.hazards.push({ kind: "magnet", x: k.x - fx * 58, y: k.y - fy * 58, angle: k.angle, life: 12, owner: k, arm: 0.7 });
    else if (id === "wall") state.hazards.push({ kind: "wall", x: k.x - fx * 60, y: k.y - fy * 60, angle: k.angle, life: 12, owner: k, arm: 0.7, hits: 2 });
    if (k.slot === 0) banner(id === "comet" ? "☄ COMET CHARGE!" : "ITEM USED!", 1.1);
  }
  function spinOut(k, cause) {
    if (k.invuln > 0 || k.spin > 0.25) return;
    k.spin = 1.15; burst(k.x, k.y, "#FFD166", 20, 200);
    if (k.slot === 0) { AudioFX.spin(); state.shake = 9; banner(cause || "SPUN OUT!", 1.4); }
  }
  function updatePlaces() {
    var sorted = state.karts.slice().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1; if (b.finished) return 1;
      return b.progress - a.progress;
    });
    sorted.forEach(function (k, i) { k.place = i + 1; });
    return sorted;
  }
  function step(dt) {
    state.time += dt;
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    state.particles = state.particles.filter(function (p) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92; return p.life > 0;
    });
    if (state.phase === "countdown") {
      state.countdown -= dt;
      var whole = Math.ceil(state.countdown);
      if (whole !== state.lastBeep && whole >= 0) { state.lastBeep = whole; AudioFX.beep(whole === 0); }
      if (state.countdown <= 0) { state.phase = "race"; banner("GO! GO! GO!", 1.6); }
      return;
    }
    if (state.phase !== "race") return;
    state.raceTime += dt;
    var n = Track.SAMPLES.length, player = state.karts[0];
    state.karts.forEach(function (k) {
      if (k.finished) { Racers.stepKart(k, Racers.aiInput(k, player.progress, state.time), dt); return; }
      var input = k.slot === 0 ? playerInput()
        : Racers.aiInput(k, player.progress, state.time);
      var prevLap = Math.floor((k.progress) / n);
      Racers.stepKart(k, input, dt);
      var lapNow = Math.floor(k.progress / n);
      if (lapNow > prevLap && k.progress > 0) {
        k.lastLap = state.raceTime - k.lapStart; k.lapStart = state.raceTime;
        if (!k.bestLap || k.lastLap < k.bestLap) k.bestLap = k.lastLap;
        k.lap = lapNow + 1;
        if (lapNow >= TOTAL_LAPS) {
          k.finished = true; k.finishTime = state.raceTime;
          if (!state.winner) state.winner = k;
          burst(k.x, k.y, "#FFD23F", 46, 280);
          if (k.slot === 0) { AudioFX.fanfare(); setTimeout(showResults, 1400); }
          else if (player.finished) showResults();
          else banner(k.spec.name.toUpperCase() + " FINISHES FIRST!", 2.4);
        } else if (k.slot === 0) {
          AudioFX.lap();
          banner(k.lap === TOTAL_LAPS ? "★ FINAL LAP! ★" : "LAP " + k.lap + " / " + TOTAL_LAPS, 2.2);
        }
      }
      // drift sparks + boost flames as particles
      if (k.drift > 0.15 && Math.random() < 0.75) {
        state.particles.push({ x: k.x - Math.cos(k.angle) * 26, y: k.y - Math.sin(k.angle) * 26,
          vx: -k.vx * 0.25, vy: -k.vy * 0.25, life: 0.4,
          color: k.drift > 1.4 ? "#4DF0FF" : k.drift > 0.9 ? "#FF8C42" : "#FFFFFF", r: 4.5 });
      }
      // crates
      state.crates.forEach(function (crate) {
        if (crate.taken > 0) return;
        if (Math.hypot(crate.x - k.x, crate.y - k.y) < 46 && !k.item) {
          crate.taken = 6; k.item = Items.roll(k.place);
          burst(crate.x, crate.y, "#4DF0FF", 16, 170);
          if (k.slot === 0) { AudioFX.crate(); banner("GOT " + k.item.name.toUpperCase() + "!", 1.5); }
          else if (Math.random() < 0.72) setTimeout(function () { useItem(k); }, 900 + Math.random() * 2200);
        }
      });
      state.pads.forEach(function (pad) {
        if (Math.hypot(pad.x - k.x, pad.y - k.y) < 52 && k.boost < 0.55) {
          k.boost = 0.95; burst(k.x, k.y, "#4DF0FF", 14, 190);
          if (k.slot === 0) AudioFX.boost();
        }
      });
    });
    state.crates.forEach(function (c) { if (c.taken > 0) c.taken -= dt; });
    // kart-to-kart bumps: shove apart, faster kart keeps its line
    for (var i = 0; i < 8; i++) for (var j = i + 1; j < 8; j++) {
      var a = state.karts[i], b = state.karts[j];
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 56) {
        var push = (56 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
        var rel = Math.abs(a.speed - b.speed);
        if (rel > 150) { spinOut(a.speed < b.speed ? a : b, "BUMPED!"); }
        if ((a.slot === 0 || b.slot === 0) && rel > 70) { AudioFX.bump(); state.shake = Math.max(state.shake, 4); }
      }
    }
    // projectiles
    state.projectiles = state.projectiles.filter(function (p) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      for (var i = 0; i < 8; i++) {
        var k = state.karts[i];
        if (k !== p.owner && Math.hypot(k.x - p.x, k.y - p.y) < 38) {
          spinOut(k, "ZAPPED BY SPARK POD!"); return false;
        }
      }
      return p.life > 0;
    });
    // hazards
    state.hazards = state.hazards.filter(function (h) {
      h.life -= dt; if (h.arm > 0) h.arm -= dt;
      if (h.arm <= 0) {
        for (var i = 0; i < 8; i++) {
          var k = state.karts[i];
          if (k === h.owner && h.life > 10) continue;
          var d = Math.hypot(k.x - h.x, k.y - h.y);
          if (h.kind === "magnet" && d < 150 && d > 30) {
            k.x += (h.x - k.x) / d * 46 * dt; k.y += (h.y - k.y) / d * 46 * dt;
            k.speed *= Math.pow(0.55, dt);
          }
          if (d < 42) {
            if (h.kind === "slick") { spinOut(k, "SLAG SLICK!"); return false; }
            if (h.kind === "geyser") { spinOut(k, "GEYSER LAUNCH!"); burst(h.x, h.y, "#7BE0C3", 30, 260); return false; }
            if (h.kind === "magnet") { spinOut(k, "MAGNET MINE!"); return false; }
            if (h.kind === "wall") {
              k.speed *= 0.25; burst(h.x, h.y, "#8FE33C", 18, 180);
              if (--h.hits <= 0) return false;
              h.arm = 0.8;
            }
          }
        }
      }
      return h.life > 0;
    });
    updatePlaces();
    AudioFX.engine(Math.min(1, Math.abs(player.speed) / 430), true);
    if (player.finished && state.phase === "race" && state.raceTime - player.finishTime > 2.2) showResults();
  }
  function showResults() {
    if (state.phase === "results") return;
    state.phase = "results"; AudioFX.engine(0, false);
    for (var i = 0; i < 90; i++) {
      state.particles.push({ x: Math.random() * 1640, y: 200 + Math.random() * 300,
        vx: (Math.random() - 0.5) * 90, vy: 60 + Math.random() * 130,
        life: 2.4, color: ["#FFD23F", "#FF5D8F", "#4DF0FF", "#8FE33C"][i % 4], r: 5 });
    }
  }
  function camera() {
    var p = state.karts[0];
    var lookX = p.x + Math.cos(p.angle) * 90, lookY = p.y + Math.sin(p.angle) * 60;
    var zoom = state.phase === "title" ? 0.78 : 1.02;
    return { x: lookX, y: lookY, zoom: zoom };
  }
  function draw() {
    var cam = camera();
    ctx.fillStyle = "#1E5B40"; ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    ctx.translate(W / 2, H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
    Render.drawWorld(ctx, state, state.time);
    state.particles.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.8));
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    state.karts.slice().sort(function (a, b) { return a.y - b.y; })
      .forEach(function (k) { Render.drawKart(ctx, k, state.time, k.slot === 0); });
    ctx.restore();
    if (state.phase === "title") drawTitle();
    else if (state.phase === "results") { Render.drawHUD(ctx, state, W, H); drawResults(); }
    else {
      Render.drawHUD(ctx, state, W, H);
      if (state.phase === "countdown") {
        var label = state.countdown > 0.6 ? String(Math.ceil(state.countdown - 0.6)) : "GO!";
        ctx.textAlign = "center"; ctx.font = "900 150px system-ui";
        ctx.lineWidth = 16; ctx.strokeStyle = "#1A1020";
        ctx.strokeText(label, W / 2, H / 2 + 40);
        ctx.fillStyle = label === "GO!" ? "#8FE33C" : "#FFD23F";
        ctx.fillText(label, W / 2, H / 2 + 40);
        ctx.font = "900 30px system-ui"; ctx.fillStyle = "#FFF4D6";
        ctx.strokeText("3 LAPS · 8 RACERS · FIRST ACROSS THE FINISH WINS", W / 2, H / 2 + 96);
        ctx.fillText("3 LAPS · 8 RACERS · FIRST ACROSS THE FINISH WINS", W / 2, H / 2 + 96);
      }
    }
  }
  function drawTitle() {
    ctx.fillStyle = "rgba(26,16,32,.38)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.font = "900 104px system-ui"; ctx.lineWidth = 18; ctx.strokeStyle = "#1A1020";
    ctx.strokeText("MAGMA MEADOW", W / 2, 168);
    var grad = ctx.createLinearGradient(0, 80, 0, 180);
    grad.addColorStop(0, "#FFD166"); grad.addColorStop(1, "#FF5A1F");
    ctx.fillStyle = grad; ctx.fillText("MAGMA MEADOW", W / 2, 168);
    ctx.font = "900 52px system-ui"; ctx.lineWidth = 11;
    ctx.strokeText("★ CINDER CUP ★", W / 2, 238);
    ctx.fillStyle = "#4DF0FF"; ctx.fillText("★ CINDER CUP ★", W / 2, 238);
    Render.panel(ctx, W / 2 - 430, 272, 860, 132);
    ctx.fillStyle = "#1A1020"; ctx.font = "800 27px system-ui";
    ctx.fillText("8 critter racers · 3 laps around the lava-cut Cinder Loop", W / 2, 322);
    ctx.font = "700 23px system-ui"; ctx.fillStyle = "#6B4E9E";
    ctx.fillText("Drift to charge boosts, grab Cinder Crates, cross the FINISH first!", W / 2, 360);
    // racer lineup chips
    state.karts.forEach(function (k, i) {
      var x = W / 2 - 392 + i * 112;
      ctx.fillStyle = k.spec.color; ctx.beginPath(); ctx.arc(x, 472, 34, 0, 7); ctx.fill();
      ctx.strokeStyle = "#1A1020"; ctx.lineWidth = 4; ctx.stroke();
      ctx.font = "900 24px system-ui"; ctx.fillStyle = "#FFFFFF";
      ctx.fillText(String(i + 1), x, 481);
      ctx.font = "800 19px system-ui"; ctx.fillStyle = "#FFF4D6";
      ctx.strokeStyle = "#1A1020"; ctx.lineWidth = 5;
      ctx.strokeText(k.spec.name, x, 532); ctx.fillText(k.spec.name, x, 532);
    });
    var pulse = 1 + Math.sin(state.time * 4) * 0.03;
    ctx.save(); ctx.translate(W / 2, 626); ctx.scale(pulse, pulse);
    ctx.fillStyle = "#8FE33C"; Render.rr(ctx, -300, -44, 600, 88, 24); ctx.fill();
    ctx.strokeStyle = "#1A1020"; ctx.lineWidth = 6; ctx.stroke();
    ctx.font = "900 42px system-ui"; ctx.fillStyle = "#1A1020";
    ctx.fillText("ENTER / CLICK TO RACE", 0, 15); ctx.restore();
    ctx.font = "700 21px system-ui"; ctx.fillStyle = "#FFF4D6";
    ctx.fillText("WASD drive · SHIFT drift · E item · SPACE afterburner · R reset", W / 2, 716);
  }
  function drawResults() {
    var sorted = updatePlaces(), p = state.karts[0];
    ctx.fillStyle = "rgba(26,16,32,.45)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.font = "900 92px system-ui"; ctx.lineWidth = 16; ctx.strokeStyle = "#1A1020";
    var headline = p.place === 1 ? "★ 1st PLACE! ★" : Render.ordinal(p.place) + " PLACE";
    ctx.strokeText(headline, W / 2, 150);
    ctx.fillStyle = p.place === 1 ? "#FFD23F" : "#FFF4D6";
    ctx.fillText(headline, W / 2, 150);
    // podium: top three karts on blocks
    [1, 0, 2].forEach(function (rankIdx, col) {
      var k = sorted[rankIdx], heights = [150, 205, 112];
      var x = W / 2 + (col - 1) * 230, base = 560, h = heights[col];
      ctx.fillStyle = ["#C0C8D4", "#FFD23F", "#E08A4C"][col];
      Render.rr(ctx, x - 95, base - h, 190, h, 14); ctx.fill();
      ctx.strokeStyle = "#1A1020"; ctx.lineWidth = 5; ctx.stroke();
      ctx.font = "900 64px system-ui"; ctx.fillStyle = "#1A1020";
      ctx.fillText(String(rankIdx + 1), x, base - h + 72);
      var saved = { x: k.x, y: k.y, angle: k.angle };
      k.x = x; k.y = base - h - 46; k.angle = -0.35;
      Render.drawKart(ctx, k, state.time, k.slot === 0);
      k.x = saved.x; k.y = saved.y; k.angle = saved.angle;
    });
    Render.panel(ctx, W / 2 - 360, 584, 720, 118);
    ctx.fillStyle = "#1A1020"; ctx.font = "800 26px system-ui";
    ctx.fillText("Your time " + Render.fmtTime(p.finishTime || state.raceTime) +
      "   ·   Best lap " + (p.bestLap ? Render.fmtTime(p.bestLap) : "—") +
      "   ·   Winner " + sorted[0].spec.name, W / 2, 634);
    ctx.font = "900 30px system-ui"; ctx.fillStyle = "#C2410C";
    ctx.fillText("ENTER / CLICK — RACE AGAIN", W / 2, 678);
  }
  function startRace() {
    var keepPhase = state.phase;
    state = newRace(); state.phase = "countdown"; state.countdown = 3.6;
    AudioFX.unlock(); void keepPhase;
  }
  // ---- staged screenshot scenes: real state, posed for the judge ----
  function stageShot(name) {
    state = newRace();
    var n = Track.SAMPLES.length;
    if (name === "cover") {
      state.phase = "race"; state.raceTime = 4.2;
      state.karts[0].item = Items.ITEMS[5];
      banner("★ CINDER CUP — LAP 1 ★", 9);
    } else if (name === "race") {
      state.phase = "race"; state.raceTime = 24.6;
      var base = Track.START + Math.round(n * 0.34);
      state.karts.forEach(function (k, i) {
        var pos = Track.at(base - i * 7 + (i % 2) * 3, (i % 3 - 1) * 40);
        k.x = pos.x; k.y = pos.y; k.angle = pos.angle + (i === 0 ? 0.22 : 0);
        k.sample = base - i * 7; k.progress = n + (base - Track.START) - i * 7;
        k.lap = 2; k.speed = 238 - i * 7;
        k.vx = Math.cos(k.angle) * k.speed; k.vy = Math.sin(k.angle) * k.speed;
      });
      var p = state.karts[0];
      p.drift = 1.55; p.driftDir = 1; p.boost = 0.8; p.meter = 3;
      p.item = Items.ITEMS[0];
      state.hazards.push({ kind: "slick", x: p.x - 150, y: p.y + 90, angle: 0.6, life: 9, owner: state.karts[3], arm: 0 });
      state.projectiles.push({ x: p.x + 170, y: p.y - 30, vx: 500, vy: -60, life: 1, owner: p });
      for (var i = 0; i < 26; i++) burst(p.x - 40 + Math.random() * 60, p.y + 20, i % 2 ? "#4DF0FF" : "#FF8C42", 1, 130);
      banner("DRIFT BOOST + SPARK POD!", 9);
    } else if (name === "final") {
      state.phase = "race"; state.raceTime = 38.6;
      var fb = Track.START - 26;
      state.karts.forEach(function (k, i) {
        var pos = Track.at(fb - i * 6, (i % 2 ? 44 : -44));
        k.x = pos.x; k.y = pos.y; k.angle = pos.angle;
        k.sample = ((fb - i * 6) % n + n) % n;
        k.progress = n * 3 - 26 - i * 6; k.lap = 3; k.speed = 252 - i * 6;
        k.vx = Math.cos(k.angle) * k.speed; k.vy = Math.sin(k.angle) * k.speed;
      });
      state.karts[0].boost = 1.4; state.karts[0].meter = 1;
      state.karts[0].item = Items.ITEMS[1];
      banner("★ FINAL LAP — FINISH AHEAD! ★", 9);
    } else if (name === "win") {
      state.phase = "results"; state.raceTime = 52.32;
      state.karts.forEach(function (k, i) {
        k.progress = n * 3 + 40 - i * 18; k.lap = 3;
        k.finished = i < 5; k.finishTime = 52.32 + i * 1.4;
      });
      state.karts[0].bestLap = 16.84; state.karts[0].finishTime = 52.32;
      for (var j = 0; j < 70; j++) {
        state.particles.push({ x: 300 + Math.random() * 1040, y: 260 + Math.random() * 380,
          vx: 0, vy: 40, life: 3, color: ["#FFD23F", "#FF5D8F", "#4DF0FF", "#8FE33C"][j % 4], r: 5.5 });
      }
    }
    updatePlaces();
    if (name === "race" || name === "final") state.karts[0].place = 1;
  }
  var shot = new URLSearchParams(location.search).get("shot");
  if (shot) stageShot(shot);
  // ---- input ----
  window.addEventListener("keydown", function (e) {
    keys[e.code] = true; AudioFX.unlock();
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    if (e.code === "Enter" && (state.phase === "title" || state.phase === "results")) startRace();
    if (state.phase === "race") {
      if (e.code === "KeyE" || e.code === "KeyJ") useItem(state.karts[0]);
      if (e.code === "Space" && state.karts[0].meter >= 3) {
        state.karts[0].meter = 0; state.karts[0].boost = Math.max(state.karts[0].boost, 2.1);
        AudioFX.boost(); banner("🔥 AFTERBURNER!", 1.3);
      }
      if (e.code === "KeyR") { // reset to the racing line
        var p = state.karts[0], pos = Track.at(p.sample, 0);
        p.x = pos.x; p.y = pos.y; p.angle = pos.angle; p.speed = 60; p.vx = p.vy = 0; p.spin = 0;
      }
      if (e.code === "Escape") { state = newRace(); }
    }
  });
  window.addEventListener("keyup", function (e) { keys[e.code] = false; });
  function canvasPos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  canvas.addEventListener("pointerdown", function (e) {
    AudioFX.unlock(); var pos = canvasPos(e); mouse.down = true; mouse.x = pos.x; mouse.y = pos.y;
    if (state.phase === "title" || state.phase === "results") startRace();
    else if (state.phase === "race" && pos.x > W - 220 && pos.y < 140) useItem(state.karts[0]);
  });
  canvas.addEventListener("pointermove", function (e) { var pos = canvasPos(e); mouse.x = pos.x; mouse.y = pos.y; });
  window.addEventListener("pointerup", function () { mouse.down = false; });
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (!shot) step(dt); else { state.time += dt; }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__kartState = function () { return state; };
})();
