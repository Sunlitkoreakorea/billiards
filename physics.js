// 당구 물리. 사건 단위 계산: 미끄러짐과 구름 구간은 포물선이라 식으로 풀고, 충돌 시각은 다항식의 근으로 구한다.
// 좌표: x = 긴 쪽, y = 짧은 쪽, z = 위. 단위는 m, s, rad.
export const G = 9.81;

export const TABLES = {
  four:  { L: 2.54, W: 1.27, R: 0.03275, m: 0.23, railH: 0.0405, muS: 0.19, muR: 0.0085, spin: 9, eC: 0.86, muC: 0.2, eB: 0.95 },
  pool:  { L: 2.54, W: 1.27, R: 0.028575, m: 0.17, railH: 0.0365, muS: 0.2, muR: 0.01, spin: 10, eC: 0.85, muC: 0.2, eB: 0.95 },
  three: { L: 2.84, W: 1.42, R: 0.03075, m: 0.21, railH: 0.037, muS: 0.17, muR: 0.0065, spin: 7, eC: 0.88, muC: 0.2, eB: 0.95 },
};
for (const T of Object.values(TABLES)) {
  T.sinC = (T.railH - T.R) / T.R; T.cosC = Math.sqrt(1 - T.sinC ** 2);
  T.bx = T.L / 2 - T.R * T.cosC; T.by = T.W / 2 - T.R * T.cosC;
}

// 포켓 테이블: 쿠션 여섯 토막, 포켓 입구를 이루는 비스듬한 면, 모서리 점, 구멍
{ const T = TABLES.pool, X = T.L / 2, Y = T.W / 2, g = 0.118 / Math.SQRT2, m = 0.065, D = Math.PI / 180, c = 0.0217, seg = [], pts = [];
  T.jaw = { g, m, corner: 38 * D, side: 76 * D }; // 구석 입구 11.8cm, 가운데 입구 13cm
  T.pockets = [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]].map(([i, j]) => (i ? { x: i * (X + c), y: j * (Y + c), r: 0.055, ax: i * (X - g / 2), ay: j * (Y - g / 2) } : { x: 0, y: j * (Y + 0.06), r: 0.055, ax: 0, ay: j * Y }));
  const add = (x0, y0, x1, y1, nx, ny) => { const d = Math.hypot(x1 - x0, y1 - y0); seg.push({ x: x0, y: y0, tx: (x1 - x0) / d, ty: (y1 - y0) / d, len: d, nx, ny }); };
  const nose = (x0, y0, x1, y1, ox, oy, a0, a1) => { add(x0, y0, x1, y1, -ox, -oy); const d = Math.hypot(x1 - x0, y1 - y0), tx = (x1 - x0) / d, ty = (y1 - y0) / d; // o = 바깥쪽
    for (const [x, y, k, a] of [[x0, y0, -1, a0], [x1, y1, 1, a1]]) { const c = Math.cos(a), s = Math.sin(a), fx = k * tx * c + ox * s, fy = k * ty * c + oy * s; add(x, y, x + fx * 0.09, y + fy * 0.09, k * tx * s - ox * c, k * ty * s - oy * c); pts.push({ x, y }); } };
  const { corner: A, side: B } = T.jaw; for (const j of [-1, 1]) { nose(-X + g, j * Y, -m, j * Y, 0, j, A, B); nose(m, j * Y, X - g, j * Y, 0, j, B, A); } for (const i of [-1, 1]) nose(i * X, -Y + g, i * X, Y - g, i, 0, A, A);
  T.seg = seg; T.pts = pts; }

export const makeBall = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, s: 0, ax: 0, ay: 0, ux: 0, uy: 0, te: Infinity });
export const cloneBall = (b) => ({ ...b });
const STOP = 0, ROLL = 1, SLIDE = 2;

