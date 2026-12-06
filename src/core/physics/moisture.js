// Peat volumetric water content theta (m3/m3), docs/04 section 4.
// Seasonal drying is analytic; drying by the ember near the probe is an integral of the
// ember heat at 10 cm, computed numerically so the function stays pure (same t, same answer).
import { DEPTH, MOISTURE } from '../config.js';
import { emberFront, emberTempRise } from './soilTemp.js';

/** Seasonal drying: theta = thetaEnd + (thetaStart - thetaEnd) exp(-t / tauDry). */
export function baseTheta(t, p) {
  return p.thetaEnd + (p.thetaStart - p.thetaEnd) * Math.exp(-t / (p.tauDry_h * 3600));
}

/** Theta lost to ember heat since ignition: integral of rate * max(0, Tember(0.10) - offset) dt. */
export function emberDryLoss(t, p) {
  const ember = p.ember;
  if (!ember || t <= ember.start) return 0;
  const step = MOISTURE.integrationStep_s;
  let loss = 0;
  // Midpoint rule over fixed steps; the last partial step is included.
  for (let s = ember.start; s < t; s += step) {
    const dt = Math.min(step, t - s);
    const mid = s + dt / 2;
    const rise = emberTempRise(DEPTH.T10, emberFront(mid, ember), ember);
    loss +=
      MOISTURE.emberDryRatePerDegH * Math.max(0, rise - MOISTURE.emberDryOffset) * (dt / 3600);
  }
  return loss;
}

export function theta(t, p) {
  return Math.max(MOISTURE.thetaMin, baseTheta(t, p) - emberDryLoss(t, p));
}

/** Depth (m) of the drawn water table for a given theta, linear between config anchors. */
export function waterTableDepth(thetaValue) {
  const w = MOISTURE.waterTable;
  const k = (w.thetaWet - thetaValue) / (w.thetaWet - w.thetaDry);
  return w.depthWet + Math.min(1, Math.max(0, k)) * (w.depthDry - w.depthWet);
}
