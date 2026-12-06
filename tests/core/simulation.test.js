// End-to-end checks of the node on each scenario (docs/07 P0 behaviour), with the trained RF.
import { describe, it, expect } from 'vitest';
import { createSimState, step, jumpTo } from '../../src/core/simulation.js';
import { nextStatus } from '../../src/core/node/status.js';
import {
  createBaseline,
  updateBaseline,
  pushSample,
  baselineValue,
} from '../../src/core/node/baseline.js';

function runAll(id, seed) {
  let sim = createSimState(id, seed);
  while (!sim.ended) sim = step(sim, 600);
  return sim;
}
const frac = (log, pred) => log.filter(pred).length / log.length;

describe('status hysteresis', () => {
  it('rises at once, falls only after two low readings', () => {
    let s = { status: 'aman', lowCount: 0 };
    s = nextStatus(s, 0.65);
    expect(s.status).toBe('darurat');
    s = nextStatus(s, 0.5);
    expect(s.status).toBe('darurat');
    s = nextStatus(s, 0.5);
    expect(s.status).toBe('siaga');
    s = nextStatus(s, 0.27);
    expect(s.status).toBe('siaga'); // 0.27 is Aman by band but not below 0.25
  });
});

describe('baseline freeze', () => {
  it('holds its value while frozen and thaws after 1 h clear', () => {
    let b = createBaseline();
    for (let t = 0; t < 3600; t += 900) b = pushSample(b, t, 27, 27);
    b = updateBaseline(b, 3600, 40, 40, true);
    expect(baselineValue(b).T30).toBe(27);
    b = updateBaseline(b, 4500, 40, 40, false);
    expect(b.frozen).toBe(true);
    b = updateBaseline(b, 8100, 28, 28, false);
    expect(b.frozen).toBe(false);
  });
});

describe('same seed, same run', () => {
  it('is identical', () => {
    const a = runAll('bara', 7).log;
    const b = runAll('bara', 7).log;
    expect(a).toEqual(b);
  });
});

describe('Normal', () => {
  const { log } = runAll('normal');
  it('has no ember in its log', () => {
    expect(log.some((e) => e.ember)).toBe(false);
  });
  it('stays Aman and sleeps 15 min', () => {
    expect(log.every((e) => e.status === 'aman')).toBe(true);
    expect(log[1].t - log[0].t).toBe(900);
  });
  it('RF says aman', () => {
    expect(frac(log, (e) => e.cls === 'aman')).toBeGreaterThan(0.95);
  });
});

describe('Terik', () => {
  const { log } = runAll('terik');
  it('RF never predicts bara, threshold raises false alarms', () => {
    expect(log.some((e) => e.cls === 'bara')).toBe(false);
    expect(log.some((e) => e.thresholdAlarm)).toBe(true);
  });
});

describe('Gangguan non-bara', () => {
  const { log } = runAll('nonbara');
  it('RF calls the pulses gangguan_non_bara, threshold alarms, no bara', () => {
    expect(log.some((e) => e.cls === 'gangguan_non_bara')).toBe(true);
    expect(log.some((e) => e.thresholdAlarm)).toBe(true);
    expect(log.some((e) => e.cls === 'bara')).toBe(false);
  });
});

describe('Gambut mengering', () => {
  const { log } = runAll('kering');
  it('RF ends on kering_rawan and never bara', () => {
    expect(log.at(-1).cls).toBe('kering_rawan');
    expect(log.some((e) => e.cls === 'bara')).toBe(false);
  });
});

describe('Bara bawah permukaan', () => {
  const sim = runAll('bara');
  const { log } = sim;
  const first = (s) => log.find((e) => e.status === s)?.t ?? Infinity;
  it('escalates Aman -> Siaga -> Darurat', () => {
    expect(first('siaga')).toBeLessThan(first('darurat'));
    expect(first('darurat')).toBeLessThan(Infinity);
  });
  it('sleep interval shrinks 900 -> 180 -> 30 s', () => {
    const gaps = new Set(log.slice(1).map((e, i) => e.t - log[i].t));
    expect([...gaps].sort((a, b) => a - b)).toEqual([30, 180, 900]);
  });
  it('baseline is frozen in Darurat and the alarm is on', () => {
    expect(sim.lastCycle.status).toBe('darurat');
    expect(sim.lastCycle.baselineFrozen).toBe(true);
    expect(sim.lastCycle.alarm).toBe(true);
  });
  it('log carries the hidden ember truth from its start time on', () => {
    const start = log.find((e) => e.ember)?.t;
    expect(start).toBeGreaterThan(0);
    expect(log.every((e) => e.ember === e.t >= start)).toBe(true);
  });
  it('DS18B20 never saturates', () => {
    expect(log.some((e) => e.saturated)).toBe(false);
  });
});

describe('Bara dekat permukaan', () => {
  it('reaches Darurat with DS18B20 saturated and a hot thermocouple at the key moment', () => {
    const sim = jumpTo(createSimState('bara_dekat'), 7200);
    expect(sim.lastCycle.status).toBe('darurat');
    expect(sim.lastCycle.reading.T30saturated).toBe(true);
    expect(sim.lastCycle.reading.Ttc).toBeGreaterThan(125);
  });
});
