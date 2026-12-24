import { TABLES, simulate, strike, minElev, cloneBall } from './physics.js?v=8';
import { judge, judge8, kind, left, free } from './rules.js?v=8';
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

// ---------- 포켓볼 ----------
// 공마다 포켓마다 겨눌 곳을 구하고, 쉬운 것부터 실제로 쳐 본다
const PLV = { easy: { keep: 3, tries: 4, next: 0, sd: { phi: 0.016, V: 0.12, ab: 0.06 } }, mid: { keep: 6, tries: 8, next: 0.15, sd: { phi: 0.006, V: 0.08, ab: 0.04 } }, hard: { keep: 14, tries: 16, next: 0.5, sd: { phi: 0.0016, V: 0.035, ab: 0.02 } } };
const clear = (balls, x0, y0, x1, y1, skip, D) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-9; return balls.every((b, i) => { if (b.p || skip.includes(i)) return true; const u = Math.max(0, Math.min(1, ((b.x - x0) * dx + (b.y - y0) * dy) / (L * L))); return Math.hypot(x0 + dx * u - b.x, y0 + dy * u - b.y) > D; }); };
const goals = (balls, st) => { const g = st.grp ? st.grp[st.me] : -1, done = st.grp && !left(balls, g); return balls.map((b, i) => i).filter((i) => i && !balls[i].p && (done ? i === 8 : st.grp ? kind(i) === g : i !== 8)); };
function lines(balls, st) { // 곧바로 넣을 수 있는 길
  const T = TABLES.pool, D = 2 * T.R, me = balls[0], out = [];
  for (const i of goals(balls, st)) for (const q of T.pockets) { const o = balls[i], dx = q.ax - o.x, dy = q.ay - o.y, d = Math.hypot(dx, dy); if (d < 0.01) continue; const ux = dx / d, uy = dy / d, gx = o.x - ux * D, gy = o.y - uy * D, cx = gx - me.x, cy = gy - me.y, c = Math.hypot(cx, cy) || 1e-9, cut = (cx * ux + cy * uy) / c, face = q.x ? 1 : Math.abs(uy);
    if (cut < 0.22 || face < 0.45 || Math.abs(gx) > T.bx || Math.abs(gy) > T.by || !clear(balls, o.x, o.y, q.ax, q.ay, [0, i], D * 0.99) || !clear(balls, me.x, me.y, gx, gy, [0, i], D * 0.99)) continue;
    out.push({ phi: Math.atan2(cy, cx), d, c, cut, i, gx, gy, ux, uy, ease: cut * face / ((0.25 + d) * (0.5 + c)) }); }
  return out.sort((a, b) => b.ease - a.ease);
}
export function plan8(balls, st, level, r = Math.random, budget = 2500) {
  const T = TABLES.pool, Lv = PLV[level], t0 = Date.now(), late = (k) => Date.now() - t0 > budget * k; balls = balls.map(cloneBall);
  const sim = (s) => { const bs = balls.map(cloneBall); strike(bs[0], s, T); const o = simulate(bs, T, { maxEvents: 700, maxTime: 25 }); return [judge8(o.events, st, balls), bs]; }, fin = (s) => { const w = wobble(s, Lv.sd, r), m = Math.hypot(w.a, w.b); if (m > 0.5) { w.a *= 0.5 / m; w.b *= 0.5 / m; } w.V = Math.min(w.V, 6.8); w.elev = minElev(balls, 0, w.phi, w.b, T); return w; };
  if (st.brk) { balls[0].y = (r() - 0.5) * 0.5; const o = balls.reduce((a, b, i) => (i && b.x < a.x ? b : a), { x: 9 }); return { ...fin({ phi: Math.atan2(o.y - balls[0].y, o.x - balls[0].x), V: level === 'easy' ? 5.4 : 6.5, a: 0, b: 0 }), place: [balls[0].x, balls[0].y] }; }
  if (st.hand) { // 흰 공 놓기: 넣기 쉬운 길 바로 뒤
    let best = null; for (const i of goals(balls, st)) for (const q of T.pockets) for (const k of [0.25, 0.45, 0.7]) for (const w of [-0.35, 0, 0.35]) { const o = balls[i], d = Math.hypot(q.ax - o.x, q.ay - o.y) || 1, a = Math.atan2(q.ay - o.y, q.ax - o.x) + w, x = o.x - Math.cos(a) * k, y = o.y - Math.sin(a) * k; if (!free(balls, x, y)) continue; const e = 1 / (0.25 + d); if (best && e <= best.e) continue; balls[0].x = x; balls[0].y = y; balls[0].p = 0; const l = lines(balls, st).find((l) => l.i === i); if (l && (!best || l.ease > best.e)) best = { e: l.ease, x, y }; }
    if (best) { balls[0].x = best.x; balls[0].y = best.y; } }
  const place = st.hand ? { place: [balls[0].x, balls[0].y] } : {}; let best = null, top = -1;
  for (const l of lines(balls, st).slice(0, Lv.keep)) { if (late(0.8)) break;
    const need = Math.sqrt(2 * 0.13 * (l.d / (l.cut * l.cut) + l.c) + 0.25), opts = []; for (const V of [need * 0.95, need * 1.35, need * 1.9]) for (const b of [-0.3, 0.05, 0.3]) { if (V > 6) continue; const ok = []; for (let k = -4; k <= 4; k++) { const s = { phi: l.phi + k * 0.0022 / Math.max(l.c, 0.3), V, a: 0, b }; s.elev = minElev(balls, 0, s.phi, b, T); if (s.elev > 0.7) continue; const [j] = sim(s); if (j.ok && !(j.win >= 0 && j.win !== st.me)) ok.push(s); } if (ok.length) opts.push([ok.length, ok[ok.length >> 1]]); }
    opts.sort((a, b) => b[0] - a[0]); for (const [, s] of opts.slice(0, level === 'hard' ? 4 : 2)) { let v = 0; for (let k = 0; k < Lv.tries; k++) { const [j, bs] = sim(wobble(s, Lv.sd, r)); if (j.win === st.me) v += 2; else if (j.win >= 0) v -= 2; else if (j.ok) { v += 1; if (Lv.next && k < 3) { const n = lines(bs, { ...st, grp: j.grp || st.grp })[0]; v += Lv.next * Math.min(1, n ? n.ease : 0) * Lv.tries / 3; } } else if (j.foul) v -= 0.5; } if (v > top) { top = v; best = s; } } }
  if (!best || top < 0.15 * Lv.tries) { // 넣을 길이 없으면 파울 없이 맞히기
    const g = goals(balls, st); let keep = null, kv = -9; for (let n = 0; n < 160 && !late(1); n++) { const o = balls[g[Math.floor(r() * g.length)]], phi = n % 3 ? Math.atan2(o.y - balls[0].y, o.x - balls[0].x) + (r() - 0.5) * 0.12 : r() * 6.283, s = { phi, V: 1 + r() * 2.6, a: (r() - 0.5) * 0.4, b: (r() - 0.5) * 0.5 }; s.elev = minElev(balls, 0, phi, s.b, T); if (s.elev > 0.6) continue; const [j, bs] = sim(s); if (j.foul || (j.win >= 0 && j.win !== st.me)) continue; let v = j.ok ? 2 : 0; if (!j.ok && level !== 'easy') { const n = lines(bs, { ...st, me: 1 - st.me, grp: j.grp || st.grp })[0]; v -= n ? n.ease : -0.5; } if (v > kv) { kv = v; keep = s; } if (level === 'easy' && n > 40 && keep) break; }
    if (keep && !(best && top > 0)) best = keep; else best ??= { phi: Math.atan2(balls[g[0]].y - balls[0].y, balls[g[0]].x - balls[0].x), V: 2, a: 0, b: 0 }; }
  return { ...fin(best), ...place };
}
