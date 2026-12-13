import geometry from "./branches.js";
const light = document.querySelector("#light");
const motion = document.querySelector("#motion");
// Half-resolution layers with a margin for the blur around the drawing.
const { cos, sin, exp } = Math;
const layers = geometry.map(([blur, density, wood]) => {
  const canvas = document.createElement("canvas");
  canvas.width = 715;
  canvas.height = 355;

  light.append(canvas);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(0.5, 0, 0, 0.5, 32, 32);
  ctx.fillStyle = ctx.strokeStyle = "#123524";
  ctx.lineCap = "round";
  return { ctx, wood, blur, canvas, density };
});
function fit() {
  const h = light.clientHeight;
  const scale = Math.max(h / 580, light.clientWidth / 1300);
  for (const { canvas, blur, density } of layers) {
    canvas.style.cssText =
      "opacity:" +
      density +
      ";width:" +
      1430 * scale +
      "px;height:" +
      710 * scale +
      "px;right:" +
      -66 * scale +
      "px;top:" +
      -64 * scale +
      "px;filter:blur(" +
      blur * scale +
      "px)";
  }
}
fit();
addEventListener("resize", fit);
// Each gust has a centre time, duration and strength.
function wind(t) {
  const phase = (t + 32) % 32;
  let force = 0;
  for (const [when, span, power] of [
    [2, 1.1, 0.86],
    [4.3, 0.67, 0.37],
    [10, 1.55, 0.62],
    [11.8, 0.65, 0.41],
    [17, 0.75, 0.44],
    [21, 1.32, 1],
    [24, 0.93, 0.45],
    [28, 0.82, 0.2],
  ]) {
    const d = (phase - when) / span;
    force += power * exp(-d * d);
  }
  return force;
}
function draw(t) {
  for (const [index, { ctx: c, wood }] of layers.entries()) {
    c.clearRect(-64, -64, 1430, 710);
    for (const b of wood) {
      const [parent, x0, y0, a, len, depth, leaves, seed] = b;
      const p = wood[parent],
        x = p ? p.x : x0,
        y = p ? p.y : y0;
      // Delay the gust across the canopy; distal branches inherit their parent’s bend.
      const local = t - (1300 - x0) / 520 - y0 / 1100 - index * 0.32 - depth * 0.065;
      const gust = wind(local);
      const flex = (depth * depth) / 16;
      const push = sin(a) * (0.85 + 0.15 * cos(seed)) + 0.25 * sin(seed);
      const target =
        flex * (push * (gust * 0.125 + 0.012 * sin(local * 2 + seed)) + gust * 0.035 * sin(5 * local + seed));
      b.v = ((b.v || 0) + (target - (b.bend || 0)) * 0.17) * 0.78;
      b.bend = (b.bend || 0) + b.v;
      b.turn = (p ? p.turn : 0) + b.bend;
      const angle = a + b.turn;
      b.x = x + len * cos(angle);
      b.y = y + len * sin(angle);
      c.lineWidth = Math.max(2, len * 0.078);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(b.x, b.y);
      c.stroke();
      if (!leaves.length) continue;
      const co = cos(b.turn),
        si = sin(b.turn);
      for (const [dx, dy, az, l, w, phi] of leaves) {
        const u = b.x + dx * co - dy * si,
          v = b.y + dx * si + dy * co;
        const flutter = sin(t * (6.5 + phi) + phi * 4) + 0.42 * sin(16 * t + phi);
        const theta = az + b.turn + gust * (0.19 * flutter + 0.21 * sin(az)) + 0.022 * sin(t * 3 + phi);
        const width = w * (0.8 + 0.2 * cos(phi + gust * flutter * 2.8) - 0.24 * gust * sin(phi + flutter));
        const X = cos(theta) * l,
          Y = sin(theta) * l,
          A = -sin(theta) * width,
          B = cos(theta) * width;
        c.beginPath();
        c.moveTo(b.x, b.y);
        c.lineTo(u, v);
        c.lineWidth = 1.45;
        c.stroke();
        c.beginPath();
        c.moveTo(u, v);
        c.bezierCurveTo(
          u + 0.2 * X + 1.5 * A,
          v + 0.2 * Y + 1.5 * B,
          u + 0.68 * X + A,
          v + 0.68 * Y + B,
          u + X,
          v + Y,
        );
        c.bezierCurveTo(
          u + 0.6 * X - 1.25 * A,
          v + 0.6 * Y - 1.25 * B,
          u + 0.18 * X - A,
          v + 0.18 * Y - B,
          u,
          v,
        );
        c.fill();
      }
    }
  }
}
let elapsed = 0,
  last = 0,
  frame = 0;
function tick(now) {
  if (now - last >= 32) {
    elapsed += Math.min(65, now - last) / 1000;
    last = now;
    draw(elapsed);
  }
  frame = requestAnimationFrame(tick);
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let visible = false;
let paused = reduced.matches;
try {
  const choice = localStorage.getItem("canopy-paused");
  if (choice !== null) paused = choice === "true";
} catch {}
function sync() {
  cancelAnimationFrame(frame);
  motion.textContent = paused ? "Play canopy" : "Pause canopy";
  if (!document.hidden && visible && !paused) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
motion.addEventListener("click", () => {
  paused = !paused;
  try {
    localStorage.setItem("canopy-paused", String(paused));
  } catch {}
  sync();
});
reduced.addEventListener("change", () => {
  paused = reduced.matches;
  sync();
});
document.addEventListener("visibilitychange", sync);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(light);
draw(0);
motion.hidden = false;
sync();
