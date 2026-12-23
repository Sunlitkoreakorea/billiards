// 단계마다 배치, 할 일, 추천 당점과 세기, 성공 판정. 공 색 번호: 0 흰, 1 노랑, 2 빨강
const thick = (o) => { const e = o.events.find((e) => e.type === 'ball' && e.a === 0); return e ? 1 - Math.sqrt(Math.max(0, 1 - e.cut ** 2)) : 0; };
const after = (o, s) => { const i = o.frames.findIndex((f, k) => k && f.balls[1].s); if (i < 0) return [0, 0]; const x0 = o.frames[i].balls[0], c = Math.cos(s.phi), n = Math.sin(s.phi); let lo = 0, hi = 0; for (const f of o.frames.slice(i)) { const d = (f.balls[0].x - x0.x) * c + (f.balls[0].y - x0.y) * n; lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; };
const firstIs = (o, t, b) => o.events[0]?.type === t && (b === undefined || o.events[0].b === b);
export const STEPS = [
  { name: '똑바로 치기', say: '화면을 끌어 겨누고, 오른쪽 큐를 당겼다 놓아 빨간 공을 정면으로 맞히세요', balls: [[-0.6, 0], [0.1, 0]], colors: [0, 2], phi: 0.06, V: 1.8, a: 0, b: 0, ok: (o) => firstIs(o, 'ball') && thick(o) > 0.75 },
  { name: '두께', say: '빨간 공을 반만 겹치게 맞히세요', balls: [[-0.5, -0.1], [0.2, 0.05]], colors: [0, 2], phi: 0.21, V: 1.8, a: 0, b: 0, ok: (o) => firstIs(o, 'ball') && thick(o) > 0.33 && thick(o) < 0.67 },
  { name: '밀어치기', say: '공 위쪽을 쳐서 흰 공이 빨간 공을 따라가게 하세요', balls: [[-0.5, 0], [0, 0]], colors: [0, 2], phi: 0, V: 2.1, a: 0, b: 0.4, ok: (o, s) => firstIs(o, 'ball') && after(o, s)[1] > 0.25 },
  { name: '끌어치기', say: '공 아래쪽을 쳐서 흰 공이 뒤로 돌아오게 하세요', balls: [[-0.3, 0], [0.15, 0]], colors: [0, 2], phi: 0, V: 2.3, a: 0, b: -0.42, ok: (o, s) => firstIs(o, 'ball') && after(o, s)[0] < -0.25 },
  { name: '회전', say: '쿠션으로 똑바로 치면서 옆 회전을 줘, 돌아올 때 옆으로 꺾이게 하세요', balls: [[0, -0.35]], colors: [0], phi: Math.PI / 2, V: 2.2, a: 0.42, b: 0, ok: (o) => { const r = o.events.filter((e) => e.type === 'rail'); return r.length > 1 && r[0].ny === 1 && Math.abs(r[0].x) < 0.12 && Math.abs(r[1].x - r[0].x) > 0.28; } },
  { name: '쿠션 먼저', say: '노란 공을 피해, 쿠션에 먼저 맞힌 뒤 빨간 공을 맞히세요', balls: [[-0.75, -0.3], [-0.1, -0.3], [0.55, -0.3]], colors: [0, 1, 2], phi: 0.55, V: 2, a: 0, b: 0.1, ok: (o) => { const h = o.events.find((e) => e.type === 'ball'); return firstIs(o, 'rail') && h && h.a === 0 && h.b === 2; } },
  { name: '3쿠션 한 점', say: '빨간 공을 맞힌 뒤 쿠션을 세 번 이상 거쳐 노란 공을 맞히세요', balls: [[0.271, -0.313], [0.285, 0.008], [0.624, -0.535]], colors: [0, 1, 2], phi: -0.6, V: 2.6, a: -0.3, b: 0.15, rule: 'three' },
];
