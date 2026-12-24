// 샷마다 나는 소리 목록(시각, r 쿠션 / b 공, 세기): 겹치거나 너무 잦은 소리를 찾는다
import { TABLES, simulate, strike } from '../physics.js?v=8'; import { startLayout } from '../rules.js?v=8';
for (const m of ['four','three']) for (const [phi,V,a] of [[.03,3,0],[.5,2.5,.3],[-.7,4,-.2],[1.4,2,.3]]) { const bs=startLayout(m,0); strike(bs[0],{phi,V,a,b:.1,elev:.04},TABLES[m]); const o=simulate(bs,TABLES[m]); console.log(m,phi,V,o.events.map(e=>`${e.t.toFixed(2)}${e.type[0]}${e.v.toFixed(2)}`).join(' ')); }
