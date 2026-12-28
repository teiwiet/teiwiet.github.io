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

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), w, h);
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
    const steps = Math.max(1, abs(endX - x), abs(endY - y));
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

  function leg(far, stride, bend, hip, swing) {
    const sign = far ? 1 : -1;
    const foot = round((sign * 4 + stride * 7) * (1 - bend) - (19 + sign * 5) * bend);
    const knee = round((foot / 2 - 2) * (1 - bend) - (12 + sign * 2) * bend);
    const heel = -4 - round(Math.max(0, -sign * swing) * 4);
    const joint = -14 - round(bend * 3 + abs(stride) * 2);
    limb(sign * 2, hip, knee, joint, 7, far);
    limb(knee, joint, foot, heel, 5, far);
    box(knee - 4, joint, 6, 3, far ? iron : steel);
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
    // Lower the hips at the fire. Reverse the same poses on the way back.
    const bend = Math.max(0, 1 - (1 - p) / 0.15);
    const walk = Math.min(1, p / 0.85);
    const stride = sin(walk * 8 * PI);
    const swing = cos(walk * 8 * PI) * sin(walk * PI);
    const x = 145 + round(124 * walk);
    const y = 171 + round(3 * Math.max(0, (walk - 0.6) / 0.4));
    const hip = -25 + round(19 * bend - 2 * abs(stride));
    const lift = round(0.6 * sin(t * 2));
    const shoulder = hip - 15 + lift;
    const facingRight = bend > 0 || direction > 0;
    if (p === 0) fish(t, lift);
    ctx.save();
    ctx.translate(x, y);
    if (facingRight) ctx.scale(-1, 1);
    box(-12 - 12 * bend, -1, 29 + round(12 * bend), 2, "#0d182886");

    leg(true, stride, bend, hip, swing);
    leg(false, -stride, bend, hip, swing);
    // Layered cuirass, leather belt and buckle.
    box(-6, shoulder, 13, 18, ink);
    box(-7, shoulder + 3, 12, 5, iron);
    box(-6, shoulder + 2, 9, 5, steel);
    box(-5, shoulder + 8, 10, 4, iron);
    box(-5, shoulder + 9, 8, 1, steel);
    box(-6, hip - 2, 12, 2, "#582f25");
    box(-5, hip - 2, 3, 2, "#c49653");

    // The cloak settles onto the ground when he sits.
    const length = -shoulder - round(6 * (1 - bend));
    for (let i = 0; i < length; i++) {
      const u = i / length;
      const tail = u * (7 + 5 * bend + 3 * abs(stride) + 2 * sin(3 * u + t * 2));
      box(2 + tail * 0.3, shoulder + i, round(8 + tail * 0.7), 1, ink);
      box(3 + tail * 0.3, shoulder + i, round(6 + tail * 0.7), 1, wine);
      box(6 + tail, shoulder + i, 3, 1, rust);
      box(4 + tail * 0.5, shoulder + i, 1, 1, "#b04431");
    }
    helmet(-7 - round(2 * bend), shoulder - 9, bend > 0);
    box(-6, shoulder - 1, 13, 3, wine);
    box(-5, shoulder - 1, 10, 1, rust);

    const handX = p === 0 ? -14 : round(-3 - stride * 6 - 12 * bend);
    const handY = p === 0 ? shoulder + 9 : shoulder + 16 - round(8 * bend);
    limb(0, shoulder + 4, -4, shoulder + 12, 6);
    limb(-4, shoulder + 12, handX, handY, 5);
    box(handX - 2, handY, 5, 4, ink);
    box(handX - 2, handY, 4, 2, iron);
    box(-5, shoulder + 2, 10, 6, ink);
    box(-4, shoulder + 2, 8, 4, steel);
    box(-3, shoulder + 2, 6, 1, bend ? ember : rim);
    box(-4, shoulder + 5, 8, 1, iron);
    if (bend > 0) {
      box(-8, shoulder - 4, 1, 2, ember);
      box(handX - 2, handY, 4, 1, ember);
    }
    ctx.restore();
  }

  function campfire(t, dusk) {
    ctx.save();
    ctx.translate(311, 169);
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

  const steps = 36;
  const target = () => document.body.classList.contains("dark") ? steps : 0;
  let position = target();
  let frame = 0;
  let timer;
  function draw() {
    const direction = Math.sign(target() - position);
    position += direction;
    const p = position / steps;
    const dusk = p * p * (3 - 2 * p);
    scene.style.setProperty("--dusk", dusk);
    ctx.clearRect(0, 0, 400, 200);
    const t = frame++ / 12;
    sky(t, dusk);
    for (let i = 0; i < 19; i++) {
      ctx.globalAlpha = Math.max(0, 0.6 * sin(t * 2 + i * 17));
      box(31 + (i * 53) % 81 + sin(t + i) * 2, 176 + (i * 17) % 22, 4, 0.5, "#dbffff");
    }
    ctx.globalAlpha = 1;
    if (dusk) campfire(t, dusk);
    knight(t, p, direction);
  }
  function sync() {
    clearInterval(timer);
    if (document.hidden) return;
    if (reduced.matches) position = target();
    draw();
    if (!reduced.matches) timer = setInterval(draw, 1000 / 12);
  }
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  new MutationObserver(sync).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  sync();
})();
