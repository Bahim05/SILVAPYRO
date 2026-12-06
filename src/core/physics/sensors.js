// What a real sensor would report for a physical value: Gaussian noise, resolution,
// range limits, DS18B20 saturation at 125 C, and the CO sensor's first-order response.
import { SENSORS } from '../config.js';
import { nextGaussian } from '../rng.js';

export function quantize(value, resolution) {
  return Math.round(value / resolution) * resolution;
}

/**
 * Read one sensor. Returns { value, saturated }. Above the range the reading is pinned to
 * the limit with no noise, which is what a saturated DS18B20 shows (docs/04 3c).
 */
export function readSensor(physical, spec, stream) {
  if (physical >= spec.max) return { value: spec.max, saturated: true };
  if (physical <= spec.min) return { value: spec.min, saturated: true };
  const noisy = physical + spec.sigma * nextGaussian(stream);
  const value = Math.min(spec.max, Math.max(spec.min, quantize(noisy, spec.resolution)));
  return { value, saturated: false };
}

/** First-order low-pass: y moves toward x with time constant tau (exact for constant x). */
export function firstOrder(prev, target, dt, tau = SENSORS.ze07co.tau_s) {
  return target + (prev - target) * Math.exp(-dt / tau);
}

/** Read every node sensor at once from a world sample (see physics/index.js). */
export function readAll(world, stream) {
  const t10 = readSensor(world.T10, SENSORS.ds18b20, stream);
  const t30 = readSensor(world.T30, SENSORS.ds18b20, stream);
  return {
    T10: t10.value,
    T30: t30.value,
    T10saturated: t10.saturated,
    T30saturated: t30.saturated,
    Ttc: readSensor(world.Ttc, SENSORS.thermocouple, stream).value,
    Tair: readSensor(world.Tair, SENSORS.sht40Temp, stream).value,
    RH: readSensor(world.RH, SENSORS.sht40RH, stream).value,
    CO: readSensor(world.CO, SENSORS.ze07co, stream).value,
    theta: readSensor(world.theta, SENSORS.soilMoisture, stream).value,
  };
}
