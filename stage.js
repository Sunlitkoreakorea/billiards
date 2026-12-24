import * as THREE from './vendor/three.module.min.js';
import { TABLES } from './physics.js?v=8'; import * as TX from './textures.js?v=15'; import { lookOf } from './looks.js?v=15';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), Std = (o) => new THREE.MeshStandardMaterial(o);
export const P = (x, y, z = 0) => new V3(x, z, -y); // 물리 좌표 → 화면 좌표
const COLORS = [['#f4f0e4', '#c01f2a'], ['#f2b50f', '#b5202a'], ['#b80f1c', '#f3e9d6'], ['#b80f1c', '#f3e9d6']];

// 단면(바깥쪽 거리 d, 높이 h)을 네모 테두리로 두른다
function frame(prof, L, W, mat, uvs = 1) {
  const pos = [], uv = [], C = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; let acc = 0;
  for (let i = 0; i + 1 < prof.length; i++) { const [d0, h0] = prof[i], [d1, h1] = prof[i + 1], len = Math.hypot(d1 - d0, h1 - h0);
    for (let s = 0; s < 4; s++) { const a = C[s], b = C[(s + 1) % 4], q = (c, d, h) => P(c[0] * (L / 2 + d), c[1] * (W / 2 + d), h), v = [q(a, d0, h0), q(b, d0, h0), q(b, d1, h1), q(a, d1, h1)], ln = s % 2 ? W : L;
      const U = [[0, acc], [ln, acc], [ln + d1, acc + len], [-d1, acc + len]]; for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(v[k].x, v[k].y, v[k].z); uv.push(U[k][0] * uvs, U[k][1] * uvs * 4); } }
    acc += len; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

// 포켓 테이블의 판, 쿠션, 나무틀, 포켓
function poolTable(g, T, ct, cm, cm2, wm) {
  const { L, W, railH: H } = T, X = L / 2, Y = W / 2, B = 0.05, top = H + 0.004, PK = T.pockets, mesh = (pos, uv, mat) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.computeVertexNormals(); const m = new THREE.Mesh(q, mat); m.receiveShadow = true; g.add(m); return m; };
  const flat = (shape, z, mat) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 40), mat); m.rotation.x = -Math.PI / 2; m.position.y = z; m.receiveShadow = true; g.add(m); return m; };
  const ribbon = (pts, z0, z1, mat) => { const pos = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], v = [P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1)]; for (const k of [0, 1, 2, 0, 2, 3]) pos.push(v[k].x, v[k].y, v[k].z); } return mesh(pos, null, mat); };
  // 판: 구멍을 뚫는다
  const bed = new THREE.Shape([[-X - 0.13, -Y - 0.13], [X + 0.13, -Y - 0.13], [X + 0.13, Y + 0.13], [-X - 0.13, Y + 0.13]].map((p) => new THREE.Vector2(...p))); const edge = new THREE.Shape(), ring = [], dark = new THREE.MeshBasicMaterial({ color: '#060404', side: THREE.DoubleSide }), leather = Std({ color: '#1b1512', roughness: 0.6, side: THREE.DoubleSide });
  // 나무틀 안쪽 선: 네모에서 포켓 자리만 둥글게 파인다
  const arc = (k, a0, a1) => { const p = PK[k], n = 22, out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([p.x + Math.cos(a) * (p.r + 0.003), p.y + Math.sin(a) * (p.r + 0.003)]); } ring.push(...out); return out; };
  const r = PK[0].r + 0.003, d = B - (PK[2].x - X), h = Math.sqrt(r * r - d * d), al = Math.atan2(-h, d), be = Math.atan2(d, -h), e = B - 0.06, sa = Math.asin(e / r), cut = [];
  cut.push(arc(2, -be, -al)); cut.push(arc(5, al, be)); cut.push(arc(4, sa, Math.PI - sa)); cut.push(arc(3, Math.PI - be, Math.PI - al)); cut.push(arc(0, Math.PI + al, Math.PI + be)); cut.push(arc(1, Math.PI + sa, 2 * Math.PI - sa)); ring.push(ring[0]);
  const hole = (cx, cy, rr) => { const q = new THREE.Path(); q.absarc(cx, cy, rr, 0, Math.PI * 2, true); return q; }; for (const p of PK) bed.holes.push(hole(p.x, p.y, p.r + 0.003));
  ct.repeat.set(7, 7); flat(bed, 0, cm);
  const O = 0.15, q = 0.0005, o = [[X + O, -Y - O + q], [X + O, Y + O - q], [X + O - q, Y + O], [-X - O + q, Y + O], [-X - O, Y + O - q], [-X - O, -Y - O + q], [-X - O + q, -Y - O], [X + O - q, -Y - O]]; o.forEach(([x, y], i) => (i ? edge.lineTo(x, y) : edge.moveTo(x, y))); edge.closePath(); edge.holes.push(new THREE.Path(ring.map((p) => new THREE.Vector2(...p)).reverse())); flat(edge, top, wm).castShadow = true;
  ribbon(ring, 0, top, leather);
  PK.forEach((p, k) => { const c = Array.from({ length: 41 }, (_, i) => [p.x + Math.cos(i / 20 * Math.PI) * (p.r + 0.003), p.y + Math.sin(i / 20 * Math.PI) * (p.r + 0.003)]); ribbon(c, -0.045, 0.0002, dark); const b = new THREE.Mesh(new THREE.CircleGeometry(p.r + 0.003, 32), dark); b.rotation.x = -Math.PI / 2; b.position.copy(P(p.x, p.y, -0.045)); g.add(b); });
  for (const c of cut) { const pos = []; for (let i = 0; i + 1 < c.length; i++) { const p = PK.reduce((a, b) => (Math.hypot(b.x - c[i][0], b.y - c[i][1]) < Math.hypot(a.x - c[i][0], a.y - c[i][1]) ? b : a)), w = 1.16, f = (v) => [p.x + (v[0] - p.x) * w, p.y + (v[1] - p.y) * w], v = [c[i], c[i + 1], f(c[i + 1]), f(c[i])].map(([x, y]) => P(x, y, top + 0.0008)); for (const k of [0, 1, 2, 0, 2, 3]) pos.push(v[k].x, v[k].y, v[k].z); } mesh(pos, null, leather); }
  // 쿠션 여섯 토막: 끝을 포켓 각도로 자른다
  const prof = [[0.02, 0], [0.012, H - 0.012], [0, H - 0.002], [0.003, H + 0.001], [B, H + 0.003]], { g: G, m: M, corner, side } = T.jaw, kc = 1 / Math.tan(corner), ks = 1 / Math.tan(side), pos = [], uv = [];
  const cush = (x0, y0, x1, y1, ox, oy, k0, k1) => { const len = Math.hypot(x1 - x0, y1 - y0), tx = (x1 - x0) / len, ty = (y1 - y0) / len, at = (e, [d, z]) => { const u = e ? len + d * k1 : -d * k0; return [P(x0 + tx * u + ox * d, y0 + ty * u + oy * d, z), u, d + z]; }, tri = (a, b, c) => { for (const v of [a, b, c]) { pos.push(v[0].x, v[0].y, v[0].z); uv.push(v[1] * 7, v[2] * 7); } };
    for (let i = 0; i + 1 < prof.length; i++) { const a = at(0, prof[i]), b = at(1, prof[i]), c = at(1, prof[i + 1]), d = at(0, prof[i + 1]); tri(a, b, c); tri(a, c, d); } for (const e of [0, 1]) { const f = at(e, [B, 0]); for (let i = 0; i + 1 < prof.length; i++) tri(f, at(e, prof[i]), at(e, prof[i + 1])); } };
  for (const j of [-1, 1]) { cush(-X + G, j * Y, -M, j * Y, 0, j, kc, ks); cush(M, j * Y, X - G, j * Y, 0, j, ks, kc); } for (const i of [-1, 1]) cush(i * X, -Y + G, i * X, Y - G, i, 0, kc, kc); cm2.map.repeat.set(1, 1); cm2.side = THREE.DoubleSide; mesh(pos, uv, cm2).castShadow = true;
  g.add(frame([[O, top], [0.16, H - 0.001], [0.166, H - 0.014], [0.166, -0.07], [0.13, -0.1], [B, -0.19], [0, -0.19]], L, W, wm));
}

