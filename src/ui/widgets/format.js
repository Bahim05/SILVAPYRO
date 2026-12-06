// Number and time formatting for display (Indonesian decimal comma, units from strings).
import { strings } from '../strings.js';

const fmtCache = new Map();
function nf(digits) {
  if (!fmtCache.has(digits)) {
    fmtCache.set(
      digits,
      new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping: false,
      })
    );
  }
  return fmtCache.get(digits);
}

/** 27.43 -> "27,4". signed adds "+" for positive values; U+2212 minus for negatives. */
export function num(v, digits = 1, signed = false) {
  if (v === null || v === undefined || Number.isNaN(v)) return '·';
  const text = nf(digits)
    .format(Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v)
    .replace('-', '−');
  return signed && v >= 0.5 * 10 ** -digits ? `+${text}` : text;
}

export const pct = (v, digits = 0) => `${num(v * 100, digits)}%`;

/** Value of a signal id with its unit, e.g. "27,4 °C". */
export function signal(id, v) {
  const s = strings.signals[id];
  if (!s) return String(v);
  const text = num(v, s.digits, s.signed);
  if (!s.unit) return text;
  return s.unit === '%' ? `${text}%` : `${text} ${s.unit}`; // Indonesian style: 73%
}

/** "06:05" from clock parts. */
export const hhmm = ({ hour, minute }) =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

/** Sleep interval or countdown in words: 900 -> "15 menit", 30 -> "30 detik". */
export function duration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return s < 120 ? strings.duration.s(s) : strings.duration.min(Math.round(s / 60));
}

/** Escape text before putting it into innerHTML. */
export function esc(text) {
  return String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}
