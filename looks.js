// 꾸미기 물건. 모양만 바뀌고 공의 움직임은 그대로다
export const LOOKS = {
  ball: [
    { id: 'dots', name: '점박이', price: 0 }, { id: 'plain', name: '민무늬', price: 200 }, { id: 'band', name: '두 줄', price: 500 }, { id: 'star', name: '별', price: 900 },
    { id: 'marble', name: '대리석', price: 1800 }, { id: 'metal', name: '메탈', price: 3500 }, { id: 'neon', name: '네온', price: 5000 }],
  cloth: [ // c 가 없으면 종목마다 원래 색
    { id: 'basic', name: '기본', price: 0 }, { id: 'green', name: '초록', price: 200, c: '#0b6b3a' }, { id: 'blue', name: '파랑', price: 200, c: '#0560b4' }, { id: 'gray', name: '회색', price: 500, c: '#5a6068' },
    { id: 'purple', name: '보라', price: 800, c: '#4b2a8a' }, { id: 'pink', name: '분홍', price: 1000, c: '#c2557f' }, { id: 'camel', name: '카멜', price: 1200, c: '#8f6a40' }, { id: 'black', name: '검정', price: 2000, c: '#2b2e35' }],
  rail: [
    { id: 'basic', name: '마호가니', price: 0, w: ['#5b2c18', '#1f0a04'] }, { id: 'oak', name: '참나무', price: 300, w: ['#b07a42', '#6a3f1a'] }, { id: 'walnut', name: '월넛', price: 600, w: ['#4a3222', '#1a0e07'] }, { id: 'ebony', name: '흑단', price: 1200, w: ['#1a1513', '#000000'] },
    { id: 'white', name: '흰 래커', price: 1800, c: '#e9e6df', rough: 0.18 }, { id: 'steel', name: '스틸', price: 2800, c: '#b9c0c8', rough: 0.3, metal: 0.45 }, { id: 'gold', name: '골드', price: 6000, c: '#e0a830', rough: 0.25, metal: 0.45 }],
  room: [ // eye = 사진을 찍은 높이(m)
    { id: 'hall', name: '당구장', price: 0 }, { id: 'lounge', name: '라운지', price: 800, eye: 1.6 }, { id: 'beach', name: '해 뜨는 바닷가', price: 1200, eye: 1.6 }, { id: 'neon', name: '네온 스튜디오', price: 1800, eye: 1.6 },
    { id: 'snow', name: '눈 온 광장', price: 2500, eye: 1.7 }, { id: 'ballroom', name: '무도회장', price: 3200, eye: 1.7 }, { id: 'circus', name: '서커스 공연장', price: 4000, eye: 2.4 }, { id: 'shanghai', name: '상하이 야경', price: 5000, eye: 1.7 }],
};
export const TABS = { cue: '큐', ball: '공', cloth: '천', rail: '나무틀', room: '배경' };
export const lookOf = (kind, id) => LOOKS[kind].find((o) => o.id === id) || LOOKS[kind][0];
