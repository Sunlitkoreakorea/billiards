// 실제 녹음(sfx/sfx.wav, Freesound CC0)을 세기에 맞춰 틀고, 뒤에 카페 소리와 보사노바를 깐다
import { SFX } from './sfx/sfx.js?v=8';
export const SONGS = [['more-ice-please', 'more ice, please?', 'toveno'], ['bossa-antigua', 'Bossa Antigua', 'Kevin MacLeod'], ['bossabossa', 'BossaBossa', 'Kevin MacLeod'], ['modern-jazz-samba', 'Modern Jazz Samba', 'Kevin MacLeod']];
let ac, out, buf, cafe, cafeG, order, at = 0, deck = 0, song, songG, last = {}; const FADE = 8; export const snd = { vol: { music: 1, cafe: 0.5, sfx: 1 }, song: Math.floor(Math.random() * SONGS.length), change: null };
const url = (p) => new URL(p, import.meta.url).href, raw = fetch(url('./sfx/sfx.wav?v=8')).then((r) => r.arrayBuffer()).catch(() => null);
const track = (src, to) => { const a = new Audio(src); ac.createMediaElementSource(a).connect(to); return a; };
export async function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); mix(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); ac.resume(); const bus = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }; out = bus(0.9, ac.destination); songG = bus(0, out); cafeG = bus(0, out);
  song = track(url(`./music/${SONGS[snd.song][0]}.mp3`), songG); song.onended = next;
  order = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5); cafe = [0, 1].map(() => { const g = bus(0, cafeG), a = new Audio(); a.preload = 'none'; ac.createMediaElementSource(a).connect(g); const d = { a, g, live: false }; a.ontimeupdate = () => { if (d === cafe[deck] && a.duration - a.currentTime < FADE) room(); }; a.src = url(`./sfx/cafe${order[0]}.mp3?v=10`); a.play().catch(() => {}); return d; }); room(true); // 아이폰은 누르는 순간 한 번 튼 것만 나중에 틀 수 있다
  mix(); const d = await raw; if (d) buf = await ac.decodeAudioData(d);
}
function room(first) { // 카페 녹음 다섯 곳을 섞어 차례로, 끝나기 전에 다음 녹음과 천천히 겹친다
  const old = cafe[deck], d = cafe[deck = 1 - deck], t = ac.currentTime; d.a.src = url(`./sfx/cafe${order[at++ % order.length]}.mp3?v=10`); d.live = true;
  if (first) d.a.onloadedmetadata = () => { d.a.currentTime = Math.random() * d.a.duration * 0.7; d.a.onloadedmetadata = null; };
  d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(1, t, first ? 0.5 : FADE / 4); if (!first) { old.g.gain.setTargetAtTime(0, t, FADE / 4); setTimeout(() => { old.live = false; old.a.pause(); }, FADE * 950); mix(); }
}
export function next() { snd.song = (snd.song + 1) % SONGS.length; if (song) { song.src = url(`./music/${SONGS[snd.song][0]}.mp3`); mix(); } snd.change?.(); }
export function mix() { // 크기 맞추기, 0이거나 창을 가리면 멈춤
  if (!ac) return; const t = ac.currentTime, v = snd.vol, m = !document.hidden && v.music > 0, c = !document.hidden && v.cafe > 0; songG.gain.setTargetAtTime(m ? 0.42 * v.music : 0, t, 0.15); cafeG.gain.setTargetAtTime(c ? 0.6 * v.cafe : 0, t, 0.15);
  for (const [a, on] of [[song, m], ...cafe.map((d) => [d.a, c && d.live])]) if (on) a.play().catch(() => {}); else a.pause();
}
document.addEventListener('visibilitychange', mix);
function play(name, gain, rate = 1, cut = 20000) {
  gain *= snd.vol.sfx; if (!buf || gain < 0.004) return; const L = SFX[name]; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i;
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = buf; s.playbackRate.value = rate * (0.98 + Math.random() * 0.04); g.gain.value = gain; f.type = 'lowpass'; f.frequency.value = cut; s.connect(f).connect(g).connect(out); s.start(0, L[i][0], L[i][1]);
}
export const ball = (v) => play('ball', Math.min(1, v / 3), 1, Math.min(20000, 2500 + v * 5000)); // 약하게 닿으면 작고 둔하게
export const rail = (v) => v > 0.12 && play('rail', Math.min(0.5, v * 0.15), 1, 1200 + v * 900);
export const pocket = (v) => play('pocket', 0.35 + Math.min(0.5, v * 0.25));
export const cue = (v, miss) => (miss ? play('miss', 0.7, 1.2) : play('cue', 0.12 + Math.min(1, v / 5) * 0.6, 1, 3000 + v * 2500));
export const coin = () => play('coin', 0.5);
export const state = () => ({ ctx: ac?.state, loaded: !!buf, tracks: ac && [song, ...cafe.map((d) => d.a)].map((a) => [a.src.split('/').pop(), a.paused, +a.currentTime.toFixed(1), +a.duration.toFixed(1), a.error?.code]), song, cafe });
