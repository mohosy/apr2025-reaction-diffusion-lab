const canvas = document.getElementById("sim");
const ctx = canvas.getContext("2d");
const feedEl = document.getElementById("feed");
const killEl = document.getElementById("kill");
const daEl = document.getElementById("da");
const dbEl = document.getElementById("db");
const fpsEl = document.getElementById("fps");
const modeEl = document.getElementById("mode");

const w = canvas.width;
const h = canvas.height;

let A = new Float32Array(w * h);
let B = new Float32Array(w * h);
let A2 = new Float32Array(w * h);
let B2 = new Float32Array(w * h);
let running = true;
let last = performance.now();

function idx(x, y) {
  return y * w + x;
}

function reset() {
  A.fill(1);
  B.fill(0);

  for (let y = h / 2 - 25; y < h / 2 + 25; y += 1) {
    for (let x = w / 2 - 25; x < w / 2 + 25; x += 1) {
      B[idx(x, y)] = 1;
    }
  }
}

function lap(arr, x, y) {
  let sum = 0;
  sum += arr[idx(x, y)] * -1;
  sum += arr[idx(x - 1, y)] * 0.2;
  sum += arr[idx(x + 1, y)] * 0.2;
  sum += arr[idx(x, y - 1)] * 0.2;
  sum += arr[idx(x, y + 1)] * 0.2;
  sum += arr[idx(x - 1, y - 1)] * 0.05;
  sum += arr[idx(x + 1, y - 1)] * 0.05;
  sum += arr[idx(x - 1, y + 1)] * 0.05;
  sum += arr[idx(x + 1, y + 1)] * 0.05;
  return sum;
}

function step() {
  const feed = Number(feedEl.value);
  const kill = Number(killEl.value);
  const da = Number(daEl.value);
  const db = Number(dbEl.value);

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = idx(x, y);
      const a = A[i];
      const b = B[i];

      const reaction = a * b * b;
      A2[i] = a + (da * lap(A, x, y) - reaction + feed * (1 - a));
      B2[i] = b + (db * lap(B, x, y) + reaction - (kill + feed) * b);

      A2[i] = Math.min(1, Math.max(0, A2[i]));
      B2[i] = Math.min(1, Math.max(0, B2[i]));
    }
  }

  [A, A2] = [A2, A];
  [B, B2] = [B2, B];
}

function draw() {
  const image = ctx.createImageData(w, h);
  const d = image.data;

  for (let i = 0; i < A.length; i += 1) {
    const v = Math.floor((A[i] - B[i]) * 255);
    d[i * 4] = Math.max(0, v);
    d[i * 4 + 1] = Math.max(0, 130 + v * 0.5);
    d[i * 4 + 2] = Math.max(0, 255 - v);
    d[i * 4 + 3] = 255;
  }

  ctx.putImageData(image, 0, 0);
}

function loop(now) {
  const dt = now - last;
  last = now;
  fpsEl.textContent = (1000 / Math.max(dt, 1)).toFixed(0);

  if (running) {
    for (let i = 0; i < 2; i += 1) step();
  }

  draw();
  requestAnimationFrame(loop);
}

let painting = false;
canvas.addEventListener("pointerdown", () => (painting = true));
canvas.addEventListener("pointerup", () => (painting = false));
canvas.addEventListener("pointerleave", () => (painting = false));
canvas.addEventListener("pointermove", (e) => {
  if (!painting) return;
  const r = canvas.getBoundingClientRect();
  const x = Math.floor(((e.clientX - r.left) / r.width) * w);
  const y = Math.floor(((e.clientY - r.top) / r.height) * h);

  for (let oy = -8; oy <= 8; oy += 1) {
    for (let ox = -8; ox <= 8; ox += 1) {
      const nx = x + ox;
      const ny = y + oy;
      if (nx > 1 && nx < w - 1 && ny > 1 && ny < h - 1) B[idx(nx, ny)] = 1;
    }
  }
});

document.getElementById("reset").addEventListener("click", reset);
document.getElementById("toggle").addEventListener("click", (e) => {
  running = !running;
  modeEl.textContent = running ? "Running" : "Paused";
  e.target.textContent = running ? "Pause" : "Resume";
});
document.getElementById("preset").addEventListener("click", () => {
  feedEl.value = (0.018 + Math.random() * 0.05).toFixed(3);
  killEl.value = (0.04 + Math.random() * 0.03).toFixed(3);
  daEl.value = (0.6 + Math.random() * 0.8).toFixed(2);
  dbEl.value = (0.2 + Math.random() * 0.6).toFixed(2);
});

reset();
requestAnimationFrame(loop);
