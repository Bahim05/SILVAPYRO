// The 10 Random Forest features in the fixed order of docs/05. Same code path in the
// simulator and (re-implemented) in tools/generate_dataset.py.
import { NODE } from '../config.js';

export const FEATURES = [
  'dT10',
  'dT30',
  'rateT10',
  'rateT30',
  'T30minusT10',
  'CO',
  'rateCO',
  'theta',
  'VPD',
  'PDI',
];

/**
 * Rate per minute of `key` over the look-back window, against the newest history entry at or
 * before now - window (or the oldest entry if history is shorter). History holds filtered values.
 */
export function rateOver(history, t, current, key, window_s = NODE.rateWindow_s) {
  if (!history.length) return 0;
  let ref = history[0];
  for (const e of history) {
    if (e.t <= t - window_s) ref = e;
    else break;
  }
  const dtMin = (t - ref.t) / 60;
  return dtMin > 0 ? (current - ref[key]) / dtMin : 0;
}

/** Keep only the history needed for the rate window (plus margin). */
export function trimHistory(history, t, window_s = NODE.rateWindow_s) {
  const cutoff = t - 2 * window_s;
  let i = 0;
  while (i < history.length - 1 && history[i + 1].t <= cutoff) i++;
  return i ? history.slice(i) : history;
}

/** Build the feature object from filtered readings, the baseline and derived indices. */
export function buildFeatures({ t, f, base, history, vpdValue, pdiValue }) {
  return {
    dT10: f.T10 - base.T10,
    dT30: f.T30 - base.T30,
    rateT10: rateOver(history, t, f.T10, 'T10'),
    rateT30: rateOver(history, t, f.T30, 'T30'),
    T30minusT10: f.T30 - f.T10,
    CO: f.CO,
    rateCO: rateOver(history, t, f.CO, 'CO'),
    theta: f.theta,
    VPD: vpdValue,
    PDI: pdiValue,
  };
}
