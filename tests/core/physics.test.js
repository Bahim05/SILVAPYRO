// Behaviour each scenario must show (docs/04, docs/07). These guard the story of the video.
import { describe, it, expect } from 'vitest';
import scenarios from '../../data/scenarios.json';
import { resolveScenario, sampleWorld } from '../../src/core/physics/index.js';
import { readAll } from '../../src/core/physics/sensors.js';
import { createStream } from '../../src/core/rng.js';
import { clockParts, hourOfDay } from '../../src/core/clock.js';
import { ema } from '../../src/core/node/ema.js';

const sc = (id) => resolveScenario(scenarios, id);

/** Sample a scenario every `step` seconds and return the world samples. */
function run(id, step = 300) {
  const { p, duration } = sc(id);
  const out = [];
  for (let t = 0; t <= duration; t += step) out.push(sampleWorld(t, p));
  return out;
}
const range = (xs) => Math.max(...xs) - Math.min(...xs);
const firstT = (samples, pred) => samples.find(pred)?.t ?? Infinity;

describe('clock', () => {
  it('starts on day 1 at 06:00', () => {
    expect(clockParts(0)).toEqual({ day: 1, hour: 6, minute: 0 });
  });
  it('t = 64800 is midnight of day 2', () => {
    expect(clockParts(64800)).toEqual({ day: 2, hour: 0, minute: 0 });
  });
});

describe('Normal: T10 swings daily, T30 stays flat', () => {
  const s = run('normal');
  it('T10 daily swing is about 2 x 1.17 C', () => {
    expect(range(s.map((w) => w.T10))).toBeCloseTo(2 * 8 * Math.exp(-0.1 / 0.052), 1);
  });
  it('T30 swing stays below 0.1 C', () => {
    expect(range(s.map((w) => w.T30))).toBeLessThan(0.1);
  });
  it('T10 peaks around 20:20 because the wave lags with depth', () => {
    const day1 = s.filter((w) => w.t < 86400);
    const peak = day1.reduce((a, b) => (b.T10 > a.T10 ? b : a));
    expect(Math.abs(hourOfDay(peak.t) - 20.35)).toBeLessThan(0.3);
  });
  it('no ember and no CO pulses', () => {
    expect(s.every((w) => !w.ember.active && w.coPulse === 0)).toBe(true);
  });
});

describe('Terik: deltaT10 crosses 2 C from above, T30 still flat', () => {
  const s = run('terik');
  it('T10 amplitude above 2 C', () => {
    expect(range(s.map((w) => w.T10)) / 2).toBeGreaterThan(2);
  });
  it('T30 swing stays below 0.1 C', () => {
    expect(range(s.map((w) => w.T30))).toBeLessThan(0.1);
  });
  it('key moment 20:00 is near the T10 peak', () => {
    const { p } = sc('terik');
    const w = sampleWorld(50400, p);
    expect(w.T10 - p.TsoilMean).toBeGreaterThan(2);
  });
});

describe('Kering: theta falls, water table drops', () => {
  const { p } = sc('kering');
  it('theta is above 0.35 just before the key moment and below after it', () => {
    expect(sampleWorld(352800, p).theta).toBeGreaterThan(0.35);
    expect(sampleWorld(360000, p).theta).toBeLessThan(0.35);
  });
  it('water table at the end is deeper than at the start', () => {
    expect(sampleWorld(864000, p).waterTableDepth).toBeGreaterThan(
      sampleWorld(0, p).waterTableDepth
    );
  });
});

describe('Non-bara: CO pulses without soil heating', () => {
  const { p } = sc('nonbara');
  const normal = sc('normal').p;
  it('CO peaks near 56 ppm at 00:00 day 2', () => {
    expect(sampleWorld(64800, p).CO).toBeCloseTo(56, 0);
  });
  it('soil temperatures equal the Normal scenario', () => {
    for (const t of [25200, 64800, 151200]) {
      expect(sampleWorld(t, p).T30).toBeCloseTo(sampleWorld(t, normal).T30, 10);
      expect(sampleWorld(t, p).T10).toBeCloseTo(sampleWorld(t, normal).T10, 10);
    }
  });
});

describe('Bara: T30 first, then T10, then CO; no DS18B20 saturation', () => {
  const s = run('bara', 60);
  const t30 = firstT(s, (w) => w.emberRise30 >= 1);
  const t10 = firstT(s, (w) => w.emberRise10 >= 1);
  const tco = firstT(s, (w) => w.coEmber >= 1);
  it('order of events', () => {
    expect(t30).toBeLessThan(t10);
    expect(t10).toBeLessThan(tco);
  });
  it('T30 rises around 17:30, T10 around 22:30, CO after midnight', () => {
    expect(Math.abs(t30 - 41400)).toBeLessThan(1800);
    expect(Math.abs(t10 - 59400)).toBeLessThan(1800);
    expect(tco).toBeGreaterThanOrEqual(64800);
  });
  it('physical T30 never reaches 125 C', () => {
    expect(Math.max(...s.map((w) => w.T30))).toBeLessThan(115);
  });
  it('CO ends above the 15 ppm threshold', () => {
    expect(s.at(-1).CO).toBeGreaterThan(15);
  });
});

describe('Bara dekat: DS18B20 saturates, thermocouple reads above 125 C', () => {
  const { p } = sc('bara_dekat');
  it('at the key moment (t = 7200)', () => {
    const w = sampleWorld(7200, p);
    const r = readAll(w, createStream(1));
    expect(w.T30).toBeGreaterThan(125);
    expect(r.T30).toBe(125);
    expect(r.T30saturated).toBe(true);
    expect(r.Ttc).toBeGreaterThan(125);
  });
});

describe('sensors and filters', () => {
  it('the same seed gives identical readings', () => {
    const { p } = sc('bara');
    const a = createStream(42);
    const b = createStream(42);
    for (let t = 0; t < 86400; t += 900) {
      const w = sampleWorld(t, p);
      expect(readAll(w, a)).toEqual(readAll(w, b));
    }
  });
  it('EMA seeds with the first value, then smooths', () => {
    expect(ema(null, 10)).toBe(10);
    expect(ema(10, 20)).toBeCloseTo(13, 10);
  });
});
