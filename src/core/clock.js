// Simulated time. Internally seconds since the start, where t = 0 is day 1 at 06:00.
// Values in data/scenarios.json (durations, ember start, CO events, key moments) use this t.
import { TIME, DAY_S } from './config.js';

/** Seconds since midnight of day 1. */
export function clockSeconds(t) {
  return TIME.startHour * 3600 + t;
}

/** Hour of day, 0 to 24 (fractional). */
export function hourOfDay(t) {
  return (((clockSeconds(t) / 3600) % 24) + 24) % 24;
}

/** Day number starting at 1. */
export function dayNumber(t) {
  return Math.floor(clockSeconds(t) / DAY_S) + 1;
}

/** Parts for display: { day, hour, minute }. The UI decides the formatting. */
export function clockParts(t) {
  const h = hourOfDay(t);
  const hour = Math.floor(h);
  return { day: dayNumber(t), hour, minute: Math.floor((h - hour) * 60 + 1e-9) };
}

/** Advance simulated time by a real-time delta at the given speed multiplier. */
export function advance(t, realDt_s, speed) {
  return t + realDt_s * speed;
}
