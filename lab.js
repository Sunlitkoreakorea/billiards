// 교실: 값 하나(u, 0~1)를 바꿔 보며 배우는 수업. 배치와 샷은 u로 정해지고, 결과는 게임과 같은 물리로 계산한다
import { TABLES, makeBall, cloneBall, strike, simulate, advance, minElev } from './physics.js?v=8';
const T3 = TABLES.three, TP = TABLES.pool, DEG = Math.PI / 180, mix = (a, b, u) => a + (b - a) * u, cm = (m) => Math.round(Math.abs(m) * 100) + 'cm', deg = (r) => Math.round(Math.abs(r) / DEG) + '도', wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const hitAt = (o) => { const e = o.events.find((e) => e.type === 'ball' && !e.a); return e ? o.frames.findIndex((f) => f.t >= e.t - 1e-9 && f.balls[e.b].s) : -1; }, dir = (b) => Math.atan2(b.vy, b.vx);
const settled = (o, k, i) => { const f = o.frames.slice(i).find((f) => f.balls[k].s === 1); return f ? f.balls[k] : null; }; // i번째 장면 뒤로 구르기 시작한 때
// 빨간 공이 (d, 0)에 있을 때, 겹치는 두께 t(1이 정면)로 겨누는 각
const thin = (d, t) => Math.asin((1 - t) * 2 * T3.R / d);
const potAt = (q, d, c, cut) => { const p = TP.pockets[q], ux = Math.sign(p.ax) * Math.SQRT1_2, uy = Math.sign(p.ay) * Math.SQRT1_2, x = p.ax - ux * d, y = p.ay - uy * d, gx = x - ux * 2 * TP.R, gy = y - uy * 2 * TP.R, a = Math.atan2(uy, ux) + cut; return { q, one: [x, y], cue: [gx - Math.cos(a) * c, gy - Math.sin(a) * c], g: [gx, gy], phi: a }; };
const potted = (o, q) => { const i = o.events.findIndex((e) => e.type === 'pocket' && e.a === 1); return i >= 0 && o.events[i].k === q && !o.events.slice(0, i).some((e) => e.type === 'rail' && e.a === 1 && Math.abs(e.nx * e.ny) < 1e-9); };
const POTS = [potAt(5, 0.45, 0.5, 0.45), potAt(2, 0.35, 0.6, -0.6), potAt(3, 0.5, 0.45, 0.3), potAt(0, 0.4, 0.55, -0.4)];

