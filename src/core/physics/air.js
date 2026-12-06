// Air temperature and RH (SHT40 ground truth), docs/04 section 2.
// The (h - 9) phase puts the air temperature peak at 15:00 and the RH minimum with it.

const phase = (h) => Math.sin((2 * Math.PI * (h - 9)) / 24);

export function airTemp(hour, p) {
  return p.TairMean + p.TairAmp * phase(hour);
}

export function airRH(hour, p) {
  return Math.min(100, Math.max(25, p.RHMean - p.RHAmp * phase(hour)));
}
