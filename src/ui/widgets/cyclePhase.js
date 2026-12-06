// Readable animation of the node's wake cycle (docs/04 8). core/ runs a whole cycle in one
// call; here each awake phase is lit for VIEW.flowStep_ms of real time. Cycles that arrive
// while an animation is still playing are only counted, so at high speed the diagram keeps
// cycling at a readable pace instead of flickering (docs/04: "cukup ditampilkan sebagai counter").
import { VIEW } from '../../core/config.js';
import { PHASES } from '../../core/node/stateMachine.js';

const AWAKE = PHASES.length - 1; // every phase after SLEEP
let startedAt = -Infinity;
let seen = 0;
const listeners = new Set();
let raf = 0;

function frame() {
  const p = phaseIndex();
  for (const fn of listeners) fn(p);
  raf = p === 0 ? 0 : requestAnimationFrame(frame);
}

/** Tell the animator how many cycles the node has run; a new one starts a pass if idle. */
export function noteCycles(count) {
  if (count < seen) seen = 0; // scenario changed or reset
  if (count > seen) {
    seen = count;
    if (phaseIndex() === 0) startedAt = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }
}

/** Index into PHASES of the phase lit right now (0 = SLEEP). */
export function phaseIndex(now = performance.now()) {
  const k = Math.floor((now - startedAt) / VIEW.flowStep_ms);
  return k >= 0 && k < AWAKE ? k + 1 : 0;
}

/** Calls fn(phaseIndex) on every animation frame of a pass, and once when it ends. */
export function onPhase(fn) {
  listeners.add(fn);
  fn(phaseIndex());
  return () => listeners.delete(fn);
}

export { PHASES };
