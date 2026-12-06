// Orchestrator and the only entry point of the simulation:
//   createSimState(scenarioId, seed) and step(simState, dtSim).
// Physics is continuous; the node only acts at its wake times, which depend on its status.
import scenariosJson from '../../data/scenarios.json';
import rfModel from '../../data/rf_model.json';
import { DEFAULT_SEED } from './config.js';
import { createStream } from './rng.js';
import { resolveScenario, sampleWorld } from './physics/index.js';
import { createNode, runCycle } from './node/stateMachine.js';
import { createBattery, integrateBattery, batteryVoltage, stateOfCharge } from './power.js';

/** Compact per-cycle record for charts and the AI vs threshold panel. */
function logEntry(c, battery) {
  return {
    soc: stateOfCharge(battery), // battery share left, for the power tab
    t: c.t,
    T10: c.f.T10,
    T30: c.f.T30,
    Ttc: c.f.Ttc,
    CO: c.f.CO,
    theta: c.f.theta,
    // Same signals before the EMA (raw) and before sensor noise (phys), for the chart toggle.
    T10raw: c.reading.T10,
    T30raw: c.reading.T30,
    Ttcraw: c.reading.Ttc,
    COraw: c.reading.CO,
    thetaraw: c.reading.theta,
    T10phys: c.world.T10,
    T30phys: c.world.T30,
    Ttcphys: c.world.Ttc,
    COphys: c.world.CO,
    thetaphys: c.world.theta,
    saturated: c.reading.T10saturated || c.reading.T30saturated,
    fhi: c.fhi.fhi,
    status: c.status,
    cls: c.rf.cls,
    pBara: c.rf.probs.bara,
    thresholdAlarm: c.thresholdAlarm,
    ember: c.world.ember.active, // ground truth of the simulation, for the AI vs threshold tally
  };
}

/**
 * @param {string} scenarioId id from data/scenarios.json
 * @param {number} seed PRNG seed; the same seed replays the same run
 * @param {{ scenarios?: object, model?: object }} [opts] overrides for tests
 */
export function createSimState(scenarioId, seed = DEFAULT_SEED, opts = {}) {
  const scenario = resolveScenario(opts.scenarios ?? scenariosJson, scenarioId);
  const model = opts.model ?? rfModel;
  const stream = createStream(seed);
  const node = createNode(scenario.p, stream);
  // The node takes its first reading the moment it powers on (t = 0), so every view has a
  // real cycle to show from the first frame instead of empty placeholders.
  return step(
    {
      scenario,
      model,
      seed,
      stream,
      t: 0,
      ended: false,
      nextWake: 0,
      node,
      world: sampleWorld(0, scenario.p),
      lastCycle: null,
      battery: createBattery(),
      log: [],
    },
    0
  );
}

/**
 * Advance simulated time by dtSim seconds, running every node cycle whose wake time falls
 * inside the step. Returns a new top-level state; the log array is appended in place so
 * long runs stay cheap.
 */
export function step(sim, dtSim) {
  // dtSim 0 is allowed: it runs a cycle that is due now (the power-on reading) and no more.
  if (sim.ended || dtSim < 0) return sim;
  const t1 = Math.min(sim.t + dtSim, sim.scenario.duration);
  let { node, nextWake, lastCycle, battery } = sim;
  // The battery drains at the average current of the interval the node is sleeping in, and
  // the panel charges it by day; it is integrated up to each wake, then to the end of step.
  let tb = sim.t;
  while (nextWake <= t1) {
    if (lastCycle) battery = integrateBattery(battery, tb, nextWake, lastCycle.sleep_s);
    tb = nextWake;
    const out = runCycle(node, sim.scenario.p, sim.stream, sim.model, nextWake);
    node = out.node;
    lastCycle = out.cycle;
    lastCycle.packet.vbat = batteryVoltage(battery);
    sim.log.push(logEntry(lastCycle, battery));
    nextWake += lastCycle.sleep_s;
  }
  if (lastCycle) battery = integrateBattery(battery, tb, t1, lastCycle.sleep_s);
  return {
    ...sim,
    t: t1,
    ended: t1 >= sim.scenario.duration,
    nextWake,
    node,
    lastCycle,
    battery,
    world: sampleWorld(t1, sim.scenario.p),
  };
}

/** Jump to a key moment by running the simulation forward (never backwards). */
export function jumpTo(sim, t) {
  return step(sim, t - sim.t);
}
