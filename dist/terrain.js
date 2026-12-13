const canvas = document.querySelector('.loss-landscape canvas');
const context = canvas.getContext('2d');
const playButton = document.querySelector('#terrain-play');
const resetButton = document.querySelector('#terrain-reset');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelector('.terrain-controls').hidden = false;
const rows = 64;
const columns = 112;

// The central ridge slopes down toward a basin on the near side.
function height(x, z) {
  const peak = (a, b, width, depth) =>
    Math.exp(-(((x - a) / width) ** 2 + ((z - b) / depth) ** 2));
  const ripples = Math.sin(x * 10 + z * 5) * Math.cos(z * 8 - x * 3);
  return 0.16 + 1.01 * peak(-0.19, -0.35, 0.45, 0.5)
    + 0.54 * peak(0.62, -0.39, 0.25, 0.42)
    + 0.37 * peak(-0.65, 0.31, 0.28, 0.36)
    + 0.22 * peak(0.76, 0.65, 0.25, 0.38)
    - 0.17 * peak(0.22, 0.59, 0.43, 0.42)
    + 0.032 * ripples;
}

const surface = Array.from({length: rows + 1}, (_, row) => {
  const z = 2 * row / rows - 1;
  return Array.from({length: columns + 1}, (_, column) => {
    const x = 2 * column / columns - 1;
    return {x, z, y: height(x, z)};
  });
});

function trailPoint(t) {
  const x = -0.18 + 0.42 * t + 0.072 * Math.sin(4 * Math.PI * t);
  const z = -0.32 + 0.93 * t;
  return {x, z, y: height(x, z) + 0.008};
}

const startAngle = 0.53;
const startTilt = 0.48;
let angle = startAngle;
let tilt = startTilt;
let phase = 0.38;
let playing = !motion.matches;
let visible = false;
let frame;
let previousTime;
let drag;

function draw() {
  const width = canvas.width;
  const size = width * (0.33 - Math.max(tilt - 0.5, 0) * 0.08);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const pitch = Math.sin(tilt);
  const lift = Math.cos(tilt);
  function project({x, z, y}) {
    return [
      width * 0.5 + size * (x * cos + z * sin),
      canvas.height * 0.495 + size * ((z * cos - x * sin) * pitch - (y - 0.34) * lift)
    ];
  }

  context.clearRect(0, 0, width, canvas.height);
  const color = context.createLinearGradient(0, size * 0.27, 0, size * 1.97);
  color.addColorStop(0, '#fbf6ff');
  color.addColorStop(0.24, '#e0b6ff');
  color.addColorStop(0.58, '#9979ff');
  color.addColorStop(1, '#45468e');
  context.lineJoin = 'round';
  const weight = width / 660;

  // Draw from back to front so the nearer ridges hide distant lines.
  for (const row of surface) {
    const line = new Path2D();
    const [left, top] = project(row[0]);
    line.moveTo(left, top);
    for (const point of row) line.lineTo(...project(point));
    const [right, end] = project(row[columns]);
    const wall = new Path2D(line);
    wall.lineTo(right, end + size * (row[columns].y + 0.04) * lift);
    wall.lineTo(left, top + size * (row[0].y + 0.04) * lift);
    wall.closePath();
    context.fillStyle = '#16122c';
    context.fill(wall);
    context.strokeStyle = color;
    context.lineWidth = 1.18 * weight;
    context.stroke(line);
    context.fillStyle = '#b9a6fd';
    context.fillRect(left, top, 1.7 * weight, 1.7 * weight);
    context.fillRect(right, end, 1.7 * weight, 1.7 * weight);
  }

  const path = new Path2D();
  path.moveTo(...project(trailPoint(0)));
  for (let step = 1; step <= 120; step++) path.lineTo(...project(trailPoint(step / 120)));
  context.save();
  context.shadowColor = '#ff387c';
  context.shadowBlur = weight * 11;
  context.strokeStyle = '#ff527c';
  context.lineWidth = 3 * weight;
  context.stroke(path);
  for (const t of [0, 1, Math.min(phase, 1)]) {
    const [x, y] = project(trailPoint(t));
    context.beginPath();
    context.arc(x, y, (t === 0 || t === 1 ? 4 : 6) * weight, 0, Math.PI * 2);
    context.fillStyle = '#fff6fa';
    context.fill();
    context.stroke();
  }
  context.restore();
}

function animate(time) {
  const elapsed = previousTime ? time - previousTime : 0;
  if (!previousTime || elapsed >= 32) {
    phase = (phase + elapsed / 5200) % 1.15;
    previousTime = time;
    draw();
  }
  frame = requestAnimationFrame(animate);
}

function syncPlayback() {
  cancelAnimationFrame(frame);
  previousTime = undefined;
  playButton.textContent = playing ? 'Pause animation' : 'Play animation';
  playButton.title = playing ? 'Pause animation' : 'Play animation';
  playButton.setAttribute('aria-label', playButton.title);
  if (playing && visible && !document.hidden) frame = requestAnimationFrame(animate);
}

function rotate(yaw, pitch) {
  angle = Math.max(-1, Math.min(1, yaw));
  tilt = Math.max(0.22, Math.min(0.82, pitch));
  draw();
}

canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, angle, tilt};
});
canvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const scale = 3 / canvas.clientWidth;
  rotate(drag.angle + (event.clientX - drag.x) * scale,
    drag.tilt + (event.clientY - drag.y) * scale * 0.5);
});
canvas.addEventListener('lostpointercapture', () => { drag = null; });
canvas.addEventListener('keydown', event => {
  const directions = {ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05]};
  if (!directions[event.key]) return;
  event.preventDefault();
  const [x, y] = directions[event.key];
  rotate(angle + x, tilt + y);
});
resetButton.addEventListener('click', () => {
  phase = 0.38;
  rotate(startAngle, startTilt);
});
playButton.addEventListener('click', () => {
  playing = !playing;
  syncPlayback();
});
motion.addEventListener('change', () => {
  playing = !motion.matches;
  syncPlayback();
});
document.addEventListener('visibilitychange', syncPlayback);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncPlayback();
}).observe(canvas);
new ResizeObserver(([entry]) => {
  const width = Math.min(entry.contentRect.width, window.innerWidth);
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(canvas.width / 1.27);
  draw();
}).observe(canvas.parentElement);
