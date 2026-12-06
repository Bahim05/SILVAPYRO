// Seeded PRNG (mulberry32) so a scenario with the same seed replays identically,
// which matters for re-recording the video. A stream is a plain object { s } so it can
// live inside the serialisable simulation state.

export function createStream(seed) {
  return { s: seed >>> 0 };
}

/** Uniform [0, 1). Advances the stream in place. */
export function nextUniform(stream) {
  stream.s = (stream.s + 0x6d2b79f5) >>> 0;
  let t = stream.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Standard normal sample (Box-Muller). */
export function nextGaussian(stream) {
  // 1 - u keeps the log argument in (0, 1] so it never hits log(0).
  const u = 1 - nextUniform(stream);
  const v = nextUniform(stream);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
