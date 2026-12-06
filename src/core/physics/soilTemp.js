// Soil temperature = damped daily heat wave from above + moving ember source from below
// (docs/04 section 3). This is why T10 swings with the sun while T30 stays flat, and why
// an ember raises T30 (and the 40 cm thermocouple) before T10.
import { DAY_S, SOIL } from '../config.js';
import { clockSeconds } from '../clock.js';

const OMEGA = (2 * Math.PI) / DAY_S;
// Surface term sin(w tc - phi) peaks when w tc - phi = pi/2, i.e. at surfacePeakHour.
const PHI = OMEGA * SOIL.surfacePeakHour * 3600 - Math.PI / 2;

/** Daily component at depth z (m): T = Tmean + A exp(-z/D) sin(w t - z/D - phi). */
export function dailySoilTemp(z, t, p) {
  const damp = z / p.D;
  return p.TsoilMean + p.SurfAmp * Math.exp(-damp) * Math.sin(OMEGA * clockSeconds(t) - damp - PHI);
}

/**
 * Ember front position at time t. Before ignition: inactive.
 * r(tau) = max(0, r0 - v_h tau), z(tau) = max(zMin, z0 - v_z tau), tau in hours.
 */
export function emberFront(t, ember) {
  if (!ember || t < ember.start) return { active: false, tau_h: 0, z: null, r: null };
  const tau_h = (t - ember.start) / 3600;
  const v = ember.v_cm_per_h / 100; // m/h
  return {
    active: true,
    tau_h,
    r: Math.max(0, ember.r0 - v * ember.v_h_ratio * tau_h),
    z: Math.max(ember.zMin, ember.z0 - v * ember.v_z_ratio * tau_h),
  };
}

/** Ember temperature rise at depth z: TEmberCore exp(-dist / L), dist to the ember front. */
export function emberTempRise(z, front, ember) {
  if (!front.active) return 0;
  const dist = Math.hypot(z - front.z, front.r);
  return ember.TEmberCore * Math.exp(-dist / ember.L);
}

/** Physical soil temperature at depth z (before any sensor limit). */
export function soilTemp(z, t, p, front = emberFront(t, p.ember)) {
  return dailySoilTemp(z, t, p) + emberTempRise(z, front, p.ember);
}

/**
 * Physical soil temperature at any point of the 3D cutaway, for the heatmap.
 * depth: m below the surface; dx, dz: horizontal offset (m) from the stake axis.
 * The physics only knows the ember's horizontal distance r from the stake; for the
 * picture the ember is placed at distance r along +x (an illustrative direction, ASUMSI),
 * so the value at the stake (dx = dz = 0) equals soilTemp() exactly.
 */
export function soilTempAtPoint(depth, dx, dz, t, p, front = emberFront(t, p.ember)) {
  let rise = 0;
  if (front.active) {
    const dist = Math.hypot(depth - front.z, Math.hypot(dx - front.r, dz));
    rise = p.ember.TEmberCore * Math.exp(-dist / p.ember.L);
  }
  return dailySoilTemp(depth, t, p) + rise;
}