export const LESSONS = [
  { id: 'slide', group: '회전', name: '미끄러짐과 구름', knob: ['아래', '위'], ask: '치는 높이를 바꾸면, 공은 언제부터 구를까요?', why: '친 직후에는 천 위를 미끄러지고, 마찰로 속도와 회전이 맞아야 굴러요. 위를 치면 처음부터 거의 굴러요', u: 0.5,
    set: (u) => ({ balls: [[-1.05, 0]], shot: { phi: 0, V: 1.6, a: 0, b: mix(-0.4, 0.4, u) } }), read: (o) => { const i = o.frames.findIndex((f) => f.balls[0].s === 1); return ['미끄러진 거리', i < 0 ? '-' : cm(o.frames[i].balls[0].x + 1.05)]; }, goal: 0 },
  { id: 'draw', group: '회전', name: '밀기와 끌기', knob: ['아래', '위'], ask: '빨간 공을 거의 정면으로 맞히면, 흰 공은 어디로 갈까요?', why: '정면으로 맞으면 속도는 거의 빨간 공이 가져가고 회전은 흰 공에 남아요. 남은 회전이 흰 공을 앞이나 뒤로 끌고 가요', u: 0.5,
    set: (u) => ({ balls: [[-0.3, 0], [-0.1, 0]], shot: { phi: thin(0.2, 0.93), V: 1.6, a: 0, b: mix(-0.45, 0.45, u) } }), read: (o) => { const d = last(o)[0].x - (-0.1 - 2 * T3.R); return ['맞은 뒤 흰 공', Math.abs(d) < 0.03 ? '제자리' : (d < 0 ? '뒤로 ' : '앞으로 ') + cm(d)]; }, goal: 0 },
  { id: 'fade', group: '회전', name: '끌기와 거리', knob: ['가까이', '멀리'], ask: '똑같이 끌어 쳐도, 빨간 공이 멀면 어떻게 될까요?', why: '굴러가는 동안 천의 마찰이 뒤로 도는 회전을 지워요. 멀수록 더 세게 쳐야 끌려요', u: 0.25,
    set: (u) => { const d = mix(0.15, 1.2, u); return { balls: [[-0.45, 0], [d - 0.45, 0]], shot: { phi: thin(d, 0.93), V: 1.7, a: 0, b: -0.42 } }; }, read: (o, s) => { const d = last(o)[0].x - (s.balls[1][0] - 2 * T3.R); return ['맞은 뒤 흰 공', Math.abs(d) < 0.03 ? '제자리' : (d < 0 ? '뒤로 ' : '앞으로 ') + cm(d)]; }, goal: null },
  { id: 'cut', group: '부딪힘', name: '두께', knob: ['얇게', '정면'], ask: '겹치는 두께를 바꾸면, 두 공은 어떻게 갈라질까요?', why: '흰 공이 미끄러지며 맞으면 두 공은 거의 직각으로 갈라져요. 얇을수록 빨간 공은 옆으로 천천히 가요', u: 0.5,
    set: (u) => ({ balls: [[-0.45, 0], [-0.2, 0]], shot: { phi: thin(0.25, mix(0.12, 0.85, u)), V: 1.1, a: 0, b: -0.12 } }), read: (o) => { const i = hitAt(o); return ['두 공 사이', i < 0 ? '-' : deg(wrap(dir(o.frames[i].balls[0]) - dir(o.frames[i].balls[1])))]; }, goal: 1 },
  { id: 'roll', group: '부딪힘', name: '구르는 공의 30도', knob: ['얇게', '정면 쪽'], ask: '구르던 공이 비껴 맞으면, 몇 도나 꺾일까요?', why: '구르던 공은 맞은 뒤에도 앞으로 도는 회전이 남아 덜 꺾여요. 두 공이 4분의 1에서 4분의 3쯤 겹치면 늘 30도 안팎이에요', u: 0.5,
    set: (u) => ({ balls: [[-0.7, 0], [0, 0]], shot: { phi: thin(0.7, mix(0.1, 0.9, u)), V: 1.6, a: 0, b: 0.4 } }), read: (o, s) => { const i = hitAt(o), b = i < 0 ? null : settled(o, 0, i); return ['흰 공이 꺾인 각', b ? deg(wrap(dir(b) - s.shot.phi)) : '-']; }, goal: 0 },
  { id: 'throw', group: '부딪힘', name: '회전으로 밀기', knob: ['왼쪽', '오른쪽'], ask: '정면으로 맞히면서 옆 회전을 주면, 빨간 공은 곧게 갈까요?', why: '맞닿는 순간의 마찰이 빨간 공을 회전 준 반대쪽으로 조금 밀어요. 회전을 많이 준다고 더 밀리지는 않아요', u: 0.5,
    set: (u) => { const a = mix(-0.42, 0.42, u); return { balls: [[-0.55, 0], [-0.35, 0]], shot: { phi: 0, V: 1.3, a, b: 0, line: true } }; }, read: (o) => { const i = hitAt(o); return ['빨간 공이 벗어난 각', i < 0 ? '-' : (Math.abs(dir(o.frames[i].balls[1])) / DEG).toFixed(1) + '도']; }, goal: 1 },
  { id: 'bank', group: '쿠션', name: '쿠션 반사', knob: ['비스듬히', '똑바로'], ask: '쿠션에 들어간 각과 나온 각은 같을까요?', why: '나온 각이 더 누워요. 쿠션이 튕기는 힘을 먹고, 쿠션 쪽으로 구르던 회전도 남아서예요', u: 0.5,
    set: (u) => { const t = mix(30, 85, u) * DEG; return { balls: [[-1.1, -0.25]], shot: { phi: t, V: 1.7, a: 0, b: 0.1 } }; }, read: (o) => { const i = o.events.findIndex((e) => e.type === 'rail'); if (i < 0) return ['들어간 각, 나온 각', '-']; const k = o.frames.findIndex((f) => f.t >= o.events[i].t - 1e-9), p = o.frames[k - 1]?.balls[0] || o.frames[k].balls[0], b = settled(o, 0, k) || o.frames[k].balls[0]; return ['들어간 각, 나온 각', `${deg(Math.atan2(Math.abs(p.vy), Math.abs(p.vx)))}, ${deg(Math.atan2(Math.abs(b.vy), Math.abs(b.vx)))}`]; }, goal: 0 },
  { id: 'side', group: '쿠션', name: '옆 회전', knob: ['왼쪽', '오른쪽'], ask: '쿠션으로 똑바로 치면서 옆을 치면, 어디로 돌아올까요?', why: '도는 공이 쿠션을 옆으로 밀고, 그 반대로 밀려나요. 오른쪽을 치면 오른쪽으로 꺾여요', u: 0.5,
    set: (u) => ({ balls: [[0, -0.3]], shot: { phi: Math.PI / 2, V: 1.6, a: mix(-0.45, 0.45, u), b: 0 } }), read: (o) => { const i = o.events.findIndex((e) => e.type === 'rail'), k = i < 0 ? -1 : o.frames.findIndex((f) => f.t >= o.events[i].t - 1e-9), b = k < 0 ? null : settled(o, 0, k); return ['쿠션에서 꺾인 각', b ? deg(Math.atan2(b.vx, -b.vy)) : '-']; }, goal: 0 },
  { id: 'masse', group: '응용', name: '휘어 치기', knob: ['눕혀서', '세워서'], ask: '공의 오른쪽을 치면서 큐를 점점 세우면, 길은 어떻게 될까요?', why: '눕혀서 옆을 치면 제자리에서 도는 팽이 같아서 거의 안 휘어요. 세워 찍으면 도는 축이 기울어, 미끄러지는 동안 마찰이 공을 옆으로 끌어요', u: 0.55,
    set: (u) => ({ balls: [[-0.6, 0.3]], shot: { phi: 0, V: 4.2, a: 0.4, b: -0.25, elev: mix(4, 80, u) * DEG } }), read: (o) => { const r = o.events[0]?.t ?? 99, i = o.frames.findIndex((f) => f.balls[0].s === 1); let b = i < 0 ? null : o.frames[i].balls[0]; if (!b || o.frames[i].t > r) { b = cloneBall(o.frames[0].balls[0]); advance(b, r, T3); } return ['길이 휜 각', b ? deg(wrap(dir(b) - dir(o.frames[0].balls[0]))) : '-']; }, goal: 0 },
  { id: 'pot', group: '응용', name: '포켓 겨누기', mode: 'pool', knob: ['왼쪽', '오른쪽'], ask: '공을 포켓에 넣으려면, 흰 공은 어디에 닿아야 할까요?', why: '포켓에서 공의 중심으로 그은 선을 뒤로 공 하나만큼 늘린 곳이에요. 흰 공의 중심이 거기에 오면 들어가요', u: 0.25,
    set: (u, n = 0) => { const p = POTS[n % POTS.length], c = p.cue; return { balls: [c, p.one], pot: p, shot: { phi: p.phi + mix(0.07, -0.07, u) + 0.015 * (n % 2 ? 1 : -1), V: 1.9, a: 0, b: 0 } }; },
    read: (o, s) => { if (potted(o, s.pot.q)) return ['', '들어가요']; const i = hitAt(o), p = TP.pockets[s.pot.q], [x, y] = s.balls[1]; return ['포켓에서 벗어난 각', i < 0 ? '-' : (Math.abs(wrap(dir(o.frames[i].balls[1]) - Math.atan2(p.ay - y, p.ax - x))) / DEG).toFixed(1) + '도']; }, goal: 'pot' },
];
export const last = (o) => o.frames[o.frames.length - 1].balls;
export const modeOf = (l) => l.mode || 'three';
// 수업의 배치와 샷을 게임 모양으로 바꾼다
export function build(l, u, n = 0) { const s = l.set(u, n), T = TABLES[modeOf(l)], balls = l.mode === 'pool' ? Array.from({ length: 16 }, (_, i) => (s.balls[i] ? makeBall(...s.balls[i]) : { ...makeBall(9, 9), p: 1 })) : s.balls.map((b) => makeBall(...b)), { a, b } = s.shot;
  let { phi } = s.shot; if (s.shot.line) { const c = cloneBall(balls[0]); strike(c, { ...s.shot, elev: 0.05 }, T); phi -= dir(c); } // 옆을 치면 살짝 밀리는 만큼 미리 고쳐 겨눈다
  return { ...s, T, balls, xy: s.balls, shot: { phi, V: s.shot.V, a, b, elev: Math.max(minElev(balls, 0, phi, b, T), s.shot.elev || 0) } }; }
