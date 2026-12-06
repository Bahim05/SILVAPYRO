// Required formula tests from docs/04 section 7.
import { describe, it, expect } from 'vitest';
import {
  saturationVaporPressure,
  vpd,
  deltaT,
  pdi,
  fhi,
  fhiParts,
  statusFromFhi,
  averageCurrent,
} from '../../src/core/formulas.js';
import { STATUS } from '../../src/core/config.js';

describe('(1) saturation vapour pressure, Tetens', () => {
  it('e_s(20) is about 2.338 kPa', () => {
    expect(Math.abs(saturationVaporPressure(20) - 2.338)).toBeLessThan(0.005);
  });
  it('e_s(35) is about 5.623 kPa', () => {
    expect(Math.abs(saturationVaporPressure(35) - 5.623)).toBeLessThan(0.005);
  });
});

describe('(2) VPD', () => {
  it('VPD(30 C, 60%) is about 1.697 kPa', () => {
    expect(Math.abs(vpd(30, 60) - 1.697)).toBeLessThan(0.005);
  });
  it('is zero at 100% RH', () => {
    expect(vpd(25, 100)).toBe(0);
  });
});

describe('(3) deltaT', () => {
  it('is reading minus baseline', () => {
    expect(deltaT(29.5, 27)).toBeCloseTo(2.5, 10);
  });
});

describe('(4) PDI', () => {
  it('PDI(theta = 0.85, VPD = 0) = 0', () => {
    expect(pdi(0.85, 0)).toBe(0);
  });
  it('PDI(theta = 0, VPD >= 2) = 1', () => {
    expect(pdi(0, 2)).toBeCloseTo(1, 12);
    expect(pdi(0, 3.5)).toBeCloseTo(1, 12);
  });
  it('clamps theta above saturation to a wetness of 1', () => {
    expect(pdi(0.95, 0)).toBe(0);
  });
});

describe('(5) FHI', () => {
  it('FHI(P = 1, PDI = 1, dT >= 8) = 1', () => {
    expect(fhi(1, 1, 8)).toBeCloseTo(1, 12);
    expect(fhi(1, 1, 20)).toBeCloseTo(1, 12);
  });
  it('FHI(0, 0, dT <= 0) = 0', () => {
    expect(fhi(0, 0, 0)).toBe(0);
    expect(fhi(0, 0, -3)).toBe(0);
  });
  it('parts add up to the total with weights 0.5 / 0.25 / 0.25', () => {
    const p = fhiParts(0.6, 0.4, 4);
    expect(p.pBara).toBeCloseTo(0.3, 12);
    expect(p.pdi).toBeCloseTo(0.1, 12);
    expect(p.dT).toBeCloseTo(0.125, 12);
    expect(p.fhi).toBeCloseTo(0.525, 12);
  });
});

describe('status classification', () => {
  it.each([
    [0.29, 'aman'],
    [0.3, 'siaga'],
    [0.59, 'siaga'],
    [0.6, 'darurat'],
  ])('FHI %f -> %s', (value, expected) => {
    expect(statusFromFhi(value)).toBe(expected);
  });
});

describe('(6) average current', () => {
  it('Aman (900 s) is about 4.97 mA', () => {
    expect(averageCurrent(STATUS.sleep_s.aman)).toBeCloseTo(4.967, 3);
  });
  it('Siaga (180 s) is about 21 mA', () => {
    expect(averageCurrent(STATUS.sleep_s.siaga)).toBeCloseTo(20.83, 2);
  });
  it('Darurat (30 s) keeps the node active', () => {
    expect(averageCurrent(STATUS.sleep_s.darurat)).toBe(120);
  });
});
