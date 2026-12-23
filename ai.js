import { TABLES, simulate, strike, minElev, cloneBall } from './physics.js';
import { judge } from './rules.js';
// 샷을 많이 계산해 보고, 손이 흔들려도 잘 들어가는 것을 고른다. sd = 실제로 칠 때의 흔들림
export const LEVELS = {
  easy: { name: '초급', reward: 100, n: 400, keep: 3, tries: 3, sd: { phi: 0.028, V: 0.14, ab: 0.08 } },
  mid:  { name: '중급', reward: 250, n: 900, keep: 6, tries: 6, sd: { phi: 0.0125, V: 0.09, ab: 0.05 } },
  hard: { name: '고급', reward: 600, n: 2200, keep: 12, tries: 8, sd: { phi: 0.006, V: 0.05, ab: 0.03 } },
};
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const wobble = (s, sd, r) => ({ ...s, phi: s.phi + gauss(r) * sd.phi, V: s.V * (1 + gauss(r) * sd.V), a: s.a + gauss(r) * sd.ab, b: s.b + gauss(r) * sd.ab });

export function run(balls, cue, mode, shot, opts) {
  const T = TABLES[mode], bs = balls.map(cloneBall); strike(bs[cue], shot, T); return simulate(bs, T, { maxEvents: 260, maxTime: 20, ...opts });
}
export function plan(balls, cue, mode, level, r = Math.random, budget = 2500) {
  const T = TABLES[mode], Lv = LEVELS[level], me = balls[cue], objs = mode === 'four' ? [2, 3] : [1 - cue, 2], found = [], t0 = Date.now();
  const stop = mode === 'three' ? (ev) => { const e = ev[ev.length - 1]; if (e.type !== 'ball' || (e.a !== cue && e.b !== cue)) return false; return judge(ev, mode, cue).hit.size === 2; } : null;
  const good = (s) => judge(run(balls, cue, mode, s, { stop }).events, mode, cue).ok;
  for (let i = 0; i < Lv.n && (Date.now() - t0 < budget * 0.6 || i < 200); i++) {
    let phi;
    if (r() < (mode === 'three' ? 0.85 : 0.92)) { const o = balls[objs[r() < 0.5 ? 0 : 1]], dx = o.x - me.x, dy = o.y - me.y;
      phi = Math.atan2(dy, dx) + Math.asin(Math.min(1, 2 * T.R / Math.hypot(dx, dy))) * (r() * 1.94 - 0.97); }
    else phi = r() * 2 * Math.PI;
    const s = { phi, V: mode === 'three' ? 1.8 + r() * 3 : 0.7 + r() * 2.8, a: (r() * 2 - 1) * 0.36, b: r() * 0.66 - 0.32 };
    s.elev = minElev(balls, cue, phi, s.b, T); if (s.elev > 0.6) continue;
    if (good(s)) found.push(s);
  }
  let best = null, top = -1;
  for (let i = 0; i < Math.min(Lv.keep, found.length); i++) {
    if (i > 2 && Date.now() - t0 > budget) break;
    const s = found[i]; let k = 0; for (let j = 0; j < Lv.tries; j++) if (good(wobble(s, Lv.sd, r))) k++;
    const v = k / Lv.tries - s.V * 0.01; if (v > top) { top = v; best = s; }
  }
  if (!best) { const o = balls[objs[0]]; const phi = Math.atan2(o.y - me.y, o.x - me.x); best = { phi, V: 2.2, a: 0, b: 0.1 }; }
  const shot = wobble(best, Lv.sd, r), m = Math.hypot(shot.a, shot.b); if (m > 0.5) { shot.a *= 0.5 / m; shot.b *= 0.5 / m; }
  shot.elev = minElev(balls, cue, shot.phi, shot.b, T); return shot;
}