export function play(l, s, cue) { const bs = s.balls.map(cloneBall); strike(bs[0], s.shot, s.T, cue); return simulate(bs, s.T, { record: true }); }
export const readout = (l, s, o) => l.read(o, { ...s, balls: s.xy });
// 문제: 숨긴 값으로 쳤을 때 멈추는 자리를 맞힌다
export const RING = 0.075;
export function quiz(l, r = Math.random, cue) { const n = 1 + Math.floor(r() * 3); if (l.goal === 'pot') return { n, ok: (o) => potted(o, POTS[n].q) };
  const k = l.goal ?? 0, u0 = l.u; const at = (v) => last(play(l, build(l, v, 0), cue))[k], fair = (v) => { const p = at(v), d = (e) => { const q = at(v + e); return Math.hypot(p.x - q.x, p.y - q.y); }; return [-0.02, -0.01, 0.01, 0.02].every((e) => d(e) < RING * 0.95) && [-0.09, 0.09].every((e) => d(e) > RING); }; // 너무 까다롭거나 너무 쉬운 자리는 거른다
  let u, tries = 0; do u = 0.06 + r() * 0.88; while (Math.abs(u - u0) < 0.14 || (tries++ < 60 && !fair(u))); const { x, y } = at(u); return { n: 0, u, k, x, y, ok: (o) => { const b = last(o)[k]; return Math.hypot(b.x - x, b.y - y) < RING; } }; }
