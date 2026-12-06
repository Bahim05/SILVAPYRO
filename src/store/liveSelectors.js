// Display-ready values for the HTML panels (scenario, status, AI, charts, flow, formulas).
// Everything numeric is taken from the cycle core/ already computed; the few derived values
// (e_s, deltaT score, average current) call core/formulas.js, never a copy of a formula.
import scenariosJson from '../../data/scenarios.json';
import metrics from '../../data/rf_metrics.json';
import { clockParts, hourOfDay } from '../core/clock.js';
import { saturationVaporPressure, deltaTScore, averageCurrent } from '../core/formulas.js';
import {
  stateOfCharge,
  daysWithoutSun,
  solarCurrent,
  usableCapacity,
  batteryVoltage,
} from '../core/power.js';
import {
  BASELINE,
  NETWORK,
  FORMULA,
  MOISTURE,
  POWER,
  STATUS,
  THRESHOLD_RULE,
  TIME,
} from '../core/config.js';

export const scenarioList = scenariosJson.scenarios;
export const classList = scenariosJson.classes;
export const modelMetrics = metrics;
export const constants = {
  BASELINE,
  FORMULA,
  MOISTURE,
  STATUS,
  THRESHOLD_RULE,
  POWER,
  SLEEP: STATUS.sleep_s,
  NETWORK,
  speeds: TIME.speeds,
};

export const selectCycle = (s) => s.sim.lastCycle;

/**
 * Memoize a selector on the node's last cycle: its value only changes when the node wakes,
 * so subscribers (compared with Object.is) fire once per cycle, not once per frame.
 */
function byCycle(fn) {
  let cycle;
  let value;
  let ready = false;
  return (s) => {
    if (!ready || s.sim.lastCycle !== cycle) {
      cycle = s.sim.lastCycle;
      value = fn(s);
      ready = true;
    }
    return value;
  };
}
export const selectPacketTotal = (s) => s.sim.log.length;

/** Clock parts; compare with shallowEqual so it only fires once per simulated minute. */
export const selectClock = (s) => clockParts(s.sim.t);

/** Scenario choice and transport state (changes rarely). */
export function selectPlayback(s) {
  return {
    scenarioId: s.sim.scenario.id,
    playing: s.ui.playing,
    speed: s.ui.speed,
    ended: s.sim.ended,
  };
}

/** Timeline position; fires every frame while playing, so panels throttle their redraw. */
export function selectTimeline(s) {
  return { scenarioId: s.sim.scenario.id, t: s.sim.t, duration: s.sim.scenario.duration };
}

export const scenarioById = (id) => scenarioList.find((x) => x.id === id) ?? null;

let liveCache = { cycle: undefined, solar: undefined, value: null };

/**
 * Live value per signal id used in components.json liveSignals (null when not yet known).
 * The battery level follows the node cycle too (it changes slowly).
 */
export function selectLiveSignals(s) {
  const c = s.sim.lastCycle;
  const h = hourOfDay(s.sim.t);
  const solar = h >= POWER.solarStartHour && h < POWER.solarEndHour;
  if (liveCache.cycle === c && liveCache.solar === solar) return liveCache.value;
  const v = c
    ? {
        T10: c.f.T10,
        T30: c.f.T30,
        Ttc: c.f.Ttc,
        theta: c.f.theta,
        CO: c.f.CO,
        Tair: c.f.Tair,
        RH: c.f.RH,
        dT10: c.features.dT10,
        dT30: c.features.dT30,
        rateT10: c.features.rateT10,
        rateT30: c.features.rateT30,
        T30minusT10: c.features.T30minusT10,
        rateCO: c.features.rateCO,
        VPD: c.vpd,
        PDI: c.pdi,
        Pbara: c.rf.probs.bara,
        rfClass: c.rf.cls,
        nodeState: c.status,
        alarm: c.alarm,
        lastPacket: c.packet,
        avgCurrent: averageCurrent(c.sleep_s),
        solarCharging: solar,
        battery: stateOfCharge(s.sim.battery) * 100,
        saturated10: c.reading.T10saturated,
        saturated30: c.reading.T30saturated,
      }
    : null;
  liveCache = { cycle: c, solar, value: v };
  return v;
}

