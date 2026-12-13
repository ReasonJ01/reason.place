import geometry from "./branches.js";
const dark = matchMedia("(prefers-color-scheme: dark)");
let night = dark.matches;
const light = document.querySelector("#light");
// Half-resolution layers with a margin for the blur around the drawing.
const { cos, sin, exp } = Math;
const layers = geometry.map(([blur, density, wood]) => {
  const canvas = document.createElement("canvas");
  canvas.width = 715;
  canvas.height = 355;

  light.append(canvas);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(0.5, 0, 0, 0.5, 32, 32);
  ctx.lineCap = "round";
  return { ctx, wood, blur, canvas, density };
});
function fit() {
  const h = light.clientHeight;
  const scale = Math.max(h / 580, light.clientWidth / 1300);
  for (const { canvas, blur, density } of layers) {
    canvas.style.cssText =
      "--density:" +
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

// Sample a smooth, unbounded noise field. Nearby twigs share the same
// eddies; leaf flutter uses separate coordinates in the same field.
function lattice(x, y) {
  let n = Math.imul(x, 0x1f123bb5) ^ Math.imul(y, 0x5f356495);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) / 2147483648;
}

function mix(a, b, t) {
  return a + (b - a) * t * t * (3 - 2 * t);
}

function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  return mix(
    mix(lattice(i, j), lattice(i + 1, j), x - i),
    mix(lattice(i, j + 1), lattice(i + 1, j + 1), x - i),
    y - j,
  );
}

function gaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * cos(2 * Math.PI * Math.random());
}

// Fixed simulation steps keep the spring response independent of refresh rate.
// A six-second OU process controls the prevailing breeze, not individual leaves.
const step = 1 / 30;
const memory = exp(-step / 6);
const innovation = Math.sqrt(1 - memory * memory);
let prevailing = gaussian();
let time = Math.random() * 10000;
let travel = Math.random() * 100000;

function advance() {
  time += step;
  prevailing = prevailing * memory + innovation * gaussian();
  const speed = 0.42 + 0.24 * Math.tanh(prevailing);
  travel += step * (150 + 290 * speed);

  for (const [index, { wood }] of layers.entries()) {
    for (const b of wood) {
      const [, x0, y0, a, , depth, , seed] = b;
      // Sweep broad gusts and finer ripples across the resting canopy.
      const x = x0 + travel - index * 95 - depth * 18;
      const y = y0 + index * 65;
      const gust =
        0.44 * noise(x / 660, y / 580) +
        0.21 * noise(x / 245, y / 200) +
        0.095 * noise(x / 94, y / 83);
      b.wind = Math.max(0.09, Math.min(1.1, speed + gust));
      const flex = (depth * depth) / 16;
      const push = sin(a) * (0.85 + 0.15 * cos(seed)) + 0.25 * sin(seed);
      const ripple = noise(time * 2.4, seed * 29);
      const target = flex * (push * b.wind * 0.125 + (0.023 + b.wind * 0.035) * ripple);
      const stiffness = 0.08 + depth * 0.022 + 0.02 * cos(seed);
      b.velocity = ((b.velocity || 0) + (target - (b.bend || 0)) * stiffness) * 0.78;
      b.bend = (b.bend || 0) + b.velocity;
    }
  }
}

// One oak silhouette, with the stem at the origin and the tip pointing right.
const oakLeaf = new Path2D(
  "M0 0 C-4 12 3 19 12 13 Q24 5 19 18 C13 34 29 34 36 22 Q44 10 43 24 C42 42 59 42 64 26 Q68 15 73 26 C80 36 92 28 85 15 " +
  "Q81 9 91 10 C109 10 106 -13 91 -11 Q80 -10 85 -18 C91 -32 76 -35 71 -24 " +
  "Q65 -11 62 -26 C58 -44 40 -38 42 -23 Q45 -9 33 -22 C22 -34 12 -26 18 -15 Q20 -7 10 -14 C0 -20 -5 -9 0 0Z",
);

function draw() {
  for (const { ctx: c, wood } of layers) {
    c.clearRect(-64, -64, 1430, 710);
    for (const b of wood) {
      const [parent, x0, y0, a, len, , leaves] = b;
      const p = wood[parent],
        x = p ? p.x : x0,
        y = p ? p.y : y0;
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
      for (const [dx, dy, az, length, , phi] of leaves) {
        const u = b.x + dx * co - dy * si,
          v = b.y + dx * si + dy * co;
        const flutter = noise(time * (3 + phi * 0.45), phi * 170) +
          0.4 * noise(time * 8, phi * 71);
        const twist = (0.065 + 0.16 * b.wind) * flutter;
        const theta = az + b.turn + 0.21 * b.wind * sin(az) + twist;
        const roll = 0.8 + 0.2 * cos(phi + 13 * twist) - 0.24 * b.wind * sin(phi + flutter);
        const spread = length * roll * (0.85 + 0.15 * sin(phi));
        c.beginPath();
        c.moveTo(b.x, b.y);
        c.lineTo(u, v);
        c.lineWidth = 1.45;
        c.stroke();
        c.save();
        c.translate(u, v);
        c.rotate(theta);
        c.scale(length / 100, spread / 100);
        c.fill(oakLeaf);
        c.restore();
      }
    }
  }
}

let pending = 0, last = 0, frame = 0;
function tick(now) {
  pending += (night ? 0.54 : 1) * Math.min(0.1, (now - last) / 1000);
  last = now;
  if (pending >= step) {
    while (pending >= step) {
      advance();
      pending -= step;
    }
    draw();
  }
  frame = requestAnimationFrame(tick);
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let visible = false;
let timer;
function firefly(first = false) {
  const dot = document.createElement("span");
  dot.className = "firefly";
  dot.style.left = (first ? 78 : 9 + 82 * Math.random()) + "%";
  dot.style.top = (first ? 33 : 10 + 70 * Math.random()) + "%";
  light.append(dot);

  const dx = Math.random() * 50 - 25;
  const dy = -15 - 30 * Math.random();
  const flight = dot.animate([
    { opacity: 0, transform: "translate(0, 0)" },
    { opacity: 0.55 + Math.random() * 0.4, transform: `translate(${dx * 0.4}px, ${dy * 0.55}px)`, offset: 0.42 },
    { opacity: 0, transform: `translate(${dx}px, ${dy}px)` },
  ], { duration: 2700 + Math.random() * 2300, easing: "ease-in-out" });
  flight.onfinish = () => dot.remove();
  timer = setTimeout(firefly, 2250 + Math.random() * 4350);
}

function sync() {
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  light.querySelectorAll(".firefly").forEach(dot => dot.remove());
  if (document.hidden || !visible || reduced.matches) return;
  if (night) firefly(true);
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

function paintTheme() {
  for (const { ctx } of layers) {
    ctx.fillStyle = ctx.strokeStyle = night ? "#080f0b" : "#123524";
  }
  draw();
  sync();
}

dark.addEventListener("change", event => {
  night = event.matches;
  paintTheme();
});
reduced.addEventListener("change", sync);
document.addEventListener("visibilitychange", sync);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(light);
// Settle the springs before painting so the first frame is mid-breeze.
for (let i = 0; i < 24; i++) advance();
paintTheme();