// 속도와 회전에서 상태(정지, 구름, 미끄러짐)와 가속도를 정한다
export function classify(b, T) {
  const ux = b.vx - T.R * b.wy, uy = b.vy + T.R * b.wx, u = Math.hypot(ux, uy), v = Math.hypot(b.vx, b.vy);
  if (u > 1e-5) {
    b.s = SLIDE; b.ux = ux / u; b.uy = uy / u;
    b.ax = -T.muS * G * b.ux; b.ay = -T.muS * G * b.uy; b.te = 2 * u / (7 * T.muS * G);
  } else if (v > 1e-5) {
    b.s = ROLL; b.ax = -T.muR * G * b.vx / v; b.ay = -T.muR * G * b.vy / v; b.te = v / (T.muR * G);
    b.wx = -b.vy / T.R; b.wy = b.vx / T.R;
  } else { b.s = STOP; b.vx = b.vy = b.wx = b.wy = b.ax = b.ay = 0; b.te = Infinity; }
}

export function advance(b, t, T) {
  if (b.s) {
    b.x += b.vx * t + 0.5 * b.ax * t * t; b.y += b.vy * t + 0.5 * b.ay * t * t;
    b.vx += b.ax * t; b.vy += b.ay * t;
    if (b.s === SLIDE) { const k = 2.5 * T.muS * G / T.R * t; b.wx -= k * b.uy; b.wy += k * b.ux; }
    else { b.wx = -b.vy / T.R; b.wy = b.vx / T.R; }
    b.te -= t;
  }
  if (b.wz) { const d = T.spin * t; b.wz = Math.abs(b.wz) <= d ? 0 : b.wz - Math.sign(b.wz) * d; }
}

const roots = [0, 0, 0];
function cubicRoots(a, b, c, d) { // 실근만, 개수를 돌려준다
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) { if (Math.abs(c) < 1e-14) return 0; roots[0] = -d / c; return 1; }
    const D = c * c - 4 * b * d; if (D < 0) return 0;
    const q = -0.5 * (c + (c >= 0 ? 1 : -1) * Math.sqrt(D)); roots[0] = q / b; if (q === 0) return 1; roots[1] = d / q; return 2;
  }
  const A = b / a, B = c / a, C = d / a, Q = (A * A - 3 * B) / 9, R = (2 * A * A * A - 9 * A * B + 27 * C) / 54;
  if (R * R < Q * Q * Q) {
    const th = Math.acos(Math.max(-1, Math.min(1, R / Math.sqrt(Q * Q * Q)))), s = -2 * Math.sqrt(Q);
    for (let i = 0; i < 3; i++) roots[i] = s * Math.cos((th + (i - 1) * 2 * Math.PI) / 3) - A / 3;
    return 3;
  }
  const S = -Math.sign(R) * Math.cbrt(Math.abs(R) + Math.sqrt(R * R - Q * Q * Q)); roots[0] = S + (S ? Q / S : 0) - A / 3; return 1;
}

