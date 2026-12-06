// requestAnimationFrame loop. Real dt is clamped so a background tab or a breakpoint
// never makes the simulation leap hours ahead in one frame.
const MAX_DT_S = 0.1;

/** Calls onFrame(dtReal_s, nowMs) every animation frame. Returns stop(). */
export function startLoop(onFrame) {
  let last = performance.now();
  let id = 0;
  const frame = (now) => {
    // rAF timestamps can precede the performance.now() taken at start: never go negative.
    const dt = Math.min(MAX_DT_S, Math.max(0, (now - last) / 1000));
    last = now;
    onFrame(dt, now);
    id = requestAnimationFrame(frame);
  };
  id = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(id);
}
