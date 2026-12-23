// limit = 미끄러지지 않는 당점 한계(반지름의 비), end = 공 대비 앞쪽 무게의 비(클수록 수구가 덜 밀린다), vmax = 큐 속도
export const CUES = [
  { id: 'house',  name: '하우스 큐', price: 0,    vmax: 4.9, limit: 0.50, end: 18, wood: '#8a5a32', grain: '#4a2a12', points: 0, veneer: [], wrap: '#1d1a18', ring: '#c9b48a' },
  { id: 'maple',  name: '메이플',    price: 300,  vmax: 5.0, limit: 0.51, end: 21, wood: '#d9b27a', grain: '#8a5c2c', points: 4, veneer: ['#5a2d18', '#d9b27a', '#7a3f20'], wrap: '#39424a', ring: '#efe6d2' },
  { id: 'navy',   name: '네이비',    price: 700,  vmax: 5.1, limit: 0.52, end: 23, wood: '#1f3358', grain: '#0b1630', points: 4, veneer: ['#e9e2d0', '#1f3358', '#c8a24a'], wrap: '#e4ddcc', ring: '#d8d8dc' },
  { id: 'rose',   name: '로즈우드',  price: 1200, vmax: 5.2, limit: 0.53, end: 26, wood: '#6b2a1c', grain: '#2a0c07', points: 6, veneer: ['#e8c98a', '#2a120c', '#e8c98a', '#6b2a1c'], wrap: '#231713', ring: '#d8b25a' },
  { id: 'green',  name: '에메랄드',  price: 2000, vmax: 5.35, limit: 0.54, end: 29, wood: '#0f4a3a', grain: '#04211a', points: 6, veneer: ['#d9b554', '#0a2d24', '#eee6d0', '#0f4a3a'], wrap: '#0c1512', ring: '#d9b554', inlay: '#eee6d0' },
  { id: 'ebony',  name: '흑단',      price: 3200, vmax: 5.5, limit: 0.55, end: 32, wood: '#1b1614', grain: '#000000', points: 8, veneer: ['#f0e8d8', '#1b1614', '#a8322a', '#1b1614'], wrap: '#2a2422', ring: '#e9e2d4', inlay: '#f0e8d8' },
  { id: 'red',    name: '카본 레드', price: 5000, vmax: 5.65, limit: 0.56, end: 37, wood: '#8e1420', grain: '#30040a', points: 8, veneer: ['#101012', '#c9ccd2', '#101012', '#8e1420'], wrap: '#141416', ring: '#c9ccd2', inlay: '#c9ccd2', shaft: 'carbon' },
  { id: 'pearl',  name: '펄 마스터', price: 8000, vmax: 5.8, limit: 0.57, end: 42, wood: '#e9e4da', grain: '#b3a68e', points: 8, veneer: ['#1a2a4a', '#d8b04a', '#1a2a4a', '#e9e4da'], wrap: '#1a2a4a', ring: '#d8b04a', inlay: '#d8b04a', shaft: 'carbon' },
];
export const stat = (c) => ({ '힘': (c.vmax - 4.5) / 1.4, '회전': (c.limit - 0.47) / 0.11, '정확도': (c.end - 10) / 34 });
