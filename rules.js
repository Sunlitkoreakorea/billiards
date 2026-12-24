import { makeBall, TABLES } from './physics.js?v=8';
// 공 번호: 0 흰 공, 1 노란 공, 2 빨간 공, 3 빨간 공(4구만)
export const MODES = {
  four:  { name: '4구', target: 10, innings: 20 },
  three: { name: '3쿠션', target: 3, innings: 30 },
  pool:  { name: '포켓볼' },
};

export function startLayout(mode, first) { // first = 먼저 치는 수구(0 또는 1)
  if (mode === 'pool') return rack();
  const L = mode === 'four' ? 2.54 : 2.84, o = 0.1825, mine = [-L / 4, -o], b = [];
  if (mode === 'three') { b[first] = mine; b[1 - first] = [-L / 4, 0]; b[2] = [L / 4, 0]; }
  else { b[first] = mine; b[1 - first] = [L / 4, o]; b[2] = [L / 4, 0]; b[3] = [-L / 4, 0]; }
  return b.map(([x, y]) => makeBall(x, y));
}

export function judge(events, mode, cue) {
  const hit = new Set(); let rails = 0, railsAtSecond = -1, first = null; const objs = mode === 'four' ? [2, 3] : [1 - cue, 2];
  for (const e of events) {
    if (e.type === 'rail') { if (e.a === cue) rails++; continue; }
    if (e.a !== cue && e.b !== cue) continue;
    const o = e.a === cue ? e.b : e.a; first ??= e;
    if (!hit.has(o)) { hit.add(o); if (railsAtSecond < 0 && objs.every((k) => hit.has(k))) railsAtSecond = rails; }
  }
  const both = railsAtSecond >= 0;
  if (mode === 'four') { const foul = hit.has(1 - cue) || (!hit.has(2) && !hit.has(3)); return { ok: both && !foul, foul, delta: foul ? -1 : both ? 1 : 0, hit, rails, first }; }
  const ok = both && railsAtSecond >= 3; return { ok, foul: false, delta: ok ? 1 : 0, hit, rails, railsAtSecond, first };
}

// ---------- 포켓볼(8볼) ----------
// 공 번호가 곧 배열 자리: 0 흰 공, 1~7 색공, 8, 9~15 띠공. 빠진 공은 p = 1
export const kind = (i) => (i === 8 || !i ? -1 : i < 8 ? 0 : 1);
export const left = (balls, g) => balls.filter((b, i) => !b.p && kind(i) === g).length;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function rack() {
  const T = TABLES.pool, D = 2 * T.R + 0.0002, s = shuffle([1, 2, 3, 4, 5, 6, 7]), z = shuffle([9, 10, 11, 12, 13, 14, 15]), c = Math.random() < 0.5 ? [s.pop(), z.pop()] : [z.pop(), s.pop()], rest = shuffle([...s, ...z]), b = [makeBall(-T.L / 4, 0)];
  for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) { const id = r === 2 && k === 1 ? 8 : r === 4 && k === 0 ? c[0] : r === 4 && k === 4 ? c[1] : rest.pop(), j = () => (Math.random() - 0.5) * 0.0002; b[id] = makeBall(T.L / 4 + r * D * 0.8662 + j(), (k - r / 2) * D + j()); }
  return b;
}
export const free = (balls, x, y, skip = 0, kitchen = false) => { const T = TABLES.pool; return Math.abs(x) <= T.bx && Math.abs(y) <= T.by && (!kitchen || x <= -T.L / 4 + 1e-6) && balls.every((b, i) => i === skip || b.p || Math.hypot(b.x - x, b.y - y) > 2 * T.R + 0.0005); };
// st: me = 치는 사람, grp = [사람 0의 공, 사람 1의 공] 또는 null, brk = 첫 샷인지. balls = 치기 전 공
export function judge8(events, { me, grp, brk }, balls) {
  const at = events.findIndex((e) => e.type === 'ball' && (!e.a || !e.b)), first = at < 0 ? -1 : events[at].a || events[at].b, all = events.filter((e) => e.type === 'pocket').map((e) => e.a), pots = all.filter((i) => i), scratch = all.length > pots.length;
  const mine = grp ? grp[me] : -1, done = !!grp && !left(balls, mine), legal = brk ? first > 0 : !grp ? first > 0 && first !== 8 : done ? first === 8 : kind(first) === mine;
  const rail = pots.length || events.some((e, i) => i > at && e.type === 'rail'), spread = new Set(events.filter((e) => e.type === 'rail' && e.a).map((e) => e.a)).size;
  const why = scratch ? '흰 공이 빠졌어요' : first < 0 ? '공을 못 맞혔어요' : !legal ? (first === 8 ? '8번을 먼저 맞혔어요' : '상대 공을 먼저 맞혔어요') : brk && !pots.length && spread < 4 ? '공이 덜 퍼졌어요' : !rail ? '쿠션에 안 닿았어요' : '', foul = !!why, black = pots.includes(8);
  const win = black && !brk ? (!foul && done ? me : 1 - me) : -1; let g = grp; if (!grp && !brk && !foul && pots.length && !black) { const k = kind(pots[0]); g = me ? [1 - k, k] : [k, 1 - k]; }
  const ok = !foul && (brk ? pots.length > 0 : grp ? pots.some((i) => kind(i) === mine) : pots.length > 0);
  return { ok, foul, why, grp: g, win, pots, first, scratch, spot: black && brk, hand: foul ? 'any' : '', turn: ok ? me : 1 - me };
}
export function tidy(balls, j) { // 빠진 흰 공과, 첫 샷에 빠진 8번을 다시 올린다
  const T = TABLES.pool, put = (i, x0, dir) => { for (let k = 0; k < 200; k++) for (const s of [dir, -dir]) { const x = x0 + s * k * 0.01; if (free(balls, x, 0, i)) { balls[i] = makeBall(x, 0); return; } } };
  if (j.spot) put(8, T.L / 4, 1); if (j.scratch) put(0, -T.L / 4, -1); return balls;
}
