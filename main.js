import * as THREE from './vendor/three.module.min.js';
import { Stage, P } from './stage.js?v=4'; import { TABLES, makeBall, cloneBall, strike, simulate, advance, minElev } from './physics.js';
import { MODES, startLayout, judge } from './rules.js'; import { LEVELS, plan } from './ai.js'; import { CUES, stat } from './cues.js'; import { STEPS, groupOf } from './tutorial.js?v=3'; import * as SND from './sound.js?v=4';
const $ = (s) => document.querySelector(s), KEY = 'billiards/v1', V3 = THREE.Vector3, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const save = Object.assign({ coins: 0, owned: ['house'], cue: 'house', mode: 'four', tut: [], sound: true, music: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} $('#coins b').textContent = save.coins.toLocaleString(); };
const myCue = () => CUES.find((c) => c.id === save.cue) || CUES[0], AICUE = { easy: 'maple', mid: 'rose', hard: 'ebony' };
const stage = new Stage($('#c'));
const S = { screen: 'home', kind: null, mode: save.mode, balls: [], colors: [], turn: 0, score: [0, 0], inning: 1, phase: 'idle', phi: 0, pitch: 0.2, a: 0, b: 0, lift: 0, pull: 0, stand: false, clock: 0, hist: [] };
const T = () => TABLES[S.mode], me = () => S.balls[S.turn], isAI = () => S.kind === 'ai' && S.turn === 1, isOpp = () => S.kind === 'net' && S.turn !== S.me, away = () => isAI() || isOpp(), cueSpec = () => isOpp() ? CUES.find((c) => c.id === S.cues[S.turn]) || CUES[0] : isAI() ? CUES.find((c) => c.id === AICUE[S.level]) : myCue();
const powerV = (p) => 0.2 + (cueSpec().vmax - 0.2) * p ** 1.6, pullOf = (V) => clamp((V - 0.2) / (cueSpec().vmax - 0.2), 0, 1) ** (1 / 1.6);

