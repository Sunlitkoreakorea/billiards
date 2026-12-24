import test from 'node:test'; import assert from 'node:assert';
import { TABLES, G, makeBall, classify, advance, simulate, strike, hitBalls, cloneBall } from '../physics.js?v=8';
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

import { judge8, rack, tidy, left } from '../rules.js?v=8';
const PT = TABLES.pool, empty = () => Array.from({ length: 16 }, () => ({ ...makeBall(9, 9), p: 1 })), lay = (o) => { const b = empty(); for (const k in o) b[k] = makeBall(...o[k]); return b; };
const poolShot = (bs, s) => { const b = bs.map(cloneBall); strike(b[0], { elev: 0.05, ...s }, PT); return simulate(b, PT, { record: true, maxEvents: 3000 }); };
test('포켓: 무작위 샷에서 에너지, 겹침, 갇힘이 없다', () => { let s = 5, pots = 0, evs = 0, ms = 0; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 500; k++) { const bs = empty(), n = 2 + (k % 15); for (let i = 0; i < n; i++) for (;;) { const b = makeBall((r() * 2 - 1) * PT.bx, (r() * 2 - 1) * PT.by); if (bs.every((o) => o.p || Math.hypot(o.x - b.x, o.y - b.y) > 2 * PT.R + 1e-6)) { bs[i] = b; break; } }
    const t0 = performance.now(), o = poolShot(bs, { phi: r() * 6.283, V: 0.5 + r() * 5.3, a: r() * 0.6 - 0.3, b: r() * 0.6 - 0.3 }); ms += performance.now() - t0; evs = Math.max(evs, o.events.length); pots += o.events.filter((e) => e.type === 'pocket').length;
    assert.ok(o.balls.every((b) => b.p || !b.s), 'stop'); let e0 = Infinity; for (const f of o.frames) { let e = 0; f.balls.forEach((b, i) => { if (b.p) return; e += E(b, PT); assert.ok(Math.abs(b.x) < PT.L / 2 + 0.06 && Math.abs(b.y) < PT.W / 2 + 0.06, `inside ${k} ${b.x} ${b.y}`);
      for (const q of PT.seg.filter((q) => q.nx * q.ny === 0)) { const u = (b.x - q.x) * q.tx + (b.y - q.y) * q.ty; if (u > 0 && u < q.len) assert.ok((b.x - q.x) * q.nx + (b.y - q.y) * q.ny > PT.R * PT.cosC - 1e-5, 'cushion'); }
      for (let j = 0; j < i; j++) if (!f.balls[j].p) assert.ok(Math.hypot(b.x - f.balls[j].x, b.y - f.balls[j].y) > 2 * PT.R - 1e-5, 'overlap'); }); assert.ok(e <= e0 + 1e-4, 'energy'); e0 = e; } }
  console.log('pots', pots, 'max events', evs, 'ms/shot', (ms / 500).toFixed(2)); assert.ok(pots > 100); });
test('포켓: 곧은 공은 여섯 포켓에 들어가고, 입구 턱을 맞으면 튄다', () => { for (const q of PT.pockets) { const d = Math.hypot(q.ax, q.ay) || 1, ux = q.ax ? Math.sign(q.ax) * Math.SQRT1_2 : 0, uy = q.ax ? Math.sign(q.ay) * Math.SQRT1_2 : Math.sign(q.ay), at = (k) => [q.ax - ux * k, q.ay - uy * k]; const o = poolShot(lay({ 0: at(0.55), 1: at(0.3) }), { phi: Math.atan2(uy, ux), V: 2, b: -0.1 }); assert.ok(o.balls[1].p, `pocket ${q.x} ${q.y} ${d}`); }
  const o = poolShot(lay({ 0: [0.3, 0.3] }), { phi: Math.atan2(PT.W / 2 - 0.3, -0.3 - 0.075), V: 2 }); assert.ok(!o.events.length || o.events[0].type === 'rail'); });
test('브레이크: 공이 퍼지고 멈춘다', () => { let spread = 0, pots = 0, evs = 0; const t0 = performance.now(); for (let i = 0; i < 40; i++) { const b = rack(); assert.equal(b.length, 16); const o = poolShot(b, { phi: 0.004 * (i % 5 - 2), V: 6.8 }); const j = judge8(o.events, { me: 0, grp: null, brk: true }, b); evs = Math.max(evs, o.events.length); pots += j.pots.length; if (!/덜/.test(j.why)) spread++; assert.ok(o.balls.every((b) => b.p || !b.s)); const c = tidy(o.balls.map(cloneBall), j); assert.ok(!c[0].p && !c[8].p); } console.log('spread', spread, '/40 pots/break', pots / 40, 'max events', evs, 'ms', ((performance.now() - t0) / 40).toFixed(1)); assert.ok(spread > 32); });
test('8볼 규칙', () => { const B = lay({ 0: [0, 0], 1: [0.1, 0], 8: [0.2, 0], 9: [0.3, 0] }), hit = (i) => ({ type: 'ball', a: 0, b: i }), pot = (i) => ({ type: 'pocket', a: i }), rail = { type: 'rail', a: 0 }, J = (e, grp, b = B, brk = false) => judge8(e, { me: 0, grp, brk }, b), done = lay({ 0: [0, 0], 8: [0.2, 0], 9: [0.3, 0] });
  let j = J([hit(1), pot(1)], null); assert.deepEqual([j.ok, j.grp, j.turn], [true, [0, 1], 0]); j = J([hit(9), pot(9)], null); assert.deepEqual(j.grp, [1, 0]);
  j = J([hit(9), rail], [0, 1]); assert.ok(j.foul && j.hand === 'any' && j.turn === 1); assert.ok(J([hit(1)], [0, 1]).foul); assert.ok(!J([hit(1), rail], [0, 1]).foul); assert.ok(J([], [0, 1]).foul); assert.ok(J([rail, hit(1)], [0, 1]).foul);
  j = J([hit(1), pot(9)], [0, 1]); assert.ok(!j.foul && j.turn === 1); j = J([hit(1), pot(1), pot(0)], [0, 1]); assert.ok(j.foul && j.scratch);
  assert.equal(J([hit(1), pot(8)], [0, 1]).win, 1); assert.equal(J([hit(8), pot(8)], [0, 1], done).win, 0); assert.equal(J([hit(8), pot(8), pot(0)], [0, 1], done).win, 1); assert.ok(J([hit(8), rail], null).foul); j = J([hit(1), pot(8)], null, B, true); assert.ok(j.win < 0 && j.spot && j.ok); assert.equal(left(B, 0), 1); });
test('찍어치기: 휘는 각이 이론(큐 축이 바닥에 닿는 점의 방향)과 맞는다', () => { const T = { ...TABLES.three, bx: 99, by: 99 }, D = Math.PI / 180;
  for (const [a, b] of [[0.45, 0], [0.4, -0.25], [0.3, 0.2]]) for (const e of [15, 45, 70, 82]) { const el = e * D, c = makeBall(0, 0); strike(c, { phi: 0, V: 2.5, a, b, elev: el }, T); const v0 = Math.atan2(c.vy, c.vx), o = simulate([c], T, { record: true }), q = o.frames.find((f) => f.balls[0].s === 1).balls[0], th = Math.atan2(a, (1 + b * Math.cos(el)) / Math.tan(el) + b * Math.sin(el)), got = Math.atan2(Math.sin(v0 - Math.atan2(q.vy, q.vx)), Math.cos(v0 - Math.atan2(q.vy, q.vx))); assert.ok(Math.abs(got - th) < 4 * D, `${a} ${b} ${e}: ${got / D} ${th / D}`); } });
