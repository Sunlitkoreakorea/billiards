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
  // 규칙: goal 은 판정 결과를 받아 할 일을 했는지 본다. from = 치기 전 점수
  { group: '4구 규칙', mode: 'four', name: '득점', say: '흰 공으로 빨간 공 두 개를 모두 맞히면 1점이에요', done: '1점! 득점하면 이어서 한 번 더 쳐요', from: 0, balls: [[-0.264, 0.147], [0.438, 0.244], [0.032, 0.206], [0.125, 0.016]], phi: 0.09, V: 2.1, a: 0, b: 0.1, goal: (j) => j.ok },
  { group: '4구 규칙', mode: 'four', name: '무득점', say: '이번엔 빨간 공을 하나만 맞혀 보세요', done: '0점이에요. 점수는 그대로고 차례만 넘어가요', from: 3, balls: [[-0.5, -0.2], [0.9, 0.45], [0.1, -0.2], [-1.0, 0.45]], phi: 0.02, V: 1.5, a: 0, b: 0, goal: (j) => !j.foul && !j.ok },
  { group: '4구 규칙', mode: 'four', name: '파울', say: '상대의 노란 공을 맞히면 파울이에요. 일부러 맞혀 보세요', done: '1점 깎이고 차례가 넘어가요. 빨간 공을 하나도 못 맞혀도 파울이에요', from: 3, balls: [[-0.5, 0], [0.1, 0], [0.7, 0.4], [0.7, -0.4]], phi: 0.03, V: 1.6, a: 0, b: 0, goal: (j) => j.hit.has(1) },
  { group: '4구 규칙', mode: 'four', name: '이기기', say: '10점을 먼저 내면 이겨요. 마지막 1점을 내 보세요', done: '승리! 20이닝이 끝나면 점수가 높은 쪽이 이겨요', from: 9, balls: [[-0.125, 0.126], [0.313, -0.129], [0.053, -0.224], [-0.129, -0.44]], phi: -1.15, V: 2.1, a: 0, b: 0.1, goal: (j) => j.ok },
  { group: '3쿠션 규칙', mode: 'three', name: '득점', say: '공 두 개를 모두 맞혀야 해요. 두 번째 공에 닿기 전에 쿠션을 세 번 이상 거치면 1점이에요', done: '1점! 득점하면 이어서 한 번 더 쳐요', from: 0, balls: [[-0.364, 0.315], [-0.546, -0.009], [-0.642, 0.529]], phi: 2.43, V: 2.7, a: -0.3, b: 0.15, goal: (j) => j.ok },
  { group: '3쿠션 규칙', mode: 'three', name: '쿠션 부족', say: '이번엔 쿠션을 거치지 말고 두 공을 바로 맞혀 보세요', done: '쿠션이 세 번이 안 되면 0점이고 차례가 넘어가요. 감점은 없어요', from: 1, balls: [[0.27, 0.064], [-0.293, 0.157], [-0.074, 0.268]], phi: 2.68, V: 2, a: 0, b: 0.1, goal: (j) => !j.ok && j.hit.size === 2 },
  { group: '3쿠션 규칙', mode: 'three', name: '이기기', say: '3점을 먼저 내면 이겨요. 마지막 1점을 내 보세요', done: '승리! 30이닝이 끝나면 점수가 높은 쪽이 이겨요', from: 2, balls: [[-0.907, 0.191], [-0.484, -0.39], [-1.244, 0.371]], phi: 2.57, V: 2.7, a: -0.3, b: 0.15, goal: (j) => j.ok },
  // 포켓볼: balls 는 {공 번호: 자리}
  { group: '포켓볼', mode: 'pool', grp: 0, name: '공 넣기', say: '흰 공으로 다른 공을 맞혀 포켓에 넣어 보세요', done: '들어갔어요! 공을 넣으면 이어서 한 번 더 쳐요', balls: { 0: [0.55, -0.05], 1: [0.85, 0.24] }, phi: 0.74, V: 1.7, a: 0, b: -0.2, goal: (j) => j.ok },
  { group: '포켓볼', mode: 'pool', grp: 0, name: '비껴 맞히기', say: '포켓과 일직선이 아니면, 포켓 반대쪽을 비껴 맞혀요', done: '맞은 공은 두 공의 중심을 이은 방향으로 가요', balls: { 0: [-0.35, -0.2], 3: [-0.08, 0.3] }, phi: 1.075, V: 1.4, a: 0, b: -0.2, goal: (j) => j.ok },
  { group: '포켓볼', mode: 'pool', name: '내 공', say: '1번부터 7번은 색공, 9번부터 15번은 띠공이에요. 내 공은 색공이니 색공을 넣어 보세요', done: '처음 넣은 공의 종류가 내 공이 돼요. 상대 공을 먼저 맞히면 파울이에요', balls: { 0: [-0.45, 0.05], 3: [-0.95, -0.3], 8: [0.6, 0.1], 11: [-0.95, 0.3], 14: [-0.2, -0.35] }, phi: 3.76, V: 1.7, a: 0, b: 0.15, goal: (j) => j.ok },
  { group: '포켓볼', mode: 'pool', name: '파울', say: '이번엔 흰 공을 일부러 포켓에 빠뜨려 보세요', done: '파울이면 상대가 흰 공을 원하는 곳에 놓고 쳐요. 맞힌 뒤 어떤 공도 쿠션에 안 닿아도 파울이에요', balls: { 0: [0.5, 0], 2: [0.6, -0.4], 8: [-0.7, -0.2], 10: [-0.4, 0.3] }, phi: 0.63, V: 1.3, a: 0, b: 0, goal: (j) => j.scratch },
  { group: '포켓볼', mode: 'pool', name: '이기기', say: '내 공을 다 넣었으면 마지막은 8번이에요. 8번을 넣어 보세요', done: '승리! 내 공이 남았을 때 8번을 넣으면 져요', balls: { 0: [0.2, -0.05], 8: [0.75, -0.3], 9: [-0.7, 0.1], 12: [0.3, 0.42] }, phi: 5.89, V: 1.3, a: 0, b: 0, goal: (j) => j.win === 0 },
];
export const groupOf = (s) => s.group || '치는 법';