// ---------- 화면 ----------
function show(id) { S.screen = id; for (const k of ['home', 'net', 'pick', 'steps', 'shop', 'hud']) $('#' + k).hidden = k !== id; $('#end').hidden = true; document.body.classList.toggle('play', id === 'hud'); }
function home() { netLeave(); S.kind = null; S.phase = 'idle'; S.play = null; job++; stage.showPaths([]);  setMode(save.mode); show('home'); }
function setMode(m) { S.mode = save.mode = m; store(); for (const b of $('#mode').children) b.classList.toggle('on', b.dataset.m === m); stage.setTable(m); deal(startLayout(m, 0)); if (stage.cue) stage.cue.visible = false; }
function deal(balls, colors = balls.map((_, i) => i)) { S.balls = balls; S.colors = colors; stage.setBalls(colors); stage.place(balls); }
$('#mode').onclick = (e) => e.target.dataset.m && setMode(e.target.dataset.m);
$('#home nav').onclick = (e) => { SND.unlock(); const g = e.target.dataset.go; if (g === 'ai') show('pick'); else if (g === 'tut') stepList(); else if (g === 'shop') shop(); else if (g === 'net') netOpen(); else if (g) start(g); };
document.querySelectorAll('.back').forEach((b) => (b.onclick = home));
$('#lv').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<button data-l="${k}">${l.name}<small class="num">${l.reward}코인</small></button>`).join('');
$('#lv').onclick = (e) => { const b = e.target.closest('button'); if (b) start('ai', b.dataset.l); };
function stepList() { show('steps'); $('#stepList').innerHTML = STEPS.map((s, i) => (i && groupOf(s) === groupOf(STEPS[i - 1]) ? '' : `<h3>${groupOf(s)}</h3>`) + `<button data-i="${i}">${s.name}<small>${save.tut.includes(i) ? '완료' : '50코인'}</small></button>`).join(''); }
$('#stepList').onclick = (e) => { const b = e.target.closest('button'); if (b) startStep(+b.dataset.i); };
const muteUI = () => { SND.snd.on = save.sound; SND.snd.music = save.music; $('#mute').textContent = save.sound ? '소리 켬' : '소리 끔'; $('#music').textContent = save.music ? '음악 켬' : '음악 끔'; SND.mix(); }, songUI = () => { const [, t, by] = SND.SONGS[SND.snd.song]; $('#song').textContent = `${t}, ${by}`; }; SND.snd.change = songUI; songUI(); $('#next').onclick = () => { save.music = save.sound = true; SND.unlock(); SND.next(); muteUI(); store(); }; $('#music').onclick = () => { save.music = !save.music; SND.unlock(); muteUI(); store(); }; $('#mute').onclick = () => { save.sound = !save.sound; SND.unlock(); muteUI(); store(); };

// ---------- 상점 ----------
let sel = 'house';
function shop(id = save.cue) { sel = id; show('shop'); const c = CUES.find((c) => c.id === id); stage.shopCue(c);
  $('#cueList').innerHTML = CUES.map((c) => `<button data-c="${c.id}" class="${c.id === id ? 'on' : ''}">${c.name}<small>${save.cue === c.id ? '사용 중' : save.owned.includes(c.id) ? '보유' : c.price.toLocaleString()}</small></button>`).join('');
  const own = save.owned.includes(id), used = save.cue === id; $('#cueInfo').innerHTML = `<h3>${c.name}</h3><dl>${Object.entries(stat(c)).map(([k, v]) => `<dt>${k}</dt><dd><i style="width:${clamp(v, 0.05, 1) * 100}%"></i></dd>`).join('')}</dl><button class="cta" ${used || (!own && save.coins < c.price) ? 'disabled' : ''}>${used ? '사용 중' : own ? '이 큐 쓰기' : c.price.toLocaleString() + '코인에 사기'}</button>`;
  $('#cueInfo .cta').onclick = () => { if (!save.owned.includes(id)) { if (save.coins < c.price) return; save.coins -= c.price; save.owned.push(id); SND.coin(); } save.cue = id; store(); shop(id); }; }
$('#cueList').onclick = (e) => { const b = e.target.closest('button'); if (b) shop(b.dataset.c); };

// ---------- 경기 ----------
function start(kind, level) {
  Object.assign(S, { kind, level, mode: save.mode, score: [0, 0], inning: 1, hist: [], stand: false }); $('#toast').classList.remove('on'); S.first = S.turn = kind === 'free' ? 0 : Math.random() < 0.5 ? 0 : 1; stage.setTable(S.mode); deal(startLayout(S.mode, S.turn));
  $('#say').hidden = true; $('#undo').hidden = $('#reset').hidden = kind !== 'free'; show('hud'); ready(true); if (kind !== 'free') toast(who(S.turn) + ' 먼저');
}
function startStep(i) { const s = STEPS[i]; Object.assign(S, { kind: 'tut', step: i, mode: s.mode || 'three', turn: 0, stand: false, tutScore: s.from }); stage.setTable(S.mode); deal(s.balls.map(([x, y]) => makeBall(x, y)), s.colors); $('#say').textContent = s.say; $('#say').hidden = false; $('#undo').hidden = $('#reset').hidden = true; show('hud'); ready(true); S.phi = s.phi; }
const who = (i) => S.kind === 'net' ? (i === S.me ? '나' : S.names[i] || '상대') : S.kind === 'ai' ? (i ? 'AI' : '나') : i ? '노란 공' : '흰 공';
function ready(cut) { // 다음 샷 준비
  S.play = null; S.rails = 0; S.pull = 0; S.a = S.b = 0; S.lift = 0; $('#elev').value = 0; stage.setCue(cueSpec()); stage.cue.visible = true; S.gap = 0.02; S.up = 0;
  const b = me(), o = S.balls[S.kind === 'tut' ? 0 : 2]; if (o && o !== b) S.phi = Math.atan2(o.y - b.y, o.x - b.x); S.phase = away() ? 'ai' : 'aim'; S.aiShot = null; $('#hud').classList.toggle('busy', away()); $('#stand').textContent = '위에서 보기'; board(); dial(); power(); S.dirty = true; if (cut) S.snap = true; if (isAI()) think(); else if (S.kind === 'net') netPump();
}
function board() { if (S.kind === 'tut') { $('#score').innerHTML = tutBoard(); return; } if (S.kind === 'free') { $('#score').innerHTML = ''; return; } const M = MODES[S.mode], c = ['#f4f0e4', '#f2b50f'], p = (i) => `<div class="${S.turn === i ? 'on' : ''}"><i style="background:${c[i]}"></i>${esc(who(i))}<b>${S.score[i]}</b></div>`; $('#score').innerHTML = p(0) + `<span class="num">${M.target}점, ${S.inning}/${M.innings}</span>` + p(1); }
function tutBoard() { const s = STEPS[S.step], G = STEPS.filter((x) => groupOf(x) === groupOf(s)), three = s.rule === 'three' || (s.goal && s.mode === 'three'); return `<div class="on">${groupOf(s)} ${G.indexOf(s) + 1}/${G.length}</div>` + (s.goal ? `<div class="on"><i style="background:#f4f0e4"></i>점수<b>${S.tutScore}</b></div>` : '') + (three ? `<div class="on">쿠션<b>${S.rails}</b></div>` : ''); }
const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
function toast(t) { const e = $('#toast'); e.classList.remove('on'); void e.offsetWidth; e.textContent = t; e.classList.add('on'); }
const elevNow = () => Math.max(minElev(S.balls, S.turn, S.phi, S.b, T()), S.lift);
const shotNow = (V) => ({ phi: S.phi, V, a: S.a, b: S.b, elev: elevNow() });

let job = 0, worker = null; try { worker = new Worker('ai-worker.js?v=3', { type: 'module' }); worker.onerror = () => { worker = null; }; } catch {}
function think() { const id = ++job, d = { id, balls: S.balls.map(cloneBall), cue: S.turn, mode: S.mode, level: S.level }, go = (shot) => { if (id === job && S.phase === 'ai' && !S.aiShot) S.aiShot = { shot, t: 0, from: S.phi }; }; S.aiShot = null;
  if (worker) { worker.onmessage = ({ data }) => data.id === id && go(data.shot); worker.postMessage(d); setTimeout(() => { if (id === job && S.phase === 'ai' && !S.aiShot) go(plan(d.balls, d.cue, d.mode, d.level)); }, 5000); } else setTimeout(() => go(plan(d.balls, d.cue, d.mode, d.level)), 60); }
function shoot(shot) { S.shot = shot; S.phase = 'strike'; S.st = 0; S.gap0 = S.gap; stage.showPaths([]); $('#hud').classList.add('busy'); S.hist.push(S.balls.map(cloneBall)); if (S.hist.length > 50) S.hist.shift(); }
function contact() { if (isOpp()) { const r = S.remote; S.remote = null; SND.cue(S.shot.V, r.miss); if (r.miss) toast('삑사리'); S.play = { out: r.out, t: 0, i: 0, e: 0, rate: 1, from: cloneBall(me()) }; S.phase = 'roll'; return; } const bs = S.balls.map(cloneBall), miss = strike(bs[S.turn], S.shot, T(), cueSpec()); SND.cue(S.shot.V, miss); if (miss) toast('삑사리'); S.play = { out: simulate(bs, T(), { record: true }), t: 0, i: 0, e: 0, rate: 1, from: cloneBall(me()) }; S.phase = 'roll'; if (S.kind === 'net') netShot(miss); }
function settle() { const o = S.play.out, last = o.frames[o.frames.length - 1].balls.map(cloneBall); for (const b of last) { b.vx = b.vy = b.wx = b.wy = b.wz = 0; } S.balls = last; stage.place(last); 
  if (S.kind === 'tut') { const s = STEPS[S.step], j = s.goal && judge(o.events, s.mode, 0), good = s.goal ? s.goal(j) : s.rule ? judge(o.events, s.rule, 0).ok : s.ok(o, S.shot); if (good) { let c = ''; if (!save.tut.includes(S.step)) { save.tut.push(S.step); save.coins += 50; store(); SND.coin(); c = '+50'; } if (j) { S.tutScore = Math.max(0, S.tutScore + j.delta); board(); } if (s.done) $('#say').textContent = s.done; else toast('성공'); S.phase = 'over'; const nx = STEPS[S.step + 1]; later(() => (nx && groupOf(nx) === groupOf(s) ? startStep(S.step + 1) : finish('끝', groupOf(s), c)), s.done ? 3600 : 1300); } else { toast('다시'); const k = [S.phi, S.a, S.b]; deal(s.balls.map(([x, y]) => makeBall(x, y)), s.colors); ready(); [S.phi, S.a, S.b] = k; dial(); } return; }
  const j = judge(o.events, S.mode, S.turn); if (S.kind === 'free') { if (j.ok) toast('1점'); else if (j.foul) toast('파울'); return ready(); }
  const n = result(j); Object.assign(S, { score: n.score, inning: n.inning }); if (j.ok) toast('1점'); else if (j.foul) toast('파울'); if (n.over) return over(); S.turn = n.turn; ready(); }
function result(j) { // 샷 하나가 끝난 뒤의 점수, 차례, 이닝
  const M = MODES[S.mode], score = [...S.score]; let { turn, inning } = S, over = false; score[turn] = Math.max(0, score[turn] + j.delta); if (score[turn] >= M.target) over = true; else if (!j.ok) { if (turn !== S.first) inning++; turn = 1 - turn; if (inning > M.innings) { inning = M.innings; over = true; } } return { score, turn, inning, over }; }
const later = (f, ms) => { const id = ++job; setTimeout(() => id === job && f(), ms); };
function over() { board(); S.phase = 'over'; const [a, b] = S.score, w = a === b ? -1 : a > b ? 0 : 1; let c = ''; if (S.kind === 'ai' && w === 0) { const r = LEVELS[S.level].reward; save.coins += r; store(); c = `+${r}코인`; }
  if (S.kind === 'net' && w === S.me) { save.coins += NETWIN; store(); c = `+${NETWIN}코인`; }
  later(() => { if (c) SND.coin(); finish(w < 0 ? '무승부' : S.kind === 'ai' || S.kind === 'net' ? (w === (S.kind === 'net' ? S.me : 0) ? '승리' : '패배') : who(w) + ' 승', S.kind === 'net' && S.me ? `${b} : ${a}` : `${a} : ${b}`, c); if (S.kind === 'net') netPump(); }, 1200); }
function finish(h, p, c) { $('#again').hidden = false; $('#again').textContent = '다시'; $('#end h2').textContent = h; $('#end p').textContent = p; $('#end b').textContent = c; $('#end').hidden = false; }
$('#again').onclick = () => { if (S.kind === 'net') return netAgain(); $('#end').hidden = true; S.kind === 'tut' ? stepList() : start(S.kind, S.level); }; $('#quit').onclick = home; let sure = 0; $('#menu').onclick = () => { if (S.kind === 'net' && Date.now() - sure > 2500) { sure = Date.now(); $('#menu').textContent = '한 번 더 누르면 나가요'; setTimeout(() => ($('#menu').textContent = '나가기'), 2500); return; } $('#menu').textContent = '나가기'; home(); };

// ---------- 친구와 온라인 ----------
const NETWIN = 100, Q = new URLSearchParams(location.search); let N = null, netOn = false, queue = [];
const link = (c) => location.origin + location.pathname + '?r=' + c + (Q.has('emu') ? '&emu' : ''), setUrl = (c) => { try { history.replaceState(null, '', c ? link(c) : location.pathname + (Q.has('emu') ? '?emu' : '')); } catch {} };
function netOpen(c = '') { show('net'); $('#netIn').hidden = false; $('#netWait').hidden = true; $('#nick').value = save.nick || ''; $('#code').value = c; $('#mk').hidden = !!c; $('#netMsg').textContent = ''; }
async function netDo(f) { save.nick = $('#nick').value.trim().slice(0, 8); store(); SND.unlock(); const bs = $('#netIn').querySelectorAll('button'); bs.forEach((b) => (b.disabled = true)); $('#netMsg').textContent = '연결하는 중'; try { N ||= await import('./net.js?v=5'); await f(); $('#netMsg').textContent = ''; } catch (e) { $('#netMsg').textContent = N ? N.errText(e) : '연결이 안 돼요'; } bs.forEach((b) => (b.disabled = false)); }
$('#mk').onclick = () => netDo(async () => { const first = Math.random() < 0.5 ? 0 : 1, c = await N.create({ mode: save.mode, name: save.nick, cue: save.cue, turn: first, st: N.packState({ balls: startLayout(save.mode, first), score: [0, 0], inning: 1, first }) }); $('#netIn').hidden = true; $('#netWait').hidden = false; $('#netCode').textContent = c; netWatch(c); });
$('#go').onclick = () => netDo(async () => { const c = $('#code').value.trim().toUpperCase(); if (!/^[A-HJ-NP-Z2-9]{4}$/.test(c)) throw new Error('코드 네 글자를 넣어 주세요'); await N.join(c, save.nick, save.cue); $('#netCode').textContent = c; $('#netIn').hidden = true; $('#netWait').hidden = false; netWatch(c); });
$('#code').onkeydown = (e) => { if (e.key === 'Enter') $('#go').click(); };
$('#copy').onclick = async () => { const u = link($('#netCode').textContent), b = $('#copy'); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ url: u }); await navigator.clipboard.writeText(u); b.textContent = '복사됨'; setTimeout(() => (b.textContent = '링크 보내기'), 1400); } catch (e) { if (e.name !== 'AbortError') prompt('링크', u); } };
function netWatch(c) { netOn = true; queue = []; S.n = -1; setUrl(c);
  N.watch((r, me) => { S.me = me; if (r.phase === 'wait') return; queue.push(r); netPump(); }, (v) => { S.live = v; }, (g) => { if (S.kind === 'net') { S.gone = g; toast(g ? '상대 연결이 끊겼어요' : '상대가 돌아왔어요'); } }, (e) => toast(N.errText(e))); }
function netPump() { // 받은 순서대로, 앞의 공이 다 멈춘 뒤에 하나씩
  while (netOn && queue.length && (S.kind !== 'net' || (S.phase === 'ai' && !S.aiShot) || S.phase === 'aim' || (S.phase === 'over' && !$('#end').hidden))) { const r = queue.shift();
    if (r.left >= 0) { if (r.left !== S.me) { const done = S.phase === 'over'; S.names ||= r.names; S.kind = 'net'; S.phase = 'over'; job++; show('hud'); finish(done ? '끝' : '승리', '상대가 나갔어요', ''); $('#again').hidden = true; } return; }
    if (r.n <= S.n) continue; const d = r.shot && S.kind === 'net' && r.n === S.n + 1 && N.unpackShot(r.shot); S.n = r.n;
    if (d && d.by !== S.me && S.phase === 'ai') { S.remote = d; S.aiShot = { shot: d.shot, t: 0.6, from: S.phi }; return; } netLoad(r); } }
function netLoad(r) { // 처음 시작, 다시 하기, 새로고침 뒤 이어 하기
  const s = JSON.parse(r.st), fresh = !r.shot; job++; Object.assign(S, { kind: 'net', mode: r.mode, names: r.names, cues: r.cues, score: s.score, inning: s.inning, first: s.first, turn: r.turn, hist: [], stand: false, remote: null }); $('#hud').classList.remove('stand'); stage.setTable(S.mode); deal(s.balls.map(([x, y]) => makeBall(x, y)));
  $('#say').hidden = $('#undo').hidden = $('#reset').hidden = true; show('hud'); if (r.phase === 'end') { S.phase = 'idle'; stage.cue.visible = false; board(); S.phase = 'over'; const [a, b] = S.score, w = a === b ? -1 : a > b ? 0 : 1; finish(w < 0 ? '무승부' : w === S.me ? '승리' : '패배', S.me ? `${b} : ${a}` : `${a} : ${b}`, ''); return; } ready(true); if (fresh) toast(who(S.turn) + ' 먼저'); }
function netShot(miss) { const pack = N.packShot(S.me, S.shot, miss, S.play.out), o = S.play.out = N.unpackShot(pack).out, r = result(judge(o.events, S.mode, S.turn)); S.n++; N.sendShot(S.n, r.turn, N.packState({ balls: o.frames[o.frames.length - 1].balls, score: r.score, inning: r.inning, first: S.first }), pack, r.over).catch((e) => toast(N.errText(e))); }
function netAgain() { const first = 1 - S.first; $('#again').textContent = '기다리는 중'; N.rematch(S.n, first, N.packState({ balls: startLayout(S.mode, first), score: [0, 0], inning: 1, first })).catch((e) => setTimeout(() => { if (netOn && !$('#end').hidden) { $('#again').textContent = '다시'; toast(N.errText(e)); } }, 2000)); } // 상대가 먼저 눌렀으면 곧 새 판이 온다
function netLeave() { if (!netOn) return; netOn = false; queue = []; N.leave(); setUrl(null); }
$('#undo').onclick = () => { if (S.phase === 'aim' && S.hist.length) { const phi = S.phi; S.balls = S.hist.pop(); stage.place(S.balls); ready(); } }; $('#reset').onclick = () => { if (S.phase === 'aim') { S.hist.push(S.balls); S.balls = startLayout(S.mode, 0); stage.place(S.balls); ready(); } };

// ---------- 조작 ----------
const canAim = () => S.screen === 'hud' && S.phase === 'aim', turn = (d) => { if (canAim()) { S.phi -= d; S.dirty = true; } }; let drag = null;
$('#c').onpointerdown = (e) => { SND.unlock(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; $('#c').setPointerCapture(e.pointerId); if (S.phase === 'roll' && S.play) S.play.rate = 3; };
$('#c').onpointermove = (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(4, e.timeStamp - drag.t), sp = Math.abs(dx) / dt; drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; if (!canAim()) return; turn(dx * (0.00035 + 0.0032 * Math.min(1, sp / 1.4))); if (!S.stand) S.pitch = clamp(S.pitch + dy * 0.0012, 0.15, 0.42); };
$('#c').onpointerup = $('#c').onpointercancel = () => { drag = null; if (S.play) S.play.rate = 1; }; $('#c').addEventListener('wheel', (e) => { e.preventDefault(); turn(Math.sign(e.deltaY) * 0.0012); }, { passive: false });
const grab = (el, f, end) => { let on = false; el.addEventListener('pointerdown', (e) => { SND.unlock(); if (!canAim()) return; on = true; el.setPointerCapture(e.pointerId); f(e, true); }); el.addEventListener('pointermove', (e) => on && f(e)); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, (e) => { if (on) { on = false; end?.(k === 'pointerup'); } }); };
const DMAX = 0.62; function dial() { const l = cueSpec().limit; $('#dial u').style.inset = 50 - l * 50 + '%'; const at = (el, a, b) => { el.style.left = 50 + a * 50 + '%'; el.style.top = 50 - b * 50 + '%'; }; at($('#dial s'), S.a, S.b); const h = S.kind === 'tut' && STEPS[S.step]; $('#dial em').hidden = !h; if (h) at($('#dial em'), h.a, h.b); }
const setTip = (a, b) => { const m = Math.hypot(a, b), k = m > DMAX ? DMAX / m : 1; S.a = a * k; S.b = b * k; S.dirty = true; dial(); };
grab($('#dial'), (e) => { const r = $('#dial').getBoundingClientRect(); setTip((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); }); $('#dial').ondblclick = () => canAim() && setTip(0, 0);
$('#elev').oninput = (e) => { S.lift = e.target.value * Math.PI / 180; S.dirty = true; };
function power() { const H = $('#power').clientHeight || 300; $('#power i').style.transform = `translateY(${S.pull * (H - 40)}px)`; const h = S.kind === 'tut'; $('#power em').hidden = !h; if (h) $('#power em').style.top = 10 + pullOf(STEPS[S.step].V) * (H - 40) + 'px'; }
let py = 0; const setPull = (p) => { S.pull = clamp(p, 0, 1); S.dirty = true; power(); }, release = (ok) => { const p = S.pull; if (ok && p > 0.04 && canAim() && !S.stand) { shoot(shotNow(powerV(p))); } setPull(0); };
grab($('#power'), (e, first) => { if (first) py = e.clientY; if (!S.stand) setPull((e.clientY - py) / (Math.min($('#power').clientHeight, innerHeight - py - 6) - 40 > 120 ? $('#power').clientHeight - 40 : Math.max(60, innerHeight - py - 10))); }, release);
const stand = (v) => { if (v && (S.screen !== 'hud' || S.phase === 'over')) return; if (v && !S.stand) S.top = null; S.stand = v; $('#hud').classList.toggle('stand', v); if (v) { charge = false; setPull(0); } }; const sb = $('#stand'); sb.onpointerdown = (e) => { sb.setPointerCapture(e.pointerId); stand(true); }; sb.onpointerup = sb.onpointercancel = () => stand(false); sb.oncontextmenu = (e) => e.preventDefault();
const SHOOT = new Set(['KeyS', 'ArrowDown']), TIP = { KeyI: [0, 1], KeyK: [0, -1], KeyJ: [-1, 0], KeyL: [1, 0] };
let charge = false; addEventListener('keydown', (e) => { if (S.screen !== 'hud' || !$('#end').hidden || e.target.type === 'range') return; const f = e.shiftKey ? 0.0006 : 0.006; if (e.key === 'ArrowLeft') turn(-f); else if (e.key === 'ArrowRight') turn(f); else if (TIP[e.code]) { if (canAim()) setTip(S.a + TIP[e.code][0] * 0.03, S.b + TIP[e.code][1] * 0.03); } else if (e.code === 'Space') { if (e.target.closest?.('button')) e.target.blur(); if (!e.repeat) stand(true); } else if (SHOOT.has(e.code)) { if (!e.repeat && canAim() && !S.stand) charge = true; } else if (e.key === 'Escape') { charge = false; setPull(0); return; } else return; e.preventDefault(); });
addEventListener('keyup', (e) => { if (e.code === 'Space') { e.preventDefault(); stand(false); } if (SHOOT.has(e.code) && charge) { charge = false; release(true); } }); addEventListener('blur', () => { charge = false; stand(false); setPull(0); });

// ---------- 경로: 튜토리얼은 끝까지, 초급 대전은 첫 공에 맞은 직후까지 ----------
const GUIDE = 0.28;
function paths() { const tut = S.kind === 'tut', easy = S.kind === 'ai' && S.level === 'easy'; if ((!tut && !easy) || S.phase !== 'aim') return stage.showPaths([]); const s = tut ? STEPS[S.step] : { V: 2.2 }, bs = S.balls.map(cloneBall); strike(bs[0], shotNow(S.pull > 0.04 ? powerV(S.pull) : s.V), T(), cueSpec()); const o = simulate(bs, T(), { record: true }), L = S.balls.map(() => []), hit = o.events.find((e) => e.type === 'ball' && e.a === 0), far = S.balls.map(() => 0); let g = null;
  for (let i = 0; i + 1 < o.frames.length; i++) { const f = o.frames[i], dt = o.frames[i + 1].t - f.t; f.balls.forEach((b, k) => { if (!b.s && L[k].length) return; const n = b.s === 2 ? 8 : 1; for (let j = 0; j <= n; j++) { const c = cloneBall(b); advance(c, dt * j / n, T()); if (easy && hit && f.t >= hit.t - 1e-9) { const q = L[k][L[k].length - 1]; if (far[k] >= GUIDE) break; if (q) { const d = Math.hypot(c.x - q[0], c.y - q[1]), m = d ? Math.min(1, (GUIDE - far[k]) / d) : 1; far[k] += d; c.x = q[0] + (c.x - q[0]) * m; c.y = q[1] + (c.y - q[1]) * m; } } L[k].push([c.x, c.y]); } }); }
  if (hit) g = [hit.x, hit.y]; stage.showPaths(L.map((pts, i) => ({ pts, c: S.colors[i] === 0 ? 0 : S.colors[i] === 1 ? 2 : 1 })), g); }

// ---------- 매 장면 ----------
const ease = (x) => x * x * (3 - 2 * x); let roomT = 0;
function step(dt) {
  S.clock += dt; if (S.screen === 'shop') return;
  if (S.screen !== 'hud') { roomT += dt * 0.05; const p = new V3(Math.cos(roomT + 0.7) * 1.9, 0.42, Math.sin(roomT + 0.7) * 1.35), l = new V3(-0.25, -0.02, 0); return stage.moveCam(p, l, S.snap || !S.init ? 1 : 1 - Math.exp(-3 * dt)), S.init = true, S.snap = false; }
  if (charge && canAim()) setPull(S.pull + dt / 1.5);
  if (S.phase === 'ai' && S.aiShot) { const A = S.aiShot, s = A.shot; A.t += dt; let d = s.phi - A.from; d = Math.atan2(Math.sin(d), Math.cos(d)); S.phi = A.from + d * ease(clamp(A.t / 1.1, 0, 1)); const k = clamp((A.t - 0.6) / 0.5, 0, 1); S.a = s.a * k; S.b = s.b * k; S.lift = s.elev * k; const w = A.t - 1.2; S.gap = 0.02 + (w > 0 ? (w < 1.4 ? 0.05 * (1 - Math.cos(w * 9)) : 0.03 + pullOf(s.V) * 0.22 * ease(clamp((w - 1.4) / 0.4, 0, 1))) : 0); if (w > 1.9) { S.aiShot = null; S.phi = s.phi; shoot(s); } }
  if (S.kind === 'net' && S.phase === 'aim') N.sendAim({ n: S.n, phi: +S.phi.toFixed(4), a: +S.a.toFixed(3), b: +S.b.toFixed(3), lift: +S.lift.toFixed(3) });
  if (S.phase === 'ai' && isOpp() && S.live?.n === S.n && !S.aiShot) { const v = S.live, k = 1 - Math.exp(-3.5 * dt); S.phi += Math.atan2(Math.sin(v.phi - S.phi), Math.cos(v.phi - S.phi)) * k; S.a += (v.a - S.a) * k; S.b += (v.b - S.b) * k; S.lift += (v.lift - S.lift) * k; }
  if (S.phase === 'aim') { S.gap = 0.018 + S.pull * 0.27; if (S.dirty) { S.dirty = false; paths(); } }
  if (S.phase === 'strike') { S.st += dt; const D = clamp(2 * S.gap0 / Math.max(S.shot.V, 0.6), 0.03, 0.2), k = Math.min(1, S.st / D); S.gap = S.gap0 * (1 - k * k); if (k >= 1) { S.ft = 0; contact(); } }
  if (S.phase === 'roll') { const p = S.play, o = p.out, F = o.frames; S.ft += dt; S.gap = -0.09 * Math.sin(Math.min(1, S.ft / 0.16) * Math.PI / 2); S.up = ease(clamp((S.ft - 0.25) / 0.6, 0, 1)); stage.cue.visible = S.up < 1;
    p.t += dt * p.rate; while (p.i + 1 < F.length && F[p.i + 1].t <= p.t) p.i++; while (p.e < o.events.length && o.events[p.e].t <= p.t) { const e = o.events[p.e++]; if (S.kind === 'tut' && e.type === 'rail' && e.a === 0) { S.rails++; board(); } if (p.rate < 2 || e.v > 0.3) e.type === 'ball' ? SND.ball(e.v) : SND.rail(e.v); }
    const f = F[p.i], bs = f.balls.map((b) => { const c = cloneBall(b); advance(c, Math.max(0, Math.min(p.t, o.duration) - f.t), T()); return c; }); stage.place(bs); stage.spin(bs, dt * p.rate); p.now = bs;  if (p.t > o.duration + 0.35) settle(); }
  if (S.phase !== 'over' && stage.cue.visible && S.screen === 'hud') { const s = S.phase === 'aim' || S.phase === 'ai' ? shotNow(0) : S.shot, b = S.phase === 'roll' ? S.play.from : me(); stage.poseCue(b, s, S.gap + S.up * 0.25, S.up * 0.18); }
  camera(dt);
}
const FAR = new V3();
function camera(dt) { const portrait = stage.aspect < 1, b = S.phase === 'roll' ? S.play.from : me(); if (!b || S.phase === 'over') return stage.moveCam(stage.pos, stage.look, 0); let phi = S.phi, pos, look, up, k = 9; const el = S.phase === 'aim' || S.phase === 'ai' ? elevNow() : S.shot.elev;
  if (S.stand) { const v = S.top ??= stage.topView(phi); pos = P(0, 0, v.h); look = P(0, 0, 0); up = v.up; k = 7; }
  else if (S.phase === 'roll') { const n = S.play.now?.[S.turn] || b, c = Math.cos(phi), s = Math.sin(phi), q = S.lookAt ??= { x: n.x, y: n.y }; q.x += (n.x - q.x) * (1 - Math.exp(-2.2 * dt)); q.y += (n.y - q.y) * (1 - Math.exp(-2.2 * dt)); const D = portrait ? 1.5 : 1.2; pos = P(b.x - c * D, b.y - s * D, 0.68); look = P(q.x * 0.6 + c * 0.25, q.y * 0.6 + s * 0.25, 0); k = 2.4; }
  else { S.lookAt = null; const pt = Math.max(S.pitch, Math.min(el + 0.15, 0.62)) + (S.phase === 'ai' ? 0.14 : 0), off = ease(clamp((el - 0.3) / 0.3, 0, 1)) * 0.5, D = portrait ? 1.0 : 0.82; const c = Math.cos(phi + off), s = Math.sin(phi + off); pos = P(b.x - c * D * Math.cos(pt), b.y - s * D * Math.cos(pt), 0.03 + D * Math.sin(pt)); look = P(b.x + Math.cos(phi) * 0.42, b.y + Math.sin(phi) * 0.42, 0.0); k = S.phase === 'ai' ? 5 : 16; }
  stage.moveCam(pos, look, S.snap ? 1 : 1 - Math.exp(-k * dt), up); S.snap = false; }
let last = performance.now(); function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); stage.perf((now - last) / 1000); last = now; step(dt); stage.render(S.screen === 'shop', S.clock); requestAnimationFrame(loop); }
muteUI(); store(); home(); if (/^[A-HJ-NP-Z2-9]{4}$/.test(Q.get('r') || '')) netOpen(Q.get('r')); requestAnimationFrame(loop);
window.__b = { S, SND, save, stage, step, start, startStep, shoot, shotNow, powerV, setTip, shop, store, home, run: (s) => { for (let t = 0; t < s; t += 1 / 60) step(1 / 60); stage.render(S.screen === 'shop', S.clock); } };
