# 당구

브라우저에서 치는 3D 4구와 3쿠션. https://sunlitkoreakorea.github.io/billiards/

- 물리: 미끄러짐, 구름, 회전, 쿠션과 공 마찰을 실제 치수로 계산 (`physics.js`)
- AI 3단계 대전, 코인, 큐 상점, 튜토리얼 7단계, 연습, 둘이 치기
- 테스트: `node --test test/*.test.js`, 쿠션과 AI 조정값: `node test/tune.mjs`
- 3D 표시는 [three.js](https://threejs.org) (MIT, `vendor/`)