export function makeCue(s) {
  const g = new THREE.Group(), part = (y0, y1, r0, r1, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 28, 1), mat); m.position.y = (y0 + y1) / 2; m.castShadow = true; g.add(m); return m; };
  part(0, 0.006, 0.0056, 0.0059, Std({ color: '#3c6f9c', roughness: 1 })); part(0.006, 0.022, 0.0059, 0.0061, Std({ color: '#f3efe4', roughness: 0.35 }));
  part(0.022, 0.7, 0.0061, 0.0102, s.shaft === 'carbon' ? Std({ color: '#17181b', roughness: 0.28, metalness: 0.4 }) : Std({ map: TX.tex(vert(TX.wood('#e6c993', '#b98d50', 512, 128, 50))), color: '#c9c0b4', roughness: 0.4 }));
  part(0.7, 0.722, 0.0104, 0.0106, Std({ color: s.ring, roughness: 0.2, metalness: 0.85 }));
  const t = TX.butt(s); t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.y = -1; t.offset.y = 1; part(0.722, 1.4, 0.0106, 0.0145, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 }));
  part(1.4, 1.42, 0.0145, 0.0135, Std({ color: '#111', roughness: 0.9 })); return g;
}
function vert(c) { const d = document.createElement('canvas'); d.width = c.height; d.height = c.width; const g = d.getContext('2d'); g.translate(d.width, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); return d; }

