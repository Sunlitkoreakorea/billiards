// 규칙 튜토리얼 배치 찾기: 조준과 세기가 흔들려도 목표가 이뤄지는 배치. 사용: node test/layout.mjs
import { TABLES, makeBall, minElev } from '../physics.js?v=8'; import { run } from '../ai.js?v=8'; import { judge } from '../rules.js?v=8';
const R2 = Math.random, find = (label, mode, N, goal, Vs, ab, tries) => { const T = TABLES[mode], res = [], t0 = Date.now();
  for (let k = 0; k < tries && Date.now() - t0 < 9000; k++) { const bs = []; while (bs.length < N) { const b = makeBall((R2() * 2 - 1) * (T.bx - .14), (R2() * 2 - 1) * (T.by - .14)); if (bs.every((o) => Math.hypot(o.x - b.x, o.y - b.y) > .15)) bs.push(b); }
    const d = Math.hypot(bs[2].x - bs[0].x, bs[2].y - bs[0].y); if (d < .3 || d > .75) continue; const th = Math.asin(2 * T.R / d), ph = Math.atan2(bs[2].y - bs[0].y, bs[2].x - bs[0].x);
    const s = { phi: ph + (R2() * 1.5 - .75) * th, V: Vs[1], a: ab[0] * (R2() < .5 ? 1 : -1), b: ab[1] }; s.elev = minElev(bs, 0, s.phi, s.b, T); if (s.elev > .1) continue; const f = (q) => goal(judge(run(bs, 0, mode, q).events, mode, 0)); if (!f(s)) continue;
    let n = 0; for (let i = -4; i <= 4; i++) for (const V of Vs) if (f({ ...s, phi: s.phi + i * .007, V })) n++; res.push([n, JSON.stringify(bs.map((b) => [+b.x.toFixed(3), +b.y.toFixed(3)])), +s.phi.toFixed(3), s.V, s.a, s.b]); }
  res.sort((a, b) => b[0] - a[0]); console.log(label, res.length, 'of 27'); for (const r of res.slice(0, 3)) console.log('  ', r.join(' ')); };
find('4구 득점', 'four', 4, (j) => j.ok, [1.6, 2.1, 2.6], [0, .1], 40000);
find('3쿠션 득점', 'three', 3, (j) => j.ok && j.first.b === 2, [2.2, 2.7, 3.2], [.3, .15], 90000);
find('3쿠션 부족', 'three', 3, (j) => !j.ok && j.hit.size === 2 && j.railsAtSecond === 0, [1.5, 2, 2.5], [0, .1], 40000);