// 두 공의 중심 거리가 2R로 줄어드는 가장 이른 시각
const ballTime = (p, q, T, tmax) => meet(p, q, 2 * T.R, tmax);
function meet(p, q, D, tmax) {
  const dx = q.x - p.x, dy = q.y - p.y, vx = q.vx - p.vx, vy = q.vy - p.vy, ax = (q.ax - p.ax) / 2, ay = (q.ay - p.ay) / 2;
  const d2 = dx * dx + dy * dy;
  const reach = Math.hypot(vx, vy) * tmax + Math.hypot(ax, ay) * tmax * tmax;
  if (reach < Math.sqrt(d2) - D) return Infinity;
  let c0 = d2 - D * D; const c1 = 2 * (dx * vx + dy * vy), c2 = vx * vx + vy * vy + 2 * (dx * ax + dy * ay), c3 = 2 * (vx * ax + vy * ay), c4 = ax * ax + ay * ay;
  if (c0 < 1e-10) { if (c1 < -1e-9) return 0; c0 = Math.max(c0, 0); }
  const f = (t) => c0 + t * (c1 + t * (c2 + t * (c3 + t * c4)));
  const n = cubicRoots(4 * c4, 3 * c3, 2 * c2, c1), pts = [];
  for (let i = 0; i < n; i++) if (roots[i] > 1e-12 && roots[i] < tmax) pts.push(roots[i]);
  pts.sort((a, b) => a - b); pts.push(tmax);
  let lo = 0;
  for (const hi of pts) {
    if (f(hi) < 0) { let a = lo, b = hi; for (let i = 0; i < 46; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return a; }
    lo = hi;
  }
  return Infinity;
}

function wallTime(r, v, a, B) { // |r| = B 에 바깥쪽으로 닿는 시각
  let best = Infinity;
  for (const s of [1, -1]) {
    const c = s * r - B, b = s * v, h = s * a / 2;
    if (c > -1e-10) { if (b > 1e-9) return 0; if (h <= 0) continue; const t = -b / h; if (t < best) best = Math.max(t, 1e-7); continue; }
    if (Math.abs(h) < 1e-12) { if (b > 0) best = Math.min(best, -c / b); continue; }
    const D = b * b - 4 * h * c; if (D < 0) continue; const q = Math.sqrt(D);
    for (const t of [(-b + q) / (2 * h), (-b - q) / (2 * h)]) if (t > 0 && b + 2 * h * t > 0 && t < best) best = t;
  }
  return best;
}

const STILL = { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 };
function segTime(b, s, r, tmax) { // 쿠션 토막에 안쪽에서 닿는 시각
  const dx = b.x - s.x, dy = b.y - s.y, d = dx * s.nx + dy * s.ny - r, v = b.vx * s.nx + b.vy * s.ny, h = (b.ax * s.nx + b.ay * s.ny) / 2; if (d < -1e-6) return Infinity;
  if (d > -v * tmax + Math.abs(h) * tmax * tmax) return Infinity;
  let t; if (d < 1e-9) t = v < -1e-9 ? 0 : h < 0 ? Math.max(-v / h, 1e-7) : Infinity;
  else if (Math.abs(h) < 1e-12) t = v < 0 ? -d / v : Infinity; else { const D = v * v - 4 * h * d; if (D < 0) return Infinity; const q = Math.sqrt(D); t = Infinity; for (const k of [(-v - q) / (2 * h), (-v + q) / (2 * h)]) if (k > 0 && k < t && v + 2 * h * k < 0) t = k; }
  if (t >= tmax) return Infinity; const u = (dx + b.vx * t + b.ax * t * t / 2) * s.tx + (dy + b.vy * t + b.ay * t * t / 2) * s.ty; return u >= 0 && u <= s.len ? t : Infinity;
}

// 공과 공: 반발과 마찰(회전에 따른 밀림, 회전 옮겨 가기)까지
export function hitBalls(p, q, T) {
  const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), nx = dx / d, ny = dy / d, R = T.R;
  const vn = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
  const J = Math.max(vn * (1 + T.eB) / 2, vn / 2 + 0.001);
  // 닿은 점의 상대 속도 = dv + R (wp + wq) x n
  const sx = p.wx + q.wx, sy = p.wy + q.wy, sz = p.wz + q.wz, tx0 = p.vx - q.vx, ty0 = p.vy - q.vy;
  const rt = tx0 * -ny + ty0 * nx + R * sz, rz = R * (sx * ny - sy * nx), slip = Math.hypot(rt, rz);
  let jt = 0, jz = 0;
  if (slip > 1e-9) { const mu = 0.01 + 0.108 * Math.exp(-1.088 * slip), k = Math.min(mu * J, slip / 7) / slip; jt = -rt * k; jz = -rz * k; }
  const jx = -J * nx - jt * ny, jy = -J * ny + jt * nx;
  p.vx += jx; p.vy += jy; q.vx -= jx; q.vy -= jy;
  // 회전 변화 = 5/(2R) n x Jt, 두 공이 같은 방향으로 받는다
  const k = 2.5 / R, wx = k * ny * jz, wy = -k * nx * jz, wz = k * jt;
  p.wx += wx; p.wy += wy; p.wz += wz; q.wx += wx; q.wy += wy; q.wz += wz;
  const gap = (2 * R + 1e-9 - d) / 2; if (gap > 0) { p.x -= nx * gap; p.y -= ny * gap; q.x += nx * gap; q.y += ny * gap; }
  return vn;
}