export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.dpr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.q = 'auto'; this.cam = new THREE.PerspectiveCamera(42, 1, 0.02, 40); this.pos = new V3(2, 1, 2); this.look = new V3(); this.up = new V3(0, 1, 0); this.tex = {}; this.skin = { ball: 'dots', cloth: 'basic', rail: 'basic', room: 'hall' };
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0b0807'); this.balls = []; this.env(); this.room(); this.shopScene(); this.resize(); addEventListener('resize', () => this.resize());
  }
  env(photo, turn = 0) { // 공에 비칠 조명과 방
    const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    if (photo) { const m = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 24).scale(1, 1, -1), new THREE.MeshBasicMaterial({ map: photo })); m.rotation.y = turn; s.add(m); } else box(12, 7, 10, 0, 2, 0, '#2a1a12', 0.5); for (const x of [-1.1, 0, 1.1]) box(0.75, 0.03, 0.55, x, 1.5, 0, '#fff1d8', 26); box(5, 0.02, 3, 0, -0.35, 0, lookOf('cloth', this.skin.cloth).c || '#12406e', 0.9); this.envMap?.dispose();
    const pm = new THREE.PMREMGenerator(this.r); this.envMap = pm.fromScene(s, 0.012, 0.05, 30).texture; pm.dispose(); this.scene.environment = this.envMap; if (this.shop) this.shop.environment = this.envMap; this.scene.environmentIntensity = 0.55;
  }
  room() {
    const S = this.scene, hall = this.hall = new THREE.Group(), add = (m, x, y, z) => { m.position.set(x, y, z); hall.add(m); return m; }, F = -0.8; S.add(hall);
    const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 10), Std({ map: TX.tex(TX.wood('#4a2d1c', '#1c0d06', 1024, 512, 200), 5, 6), color: '#7a7068', roughness: 0.55 })), 0, F, 0); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
    const wt = TX.wall(); for (const [w, x, z, ry] of [[12, 0, -5, 0], [12, 0, 5, Math.PI], [10, -6, 0, Math.PI / 2], [10, 6, 0, -Math.PI / 2]]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, 3.4), new THREE.MeshBasicMaterial({ map: wt, color: '#d6c6ba' })), x, F + 1.7, z); m.rotation.y = ry; }
    const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshBasicMaterial({ color: '#0c0908' })), 0, F + 3.4, 0); ceil.rotation.x = Math.PI / 2;
    // 옆 테이블들
    const wd = Std({ color: '#4a2817', roughness: 0.5, emissive: '#1c0e07' }), lampM = new THREE.MeshBasicMaterial({ color: '#ffe6bd' });
    for (const [x, z] of [[-3.1, -3.5], [2.2, -3.5], [-2.2, 3.5], [3.1, 3.5]]) { add(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 1.55), wd), x, -0.06, z); add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.01, 1.2), new THREE.MeshBasicMaterial({ color: '#0e3f63' })), x, 0.03, z); add(new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 0.9), wd), x, -0.45, z); add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.3), lampM), x, 1.45, z); }
    // 조명
    this.lamp = new THREE.Group(); for (const x of [-0.75, 0, 0.75]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.5), Std({ color: '#15110f', roughness: 0.4 })), e = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ color: '#fff4e0' })); h.position.set(x, 1.4, 0); e.position.set(x, 1.373, 0); e.rotation.x = Math.PI / 2; this.lamp.add(h, e); } hall.add(this.lamp);
    for (const x of [-0.72, 0.72]) { const l = new THREE.SpotLight('#fff0d9', 3.6, 6, 1.15, 0.7, 1.6); l.position.set(x, 1.7, 0); l.target.position.set(x * 0.9, 0, 0); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = 0.4; l.shadow.camera.far = 3.2; l.shadow.radius = 5; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.004; S.add(l, l.target); }
    S.add(new THREE.HemisphereLight('#ffe9cf', '#5a7a80', 0.75));
    this.paths = new THREE.Group(); S.add(this.paths); this.pathM = ['#ffffff', '#ff8d80', '#ffe08a', '#ffd21f', '#ffffff'].map((c, i) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: i === 4 ? 0.22 : 0.75, depthWrite: false, side: THREE.DoubleSide }));
    this.ghost = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.28, depthWrite: false })); this.ghost.visible = false; S.add(this.ghost);
  }
  // 사진을 땅이 있는 공간으로 편다: 눈높이보다 아래쪽은 바닥에 눕힌다
  async setRoom(id) {
    if (this.roomId === id) return; this.roomId = id; const r = lookOf('room', id); if (!r.eye) { this.dropRoom(); this.hall.visible = true; this.env(); return; }
    let t; try { t = await new THREE.TextureLoader().loadAsync(new URL(`./room/${id}.jpg`, import.meta.url).href); } catch { if (this.roomId === id) this.roomId = null; return; } if (this.roomId !== id) return t.dispose();
    this.dropRoom(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const R = 14, h = r.eye, g = new THREE.SphereGeometry(R, 160, 80).scale(1, 1, -1), p = g.attributes.position, v = new V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y < 0) { const y1 = -h * 1.5, f = v.y < y1 ? -h / v.y : 1 - v.y * v.y / (3 * y1 * y1); v.multiplyScalar(f); p.setXYZ(i, v.x, v.y, v.z); } }
    const m = this.photo = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, depthWrite: false })); m.renderOrder = -2; m.position.y = h - 0.8; m.rotation.y = r.turn || 0;
    const T = TABLES.three, s = new THREE.Mesh(new THREE.PlaneGeometry(T.L * 1.9, T.W * 2.3), new THREE.MeshBasicMaterial({ map: this.blobT ??= TX.blob(), transparent: true, opacity: 0.9, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = -0.795; s.renderOrder = -1; m.userData.s = s; this.scene.add(m, s); this.hall.visible = false; this.env(t, r.turn || 0);
  }
  dropRoom() { const m = this.photo; if (!m) return; this.photo = null; this.scene.remove(m, m.userData.s); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); m.userData.s.geometry.dispose(); m.userData.s.material.dispose(); }
  setSkin(k) { const o = this.skin; this.skin = { ...k }; if (o.ball !== k.ball) { for (const c in this.tex) this.tex[c].dispose(); this.tex = {}; } this.setRoom(k.room); if (o.cloth !== k.cloth || o.rail !== k.rail) { const m = this.mode; this.mode = null; if (m) this.setTable(m); } }
  setTable(mode) {
    if (this.mode === mode) return; this.mode = mode; if (this.table) { this.scene.remove(this.table); this.table.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
    const T = this.T = TABLES[mode], g = this.table = new THREE.Group(), { L, W, railH: H } = T, rl = lookOf('rail', this.skin.rail), col = lookOf('cloth', this.skin.cloth).c || (mode === 'four' ? '#04804a' : mode === 'pool' ? '#0a6f78' : '#0560b4'), pool = mode === 'pool';
    const ct = TX.cloth(col); ct.repeat.set(L * 7, W * 7); const cm = new THREE.MeshPhysicalMaterial({ map: ct, color: '#8c8c8c', specularIntensity: 0.15, roughness: 1, sheen: 0.08, sheenRoughness: 0.5, sheenColor: new THREE.Color(col), envMapIntensity: 0.35 });
    if (!pool) { const bed = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.08, W + 0.08), cm); bed.rotation.x = -Math.PI / 2; bed.receiveShadow = true; g.add(bed); }
    const c2 = ct.clone(); c2.repeat.set(7, 1.75); const cm2 = cm.clone(); cm2.map = c2; cm2.emissive = new THREE.Color(col); cm2.emissiveIntensity = 0.16; if (!pool) g.add(frame([[0.02, 0], [0.012, H - 0.012], [0, H - 0.002], [0.003, H + 0.001], [0.05, H + 0.003]], L, W, cm2));
    const wm = new THREE.MeshPhysicalMaterial(rl.w ? { map: TX.tex(TX.wood(...rl.w), 0.8, 1.6), roughness: 0.33, clearcoat: 0.6, clearcoatRoughness: 0.15 } : { color: rl.c, roughness: rl.rough, metalness: rl.metal || 0, clearcoat: rl.metal ? 0 : 0.8, clearcoatRoughness: 0.1, envMapIntensity: rl.metal ? 1.6 : 1 });
    if (pool) poolTable(g, T, ct, cm, cm2, wm); else g.add(frame([[0.05, H - 0.004], [0.052, H + 0.004], [0.15, H + 0.004], [0.16, H - 0.001], [0.166, H - 0.014], [0.166, -0.07], [0.13, -0.1], [0.05, -0.19], [0.0, -0.19]], L, W, wm));
    const base = new THREE.Mesh(new THREE.BoxGeometry(L - 0.5, 0.45, W - 0.35), wm); base.position.y = -0.4; base.castShadow = true; g.add(base); for (const x of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, W - 0.15), wm); f.position.set(x * (L / 2 - 0.5), -0.7, 0); g.add(f); }
    const dg = new THREE.CircleGeometry(0.0055, 20), dm = Std({ color: rl.c ? '#1a1512' : '#f3ead6', roughness: 0.3 }), dot = (x, y) => { const m = new THREE.Mesh(dg, dm); m.rotation.x = -Math.PI / 2; m.position.copy(P(x, y, H + 0.0046)); g.add(m); };
    for (let i = 0; i <= 8; i++) if (!pool || i % 4) for (const s of [-1, 1]) dot(-L / 2 + i * L / 8, s * (W / 2 + 0.09)); for (let i = 0; i <= 4; i++) if (!pool || i % 4) for (const s of [-1, 1]) dot(s * (L / 2 + 0.09), -W / 2 + i * W / 4);
    this.scene.add(g); this.setBalls([]);
  }
  setBalls(colors) {
    for (const b of this.balls) { this.scene.remove(b.m, b.s); b.m.geometry.dispose(); b.m.material.dispose(); } const R = this.T.R; this.blobT ??= TX.blob();
    const st = this.skin.ball; this.balls = colors.map((c) => { const map = this.tex[c] ??= c < 100 ? TX.ballTex(...COLORS[c], st) : TX.numTex(c - 100, st), m = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), new THREE.MeshPhysicalMaterial({ map, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1, ...(st === 'metal' ? { metalness: 0.7, roughness: 0.24, envMapIntensity: 3.2, clearcoat: 0.4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12 } : st === 'neon' ? { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 1.1 } : {}) })); m.castShadow = true; m.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0));
      const neon = st === 'neon', col = c < 100 ? COLORS[c][0] : TX.POOL[c > 108 ? c - 108 : c - 100], s = new THREE.Mesh(new THREE.PlaneGeometry(R * (neon ? 9 : 2.5), R * (neon ? 9 : 2.5)), new THREE.MeshBasicMaterial({ ...(neon ? { map: this.glowT ??= TX.glow(), color: c === 108 ? '#5a5a78' : col, blending: THREE.AdditiveBlending, opacity: 0.5 } : { map: this.blobT }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); s.rotation.x = -Math.PI / 2; this.scene.add(m, s); return { m, s }; });
  }
  place(bs, now) { bs.forEach((b, i) => { const o = this.balls[i]; if (b.p) { // 빠진 공은 구멍으로 떨어뜨리고 감춘다
      o.s.visible = false; o.z = now || o.z === undefined ? -1 : o.z - 0.004 + o.z * 0.12; if (o.z < -0.1) o.m.visible = false; else { o.m.position.lerp(P(b.x, b.y, this.T.R + o.z), 0.35); o.m.position.y = this.T.R + o.z; } return; }
    o.z = 0; o.m.visible = o.s.visible = true; o.m.position.copy(P(b.x, b.y, this.T.R)); o.s.position.copy(P(b.x, b.y, 0.0006)); }); }
  spin(bs, dt) { const q = new THREE.Quaternion(), a = new V3(); bs.forEach((b, i) => { a.set(b.wx, b.wz, -b.wy); const w = a.length(); if (w > 1e-4) this.balls[i].m.quaternion.premultiply(q.setFromAxisAngle(a.divideScalar(w), w * dt)); }); }
  setCue(spec) { if (this.cueId === spec.id) return; this.cueId = spec.id; if (this.cue) this.scene.remove(this.cue); this.cue = makeCue(spec); this.scene.add(this.cue); }
  poseCue(ball, s, gap, lift = 0) { // 큐 끝이 당점을 향하게
    const R = this.T.R, ce = Math.cos(s.elev), se = Math.sin(s.elev), q = [Math.cos(s.phi) * ce, Math.sin(s.phi) * ce, -se], r = [Math.sin(s.phi), -Math.cos(s.phi), 0], u = [Math.cos(s.phi) * se, Math.sin(s.phi) * se, ce], c = Math.sqrt(Math.max(0, 1 - s.a * s.a - s.b * s.b));
    const p = [0, 1, 2].map((i) => R * (-c * q[i] + s.a * r[i] + s.b * u[i]) - q[i] * gap); this.cue.position.copy(P(ball.x + p[0], ball.y + p[1], R + p[2] + lift)); this.cue.quaternion.setFromUnitVectors(new V3(0, 1, 0), P(-q[0], -q[1], -q[2]));
  }
  showTarget(t) { // 목표 원 {x, y, r, c}
    if (this.ring) { this.ring.geometry.dispose(); this.ring.material.dispose(); this.scene3(this.ring, 0); this.ring = null; } if (!t) return;
    const m = this.ring = new THREE.Mesh(new THREE.RingGeometry(t.r - 0.007, t.r, 48), new THREE.MeshBasicMaterial({ color: t.c, transparent: true, opacity: 0.95, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(P(t.x, t.y, 0.0018)); this.scene3(m, 1); }
  scene3(m, on) { const s = this.paths.parent; on ? s.add(m) : s.remove(m); }
  showPaths(list, ghost, w = 0.0032) { // list: [{pts:[[x,y]..], c}]
    for (const m of [...this.paths.children]) { m.geometry.dispose(); this.paths.remove(m); } this.ghost.visible = !!ghost; if (ghost) { this.ghost.scale.setScalar(this.T.R * 0.995); this.ghost.position.copy(P(ghost[0], ghost[1], this.T.R)); }
    for (const { pts, c } of list) { const pos = []; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], d = Math.hypot(x1 - x0, y1 - y0); if (d < 1e-6) continue; const nx = -(y1 - y0) / d * w, ny = (x1 - x0) / d * w, v = [P(x0 + nx, y0 + ny, 0.0015), P(x0 - nx, y0 - ny, 0.0015), P(x1 + nx, y1 + ny, 0.0015), P(x1 - nx, y1 - ny, 0.0015)]; for (const k of [0, 1, 2, 2, 1, 3]) pos.push(v[k].x, v[k].y, v[k].z); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.paths.add(new THREE.Mesh(g, this.pathM[c])); }
  }
  shopScene() { const s = this.shop = new THREE.Scene(); s.background = new THREE.Color('#120d0b'); s.environment = this.envMap; s.environmentIntensity = 0.9; const l = new THREE.DirectionalLight('#fff0dc', 2.6); l.position.set(1, 2, 3); s.add(l); this.shopCam = new THREE.PerspectiveCamera(30, 1, 0.01, 20); this.shopG = new THREE.Group(); s.add(this.shopG); }
  shopCue(spec) { this.shopG.clear(); const c = makeCue(spec); this.shopSpin = c; c.position.y = -0.71; const h = new THREE.Group(); h.add(c); this.shopHold = h; this.shopG.add(h); }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.aspect = w / h; this.cam.aspect = w / h; this.cam.fov = w < h ? 58 : 42; this.cam.updateProjectionMatrix(); }
  moveCam(pos, look, k, up = UP) { this.pos.lerp(pos, k); this.look.lerp(look, k); this.up.lerp(up, k); this.cam.position.copy(this.pos); this.cam.up.copy(this.up).normalize(); this.cam.lookAt(this.look); }
  pick(x, y) { const v = new V3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(this.cam).sub(this.cam.position), k = (this.T.R - this.cam.position.y) / v.y; return [this.cam.position.x + v.x * k, -(this.cam.position.z + v.z * k)]; }
  topView(phi) { // 바로 위에서. 가로 화면은 테이블을 눕히고 세로 화면은 세운다. 치는 쪽이 아래로 오게 방향을 고른다
    const wide = this.aspect >= 1, L = this.T.L + 0.4, W = this.T.W + 0.4, t = Math.tan(this.cam.fov * Math.PI / 360), h = wide ? Math.max(W / 2 / t, L / 2 / t / this.aspect) : Math.max(L / 2 / t, W / 2 / t / this.aspect);
    const s = (wide ? Math.sin(phi) : Math.cos(phi)) < 0 ? -1 : 1; return { h: h * 1.1, up: wide ? P(0, s) : P(s, 0) };
  }
  setQuality(q) { if (q === this.q) return; const n = q === 'low' ? 1024 : 2048, r = devicePixelRatio || 1; this.q = q; this.slow = 0; this.dpr = q === 'low' ? Math.max(0.75, r * 0.5) : Math.min(r, 2); this.r.shadowMap.needsUpdate = true; this.scene.traverse((l) => { if (l.isSpotLight && l.castShadow) { l.shadow.mapSize.set(n, n); l.shadow.map?.dispose(); l.shadow.map = null; } }); this.resize(); }
  perf(dt) { if (this.q !== 'auto' || document.hidden || dt > 0.2) return; this.slow = this.slow * 0.97 + dt * 0.03; if (this.slow > 0.026 && this.dpr > 0.8) { this.dpr = Math.max(0.75, this.dpr * 0.82); this.slow = 0.014; this.resize(); } }
  render(shop, t) {
    if (shop) { const p = this.aspect < 1, c = this.shopCam; c.aspect = this.aspect; c.position.set(0, 0, p ? 2.7 : 2.5); const w = innerWidth, h = innerHeight; if (p) c.setViewOffset(w, h, 0, -h * 0.085, w, h); else c.setViewOffset(w, h, -w * 0.19, h * 0.1, w, h); c.updateProjectionMatrix(); this.shopHold.rotation.y = t * 0.6; this.shopG.rotation.z = p ? -1.15 : -1.05; this.shopG.scale.setScalar(p ? 0.42 : 0.8); this.r.render(this.shop, c); return; }
    this.lamp.visible = this.cam.position.y < 1.05; if (this.side) { const w = innerWidth, h = innerHeight; if (this.aspect < 1) this.cam.setViewOffset(w, h, 0, -h * 0.17, w, h); else this.cam.setViewOffset(w, h, -w * 0.17, 0, w, h); } else if (this.cam.view?.enabled) this.cam.clearViewOffset(); this.r.render(this.scene, this.cam);
  }
}
