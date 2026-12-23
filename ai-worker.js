import { plan } from './ai.js';
onmessage = ({ data: d }) => postMessage({ id: d.id, shot: plan(d.balls, d.cue, d.mode, d.level) });