// 쿠션: 공 중심보다 높은 모서리에 닿고, 닿은 점이 마찰로 물린다
export function hitRail(b, nx, ny, T) {
  const R = T.R, C = T.cosC, S = T.sinC, px = C * nx, py = C * ny, pz = S;
  const vn = b.vx * nx + b.vy * ny, c = vn * C, e = Math.max(0.5, T.eC - 0.035 * vn), J = (1 + e) * c;
  let sx = b.vx + R * (b.wy * pz - b.wz * py), sy = b.vy + R * (b.wz * px - b.wx * pz), sz = R * (b.wx * py - b.wy * px);
  sx -= c * px; sy -= c * py; sz -= c * pz;
  const s = Math.hypot(sx, sy, sz); let jx = 0, jy = 0, jz = 0;
  if (s > 1e-9) { const k = -Math.min(T.muC * J, s * 2 / 7) / s; jx = sx * k; jy = sy * k; jz = sz * k; }
  b.vx += jx - J * px; b.vy += jy - J * py;
  const k = 2.5 / R; b.wx += k * (py * jz - pz * jy); b.wy += k * (pz * jx - px * jz); b.wz += k * (px * jy - py * jx);
  const out = b.vx * nx + b.vy * ny; if (out > -0.006) { b.vx -= (out + 0.006) * nx; b.vy -= (out + 0.006) * ny; }
  if (!T.pockets) { if (nx) b.x = nx * T.bx; else b.y = ny * T.by; }
  return vn;
}

// 큐로 치기. a, b = 당점(반지름의 비, 오른쪽과 위가 +), elev = 큐를 세운 각
export const CUE_M = 0.52;
export function strike(ball, shot, T, cue = {}) {
  const { phi, V, a = 0, b = 0, elev = 0 } = shot, R = T.R, lim = cue.limit ?? 0.52, off = Math.hypot(a, b), miss = off > lim;
  // 옆을 치면 수구가 반대쪽으로 조금 밀린다(스쿼트)
  const q2 = Math.max(0, 1 - a * a), sq = Math.atan(2.5 * a * Math.sqrt(q2) / (1 + (cue.end ?? 26) + 2.5 * q2));
  const J = 1.78 * V / (1 + T.m / CUE_M + 2.5 * (a * a + b * b)) * (miss ? 0.35 : 1), ce = Math.cos(elev), se = Math.sin(elev);
  const dir = phi + sq * (miss ? 5 : 1), cx = Math.cos(phi), cy = Math.sin(phi);
  // w = 5/(2R^2) rho x J, rho 가운데 큐에 수직인 부분은 a*right + b*up
  const k = 2.5 / R * J * (miss ? 0.4 : 1), rx = cy, ry = -cx; // right
  const upx = cx * se, upy = cy * se, upz = ce;               // up (큐에 수직)
  // up x q = -right, right x q = up  (q = 큐 방향)
  ball.wx = k * (a * upx - b * rx); ball.wy = k * (a * upy - b * ry); ball.wz = k * a * upz;
  ball.vx = J * ce * Math.cos(dir); ball.vy = J * ce * Math.sin(dir);
  classify(ball, T);
  return miss;
}

// 쿠션과 다른 공을 넘어서 치려면 큐를 얼마나 세워야 하는지
export function minElev(balls, i, phi, b, T) {
  const p = balls[i], cx = -Math.cos(phi), cy = -Math.sin(phi), h0 = T.R * (1 + b);
  const tx = cx ? ((cx > 0 ? T.L / 2 : -T.L / 2) - p.x) / cx : 9, ty = cy ? ((cy > 0 ? T.W / 2 : -T.W / 2) - p.y) / cy : 9;
  const s = Math.max(Math.min(tx, ty), T.R * 0.8);
  let e = Math.max(0.035, Math.atan2(T.railH + 0.014 - h0, s));
  balls.forEach((o, j) => { if (j === i || o.p) return; const dx = o.x - p.x, dy = o.y - p.y, al = dx * cx + dy * cy, pe = Math.abs(dx * cy - dy * cx);
    if (al > 0 && al < 1.3 && pe < T.R + 0.01) e = Math.max(e, Math.atan2(2 * T.R + 0.012 - h0, Math.max(al - T.R * 0.4, 0.02))); });
  return Math.min(e, 1.25);
}

