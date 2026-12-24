// 실제 녹음(sfx/sfx.wav, Freesound CC0)을 세기에 맞춰 틀고, 뒤에 당구장 소리와 보사노바를 깐다
import { SFX } from './sfx/sfx.js?v=3';
let ac, out, buf, hall, song, songG, last = {}; export const snd = { on: true, music: true };
const file = (p) => fetch(new URL(p, import.meta.url)).then((r) => r.arrayBuffer()).catch(() => null), raw = file('./sfx/sfx.wav?v=3'), HALL = 26;
export async function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); mix(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); ac.resume(); out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination);
  song = new Audio(new URL('./sfx/bossa.mp3', import.meta.url)); song.loop = true; songG = ac.createGain(); songG.gain.value = 0; ac.createMediaElementSource(song).connect(songG).connect(out); hall = ac.createGain(); hall.gain.value = 0; hall.connect(out); mix();
  const d = await raw; if (d) buf = await ac.decodeAudioData(d); const h = await file('./sfx/hall.mp3'); if (!h) return;
  const s = ac.createBufferSource(); s.buffer = await ac.decodeAudioData(h); s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + HALL; s.connect(hall); s.start(0, 0.2);
}
export function mix() { // 켜고 끄기, 창을 가리면 멈춤
  if (!ac) return; const t = ac.currentTime, m = snd.on && snd.music && !document.hidden; songG.gain.setTargetAtTime(m ? 0.42 : 0, t, 0.5); hall.gain.setTargetAtTime(snd.on && !document.hidden ? 0.75 : 0, t, 0.5);
  if (m) song.play().catch(() => {}); else song.pause();
}
document.addEventListener('visibilitychange', mix);
function play(name, gain, rate = 1, cut = 20000) {
  if (!buf || !snd.on || gain < 0.004) return; const L = SFX[name]; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i;
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = buf; s.playbackRate.value = rate * (0.98 + Math.random() * 0.04); g.gain.value = gain; f.type = 'lowpass'; f.frequency.value = cut; s.connect(f).connect(g).connect(out); s.start(0, L[i][0], L[i][1]);
}
export const ball = (v) => play('ball', Math.min(1, v / 3), 1, Math.min(20000, 2500 + v * 5000)); // 약하게 닿으면 작고 둔하게
export const rail = (v) => v > 0.12 && play('rail', Math.min(0.5, v * 0.15), 1, 1200 + v * 900);
export const cue = (v, miss) => (miss ? play('miss', 0.7, 1.2) : play('cue', 0.12 + Math.min(1, v / 5) * 0.6, 1, 3000 + v * 2500));
export const coin = () => play('coin', 0.5);
export const state = () => ({ ctx: ac?.state, loaded: !!buf, song: song && [song.paused, +song.currentTime.toFixed(1), song.duration, songG.gain.value.toFixed(2)], hall: hall?.gain.value.toFixed(2) });
