import { plan, plan8 } from './ai.js?v=8';
onmessage = ({ data: d }) => postMessage({ id: d.id, shot: d.mode === 'pool' ? plan8(d.balls, d.st, d.level) : plan(d.balls, d.cue, d.mode, d.level) });
