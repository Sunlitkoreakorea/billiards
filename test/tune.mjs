import { TABLES, makeBall, simulate, strike } from '../physics.js?v=8'; import { plan, run, LEVELS } from '../ai.js?v=8'; import { startLayout, judge } from '../rules.js?v=8';
const T = TABLES.three;
const track = (muC, eC, V, from, aim, a = 0.35) => { const t = { ...T, muC, eC }, off = 0.09; // 다이아몬드는 고무 뒤 9cm
  const start = [-T.L / 2 + (50 - from) / 10 * 0 + 0.0, -T.W / 2]; const d1 = [T.L / 2 - aim / 80 * T.L, T.W / 2 + off], s0 = [-T.L / 2 - (from === 50 ? off : 0), -T.W / 2 - off];
  if (from !== 50) s0[0] = -T.L / 2 + (50 - from) / 5 * T.L / 8; const u = Math.atan2(d1[1] - s0[1], d1[0] - s0[0]), k = (-T.W / 2 + 0.2 - s0[1]) / Math.sin(u);
  const b = [makeBall(s0[0] + k * Math.cos(u), -T.W / 2 + 0.2)]; strike(b[0], { phi: u, V, a, b: 0.1, elev: 0.035 }, t); const o = simulate(b, t, { record: true }), e = o.events;
  if (e.length < 3 || !e[1].nx || e[2].ny !== -1) return 'x'; // 셋째 쿠션 도착점(다이아 번호)
  return ((T.L / 2 - e[2].x) / T.L * 80).toFixed(0) + '/' + e.length + 'c'; };
if (process.argv[2] === 'rail') { console.log('want 50-10=40 50-20=30 50-30=20 | 40-20=20'); for (const m of [0.14, 0.2, 0.26, 0.32]) for (const e of [0.8, 0.88]) console.log(m, e, [2, 3, 4].map((V) => [[50, 10], [50, 20], [50, 30], [40, 20]].map(([f, a]) => track(m, e, V, f, a)).join(' ')).join(' | ')); }
else for (const mode of ['four', 'three']) for (const lv of ['easy', 'mid', 'hard']) { let ok = 0, n = 0, ms = 0, mx = 0, dur = 0, foul = 0; let bs = startLayout(mode, 0), cue = 0;
  for (; n < (lv === 'hard' ? 80 : 150); n++) { const t0 = Date.now(), s = plan(bs, cue, mode, lv), d = Date.now() - t0; ms += d; mx = Math.max(mx, d); const o = run(bs, cue, mode, s, { maxEvents: 900, maxTime: 60 }), j = judge(o.events, mode, cue); ok += j.ok; foul += j.foul; dur += o.duration; bs = o.balls; if (!j.ok) cue = 1 - cue; }
  console.log(mode, lv, 'success', (ok / n).toFixed(2), 'foul', (foul / n).toFixed(2), 'ms', (ms / n) | 0, 'max', mx, 'shot s', (dur / n).toFixed(1)); }