// 멈출 때까지 계산. record 면 사건마다 모든 공의 상태를 남겨 재생에 쓴다
export function simulate(balls, T, { record = false, maxEvents = 900, stop = null, maxTime = 60 } = {}) {
  const N = balls.length, events = [], frames = []; let t = 0;
  for (const b of balls) if (!b.p) classify(b, T);
  const PK = T.pockets, rc = T.R * T.cosC;
  if (record) frames.push({ t, balls: balls.map(cloneBall) });
  for (let n = 0; n < maxEvents && t < maxTime; n++) {
    let dt = Infinity, kind = 0, A = -1, B = -1, hx = 0, hy = 0;
    for (let i = 0; i < N; i++) if (balls[i].te < dt) { dt = balls[i].te; A = i; }
    if (dt === Infinity) break;
    for (let i = 0; i < N; i++) { const b = balls[i]; if (!b.s) continue;
      if (PK) { const t = Math.min(dt, 1e3), far = Math.hypot(b.vx, b.vy) * t + 0.5 * Math.hypot(b.ax, b.ay) * t * t; if (Math.abs(b.x) + far < T.bx && Math.abs(b.y) + far < T.by) continue;
        for (const s of T.seg) { const k = segTime(b, s, rc, dt); if (k < dt) { dt = k; kind = 1; A = i; hx = -s.nx; hy = -s.ny; } }
        for (let j = 0; j < T.pts.length; j++) { STILL.x = T.pts[j].x; STILL.y = T.pts[j].y; const k = meet(b, STILL, rc, dt); if (k < dt) { dt = k; kind = 4; A = i; B = j; } }
        for (let j = 0; j < 6; j++) { STILL.x = PK[j].x; STILL.y = PK[j].y; const k = Math.hypot(b.x - PK[j].x, b.y - PK[j].y) < PK[j].r ? 0 : meet(b, STILL, PK[j].r, dt); if (k < dt || k === 0) { dt = k; kind = 5; A = i; B = j; } }
        continue; }
      const tx = wallTime(b.x, b.vx, b.ax, T.bx), ty = wallTime(b.y, b.vy, b.ay, T.by);
      if (tx < dt) { dt = tx; kind = 1; A = i; } if (ty < dt) { dt = ty; kind = 2; A = i; } }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { if ((!balls[i].s && !balls[j].s) || balls[i].p || balls[j].p) continue;
      const tb = ballTime(balls[i], balls[j], T, dt); if (tb < dt) { dt = tb; kind = 3; A = i; B = j; } }
    for (const b of balls) advance(b, dt, T); t += dt;
    const p = balls[A]; let ev = null;
    if (kind === 0) {
      if (p.s === SLIDE) { p.wx = -p.vy / T.R; p.wy = p.vx / T.R; } else { p.vx = p.vy = p.wx = p.wy = 0; }
      classify(p, T);
    } else if (kind === 3) {
      const sp = Math.hypot(p.vx, p.vy) || Math.hypot(balls[B].vx, balls[B].vy);
      const v = hitBalls(p, balls[B], T); classify(p, T); classify(balls[B], T); ev = { t, type: 'ball', a: A, b: B, v, cut: v / (sp || 1), x: p.x, y: p.y };
    } else if (kind === 5) { // 포켓에 빠짐
      ev = { t, type: 'pocket', a: A, k: B, v: Math.hypot(p.vx, p.vy), x: p.x, y: p.y }; Object.assign(p, makeBall(PK[B].x, PK[B].y), { p: 1 });
    } else {
      if (kind === 4) { hx = T.pts[B].x - p.x; hy = T.pts[B].y - p.y; const d = Math.hypot(hx, hy); hx /= d; hy /= d; }
      const nx = PK ? hx : kind === 1 ? Math.sign(p.x) : 0, ny = PK ? hy : kind === 2 ? Math.sign(p.y) : 0, v = hitRail(p, nx, ny, T); classify(p, T);
      ev = { t, type: 'rail', a: A, nx, ny, v, x: p.x, y: p.y };
    }
    if (record) frames.push({ t, balls: balls.map(cloneBall), ch: kind === 3 ? [A, B] : [A] });
    if (ev) { events.push(ev); if (stop && stop(events)) break; }
  }
  let end = t; for (const b of balls) if (!b.s) end = Math.max(end, t + Math.min(Math.abs(b.wz) / T.spin, 4));
  return { events, frames, duration: end, balls };
}
