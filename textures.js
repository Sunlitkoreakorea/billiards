import * as THREE from './vendor/three.module.min.js';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const tex = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

export function cloth(hex) {
  const [c, g] = cv(256, 256); g.fillStyle = hex; g.fillRect(0, 0, 256, 256); const d = g.getImageData(0, 0, 256, 256), p = d.data;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, w = ((x + y) % 4 < 2 ? 5 : -5) + (rnd() - 0.5) * 26; for (let k = 0; k < 3; k++) p[i + k] += w * (0.4 + p[i + k] / 200); }
  g.putImageData(d, 0, 0); return tex(c);
}
export function wood(base, dark, w = 1024, h = 256, dens = 150) {
  const [c, g] = cv(w, h); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < dens; i++) { const y = rnd() * h, a = 2 + rnd() * 7, f = 0.003 + rnd() * 0.006, ph = rnd() * 6; g.strokeStyle = dark; g.globalAlpha = 0.05 + rnd() * 0.2; g.lineWidth = 0.5 + rnd() * 2.4; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + ph) * a); g.stroke(); }
  g.globalAlpha = 0.25; g.strokeStyle = dark; g.lineWidth = 1; for (let i = 0; i < dens * 4; i++) { const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 26, y); g.stroke(); }
  g.globalAlpha = 1; return c;
}
// 공: 회전이 눈에 보이도록 점을 찍는다
export function ballTex(base, dot) {
  const W = 1024, H = 512, [c, g] = cv(W, H), d = g.createImageData(W, H), a = new THREE.Color(base), b = new THREE.Color(dot), q = 0.62, dirs = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) dirs.push(new THREE.Vector3(x, y, z).normalize());
  a.convertLinearToSRGB(); b.convertLinearToSRGB();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const th = (j + 0.5) / H * Math.PI, ph = (i + 0.5) / W * 2 * Math.PI, x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th);
    let m = -1; for (const v of dirs) m = Math.max(m, v.x * x + v.y * y + v.z * z); const ang = Math.acos(Math.min(1, m)), k = Math.max(0, Math.min(1, (0.2 - ang) / 0.012 * q + 0.5)), o = (j * W + i) * 4;
    d.data[o] = 255 * (a.r + (b.r - a.r) * k); d.data[o + 1] = 255 * (a.g + (b.g - a.g) * k); d.data[o + 2] = 255 * (a.b + (b.b - a.b) * k); d.data[o + 3] = 255; }
  g.putImageData(d, 0, 0); return tex(c);
}
// 포켓볼 공: 1~7 색공, 8 검은 공, 9~15 띠공. 번호는 양쪽에 하나씩
export const POOL = ['', '#e9b10e', '#123f9c', '#c4161c', '#4b2383', '#e8661a', '#0d6b3c', '#7a1420', '#101012'];
export function numTex(n) {
  const W = 1024, H = 512, [c, g] = cv(W, H), col = POOL[n > 8 ? n - 8 : n], ivory = '#f6f1e3', px = W / (2 * Math.PI); g.fillStyle = n > 8 ? ivory : col; g.fillRect(0, 0, W, H);
  if (n > 8) { g.fillStyle = col; g.fillRect(0, H / 2 - 0.56 * px, W, 1.12 * px); }
  for (const x of [W / 4, W * 3 / 4]) { g.fillStyle = ivory; g.beginPath(); g.arc(x, H / 2, 0.37 * px, 0, 7); g.fill(); g.fillStyle = '#15120f'; g.font = `700 ${n > 9 ? 62 : 74}px Pretendard Variable, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, H / 2 + 4); if (n === 6 || n === 9) g.fillRect(x - 17, H / 2 + 34, 34, 5); }
  return tex(c);
}
export function blob() { const [c, g] = cv(128, 128), r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(0.35, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c); }
export function wall() { // 아래는 나무 판, 위는 벽등이 번진 벽
  const [c, g] = cv(1024, 512); g.fillStyle = '#3a2c24'; g.fillRect(0, 0, 1024, 512);
  for (const x of [170, 512, 854]) { const r = g.createRadialGradient(x, 150, 6, x, 170, 210); r.addColorStop(0, 'rgba(255,205,135,.95)'); r.addColorStop(0.12, 'rgba(240,165,90,.55)'); r.addColorStop(1, 'rgba(200,110,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 1024, 512); }
  g.drawImage(wood('#6b3f28', '#2a130a', 1024, 200), 0, 330, 1024, 182); g.fillStyle = 'rgba(0,0,0,.45)'; for (let x = 0; x < 1024; x += 128) g.fillRect(x, 330, 3, 182); g.fillStyle = '#5a3823'; g.fillRect(0, 322, 1024, 9); return tex(c);
}
export function butt(s) { // 큐 손잡이 무늬. v 방향이 길이
  const W = 512, H = 1024, [c, g] = cv(W, H); g.save(); g.translate(W, 0); g.rotate(Math.PI / 2); g.drawImage(wood(s.wood, s.grain, 1024, 512, 120), 0, 0, H, W); g.restore();
  const n = s.points, top = 0; const spike = (x, w, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, top + 560); g.lineTo(x, top + 560 - h); g.lineTo(x + w / 2, top + 560); g.fill(); };
  if (n) for (let i = 0; i < n; i++) { const x = (i + 0.5) * W / n, w = W / n; s.veneer.forEach((col, k) => spike(x, w * (1 - k * 0.14), 470 - k * 34, col)); }
  g.fillStyle = s.wrap; g.fillRect(0, 560, W, 250); g.globalAlpha = 0.28; for (let y = 560; y < 810; y += 3) { g.fillStyle = y % 2 ? '#fff' : '#000'; g.fillRect(0, y, W, 1); } g.globalAlpha = 1;
  for (const y of [10, 552, 808, 985]) { g.fillStyle = s.ring; g.fillRect(0, y, W, 9); g.fillStyle = '#0008'; g.fillRect(0, y + 9, W, 2); }
  if (s.inlay) { g.fillStyle = s.inlay; for (let i = 0; i < 8; i++) { const x = (i + 0.5) * W / 8; g.beginPath(); g.moveTo(x, 845); g.lineTo(x + 20, 900); g.lineTo(x, 955); g.lineTo(x - 20, 900); g.fill(); } }
  return tex(c);
}
