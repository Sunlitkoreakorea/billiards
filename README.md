# 당구

브라우저에서 치는 3D 4구와 3쿠션. https://sunlitkoreakorea.github.io/billiards/

- 물리: 미끄러짐, 구름, 회전, 쿠션과 공 마찰을 실제 치수로 계산 (`physics.js`)
- AI 3단계 대전, 코인, 큐 상점, 튜토리얼 7단계, 연습, 둘이 치기
- 테스트: `node --test test/*.test.js`, 쿠션과 AI 조정값: `node test/tune.mjs`
- 3D 표시는 [three.js](https://threejs.org) (MIT, `vendor/`)

## 소리

모두 [Freesound](https://freesound.org)의 CC0(퍼블릭 도메인) 실제 녹음을 잘라 썼다. 자르는 방법은 `sfx/build.py`.

| 쓰인 곳 | 녹음 | 올린 사람 |
|---|---|---|
| 큐, 삑사리 | [675330](https://freesound.org/s/675330/) | craigsmith |
| 공 | [404519](https://freesound.org/s/404519/), [703529](https://freesound.org/s/703529/) | JNi2, _StudentofSound_ |
| 쿠션 | [404519](https://freesound.org/s/404519/) | JNi2 |
| 당구장 소리 | [68218](https://freesound.org/s/68218/) | damien bazin |
| 코인 | [17502](https://freesound.org/s/17502/) | Jace |

배경 음악: [more ice, please?](https://toveno-tea.itch.io/more-ice-please) (toveno, CC0). 곡을 되팔거나 자기 곡이라고 하지 말아 달라는 작곡가의 부탁이 있다.
