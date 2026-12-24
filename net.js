// 친구와 온라인 대전. 방 문서 하나(billiards/{코드})에 마지막 샷과 판 상태를 담고, 겨누는 모습은 live/{uid} 로 보낸다.
// 친 사람이 계산한 공의 움직임을 그대로 보내므로 두 화면이 어긋나지 않는다.
import { TABLES, advance, cloneBall } from './physics.js?v=8';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, signInAnonymously, connectAuthEmulator, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { initializeFirestore, connectFirestoreEmulator, doc, setDoc, updateDoc, onSnapshot, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const EMU = new URLSearchParams(location.search).has('emu');
const app = initializeApp(EMU ? { apiKey: 'demo-key', authDomain: 'demo-party.firebaseapp.com', projectId: 'demo-party' } : { apiKey: 'AIzaSyAoOsrrqFrtjBGLxplsEfmf4XIVkDDsJfc', authDomain: 'final-planner-4f551.firebaseapp.com', projectId: 'final-planner-4f551' });
const auth = getAuth(app), db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
if (EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }

let uid = null, code = null, me = -1, unsub = [], beat = 0, aimT = 0, aimLast = '', aimAt = 0, seen = 0;
const ref = () => doc(db, 'billiards', code), ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', GONE = 90000;
async function signIn() { if (uid) return; await setPersistence(auth, EMU ? browserSessionPersistence : browserLocalPersistence); await auth.authStateReady(); if (!auth.currentUser) await signInAnonymously(auth); uid = auth.currentUser.uid; }
export function errText(e) { const c = String(e?.code || e?.message || e); return /permission-denied/.test(c) ? '서버 규칙이 아직 없어요' : /admin-restricted|operation-not-allowed/.test(c) ? '익명 로그인이 꺼져 있어요' : /unavailable|network|offline/.test(c) ? '연결이 끊겼어요' : e?.message || c; }

// 공 배열과 샷을 짧은 글자로
const K = ['x', 'y', 'vx', 'vy', 'wx', 'wy', 'wz', 's', 'ax', 'ay', 'ux', 'uy'], r6 = (v) => +(+v).toPrecision(7);
const packB = (bs) => bs.map((b) => K.map((k) => r6(b[k]))), unpackB = (a) => a.map((v) => { const b = { te: Infinity }; K.forEach((k, i) => (b[k] = v[i])); return b; });
export const packShot = (by, mode, shot, miss, o) => JSON.stringify({ by, mode, shot, miss, dur: o.duration, f: o.frames.map((f) => [r6(f.t), (f.ch || f.balls.map((_, i) => i)).map((i) => [i, f.balls[i].p ? 1 : 0, ...packB([f.balls[i]])[0]])]), e: o.events });
export const unpackShot = (s) => { const d = JSON.parse(s), frames = []; for (const [t, ch] of d.f) { const last = frames[frames.length - 1], balls = last ? last.balls.map((b) => { const c = cloneBall(b); if (!c.p) advance(c, t - last.t, TABLES[d.mode]); return c; }) : []; for (const [i, p, ...v] of ch) { balls[i] = unpackB([v])[0]; if (p) balls[i].p = 1; } frames.push({ t, balls }); } return { by: d.by, shot: d.shot, miss: d.miss, out: { duration: d.dur, events: d.e, frames, balls: frames[frames.length - 1].balls } }; };
export const packState = (s) => JSON.stringify({ balls: s.balls.map((b) => (b.p ? 0 : [r6(b.x), r6(b.y)])), score: s.score, inning: s.inning, first: s.first, grp: s.grp || null, brk: !!s.brk, hand: s.hand || '', win: s.win ?? -1 });

export async function create({ mode, name, cue, turn, st }) {
  await signIn();
  for (let i = 0; i < 10; i++) {
    code = Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => ABC[x % 32]).join('');
    const ok = await runTransaction(db, async (t) => { if ((await t.get(ref())).exists()) return false; t.set(ref(), { mode, p: [uid, ''], names: [name, ''], cues: [cue, ''], n: 0, turn, st, shot: '', phase: 'wait', left: -1, at: serverTimestamp() }); return true; });
    if (ok) { me = 0; return code; }
  }
  throw new Error('방을 만들지 못했어요');
}
export async function join(c, name, cue) { // 이미 있던 자리면 이어서 한다
  await signIn(); code = c;
  me = await runTransaction(db, async (t) => {
    const s = await t.get(ref()); if (!s.exists()) throw new Error('없는 방이에요'); const d = s.data(), i = d.p.indexOf(uid); if (d.left >= 0) throw new Error('끝난 방이에요'); if (i >= 0) return i; if (d.p[1]) throw new Error('자리가 찼어요');
    t.update(ref(), { p: [d.p[0], uid], names: [d.names[0], name], cues: [d.cues[0], cue], phase: 'play', at: serverTimestamp() }); return 1;
  });
  return me;
}
export function watch(onRoom, onAim, onGone, onErr) { // 방, 상대가 겨누는 모습, 상대가 끊겼는지
  stop(); let other = null, gone = false; seen = Date.now(); const check = () => { const g = !!other && Date.now() - seen > GONE; if (g !== gone) onGone(gone = g); };
  unsub.push(onSnapshot(ref(), (s) => { const d = s.data(); if (!d || s.metadata.hasPendingWrites) return; const o = d.p[1 - me]; if (o && !other) { other = o; seen = Date.now(); unsub.push(onSnapshot(doc(db, 'billiards', code, 'live', o), (l) => { const v = l.data(); if (v) { seen = Date.now(); check(); onAim(v); } }, () => {})); } onRoom(d, me); }, onErr));
  const ping = () => { if (Date.now() - aimAt > 20000) sendAim(null); check(); }; ping(); beat = setInterval(ping, 10000);
}
const writeAim = (d) => { aimAt = Date.now(); setDoc(doc(db, 'billiards', code, 'live', uid), { ...d, at: serverTimestamp() }).catch(() => {}); };
let pose = { n: -1, phi: 0, a: 0, b: 0, lift: 0 };
export function sendAim(d) { // 움직였을 때만, 1.2초에 한 번
  if (!code) return; if (d) { const k = JSON.stringify(d); if (k === aimLast) return; aimLast = k; pose = d; } else return writeAim(pose);
  if (!aimT) aimT = setTimeout(() => { aimT = 0; if (code) writeAim(pose); }, Math.max(0, 1200 - (Date.now() - aimAt)));
}
export const sendShot = (n, turn, st, shot, over) => updateDoc(ref(), { n, turn, st, shot, phase: over ? 'end' : 'play', at: serverTimestamp() });
export const rematch = (n, turn, st) => runTransaction(db, async (t) => { const d = (await t.get(ref())).data(); if (d.phase === 'end' && d.left < 0) t.update(ref(), { n: n + 1, turn, st, shot: '', phase: 'play', at: serverTimestamp() }); });
function stop() { unsub.forEach((f) => f()); unsub = []; clearInterval(beat); clearTimeout(aimT); aimT = 0; aimLast = ''; }
export function leave() { if (code && me >= 0) updateDoc(ref(), { left: me, at: serverTimestamp() }).catch(() => {}); stop(); code = null; me = -1; }
