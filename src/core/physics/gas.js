// CO ground truth near the inlet, docs/04 section 5:
// baseline + ember term (delayed by the gas travel factor) + non-ember Gaussian pulses.
// Soil temperature does not change during the non-ember pulses.
import { EMBER } from '../config.js';

/** f_gas(tau): 0 before gasDelay, ramps to 1 over gasRamp (ASUMSI, gas travel through peat). */
export function gasFactor(tau_h, ember) {
  const delay = ember.gasDelay_h ?? 0;
  const ramp = ember.gasRamp_h ?? 0;
  if (tau_h < delay) return 0;
  if (ramp <= 0) return 1;
  return Math.min(1, (tau_h - delay) / ramp);
}

/** CO from the ember: f_gas COEmberMax exp(-z/0.25) exp(-r/0.6). */
export function emberCO(front, ember) {
  if (!front.active) return 0;
  return (
    gasFactor(front.tau_h, ember) *
    ember.COEmberMax *
    Math.exp(-front.z / EMBER.coDepthScale) *
    Math.exp(-front.r / EMBER.coRadiusScale)
  );
}

/** Sum of passing smoke pulses A exp(-(t - tc)^2 / (2 sigma^2)), sigma given in minutes. */
export function pulseCO(t, coEvents = []) {
  let sum = 0;
  for (const e of coEvents) {
    const sigma = e.sigma_min * 60;
    sum += e.A * Math.exp(-((t - e.tc) ** 2) / (2 * sigma * sigma));
  }
  return sum;
}
