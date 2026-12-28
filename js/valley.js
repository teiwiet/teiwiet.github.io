// Both landscapes share a 418 x 235 pixel grid. The camera follows the knight.
(() => {
  const scene = document.getElementById("valley");
  const canvas = scene.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const dark = () => Number(document.body.classList.contains("dark"));
  const ink = "#241d39", steel = "#adbcd7", shade = "#59678c", shine = "#fff9de";
  const red = "#e9434e", wine = "#902847", gold = "#ffc653";
  const {sin, cos, round, abs} = Math;

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), w, h);
  }
  // Stepped corners keep the helmet and gauntlets on the pixel grid.
  function plate(x, y, w, h, color, edge = ink) {
    box(x + 1, y, w - 2, h, edge);
    box(x, y + 1, w, h - 2, edge);
    box(x + 1, y + 1, w - 2, h - 2, color);
  }

  function fish(t, lift) {
    const bob = 177 + round(1.4 * sin(t * 3));
    const tip = 126 + lift;
    for (let i = 0; i <= 39; i++) {
      const y = tip + 19 * (i / 39) ** 2;
      box(176 + i, y, 2, 2, "#532d34");
      box(176 + i, y, 1, 1, "#f6b962");
    }
    box(176, tip + 1, 0.5, bob - tip, "#fffde7bf");
    const radius = 3 + Math.floor(t * 5 % 10);
    box(176 - radius, bob + 2, 4, 1, "#d6ffff");
    box(173 + radius, bob + 2, 4, 1, "#d6ffff");
    plate(174, bob - 3, 5, 6, red);
    box(175, bob, 3, 1, shine);
  }

  function knight(t, progress, direction) {
    const resting = progress === 1;
    const walking = progress > 0 && !resting;
    const x = 224 + round(progress * 86);
    const y = 160 + round(Math.max(0, progress - 0.65) * 22);
    const step = walking ? sin(progress * Math.PI * 10) : 0;
    const lift = walking ? -round(abs(step) * 2) : round(sin(t * 2.5));
    if (!progress) fish(t, lift);

    ctx.save();
    ctx.translate(x, y);
    // Local sprite faces left.
    if (resting || (walking && direction > 0)) ctx.scale(-1, 1);
    box(-13, -1, 27, 2, "#25173566");
    box(-10, -2, 20, 4, "#25173544");
    for (const side of [-1, 1]) {
      const foot = resting ? side * 3 - 10 : side * (5 + round(step * 4));
      const heel = -round(Math.max(0, side * step * 4));
      plate(foot - 3, heel - 9, 7, 8, shade);
      plate(foot - 5, heel - 5, 9, 5, "#693c40");
      box(foot - 3, heel - 4, 5, 1, "#e79958");
    }

    ctx.translate(0, (resting ? 5 : 0) + lift);
    // Cape, breastplate and scarf
    const flutter = round(sin(4 * t));
    for (let i = 0; i < 13; i++) {
      const tail = round(i * (walking ? 1 : 0.55)) + flutter;
      box(4 + tail, -18 + i, 10, 2, ink);
      box(5 + tail, -18 + i, 8, 1, i < 10 ? red : wine);
    }
    plate(-9, -18, 18, 13, shade);
    box(-8, -16, 12, 7, steel);
    box(-7, -13, 10, 2, shine);
    box(-8, -9, 16, 3, "#593143");
    box(-5, -9, 4, 3, gold);
    plate(-11, -21, 23, 7, wine);
    box(-9, -19, 17, 3, red);
    box(-8, -19, 9, 1, "#ff9b69");
    plate(6, -18, 8, 7, steel);
    box(8, -17, 4, 1, shine);
    plate(-13, -16, 7, 7, steel);
    box(-12, -15, 4, 2, shine);
    if (resting) {
      // A little mug with a curl of steam
      plate(-18, -16, 6, 6, "#faac62");
      box(-17, -16, 4, 1, shine);
      for (let i = 0; i < 6; i++) box(-16 + sin(t * 3 + i), -18 - i, 1, 1, "#ffefd494");
    }

    // Plume, oversized silver helm, dark visor and blinking eyes
    plate(-2, -41, 6, 7, gold);
    plate(0, -45, 13, 6, wine);
    box(2, -44, 9, 3, red);
    box(3, -44, 5, 1, "#ff9e72");
    plate(10, -43 + flutter, 6, 8, red);
    plate(-10, -38, 20, 19, shade);
    plate(-13, -35, 26, 16, shade);
    box(-9, -37, 15, 4, steel);
    box(-11, -34, 19, 13, steel);
    box(-8, -36, 8, 2, shine);
    box(-10, -34, 3, 2, shine);
    plate(-14, -31, 23, 11, "#191833");
    box(-13, -30, 20, 1, shade);
    const blink = t % 4.6 < 0.16;
    for (const eye of [-10, -3]) {
      box(eye, -26, 2, blink ? 1 : 4, "#ffdf81");
      if (!blink) box(eye, -26, 2, 1, shine);
    }
    box(-12, -23, 2, 1, "#ed8578");
    box(0, -23, 2, 1, "#ed8578");
    plate(6, -29, 6, 6, gold);
    box(8, -28, 2, 2, shine);
    if (resting) box(-13, -29, 1, 7, "#ffb556");
    ctx.restore();
  }

  function night(t, dusk) {
    const stars = [[123,27], [166,26], [188,14], [240,7], [306,7], [291,39]];
    stars.forEach(([x,y], i) => {
      ctx.globalAlpha = dusk * (0.5 + 0.5 * sin(t * 2 + i));
      box(x - 2, y, 5, 1, shine);
      box(x, y - 2, 1, 5, shine);
    });
    const pulse = sin(t * 9) + 0.5 * sin(t * 17);
    const glow = ctx.createRadialGradient(350, 161, 3, 350, 161, 52);
    glow.addColorStop(0, "#ff901e");
    glow.addColorStop(1, "#ff620000");
    ctx.globalAlpha = dusk * (0.52 + pulse * 0.09);
    ctx.fillStyle = glow;
    ctx.fillRect(298, 109, 104, 104);
    ctx.globalAlpha = dusk;
    for (let i = -2; i <= 2; i++) {
      const phase = t * 8 + i * 4;
      const height = 23 - abs(i) * 5 + 3 * sin(phase) + pulse;
      for (let j = 0; j < height; j++) {
        const u = j / height;
        const x = 350 + i * 3 + (1 + 2 * u) * sin(phase - j / 4);
        const w = Math.ceil(5 * (1 - u));
        box(x - w, 164 - j, w * 2, 1, "#ff5a21");
        if (w > 1) box(x - w + 1, 164 - j, w * 2 - 2, 1, u < 0.4 ? "#fff498" : "#ffae23");
      }
    }
    for (let i = 0; i < 13; i++) {
      const age = (i * 0.37 + t * (0.4 + i * 0.02)) % 1;
      ctx.globalAlpha = dusk * (1 - age);
      box(350 + 8 * cos(i * 4) + sin(age * 9 + i) * 3, 155 - age * 35, 1, 2, gold);
    }
    ctx.globalAlpha = 1;
  }

  let stepIndex = dark() * 30;
  let frame = 0;
  let timer;
  function draw() {
    const target = dark();
    const direction = Math.sign(target * 30 - stepIndex);
    // Integer steps let a second toggle reverse a walk in progress.
    stepIndex += direction;
    const progress = stepIndex / 30;
    const dusk = progress * progress * (3 - 2 * progress);
    scene.style.setProperty("--camera", (47 + 40 * progress) + "%");
    scene.style.setProperty("--dusk", dusk);
    ctx.clearRect(0, 0, 418, 235);
    const t = 1 + frame++ / 12;
    for (let i = 0; i < 46; i++) {
      const light = sin(t * 2 + i * 17);
      if (light > 0) {
        ctx.globalAlpha = light * 0.72;
        box(49 + (i * 53) % 146 + sin(t + i) * 2, 135 + (i * 17) % 65, 3, 1, "#dbffff");
      }
    }
    ctx.globalAlpha = 1;
    if (dusk) night(t, dusk);
    knight(t, progress, direction);
  }
  function sync() {
    clearInterval(timer);
    if (document.hidden) return;
    if (reduced.matches) stepIndex = dark() * 30;
    draw();
    if (!reduced.matches) timer = setInterval(draw, 1000 / 12);
  }
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  new MutationObserver(sync).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  sync();
})();
