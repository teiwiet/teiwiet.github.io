// Local coordinates on the 400 x 200 shoreline. Two backing pixels per unit
// keep the fishing line and steel highlights visible at desktop sizes.
(() => {
  const scene = document.getElementById("valley");
  const ctx = scene.querySelector("canvas").getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);
  const { sin, cos, round, abs, PI } = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ink = "#141d2b", iron = "#415269", steel = "#8497a5", rim = "#dbe0d5";
  const ember = "#ffb45a", wine = "#521e2d", rust = "#95332e";

  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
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

  function fish(t, lift) {
    const bob = 96;
    const y = 187 + round(sin(t * 2.3));
    const tip = 102 + lift;
    // The rod bends toward the float and ends inside the gauntlet.
    for (let i = 0; i <= 36; i++) {
      box(96 + i, tip + 39 * (i / 36) ** 1.6, 1, 2, "#432d1e");
    }
    box(96, tip + 1, 0.5, y - tip, "#ebe7d5ae");
    box(bob - 1, y - 3, 2, 3, "#bb4628");
    box(bob - 1, y, 2, 1, "#f1dec5");
    const r = 3 + Math.floor(t * 4 % 10);
    box(bob - r, y + 1, 3, 0.5, "#adcacb");
    box(bob + r - 2, y + 1, 3, 0.5, "#adcacb");
  }

  // Shaded sections of articulated plate armour, drawn back to front.
  function limb(x, y, endX, endY, width, far = false) {
    const steps = Math.ceil(Math.max(1, abs(endX - x), abs(endY - y)));
    // Complete the outline first so each new row leaves the highlights intact.
    for (const outline of [true, false]) {
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = x + (endX - x) * u - width / 2;
        const py = y + (endY - y) * u;
        if (outline) {
          box(px, py - 1, width, 4, ink);
        } else {
          box(px + 1, py, width - 2, 2, iron);
          if (!far) {
            box(px + 1, py, width - 3, 1, steel);
            if (u < 0.65) box(px + 1, py, 1, 1, rim);
          }
        }
      }
    }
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

  // 56 px cells, facing left. Feet are registered at (24, 52) in each cell.
  // Cells 0–15 form one two-step cycle. 16–19 are the turn and short step.
  const sheet = new Image();
  sheet.src = "/pictures/knight-walk.png";
  ctx.imageSmoothingEnabled = false;
  const cell = 56;
  const cycle = 16;
  const crossing = 5 * cycle;
  const leavePier = 0.02, reachWall = 0.79, turnTime = 0.05;
  const travelTime = reachWall - leavePier - 2 * turnTime;
  const turnFrames = [16, 17, 18, 17, 16, 19];

  function walkKnight(p, travel, outbound) {
    // Advance the pose and the sprite origin together. On the return trip
    // play the same gait forward, even though scene time runs backwards.
    const index = round(travel * crossing);
    const x = mix(pierX, stopX, index / crossing);
    let frame = (outbound ? index : crossing - index) % cycle;
    let right = outbound;
    const turn = Math.min(p - leavePier, reachWall - p) / turnTime;
    if (turn < 1) {
      const pose = Math.floor(turn * turnFrames.length);
      // The knight already faces the pier when rising from the wall.
      frame = outbound || pose === turnFrames.length - 1 ? turnFrames[pose] : 16;
      right = outbound && pose >= 3;
    }
    ctx.save();
    ctx.translate(snap(x), snap(groundY(x)));
    if (right) ctx.scale(-1, 1);
    box(-14, -1, 29, 2, "#0d182886");
    ctx.drawImage(sheet, frame * cell, 0, cell, cell, -24, -52, cell, cell);
    ctx.restore();
  }

  // Keep the original poses for fishing and leaning back against the wall.
  function restingLeg(far, bend, hip, atWall) {
    const stance = atWall ? (far ? -8.5 : 5.5) : (far ? -5.5 : 8.5);
    const settle = far ? smooth(bend / 0.85) : smooth((bend - 0.2) / 0.8);
    const foot = mix(stance, far ? -23 : -11, settle);
    const rise = groundY(stopX + stance) - groundY(stopX);
    const heel = -4 + (atWall ? rise * (1 - bend) : 0);

    // Solve for the forward-facing knee of two equal length leg segments.
    const startX = far ? 1 : -1;
    const dx = foot - startX, dy = heel - hip;
    const offset = Math.sqrt(Math.max(0, 11.25 ** 2 / (dx * dx + dy * dy) - 0.25));
    const knee = startX + dx / 2 - dy * offset;
    const joint = hip + dy / 2 + dx * offset;
    limb(startX, hip, knee, joint, 7, far);
    limb(knee, joint, foot, heel, 5, far);
    box(knee - 3, joint, 5, 3, far ? iron : steel);
    box(foot - 5, heel + 1, 8, 3, ink);
    box(foot - 4, heel + 1, 6, 1, far ? iron : steel);
  }

  // Side profile of a closed sallet. The near edge catches the firelight.
  const helm = [
    "   ######  ",
    "  #++sssi# ",
    " #+ssssiis#",
    " #ssssiii##",
    "###########",
    "#+ssii##ii#",
    "#siiiii### ",
    " #ii##ii#  ",
    "  ######   "
  ];
  function helmet(x, y, lit) {
    const metal = { "#": ink, "+": lit ? ember : rim, s: steel, i: iron };
    helm.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== " ") box(x + i, y + j, 1, 1, metal[row[i]]);
      }
    });
  }

  function knight(t, p, direction) {
    const travel = clamp((p - leavePier - turnTime) / travelTime);
    if (p >= leavePier && p <= reachWall && sheet.complete && sheet.naturalWidth) {
      walkKnight(p, travel, direction > 0);
      return;
    }
    const bend = smooth((p - reachWall) / 0.18);
    const lean = smooth((p - 0.88) / 0.12);
    const atWall = p >= reachWall;
    const x = mix(pierX, stopX, travel) + 3 * bend;
    const y = groundY(x);
    const hip = mix(-24.5, -5, bend);
    const lift = 0.5 * sin(t * 2);
    const shoulder = hip - 15 + lift;
    // In local coordinates positive x is behind the knight. Slide his
    // shoulders back against the masonry only once his weight is down.
    const back = 6 * lean - 2 * sin(PI * bend);
    const fishing = 1 - smooth(p / leavePier);
    if (fishing) {
      ctx.globalAlpha = fishing;
      fish(t, lift);
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.translate(snap(x), snap(y));
    box(-12 - 16 * bend, -1, 29 + round(16 * bend), 2, "#0d182886");

    restingLeg(true, bend, hip, atWall);
    restingLeg(false, bend, hip, atWall);
    // The plates follow the line from waist to shoulders.
    for (let i = 0; i < 16; i++) {
      const shift = back * (1 - i / 15);
      box(shift - 6, shoulder + i, 13, 1, ink);
      box(shift - 5, shoulder + i, 10, 1, i < 7 || i === 9 ? steel : iron);
    }
    box(-6, hip - 2, 12, 2, "#582f25");
    box(-5, hip - 2, 3, 2, "#c49653");

    // Gather the cape between his back and the wall, then pool it at the hem.
    const length = -shoulder - 6 * (1 - bend);
    for (let i = 0; i < length; i++) {
      const v = i / length;
      const flutter = 7 + 2 * sin(3 * v + t * 2);
      const left = mix(2 + 2 * v, 4 + 3 * (1 - v), bend);
      const outside = mix(10 + v * flutter, 11 + 10 * v ** 9, bend);
      const width = round(outside - left);
      box(left, shoulder + i, width, 1, ink);
      box(left + 1, shoulder + i, width - 2, 1, wine);
      box(left + width - 3, shoulder + i, 2, 1, rust);
      box(left + width * 0.4, shoulder + i, 1, 1, "#b04431");
    }

    helmet(back - 7, shoulder - 9, bend > 0);
    box(back - 6, shoulder - 1, 13, 3, wine);
    box(back - 5, shoulder - 1, 10, 1, rust);

    // Rest the forearm on the raised knee.
    const elbowX = mix(-2, -3, bend);
    const elbowY = shoulder + 12 - 8 * bend;
    const handX = mix(mix(-4, -13, bend), -14, fishing);
    const handY = shoulder + mix(17 - 10 * bend, 9, fishing);
    limb(back, shoulder + 4, elbowX, elbowY, 6);
    limb(elbowX, elbowY, handX, handY, 5);
    box(handX - 2, handY, 5, 4, ink);
    box(handX - 2, handY, 4, 2, iron);
    box(back - 5, shoulder + 2, 10, 6, ink);
    box(back - 4, shoulder + 2, 8, 4, steel);
    box(back - 3, shoulder + 2, 6, 1, bend ? ember : rim);
    box(back - 4, shoulder + 5, 8, 1, iron);
    if (bend > 0) {
      box(back - 7, shoulder - 4, 1, 2, ember);
      box(handX - 2, handY, 4, 1, ember);
    }
    ctx.restore();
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
  const duration = 5500;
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
  sync();
})();
