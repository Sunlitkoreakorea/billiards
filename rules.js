import { makeBall } from './physics.js';
// 공 번호: 0 흰 공, 1 노란 공, 2 빨간 공, 3 빨간 공(4구만)
export const MODES = {
  four:  { name: '4구', target: 10, innings: 20 },
  three: { name: '3쿠션', target: 3, innings: 30 },
};

export function startLayout(mode, first) { // first = 먼저 치는 수구(0 또는 1)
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
