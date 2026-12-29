// Local coordinates on the 400 x 200 shoreline. Two backing pixels per unit
// keep the fishing line and steel highlights visible at desktop sizes.
(() => {
  const scene = document.getElementById("valley");
  const ctx = scene.querySelector("canvas").getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);
  const { sin, cos, round, abs } = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ember = "#ffb45a";
  const clamp = x => Math.max(0, Math.min(1, x));
  const snap = x => round(x * 2) / 2;
  function smooth(t) {
    const u = clamp(t);
    return u * u * (3 - 2 * u);
  }

  function boxPainter(context) {
    return (x, y, w, h, color) => {
      context.fillStyle = color;
      context.fillRect(snap(x), snap(y), w, h);
    };
  }
  const box = boxPainter(ctx);
  const halo = ctx.createRadialGradient(219, 72, 5, 219, 72, 40);
  halo.addColorStop(0, "#afc9ee49");
  halo.addColorStop(1, "#afc9ee00");

  function sky(t, dusk) {
    if (dusk < 0.5) {
      // A low sun over the ridge and two thin banks of mist.
      ctx.globalAlpha = 1 - 2 * dusk;
      for (let y = -10; y <= 10; y++) {
        const r = round(Math.sqrt(104 - y * y));
        box(176 - r, 99 + y, 2 * r, 1, "#fff2c9");
      }
      const drift = 4 * sin(t / 9);
      box(138 + drift, 103, 48, 1, "#e4d4ae");
      box(151 + drift, 102, 17, 1, "#e4d4ae");
      box(170 - drift, 107, 42, 1, "#d9d5b5");
      box(199 - drift, 106, 21, 1, "#d9d5b5");
    } else if (dusk > 0.5) {
      ctx.globalAlpha = 2 * dusk - 1;
      ctx.fillStyle = halo;
      ctx.fillRect(179, 32, 80, 80);
      for (let y = -10; y <= 10; y++) {
        const r = round(Math.sqrt(104 - y * y));
        const cut = Math.sqrt(Math.max(0, 104 - (y + 4) ** 2));
        box(219 - r, 72 + y, Math.min(2 * r, round(r + 5 - cut)), 1, "#e2ecde");
      }
    }
    if (dusk > 0) {
      for (let i = 0; i < 32; i++) {
        ctx.globalAlpha = dusk * (0.55 + 0.4 * sin(t * 1.3 + i));
        box(92 + i * 79 % 187, 45 + i * 29 % 55, 1, 1, "#dddfe0");
      }
    }
    ctx.globalAlpha = 1;
  }

  function leaves(t, dusk) {
    // Follow the wind out of the pines. The leaves roll as they lose height.
    const wind = 8 * sin(t * 0.7);
    for (let i = 0; i < 4; i++) {
      const phase = (t + i * 4) / (13 + i);
      const u = phase % 1;
      const turn = t * 2.4 + i * 5;
      const x = 328 + i * 18 - u * (175 - i * 14) + wind + 10 * sin(turn);
      const y = 56 + 12 * cos(Math.floor(phase) + i) + 121 * u - 4 * cos(turn * 2);
      ctx.globalAlpha = (0.84 - dusk * 0.4) * smooth(u * 8) * smooth((1 - u) * 6);
      cell(56 + Math.floor(turn * 1.7) % 4, round(x), round(y));
    }
    ctx.globalAlpha = 1;
  }

  let starAt, starX;
  function shootingStar(t) {
    if (starAt === undefined || t > starAt + 1.1) {
      starAt = (starAt ?? t) + 30 + Math.random() * 30;
      starX = 185 + Math.random() * 65;
    }
    const age = t - starAt;
    if (age < 0) return;
    // A short, tapering trail behind a bright point.
    for (let i = 0; i < 39; i++) {
      const u = age - i / 124;
      if (u < 0) break;
      const x = round(starX - u * 124);
      const y = round(33 + u * 58);
      ctx.globalAlpha = smooth(u * 7) * smooth((0.82 - u) * 5) * (1 - i / 39);
      box(x, y, 1, 1, i < 7 ? "#ffffde" : "#a7d0da");
      if (i === 0) {
        box(x, y - 1, 1, 3, "#fffbe6");
        box(x - 1, y, 3, 1, "#fffbe6");
      }
    }
    ctx.globalAlpha = 1;
  }

  let biteAt, caught = false;
  // End time in seconds and sprite for each movement, from first tug to recast.
  const reelPoses = [
    [0.65, 40], [0.95, 41], [1.25, 42], [1.36, 43], [1.48, 44],
    [1.98, 45], [2.65, 46], [2.87, 45], [3, 44], [3.18, 47]
  ];
  // Glove and rod tip coordinates for each pose, followed by the bend.
  const rod = {
    20: [132, 141, 96, 102, 8], 21: [132, 140, 96, 101, 8],
    22: [132, 140, 96, 101, 8], 23: [132, 141, 96, 102, 8],
    24: [134, 143, 96, 104, 8], 25: [137, 146, 96, 107, 8],
    26: [140, 149, 96, 110, 8],
    40: [131, 141, 95, 104, 9], 41: [130, 144, 91, 112, 11],
    42: [130, 146, 89, 119, 13], 43: [132, 138, 94, 106, 14],
    44: [136, 133, 106, 92, 11], 45: [139, 131, 118, 84, 7],
    46: [137, 134, 115, 86, 5], 47: [133, 137, 105, 94, 6]
  };

  function splash(age, size) {
    if (age < 0 || age > 1.2) return;
    for (let i = 0; i < 10; i++) {
      const u = age * (1.4 + i % 3 * 0.4);
      if (u >= 1) continue;
      const dx = (i % 2 ? 1 : -1) * (6 + (i * 7) % 12);
      const h = 4 + (i * 5) % 11;
      box(96 + dx * u * size, 187 - h * 4 * u * (1 - u) * size,
        1, u < 0.4 ? 2 : 1, i % 3 ? "#d3f1e9" : "#85b9c8");
    }
    const r = 2 + 16 * size * age;
    for (const side of [-1, 1]) {
      box(96 + side * r - 3, 188, 6, 0.5, "#b1dddf");
      box(96 + side * r * 0.65 - 2, 190, 4, 0.5, "#88b6c5");
    }
  }

  function fish(t, lower, atPier) {
    let age = -1;
    if (atPier && !reduced.matches) {
      if (biteAt === undefined) biteAt = t + 6 + Math.random() * 4;
      if (t >= biteAt + 2.5) caught = true;
      if (t >= biteAt + 4.65) biteAt = t + 22 + Math.random() * 18;
      age = t - biteAt;
    }
    let frame = lower ? 23 + lower : 20 + Math.floor(t * 3) % 4;
    let x = 96, y = 187 + round(sin(t * 2.3));
    let dip = 0;
    if (age >= 0) {
      // Two nibbles, a strong tug, then lift and swing the fish into the far glove.
      frame = reelPoses.find(([until]) => age < until)?.[1] ?? 20;
      if (age < 1.25) {
        const tug = smooth((age - 0.8) / 0.25);
        dip = 2 * sin(age * 7) ** 2 + 4 * tug;
        x -= 3 * tug;
        y = 187 + dip;
      } else {
        const lift = smooth((age - 1.25) / 0.67);
        const pull = smooth((age - 1.25) / 1.15);
        const cast = smooth((age - 2.65) / 0.8);
        x = 93 + 34 * pull - 31 * cast;
        y = 187 - 48 * lift - 9 * sin(Math.PI * pull)
          + 48 * cast - 27 * sin(Math.PI * cast);
        if (age < 2.5) cell(53 + Math.floor(t * 9) % 2, round(x), round(y) + 15, 188);
      }
      splash(age - 1.32, 1);
      splash(age - 3.44, 0.48);
    }
    const [handX, handY, tipX, tipY, bend] = rod[frame];
    for (let i = 0; i <= 56; i++) {
      const u = i / 56;
      box(tipX + (handX - tipX) * u,
        tipY + (handY - tipY) * u - bend * 4 * u * (1 - u), 1.5, 1.5, "#432d1e");
    }
    // Stop the line and the visible part of the float at the waterline.
    const end = Math.min(188, y);
    if (tipX === x) {
      box(x, tipY + 1, 0.5, end - tipY, "#ebe7d5ae");
    } else {
      for (let i = 1; i <= end - tipY; i++) {
        box(tipX + (x - tipX) * i / (end - tipY), tipY + i, 0.5, 1, "#ebe7d5ae");
      }
    }
    if (dip < 3) box(x - 1, y - 3, 2, 3 - dip, "#ca4827");
    if (!dip) box(x - 1, y, 2, 1, "#f1dec5");
    if (age < 1.32) {
      const r = 3 + Math.floor(t * (age < 0 ? 4 : 11) % 10);
      box(x - r, end + 1, 3, 0.5, "#adcacb");
      box(x + r - 2, end + 1, 3, 0.5, "#adcacb");
    }
    return frame;
  }

  const pierX = 145;
  const fireX = 311;
  const wallX = fireX + 51;
  const stopX = wallX - 13;

  // Come down onto the grass in front of the fire, then turn back to the wall.
  function groundY(x) {
    const bank = 171 + 3 * smooth((x - 225) / 40);
    return bank + 11 * smooth((x - fireX + 50) / 32) * smooth((stopX - x) / 26);
  }

  // One atlas for every pose. All 60 × 56 cells share the same foot anchor.
  // Row 1: walk 0–15, turn 16–19. Row 2: fishing 20–26, rest 27–39.
  // Row 3: reel 40–47, doze 48–52, trout 53–55, leaves 56–59.
  const sheet = new Image();
  ctx.imageSmoothingEnabled = false;
  // Match the planted boot's offset in the atlas, alternating legs every step.
  const stepOffsets = [0, 2, 5, 8, 10, 12, 15, 18];
  const steps = 10, stepMs = 500;
  const stepPx = (stopX - pierX) / steps;
  const travelMs = steps * stepMs;
  const rodMs = 280, turnMs = 320, sitMs = 1080;
  const duration = rodMs + 2 * turnMs + travelMs + sitMs;
  const leavePier = rodMs / duration, turnTime = turnMs / duration;
  const reachWall = 1 - sitMs / duration;
  const turnFrames = [16, 17, 18, 17, 16, 19];
  const idleFire = [37, 38, 37, 38, 39, 38, 37, 37];

  function cell(frame, x, y, bottom = 200) {
    const top = y - 52;
    const height = Math.min(56, bottom - top);
    ctx.drawImage(sheet, (frame % 20) * 60, Math.floor(frame / 20) * 56,
      60, height, x - 30, top, 60, height);
  }

  function sprite(frame, x, right = false, bend = 0) {
    ctx.save();
    ctx.translate(snap(x), snap(groundY(x)));
    if (right) ctx.scale(-1, 1);
    box(-14 - 14 * bend, -1, 29 + round(14 * bend), 2, "#0d182886");
    cell(frame, 0, 0);
    ctx.restore();
  }

  function walkKnight(p, outbound) {
    const travel = clamp((p * duration - rodMs - turnMs) / travelMs);
    const frames = steps * stepOffsets.length;
    const index = round(travel * frames);
    const step = Math.floor(index / stepOffsets.length);
    const x = pierX + step * stepPx + stepOffsets[index % stepOffsets.length];
    // Scene time reverses on the return trip. Keep the walk playing forward.
    let frame = (outbound ? index : frames - index) % (2 * stepOffsets.length);
    let right = outbound;
    const turn = Math.min(p - leavePier, reachWall - p) / turnTime;
    if (turn < 1) {
      const pose = Math.floor(turn * turnFrames.length);
      // The knight already faces the pier when rising from the wall.
      frame = outbound || pose === turnFrames.length - 1 ? turnFrames[pose] : 16;
      right = outbound && pose >= 3;
    }
    sprite(frame, x, right);
  }

  let lastActivity = performance.now() / 1000, nod = 0;
  function wake() {
    lastActivity = performance.now() / 1000;
  }
  for (const event of ["pointermove", "pointerdown", "keydown", "wheel", "scroll"]) {
    document.addEventListener(event, wake, { passive: true, capture: true });
  }

  function restingPose(t) {
    const sleepy = t - lastActivity - 20;
    if (reduced.matches) nod = 0;
    else if (sleepy < 0) nod = Math.max(0, nod - 1);
    else if (sleepy < 2) {
      // Catch himself once before nodding off against the wall.
      nod = [1, 2, 3, 2, 1, 1, 2, 3][Math.floor(sleepy * 4)];
    } else nod = sin((sleepy - 2) * 1.8) < 0 ? 5 : 4;
    return nod ? 47 + nod : idleFire[Math.floor(t * 3) % idleFire.length];
  }

  function knight(t, p, direction) {
    if (!sheet.complete || !sheet.naturalWidth) return;
    if (p < leavePier) {
      const lower = Math.floor(4 * p / leavePier);
      ctx.globalAlpha = 1 - smooth(p / leavePier);
      const frame = fish(t, lower, p === 0);
      ctx.globalAlpha = 1;
      sprite(frame, pierX);
    } else if (p <= reachWall) {
      walkKnight(p, direction > 0);
    } else {
      // Play the same sequence backwards when rising from the wall.
      const bend = clamp((p - reachWall) / (1 - reachWall));
      const frame = bend < 1
        ? 27 + Math.floor(11 * bend)
        : restingPose(t);
      sprite(frame, stopX + 3 * smooth(bend), false, bend);
    }
  }

  // The intact edge faces the fire. The broken courses taper into the forest.
  const masonry = [
    [14],
    [11, 13],
    [15, 8],
    [9, 10, 7],
    [14, 13, 7],
    [7, 11, 10, 7],
    [14, 10, 7, 7]
  ];
  // Keep the two static versions at the canvas's native pixel density.
  // During the walk the shadows change continuously, so paint them directly.
  const walls = [];
  function wall(dusk) {
    if (dusk !== 0 && dusk !== 1) return paintWall(ctx, box, dusk);
    const x = wallX - 5, y = 130, w = 400 - x, h = 46;
    if (!walls[dusk]) {
      const layer = document.createElement("canvas");
      layer.width = w * 2;
      layer.height = h * 2;
      const brush = layer.getContext("2d");
      if (!brush) return paintWall(ctx, box, dusk);
      brush.scale(2, 2);
      brush.translate(-x, -y);
      paintWall(brush, boxPainter(brush), dusk);
      walls[dusk] = layer;
    }
    ctx.drawImage(walls[dusk], x, y, w, h);
  }

  function paintWall(ctx, box, dusk) {
    const stone = ["#677371", "#697574", "#536367", "#606c70"];
    ctx.save();
    ctx.translate(wallX, 0);
    box(-5, 170, 43, 3, "#22282f84");
    masonry.forEach((blocks, row) => {
      let x = 0;
      const y = 131 + row * 6;
      blocks.forEach((width, i) => {
        box(x, y + 1, width, 6, "#2b383d");
        box(x + 1, y, width - 2, 6, stone[(row * 3 + i) % 4]);
        box(x + 2, y, width - 3, 1, "#99a198");
        box(x + 2, y + 4, width - 3, 2, "#48565a");
        box(x + 1, y + 1, 1, 4, "#82918b");
        x += width;
        box(x - 4 - row % 3, y + 2, 2, 1, "#4a565a");
      });
      const moss = 5 + row % 3;
      box(x - moss, y, moss, 2, "#566341");
      box(x - 6, y - 1, 4, 1, "#849151");
      box(x - 3, y + 2, 2, 2 + row % 3, "#3e533c");
      ctx.globalAlpha = dusk;
      box(0, y, x, 6, "#1c19386b");
      box(0, y + 1, 2, 4, "#f69853a6");
      ctx.globalAlpha = 1;
    });
    // Loose stones and grass soften the base.
    box(24, 169, 14, 4, "#424d4e");
    box(29, 167, 7, 4, "#727a71");
    box(31, 166, 4, 1, "#999d89");
    box(26, 164, 5, 6, "#536053");
    box(27, 163, 6, 2, "#687643");
    for (let i = 0; i < 14; i++) {
      const x = 4 + i * 13 % 33;
      box(x, 171 - i % 3, 1, 3 + i % 3, "#43553c");
      box(x - 2, 172, 2, 1, "#697341");
    }
    ctx.restore();
  }

  let glow;
  function campfire(t, dusk) {
    ctx.save();
    ctx.translate(fireX, 169);
    const pulse = sin(t * 9) + 0.5 * sin(t * 17);
    if (!glow) {
      glow = ctx.createRadialGradient(0, -5, 2, 0, -5, 54);
      glow.addColorStop(0, "#ff9826");
      glow.addColorStop(1, "#ff620000");
    }
    ctx.globalAlpha = dusk * (0.58 + pulse * 0.08);
    ctx.fillStyle = glow;
    ctx.fillRect(-54, -59, 108, 108);
    ctx.globalAlpha = dusk;
    for (let i = -2; i <= 2; i++) {
      const phase = t * 8 + i * 4;
      const height = 19 - abs(i) * 5 + 3 * sin(phase) + pulse;
      for (let j = 0; j < height; j++) {
        const u = j / height;
        const x = i * 3 + (1 + 2 * u) * sin(phase - j / 4);
        const w = Math.ceil(4 * (1 - u));
        box(x - w, -j, 2 * w, 1, "#ff5a21");
        if (w > 1) box(x - w + 1, -j, w * 2 - 2, 1, u < 0.4 ? "#fff498" : "#ffae23");
      }
    }
    for (let i = 0; i < 13; i++) {
      const age = (i * 0.37 + t * (0.4 + i * 0.02)) % 1;
      ctx.globalAlpha = dusk * (1 - age);
      box(8 * cos(i * 4) + sin(age * 9 + i) * 3, -8 - age * 32, 1, 1, ember);
    }
    ctx.restore();
  }

  function supper(t, alpha) {
    ctx.globalAlpha = alpha;
    box(fireX - 25, 172, 7, 1, "#281d257e");
    cell(55, fireX - 16, 173);
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.7 + i / 2) % 1;
      ctx.globalAlpha = alpha * 0.6 * sin(u * Math.PI);
      box(fireX - 14 + sin(u * 6 + i) * 2, 149 - 12 * u, 1, 2, "#fff0c3");
    }
    ctx.globalAlpha = 1;
  }

  // Use elapsed time during the walk and return to 12 fps for the quiet scene.
  const target = () => Number(document.body.classList.contains("dark"));
  let progress = target();
  let animation, idleTimer, lastDusk;

  function draw(t, direction) {
    const dusk = smooth(progress);
    if (dusk !== lastDusk) {
      scene.style.setProperty("--dusk", dusk);
      lastDusk = dusk;
    }
    ctx.clearRect(0, 0, 400, 200);
    sky(t, dusk);
    if (progress !== 0) biteAt = undefined;
    if (progress === 1 && !reduced.matches) shootingStar(t);
    else {
      starAt = undefined;
      nod = 0;
    }
    for (let i = 0; i < 19; i++) {
      ctx.globalAlpha = Math.max(0, 0.6 * sin(t * 2 + i * 17));
      box(31 + (i * 53) % 81 + sin(t + i) * 2, 176 + (i * 17) % 22, 4, 0.5, "#dbffff");
    }
    ctx.globalAlpha = 1;
    if (sheet.complete && sheet.naturalWidth && !reduced.matches) leaves(t, dusk);
    wall(dusk);
    if (dusk) campfire(t, dusk);
    if (caught && progress > reachWall) supper(t, smooth((progress - reachWall) / (1 - reachWall)));
    knight(t, progress, direction);
  }

  function sync() {
    cancelAnimationFrame(animation);
    clearInterval(idleTimer);
    const covered = document.body.classList.contains("desktop-covered");
    if (document.hidden || covered || reduced.matches) {
      biteAt = starAt = undefined;
      nod = 0;
    }
    if (document.hidden) return;
    const end = target();
    if (covered) {
      if (end === 0 && progress > 0) caught = false;
      progress = end;
      return;
    }
    const start = progress;
    const direction = Math.sign(end - start);
    const started = performance.now();
    function tick(now) {
      const elapsed = Math.max(0, now - started);
      progress = reduced.matches ? end : clamp(start + direction * elapsed / duration);
      if (progress === 0 && start > 0) caught = false;
      if (progress === 1 && start < 1) lastActivity = now / 1000;
      draw(now / 1000, direction);
      if (progress !== end) {
        animation = requestAnimationFrame(tick);
      } else if (!reduced.matches) {
        idleTimer = setInterval(() => draw(performance.now() / 1000, 0), 1000 / 12);
      }
    }
    tick(started);
  }
  document.addEventListener("visibilitychange", () => {
    wake();
    sync();
  });
  reduced.addEventListener("change", sync);
  new MutationObserver(sync).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  sheet.addEventListener("load", sync);
  sheet.src = "/pictures/knight.png";
  sync();
})();
