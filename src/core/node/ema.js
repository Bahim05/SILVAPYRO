// Exponential moving average per signal: y = alpha x + (1 - alpha) y_prev (docs/04 6).
import { EMA_ALPHA } from '../config.js';

export function ema(prev, x, alpha = EMA_ALPHA) {
  // The first reading seeds the filter, otherwise it would start from 0.
  if (prev === null || prev === undefined) return x;
  return alpha * x + (1 - alpha) * prev;
}

/** Filter every key of a reading object. Keys missing from prev are seeded. */
export function emaAll(prev, reading, keys, alpha = EMA_ALPHA) {
  const out = {};
  for (const k of keys) out[k] = ema(prev?.[k], reading[k], alpha);
  return out;
}
