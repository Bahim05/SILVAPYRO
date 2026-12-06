// Live numbers redraw at most every VIEW.uiRefresh_ms (10 per second, docs/06), and always
// once more after the last change so the final value is never stale.
import { VIEW } from '../../core/config.js';

export function throttled(fn, interval = VIEW.uiRefresh_ms) {
  let last = -Infinity;
  let timer = null;
  let pending;
  return (value) => {
    pending = value;
    const wait = last + interval - performance.now();
    if (wait <= 0) {
      last = performance.now();
      fn(pending);
    } else if (!timer) {
      timer = setTimeout(() => {
        timer = null;
        last = performance.now();
        fn(pending);
      }, wait);
    }
  };
}
