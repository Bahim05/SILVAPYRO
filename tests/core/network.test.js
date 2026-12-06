import { describe, it, expect } from 'vitest';
import { computeRoutes, GATEWAY } from '../../src/core/network/lora.js';
import { createNetwork, stepNetwork } from '../../src/core/network/gateway.js';
import { createSimState, step } from '../../src/core/simulation.js';
import { NETWORK } from '../../src/core/config.js';
import {
  integrateBattery,
  createBattery,
  usableCapacity,
  solarCurrent,
} from '../../src/core/power.js';

describe('LoRa routes', () => {
  it('every node reaches the gateway within maxHops, N-02 relays through N-01', () => {
    const r = computeRoutes();
    for (const n of NETWORK.nodes) {
      expect(r[n.id]).not.toBeNull();
      expect(r[n.id].at(-1)).toBe(GATEWAY);
      expect(r[n.id].length - 1).toBeLessThanOrEqual(NETWORK.maxHops);
    }
    expect(r['N-01']).toEqual(['N-01', GATEWAY]);
    expect(r['N-02']).toEqual(['N-02', 'N-01', GATEWAY]);
  });
});

describe('power', () => {
  it('drains about 120 mAh per day while Aman without sun, never above capacity', () => {
    expect(solarCurrent(3)).toBe(0);
    expect(solarCurrent(12)).toBeGreaterThan(250);
    const b = { soc_mAh: 3000 };
    // Night only: 19:00 to 05:00 clock is t = 13 h .. 23 h from the 06:00 start.
    const after = integrateBattery(b, 13 * 3600, 23 * 3600, 900);
    expect(3000 - after.soc_mAh).toBeCloseTo(4.967 * 10, 0);
    const full = integrateBattery({ soc_mAh: usableCapacity() }, 0, 86400, 900);
    expect(full.soc_mAh).toBeLessThanOrEqual(usableCapacity());
    expect(createBattery().soc_mAh).toBeCloseTo(usableCapacity() * 0.8, 6);
  });
});

describe('network', () => {
  it('turns cycles into packets and alerts only on status changes', () => {
    let main = createSimState('bara');
    let net = createNetwork(main);
    expect(net.packets.length).toBeGreaterThan(0);
    main = step(main, 100000);
    net = stepNetwork(net, main);
    expect(net.packets.length).toBeLessThanOrEqual(NETWORK.keepPackets);
    const n01 = net.feed.filter((f) => f.id === 'N-01');
    expect(n01.some((f) => f.status === 'darurat')).toBe(true);
    // Others run Normal: no alerts from them.
    expect(net.feed.every((f) => f.id === 'N-01')).toBe(true);
    for (const p of net.packets) expect(p.vbat).toBeGreaterThan(3.2);
  });

  it('N-02 burns with the toggle, later than N-01 would', () => {
    const main = step(createSimState('normal'), 150000);
    const net = createNetwork(main, { n02Ember: true });
    expect(net.feed.some((f) => f.id === 'N-02' && f.status !== 'aman')).toBe(true);
    const n02 = net.packets.filter((p) => p.id === 'N-02');
    expect(n02.at(-1).path).toEqual(['N-02', 'N-01', GATEWAY]);
  });
});
