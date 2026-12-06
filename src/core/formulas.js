// SILVAPYRO formulas (1)-(6) from docs/04 section 7. Pure functions, no state.
// Every constant comes from config.js; callers may override for what-if displays.
import { FORMULA, MOISTURE, STATUS, POWER } from './config.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** (1) Saturation vapour pressure, Tetens (FAO-56). T in degC, result in kPa. */
export function saturationVaporPressure(T, k = FORMULA.tetens) {
  return k.a * Math.exp((k.b * T) / (T + k.c));
}

/** (2) Vapour Pressure Deficit in kPa. RH in percent. */
export function vpd(T, RH) {
  return saturationVaporPressure(T) * (1 - RH / 100);
}

/** (3) Soil temperature anomaly against its (possibly frozen) 24 h baseline. */
export function deltaT(T, baseline) {
  return T - baseline;
}

/**
 * (4) Peat Dryness Index, 0..1.
 * PDI = alpha (1 - theta/thetaSat) + (1 - alpha) min(1, VPD / VPDcrit), theta/thetaSat clamped to [0, 1].
 */
export function pdi(
  theta,
  vpdKPa,
  { alpha = FORMULA.pdiAlpha, thetaSat = MOISTURE.thetaSat, vpdCrit = FORMULA.vpdCrit } = {}
) {
  const wetness = clamp01(theta / thetaSat);
  return alpha * (1 - wetness) + (1 - alpha) * Math.min(1, Math.max(0, vpdKPa) / vpdCrit);
}

/** Normalised temperature term of FHI: min(1, max(0, dTmax / dTcrit)). */
export function deltaTScore(dTmax, dTCrit = FORMULA.dTCrit) {
  return clamp01(dTmax / dTCrit);
}

/**
 * (5) Fire Hazard Index split into its three weighted contributions, so the UI can draw
 * the stacked bar without recomputing anything. fhi = sum of the parts.
 */
export function fhiParts(pBara, pdiValue, dTmax, { weights = FORMULA.weights, dTCrit } = {}) {
  const parts = {
    pBara: weights.pBara * clamp01(pBara),
    pdi: weights.pdi * clamp01(pdiValue),
    dT: weights.dT * deltaTScore(dTmax, dTCrit),
  };
  return { ...parts, fhi: parts.pBara + parts.pdi + parts.dT };
}

/** (5) Fire Hazard Index, 0..1. */
export function fhi(pBara, pdiValue, dTmax, opts) {
  return fhiParts(pBara, pdiValue, dTmax, opts).fhi;
}

/**
 * Status band for an FHI value, without hysteresis (core/node/status.js adds that).
 * Aman: FHI < 0.3, Siaga: 0.3 <= FHI < 0.6, Darurat: FHI >= 0.6.
 */
export function statusFromFhi(
  value,
  { siagaMin = STATUS.siagaMin, daruratMin = STATUS.daruratMin } = {}
) {
  // Round to 1e-9 so values like 0.1 + 0.2 land in the intended band.
  const v = Math.round(value * 1e9) / 1e9;
  if (v >= daruratMin) return 'darurat';
  if (v >= siagaMin) return 'siaga';
  return 'aman';
}

/**
 * (6) Average current in mA over one duty cycle:
 * I = (tActive Iactive + (Tinterval - tActive) Isleep) / Tinterval.
 * An interval at or below tActive means the node never sleeps (Darurat).
 */
export function averageCurrent(
  interval_s,
  { tActive = POWER.tActive_s, iActive = POWER.iActive_mA, iSleep = POWER.iSleep_mA } = {}
) {
  if (interval_s <= tActive) return iActive;
  return (tActive * iActive + (interval_s - tActive) * iSleep) / interval_s;
}
