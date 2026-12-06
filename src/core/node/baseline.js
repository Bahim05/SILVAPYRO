// 24 h soil temperature baseline with the freeze rule (docs/04 7, rumus 3).
// The baseline is the mean of filtered readings in the last 24 h taken while NOT frozen.
// It freezes when the node is Siaga/Darurat or dTmax >= 1.5 C, so a slow ember warm-up is
// not absorbed into "normal". It thaws only after both conditions stay clear for 1 h.
// tools/generate_dataset.py implements the same rule line by line.
import { BASELINE } from '../config.js';

export function createBaseline() {
  return { buf: [], frozen: false, frozenValue: null, clearSince: null };
}

function mean(buf) {
  let s10 = 0;
  let s30 = 0;
  for (const e of buf) {
    s10 += e.T10;
    s30 += e.T30;
  }
  return { T10: s10 / buf.length, T30: s30 / buf.length };
}

/** Current baseline { T10, T30 } (null before any reading). */
export function baselineValue(b) {
  if (b.frozen) return b.frozenValue;
  return b.buf.length ? mean(b.buf) : null;
}

/** Add a reading (no freeze logic). Used by the warm-up pre-run. */
export function pushSample(b, t, T10, T30) {
  const buf = b.buf.filter((e) => e.t > t - BASELINE.window_s);
  buf.push({ t, T10, T30 });
  return { ...b, buf };
}

/**
 * Apply one cycle of the freeze rule, then add the reading if the baseline is live.
 * freezeNow: status is Siaga/Darurat or dTmax >= BASELINE.freezeDeltaT.
 */
export function updateBaseline(b, t, T10, T30, freezeNow) {
  if (freezeNow) {
    if (b.frozen) return { ...b, clearSince: null };
    return { ...b, frozen: true, frozenValue: baselineValue(b), clearSince: null };
  }
  if (b.frozen) {
    const clearSince = b.clearSince ?? t;
    if (t - clearSince < BASELINE.releaseHold_s) return { ...b, clearSince };
    b = { ...b, frozen: false, frozenValue: null, clearSince: null };
  }
  return pushSample(b, t, T10, T30);
}
