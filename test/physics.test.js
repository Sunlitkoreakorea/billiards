import test from 'node:test'; import assert from 'node:assert';
import { TABLES, G, makeBall, classify, advance, simulate, strike, hitBalls, cloneBall } from '../physics.js';
const T = TABLES.three, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);
const E = (b, T) => 0.5 * (b.vx ** 2 + b.vy ** 2) + 0.2 * T.R ** 2 * (b.wx ** 2 + b.wy ** 2 + b.wz ** 2);
test('회전 없이 밀린 공은 5/7 속도에서 구르기 시작', () => { const b = makeBall(0, 0); b.vx = 2; classify(b, T); near(b.te, 2 * 2 / (7 * T.muS * G), 1e-9, 'slide time'); advance(b, b.te, T); near(b.vx, 10 / 7, 1e-9, 'v'); near(b.vx - T.R * b.wy, 0, 1e-9, 'slip'); });
test('구르는 거리 v^2/(2 mu g)', () => { const b = makeBall(-1, 0); b.vx = 0.4; b.wy = 0.4 / T.R; simulate([b], T); near(b.x + 1, 0.16 / (2 * T.muR * G), 1e-6, 'dist'); });
test('스톱샷 분리각은 85~90도에 가깝고, 구르는 반두께는 약 34도', () => {
  const D = 2 * T.R; for (const [roll, want, tol] of [[0, 86, 4], [1, 34, 4]]) {
    const p = makeBall(0, 0), q = makeBall(Math.cos(Math.PI / 6) * D, D / 2); p.vx = 2; if (roll) p.wy = 2 / T.R;
    hitBalls(p, q, T); const qa = Math.atan2(q.vy, q.vx); classify(p, T); if (p.s === 2) advance(p, p.te, T);
    const pa = Math.atan2(p.vy, p.vx); near(roll ? -pa * 180 / Math.PI : (qa - pa) * 180 / Math.PI, want, tol, 'angle'); } });
test('에너지는 늘지 않고 공은 겹치거나 나가지 않는다 (무작위 3000번)', () => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let worst = 0, evs = 0;
  for (let k = 0; k < 3000; k++) { const T = TABLES[k % 2 ? 'three' : 'four'], bs = []; while (bs.length < (k % 2 ? 3 : 4)) { const b = makeBall((r() * 2 - 1) * T.bx, (r() * 2 - 1) * T.by); if (bs.every((o) => Math.hypot(o.x - b.x, o.y - b.y) > 2 * T.R + 1e-6)) bs.push(b); }
    strike(bs[0], { phi: r() * 6.283, V: 0.5 + r() * 5.5, a: r() * 0.7 - 0.35, b: r() * 0.7 - 0.35, elev: r() * r() * 1.2 }, T);
    const out = simulate(bs, T, { record: true }); evs = Math.max(evs, out.events.length); assert.ok(out.balls.every((b) => !b.s), 'all stop ' + out.events.length);
    let e0 = Infinity; for (const f of out.frames) { let e = 0; f.balls.forEach((b, i) => { e += E(b, T); assert.ok(Math.abs(b.x) <= T.bx + 1e-6 && Math.abs(b.y) <= T.by + 1e-6, 'inside');
      for (let j = 0; j < i; j++) worst = Math.max(worst, 2 * T.R - Math.hypot(b.x - f.balls[j].x, b.y - f.balls[j].y)); }); assert.ok(e <= e0 + 1e-4, `energy ${e0} -> ${e}`); e0 = e; } }
  assert.ok(worst < 1e-6, 'overlap ' + worst); console.log('max events', evs, 'max overlap', worst); });
test('끌면 돌아오고 밀면 따라간다', () => { const go = (b) => { const bs = [makeBall(-0.5, 0), makeBall(0, 0)]; strike(bs[0], { phi: 0, V: 2.2, b, elev: 0.035 }, T); let x; const o = simulate(bs, T, { record: true }); const i = o.frames.findIndex((f) => f.balls[1].s); x = o.frames.slice(i).map((f) => f.balls[0].x); return [Math.min(...x), Math.max(...x)]; };
  const d = go(-0.45), f = go(0.4); console.log('draw', d, 'follow', f); assert.ok(d[0] < -0.35); assert.ok(f[1] > 0.3); });
