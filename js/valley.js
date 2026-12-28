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

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(snap(x), snap(y), w, h);
  }

  function sky(t, dusk) {
    // A low sun over the ridge and two thin banks of mist.
    ctx.globalAlpha = Math.max(0, 1 - 2 * dusk);
    for (let y = -10; y <= 10; y++) {
      const r = round(Math.sqrt(104 - y * y));
      box(176 - r, 99 + y, 2 * r, 1, "#fff2c9");
    }
    const drift = 4 * sin(t / 9);
    box(138 + drift, 103, 48, 1, "#e4d4ae");
    box(151 + drift, 102, 17, 1, "#e4d4ae");
    box(170 - drift, 107, 42, 1, "#d9d5b5");
    box(199 - drift, 106, 21, 1, "#d9d5b5");

    ctx.globalAlpha = Math.max(0, 2 * dusk - 1);
    const halo = ctx.createRadialGradient(219, 72, 5, 219, 72, 40);
    halo.addColorStop(0, "#afc9ee49");
    halo.addColorStop(1, "#afc9ee00");
    ctx.fillStyle = halo;
    ctx.fillRect(179, 32, 80, 80);
    for (let y = -10; y <= 10; y++) {
      const r = round(Math.sqrt(104 - y * y));
      const cut = Math.sqrt(Math.max(0, 104 - (y + 4) ** 2));
      box(219 - r, 72 + y, Math.min(2 * r, round(r + 5 - cut)), 1, "#e2ecde");
    }
    for (let i = 0; i < 32; i++) {
      ctx.globalAlpha = dusk * (0.55 + 0.4 * sin(t * 1.3 + i));
      box(92 + i * 79 % 187, 45 + i * 29 % 55, 1, 1, "#dddfe0");
    }
    ctx.globalAlpha = 1;
  }

  function fish(t, frame) {
    const bob = 96;
    const y = 187 + round(sin(t * 2.3));
    // End the rod at the glove as it drops towards the belt (cells 20–26).
    const reach = [36, 36, 36, 36, 38, 41, 44][frame - 20];
    const tip = [102, 101, 101, 102, 104, 107, 110][frame - 20];
    // The rod bends toward the float and ends inside the gauntlet.
    for (let i = 0; i <= reach; i++) {
      box(96 + i, tip + 39 * (i / reach) ** 1.6, 1, 2, "#432d1e");
    }
    box(96, tip + 1, 0.5, y - tip, "#ebe7d5ae");
    box(bob - 1, y - 3, 2, 3, "#bb4628");
    box(bob - 1, y, 2, 1, "#f1dec5");
    const r = 3 + Math.floor(t * 4 % 10);
    box(bob - r, y + 1, 3, 0.5, "#adcacb");
    box(bob + r - 2, y + 1, 3, 0.5, "#adcacb");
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
  const sheet = new Image();
  ctx.imageSmoothingEnabled = false;
  // Time (ms) and distance (px) for the 16 poses of a limping stride.
  // Linger on the sound leg, drag the other boot, then get off it quickly.
  // The final entry is the next heel strike, 34 px farther along the bank.
  const stride = [
    [0, 0],   [55, 3],   [105, 6],  [160, 9],
    [215, 11], [275, 13], [340, 15], [415, 16],
    [500, 17], [585, 18], [660, 19], [725, 21],
    [785, 23], [840, 25], [895, 28], [945, 31], [1000, 34]
  ];
  const [strideMs, stridePx] = stride[stride.length - 1];
  const travelMs = (stopX - pierX) / stridePx * strideMs;
  const rodMs = 280, turnMs = 320, sitMs = 1080;
  const duration = rodMs + 2 * turnMs + travelMs + sitMs;
  const leavePier = rodMs / duration, turnTime = turnMs / duration;
  const reachWall = 1 - sitMs / duration;
  const turnFrames = [16, 17, 18, 17, 16, 19];
  const idleFire = [37, 38, 37, 38, 39, 38, 37, 37];

  function sprite(frame, x, right = false, bend = 0) {
    ctx.save();
    ctx.translate(snap(x), snap(groundY(x)));
    if (right) ctx.scale(-1, 1);
    box(-14 - 14 * bend, -1, 29 + round(14 * bend), 2, "#0d182886");
    ctx.drawImage(sheet, (frame % 20) * 60, Math.floor(frame / 20) * 56,
      60, 56, -30, -52, 60, 56);
    ctx.restore();
  }

  function walkKnight(p, outbound) {
    // Select the nearest authored pose. Drive the feet and body from
    // the same distance so the planted boot stays put during the limp.
    const ms = Math.min(travelMs, Math.max(0, p * duration - rodMs - turnMs));
    const cycle = Math.floor(ms / strideMs);
    const within = ms % strideMs;
    const last = stride.length - 1;
    let i = 0;
    while (i < last && within >= (stride[i][0] + stride[i + 1][0]) / 2) i++;
    const x = pierX + cycle * stridePx + stride[i][1];
    // Read the poses forward on the way back as scene time runs backwards.
    let frame = (outbound ? i : last - i) % last;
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

  function knight(t, p, direction) {
    if (!sheet.complete || !sheet.naturalWidth) return;
    if (p < leavePier) {
      const lower = Math.floor(4 * p / leavePier);
      const frame = lower ? 23 + lower : 20 + Math.floor(t * 3) % 4;
      ctx.globalAlpha = 1 - smooth(p / leavePier);
      fish(t, frame);
      ctx.globalAlpha = 1;
      sprite(frame, pierX);
    } else if (p <= reachWall) {
      walkKnight(p, direction > 0);
    } else {
      // Play the same sequence backwards when rising from the wall.
      const bend = clamp((p - reachWall) / (1 - reachWall));
      const frame = bend < 1
        ? 27 + Math.floor(11 * bend)
        : idleFire[Math.floor(t * 3) % idleFire.length];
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
  function wall(dusk) {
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

  function campfire(t, dusk) {
    ctx.save();
    ctx.translate(fireX, 169);
    const pulse = sin(t * 9) + 0.5 * sin(t * 17);
    const glow = ctx.createRadialGradient(0, -5, 2, 0, -5, 54);
    glow.addColorStop(0, "#ff9826");
    glow.addColorStop(1, "#ff620000");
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

  // Use elapsed time during the walk and return to 12 fps for the quiet scene.
  const target = () => Number(document.body.classList.contains("dark"));
  let progress = target();
  let animation, idleTimer;

  function draw(t, direction) {
    const dusk = smooth(progress);
    scene.style.setProperty("--dusk", dusk);
    ctx.clearRect(0, 0, 400, 200);
    sky(t, dusk);
    for (let i = 0; i < 19; i++) {
      ctx.globalAlpha = Math.max(0, 0.6 * sin(t * 2 + i * 17));
      box(31 + (i * 53) % 81 + sin(t + i) * 2, 176 + (i * 17) % 22, 4, 0.5, "#dbffff");
    }
    ctx.globalAlpha = 1;
    wall(dusk);
    if (dusk) campfire(t, dusk);
    knight(t, progress, direction);
  }

  function sync() {
    cancelAnimationFrame(animation);
    clearInterval(idleTimer);
    if (document.hidden) return;
    const end = target();
    if (reduced.matches) progress = end;
    const start = progress;
    const direction = Math.sign(end - start);
    const started = performance.now();
    function tick(now) {
      const elapsed = Math.max(0, now - started);
      progress = clamp(start + direction * elapsed / duration);
      draw(now / 1000, direction);
      if (progress !== end) {
        animation = requestAnimationFrame(tick);
      } else if (!reduced.matches) {
        idleTimer = setInterval(() => draw(performance.now() / 1000, 0), 1000 / 12);
      }
    }
    tick(started);
  }
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  new MutationObserver(sync).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  sheet.addEventListener("load", sync);
  sheet.src = "/pictures/knight.png";
  sync();
})();
