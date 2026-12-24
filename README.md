# 당구

브라우저에서 치는 3D 4구, 3쿠션, 포켓볼(8볼). https://sunlitkoreakorea.github.io/billiards/

- 물리: 미끄러짐, 구름, 회전, 쿠션과 공 마찰을 실제 치수로 계산 (`physics.js`)
- AI 3단계 대전, 코인, 상점, 튜토리얼 19단계, 교실 10수업(값을 바꿔 보며 원리 배우기, `lab.js`), 연습, 둘이 치기, 친구와 온라인(net.js, Firebase 익명 로그인과 Firestore. 규칙은 firestore.rules의 billiards 부분)
- 테스트: `node --test test/*.test.js`, 쿠션과 AI 조정값: `node test/tune.mjs`, 포켓볼 AI끼리: `node test/pool-ai.mjs hard easy 10`, 교실 숫자와 문제 난이도: `node test/lab.mjs`
- 3D 표시는 [three.js](https://threejs.org) (MIT, `vendor/`)

## 소리

모두 [Freesound](https://freesound.org)의 CC0(퍼블릭 도메인) 실제 녹음을 잘라 썼다. 자르는 방법은 `sfx/build.py`.

| 쓰인 곳 | 녹음 | 올린 사람 |
|---|---|---|
| 큐, 삑사리 | [675330](https://freesound.org/s/675330/) | craigsmith |
| 공 | [404519](https://freesound.org/s/404519/), [703529](https://freesound.org/s/703529/) | JNi2, _StudentofSound_ |
| 포켓 | [763601](https://freesound.org/s/763601/), [441857](https://freesound.org/s/441857/) | ChloePieterse, Yarmonics |
| 쿠션 | [404519](https://freesound.org/s/404519/) | JNi2 |
| 카페 소리 | [774539](https://freesound.org/s/774539/), [732984](https://freesound.org/s/732984/), [562863](https://freesound.org/s/562863/), [233281](https://freesound.org/s/233281/), [190941](https://freesound.org/s/190941/) | thadzo, bittermelonheart, buzzatsea, JarredGibb, Hitrison |
| 코인 | [17502](https://freesound.org/s/17502/) | Jace |

### 배경 음악

- [more ice, please?](https://toveno-tea.itch.io/more-ice-please), toveno, CC0. 곡을 되팔거나 자기 곡이라고 하지 말아 달라는 작곡가의 부탁이 있다.
- "Bossa Antigua", "BossaBossa", "Modern Jazz Samba", Kevin MacLeod ([incompetech.com](https://incompetech.com)). [Creative Commons 저작자표시 4.0](https://creativecommons.org/licenses/by/4.0/). 음량을 맞추고 끝의 빈 부분을 잘랐다.

## 배경

상점의 배경은 모두 [Poly Haven](https://polyhaven.com)의 CC0(퍼블릭 도메인) 360도 사진이다. 4096x2048 로 줄여 `room/` 에 두었다.

[라운지](https://polyhaven.com/a/wooden_lounge), [해 뜨는 바닷가](https://polyhaven.com/a/umhlanga_sunrise), [네온 스튜디오](https://polyhaven.com/a/neon_photostudio), [눈 온 광장](https://polyhaven.com/a/blaubeuren_church_square), [무도회장](https://polyhaven.com/a/ballroom), [서커스 공연장](https://polyhaven.com/a/circus_arena), [상하이 야경](https://polyhaven.com/a/shanghai_bund)
