// One wake cycle of the node (docs/04 8):
// SLEEP -> WAKE -> STABILIZE -> READ -> COMPUTE -> INFER -> FHI -> ACT -> SEND -> SLEEP.
// Computed in one call at the wake time; the UI animates the phases at a readable pace.
import { BASELINE, NODE } from '../config.js';
import { vpd, pdi, fhiParts } from '../formulas.js';
import { readAll } from '../physics/sensors.js';
import { sampleWorld } from '../physics/index.js';
import { emaAll } from './ema.js';
import { createBaseline, baselineValue, pushSample, updateBaseline } from './baseline.js';
import { buildFeatures, trimHistory } from './features.js';
import { createStatus, nextStatus, sleepInterval } from './status.js';
import { thresholdAlarm } from './threshold.js';
import { predict } from './rf.js';

export const PHASES = [
  'SLEEP',
  'WAKE',
  'STABILIZE',
  'READ',
  'COMPUTE',
  'INFER',
  'FHI',
  'ACT',
  'SEND',
];

const SIGNALS = ['T10', 'T30', 'Ttc', 'Tair', 'RH', 'CO', 'theta'];

/**
 * Node state before t = 0. A fast 24 h warm-up (docs/04 rumus 3) fills the EMA, the baseline
 * and the rate history so deltaT is meaningful from the first real cycle.
 */
export function createNode(p, stream) {
  let f = null;
  let baseline = createBaseline();
  const history = [];
  for (let t = -NODE.warmup_s; t < 0; t += NODE.warmupStep_s) {
    const r = readAll(sampleWorld(t, p), stream);
    f = emaAll(f, r, SIGNALS);
    baseline = pushSample(baseline, t, f.T10, f.T30);
    history.push({ t, T10: f.T10, T30: f.T30, CO: f.CO });
  }
  return { f, baseline, status: createStatus(), history, cycles: 0 };
}

/** Run the cycle at time t. Returns { node, cycle } where cycle is everything the UI shows. */
export function runCycle(node, p, stream, model, t) {
  // READ: physical world -> sensor readings (noise, resolution, saturation) -> EMA.
  const world = sampleWorld(t, p);
  const reading = readAll(world, stream);
  const f = emaAll(node.f, reading, SIGNALS);

  // COMPUTE: VPD, deltaT against the (possibly frozen) baseline, PDI, rates.
  const base = baselineValue(node.baseline);
  const vpdValue = vpd(f.Tair, f.RH);
  const pdiValue = pdi(f.theta, vpdValue);
  const features = buildFeatures({ t, f, base, history: node.history, vpdValue, pdiValue });
  const dTmax = Math.max(features.dT10, features.dT30);

  // INFER + FHI: Random Forest probabilities, then FHI and status with hysteresis.
  const rf = predict(model, features);
  const parts = fhiParts(rf.probs.bara, pdiValue, dTmax);
  const status = nextStatus(node.status, parts.fhi);

  // ACT: freeze or release the baseline, set the sleep interval, alarm in Darurat.
  const freezeNow = status.status !== 'aman' || dTmax >= BASELINE.freezeDeltaT;
  const baseline = updateBaseline(node.baseline, t, f.T10, f.T30, freezeNow);
  const sleep_s = sleepInterval(status.status);
  const alarm = status.status === 'darurat';

  // SEND: compact packet (vbat is filled in by the power model in Phase 5).
  const packet = {
    id: NODE.id,
    ts: t,
    status: status.status,
    fhi: parts.fhi,
    T10: f.T10,
    T30: f.T30,
    CO: f.CO,
    theta: f.theta,
    vbat: null,
    hops: 0,
    priority: alarm,
  };

  const history = trimHistory([...node.history, { t, T10: f.T10, T30: f.T30, CO: f.CO }], t);
  const cycle = {
    t,
    world,
    reading,
    f,
    base,
    features,
    dTmax,
    vpd: vpdValue,
    pdi: pdiValue,
    rf,
    fhi: parts,
    prevStatus: node.status.status,
    status: status.status,
    baselineFrozen: baseline.frozen,
    sleep_s,
    alarm,
    thresholdAlarm: thresholdAlarm(dTmax, f.CO),
    packet,
  };
  return {
    node: { f, baseline, status, history, cycles: node.cycles + 1 },
    cycle,
  };
}