/** FHI gauge, its three weighted parts and the node's reaction. */
export const selectFhiView = byCycle((s) => {
  const c = s.sim.lastCycle;
  if (!c) return null;
  return {
    fhi: c.fhi.fhi,
    parts: { pBara: c.fhi.pBara, pdi: c.fhi.pdi, dT: c.fhi.dT },
    status: c.status,
    sleep_s: c.sleep_s,
    baselineFrozen: c.baselineFrozen,
    alarm: c.alarm,
  };
});

/** Random Forest output: predicted class and the four probabilities in class order. */
export const selectAiView = byCycle((s) => {
  const c = s.sim.lastCycle;
  if (!c) return null;
  return { cls: c.rf.cls, probs: c.rf.probs };
});

let tally = { log: null, n: 0, rf: 0, thr: 0 };

/**
 * RF vs the plain threshold rule on the same cycle, against the simulation's ground truth
 * (is there an ember in the hidden world right now), plus false alarms counted since t = 0.
 */
export const selectVsView = byCycle((s) => {
  const c = s.sim.lastCycle;
  const log = s.sim.log;
  if (tally.log !== log || log.length < tally.n) tally = { log, n: 0, rf: 0, thr: 0 };
  for (; tally.n < log.length; tally.n++) {
    const e = log[tally.n];
    if (!e.ember && e.cls === 'bara') tally.rf++;
    if (!e.ember && e.thresholdAlarm) tally.thr++;
  }
  if (!c) return null;
  return {
    truth: c.world.ember.active,
    rfBara: c.rf.cls === 'bara',
    thrAlarm: c.thresholdAlarm,
    falseRf: tally.rf,
    falseThr: tally.thr,
    cycles: log.length,
  };
});

/** Chart input: the per-cycle log (appended in place) and the time window. */
export function selectChartView(s) {
  const sc = s.sim.scenario;
  return {
    scenarioId: sc.id,
    log: s.sim.log,
    n: s.sim.log.length,
    t: s.sim.t,
    duration: sc.duration,
  };
}

let netCache = { net: null, sel: null, value: null };
/** Network tab: recent packets, the feed, routes, and the last packet of each node. */
export function selectNetView(s) {
  const { net } = s;
  const sel = s.ui.selectedNodeId;
  if (netCache.net === net && netCache.sel === sel) return netCache.value;
  const lastById = {};
  for (const p of net.packets) lastById[p.id] = p;
  const value = {
    packets: net.packets,
    feed: net.feed,
    routes: net.routes,
    lastStatus: net.lastStatus,
    n02Ember: net.n02Ember,
    lastById,
    selected: sel,
  };
  netCache = { net, sel, value };
  return value;
}

/** Power tab: battery, current at the present status, solar charging now. New object per
 *  call: subscribe with shallowEqual. */
export function selectPowerView(s) {
  const b = s.sim.battery;
  const status = s.sim.lastCycle?.status ?? 'aman';
  const sleep = STATUS.sleep_s[status];
  return {
    status,
    soc: stateOfCharge(b),
    soc_mAh: b.soc_mAh,
    capacity: usableCapacity(),
    avg: averageCurrent(sleep),
    days: daysWithoutSun(b, sleep),
    solar_mA: solarCurrent(hourOfDay(s.sim.t)),
    vbat: batteryVoltage(b),
  };
}

/** Node cycle diagram: last cycle, its count and when the node wakes next. */
export const selectFlowView = byCycle((s) => {
  return {
    cycle: s.sim.lastCycle,
    count: s.sim.log.length,
    nextWake: s.sim.nextWake,
  };
});

/** Values substituted into formulas (1) to (5). */
export const selectFormulaView = byCycle((s) => {
  const c = s.sim.lastCycle;
  if (!c) return null;
  const { f } = c;
  return {
    T: f.Tair,
    RH: f.RH,
    es: saturationVaporPressure(f.Tair),
    vpd: c.vpd,
    T10: f.T10,
    T30: f.T30,
    base10: c.base?.T10 ?? null,
    base30: c.base?.T30 ?? null,
    dT10: c.features.dT10,
    dT30: c.features.dT30,
    dTmax: c.dTmax,
    theta: f.theta,
    pdi: c.pdi,
    pBara: c.rf.probs.bara,
    dTscore: deltaTScore(c.dTmax),
    fhi: c.fhi.fhi,
    frozen: c.baselineFrozen,
  };
});
