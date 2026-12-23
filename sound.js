// 실제 녹음(sfx/sfx.wav, Freesound CC0)을 세기에 맞춰 고르고 번갈아 튼다
import { SFX } from './sfx/sfx.js';
let ac, out, buf, roll, rollF, last = {}; export const snd = { on: true };
const raw = fetch(new URL('./sfx/sfx.wav', import.meta.url)).then((r) => r.arrayBuffer()).catch(() => null);
export async function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); ac.resume(); out = ac.createDynamicsCompressor(); out.threshold.value = -8; out.connect(ac.destination); const d = await raw; if (!d) return; buf = await ac.decodeAudioData(d);
  const s = ac.createBufferSource(), [t, n] = SFX.roll[0]; s.buffer = buf; s.loop = true; s.loopStart = t; s.loopEnd = t + n; rollF = s; roll = ac.createGain(); roll.gain.value = 0; s.connect(roll).connect(out); s.start(0, t);
}
function play(name, gain, rate = 1, cut = 20000) {
  if (!buf || !snd.on || gain < 0.004) return; const L = SFX[name]; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i;
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = buf; s.playbackRate.value = rate * (0.97 + Math.random() * 0.06); g.gain.value = gain; f.type = 'lowpass'; f.frequency.value = cut; s.connect(f).connect(g).connect(out); s.start(0, L[i][0], L[i][1]);
}
export const ball = (v) => play(v < 0.7 ? 'ballSoft' : 'ball', Math.min(1, (v / 3.2) ** 0.85), 1, Math.min(20000, 3500 + v * 6000)); // 약하게 닿으면 둔한 소리
export const rail = (v) => play('rail', Math.min(1, (v / 3) ** 0.9), 0.94 + Math.min(v, 5) * 0.03);
export const cue = (v, miss) => (miss ? play('miss', 0.8, 1.25) : play(v < 1.5 ? 'cueSoft' : 'cue', 0.18 + Math.min(1, v / 4.5) * 0.75));
export const rolling = (v) => { if (!roll) return; roll.gain.setTargetAtTime(snd.on ? Math.min(0.16, v * 0.05) : 0, ac.currentTime, 0.06); rollF.playbackRate.setTargetAtTime(0.75 + Math.min(v, 5) * 0.14, ac.currentTime, 0.08); };
export const coin = () => play('coin', 0.6);
export const state = () => ({ ctx: ac?.state, loaded: !!buf, len: buf?.duration });
