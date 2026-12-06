// Entry point of the physics model: resolve a scenario and sample the world at time t.
// sampleWorld is pure: the same scenario and t always give the same physical values.
import { DEPTH } from '../config.js';
import { hourOfDay } from '../clock.js';
import { airTemp, airRH } from './air.js';
import { emberFront, emberTempRise, soilTemp } from './soilTemp.js';
import { baseTheta, theta, waterTableDepth } from './moisture.js';
import { emberCO, pulseCO } from './gas.js';

/** Merge scenario params over the JSON defaults. Returns { id, name, duration, keyMoments, p }. */
export function resolveScenario(scenariosJson, id) {
  const sc = scenariosJson.scenarios.find((s) => s.id === id);
  if (!sc) throw new Error(`Unknown scenario: ${id}`);
  return {
    id: sc.id,
    key: sc.key,
    duration: sc.duration,
    keyMoments: sc.keyMoments,
    expected: sc.expected,
    p: { ...scenariosJson.defaults, ...sc.params },
  };
}

/** Physical values at every sensor location, plus the hidden quantities used for labels and 3D. */
export function sampleWorld(t, p) {
  const hour = hourOfDay(t);
  const front = emberFront(t, p.ember);
  const coEmber = p.ember ? emberCO(front, p.ember) : 0;
  const coPulse = pulseCO(t, p.coEvents);
  const thetaValue = theta(t, p);
  return {
    t,
    hour,
    Tair: airTemp(hour, p),
    RH: airRH(hour, p),
    T10: soilTemp(DEPTH.T10, t, p, front),
    T30: soilTemp(DEPTH.T30, t, p, front),
    Ttc: soilTemp(DEPTH.TC, t, p, front),
    theta: thetaValue,
    CO: p.CObase + coEmber + coPulse,
    // Hidden ground truth: never shown as a sensor reading.
    ember: front,
    emberRise10: p.ember ? emberTempRise(DEPTH.T10, front, p.ember) : 0,
    emberRise30: p.ember ? emberTempRise(DEPTH.T30, front, p.ember) : 0,
    coEmber,
    coPulse,
    // The drawn water table follows the seasonal (field-wide) moisture only: an ember dries
    // the peat around itself, it does not lower the water table of the whole site.
    thetaSeasonal: baseTheta(t, p),
    waterTableDepth: waterTableDepth(baseTheta(t, p)),
  };
}
