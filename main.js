const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  canvas.width = Math.floor(w * DPR);
  canvas.height = Math.floor(h * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize, { passive: true });
resize();

function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function hexToHSL(hex) {
  const s = hex.replace('#','');
  const bigint = parseInt(s, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  const r1 = r/255, g1 = g/255, b1 = b/255;
  const max = Math.max(r1,g1,b1), min = Math.min(r1,g1,b1);
  let h, sH, l = (max + min) / 2;
  const d = max - min;
  if (d === 0) { h = 0; sH = 0; }
  else {
    sH = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r1: h = (g1 - b1) / d + (g1 < b1 ? 6 : 0); break;
      case g1: h = (b1 - r1) / d + 2; break;
      default: h = (r1 - g1) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h*360), s: Math.round(sH*100), l: Math.round(l*100) };
}
const hslStr = (h,s,l) => `hsl(${h}, ${s}%, ${l}%)`;

const themeInput = document.getElementById('themeColor');
let base = hexToHSL(themeInput.value);
function shadeFromBase(lMin=28, lMax=74) {
  const L = random(lMin, lMax);
  const S = clamp(base.s + random(-5, 8), 35, 100);
  return hslStr(base.h, S, L);
}

const shapesBox = document.getElementById('shapes');
const getEnabledShapes = () =>
  Array.from(shapesBox.querySelectorAll('input:checked')).map(i => i.value);

class Particle {
  constructor(x, y, velX, velY, color, size, shape) {
    this.x = x; this.y = y;
    this.velX = velX; this.velY = velY;
    this.color = color; this.size = size;
    this.shape = shape;
  }
  draw() {
    ctx.beginPath();
    ctx.fillStyle = this.color;
    switch (this.shape) {
      case 'circle':
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      default: {
        const n = this.shape === 'triangle' ? 3 : (this.shape === 'hexagon' ? 6 : 4);
        const start = -Math.PI / 2;
        ctx.moveTo(this.x + this.size * Math.cos(start), this.y + this.size * Math.sin(start));
        for (let k = 1; k < n; k++) {
          const a = start + (k * 2 * Math.PI) / n;
          ctx.lineTo(this.x + this.size * Math.cos(a), this.y + this.size * Math.sin(a));
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  update(width, height) {
    if (this.x + this.size >= width) this.velX = -Math.abs(this.velX);
    if (this.x - this.size <= 0) this.velX = Math.abs(this.velX);
    if (this.y + this.size >= height) this.velY = -Math.abs(this.velY);
    if (this.y - this.size <= 0) this.velY = Math.abs(this.velY);
    this.x += this.velX;
    this.y += this.velY;
  }
  collisionDetect(others) {
    for (let j = 0; j < others.length; j++) {
      const B = others[j];
      if (B === this) continue;
      const dx = this.x - B.x;
      const dy = this.y - B.y;
      const dist = Math.hypot(dx, dy);
      if (dist < this.size + B.size) {
        this.color = B.color = shadeFromBase();
      }
    }
  }
}

let particles = [];
function nonZeroSpeed(max) {
  let v = 0; let safety=0;
  while (v === 0 && safety < 10) { v = random(-max, max); safety++; }
  return v || 1;
}
function makeParticle(maxSpeed) {
  const size = random(10, 20);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const x = random(0 + size, w - size);
  const y = random(0 + size, h - size);
  const velX = nonZeroSpeed(maxSpeed);
  const velY = nonZeroSpeed(maxSpeed);
  const color = shadeFromBase();
  const enabled = getEnabledShapes();
  const shape = enabled.length ? enabled[random(0, enabled.length - 1)] : 'circle';
  return new Particle(x, y, velX, velY, color, size, shape);
}
function populate(n, maxSpeed) {
  for (let i = 0; i < n; i++) particles.push(makeParticle(maxSpeed));
}

const resetBtn = document.getElementById('reset');
const recolorBtn = document.getElementById('recolor');

function loop() {
  const { width, height } = canvas;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.draw();
    p.update(width, height);
    p.collisionDetect(particles);
  }
  requestAnimationFrame(loop);
}

themeInput.addEventListener('input', (e) => { base = hexToHSL(e.target.value); });
shapesBox.addEventListener('change', () => {
  if (!getEnabledShapes().length) {
    const first = shapesBox.querySelector('input');
    if (first) first.checked = true;
  }
});
resetBtn.addEventListener('click', () => {
  particles = [];
  populate(40, 7);
});
recolorBtn.addEventListener('click', () => {
  for (const p of particles) p.color = shadeFromBase();
});

populate(40, 7);
loop();
