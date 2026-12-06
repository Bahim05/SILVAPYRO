// Battery state of charge, average current per status and solar charging by hour
// (docs/04 7, rumus 6). Pure functions; the simulation keeps one battery per node.
import { POWER } from './config.js';
import { averageCurrent } from './formulas.js';
import { hourOfDay } from './clock.js';

/** Usable capacity: 2 x 3000 mAh in parallel, 80 % depth of discharge = 4800 mAh. */
export const usableCapacity = () => POWER.cellCapacity_mAh * POWER.cells * POWER.depthOfDischarge;

export const createBattery = () => ({ soc_mAh: usableCapacity() * POWER.initialSoc });

/** Solar charging current at a clock hour: a sine over daylight, zero at night (ASUMSI). */
export function solarCurrent(hour) {
  const { solarStartHour: a, solarEndHour: b, solarCharge_mA } = POWER;
  if (hour < a || hour >= b) return 0;
  return solarCharge_mA * Math.sin((Math.PI * (hour - a)) / (b - a));
}

/**
 * Integrate the battery from simulated time t0 to t1 while the node sleeps with interval_s.
 * Done in short chunks so the solar sine is followed even across long jumps.
 */
export function integrateBattery(battery, t0, t1, interval_s) {
  let soc = battery.soc_mAh;
  const load = averageCurrent(interval_s);
  const cap = usableCapacity();
  for (let t = t0; t < t1;) {
    const dt = Math.min(POWER.integrateStep_s, t1 - t);
    const net = solarCurrent(hourOfDay(t + dt / 2)) - load;
    soc = Math.min(cap, Math.max(0, soc + (net * dt) / 3600));
    t += dt;
  }
  return soc === battery.soc_mAh ? battery : { soc_mAh: soc };
}

/** Share of the usable capacity left, 0..1. */
export const stateOfCharge = (battery) => battery.soc_mAh / usableCapacity();

/** Illustrative cell voltage for the packet (linear between empty and full, ASUMSI). */
export const voltageFromSoc = (soc) => POWER.vEmpty + (POWER.vFull - POWER.vEmpty) * soc;
export const batteryVoltage = (battery) => voltageFromSoc(stateOfCharge(battery));

/** Days the node lasts with no sun at the current average current. */
export const daysWithoutSun = (battery, interval_s) =>
  battery.soc_mAh / (averageCurrent(interval_s) * 24);
