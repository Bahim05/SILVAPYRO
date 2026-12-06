// The five-node network around the gateway "Kantor Desa" (docs/04 9, F-09). N-01 is the
// node in 3D and follows the chosen scenario; N-02 to N-05 run the Normal scenario, except
// that "N-02 ikut membara" gives N-02 the bara scenario with its ember 3 h later.
// Every new cycle of every node becomes a packet; the gateway forwards it (MQTT, TLS) and
// the feed gets a notification only on a change to Siaga or Darurat, or recovery to Aman.
import scenariosJson from '../../../data/scenarios.json';
import { NETWORK } from '../config.js';
import { createSimState, step } from '../simulation.js';
import { computeRoutes, makePacket } from './lora.js';

/** Scenario table where one scenario lasts as long as N-01's run (and may start later). */
function scenariosFor(id, duration, emberDelay_s = 0) {
  return {
    ...scenariosJson,
    scenarios: scenariosJson.scenarios.map((s) => {
      if (s.id !== id) return s;
      const params =
        emberDelay_s && s.params.ember
          ? {
              ...s.params,
              ember: { ...s.params.ember, start: s.params.ember.start + emberDelay_s },
            }
          : s.params;
      return { ...s, duration, params };
    }),
  };
}

/**
 * @param {object} main N-01's simulation state
 * @param {{ n02Ember?: boolean }} [opts]
 */
export function createNetwork(main, { n02Ember = false } = {}) {
  const duration = main.scenario.duration;
  const others = NETWORK.nodes.slice(1).map((n, k) => {
    const ember = n02Ember && n.id === 'N-02';
    const id = ember ? 'bara' : 'normal';
    const scenarios = scenariosFor(id, duration, ember ? NETWORK.n02EmberDelay_s : 0);
    const seed = main.seed + (k + 1) * NETWORK.seedStep;
    return { id: n.id, sim: createSimState(id, seed, { scenarios }), seen: 0 };
  });
  const net = {
    n02Ember,
    routes: computeRoutes(),
    mainSeen: 0,
    others,
    packets: [],
    feed: [],
    seq: 0,
    lastStatus: Object.fromEntries(NETWORK.nodes.map((n) => [n.id, 'aman'])),
  };
  return stepNetwork(net, main);
}

/** Bring every node up to N-01's time and turn their new cycles into packets and alerts. */
export function stepNetwork(net, main) {
  const fresh = [];
  for (let i = net.mainSeen; i < main.log.length; i++) fresh.push(['N-01', main.log[i]]);
  const others = net.others.map((o) => {
    const sim = main.t > o.sim.t ? step(o.sim, main.t - o.sim.t) : o.sim;
    for (let i = o.seen; i < sim.log.length; i++) fresh.push([o.id, sim.log[i]]);
    return sim === o.sim && o.seen === sim.log.length ? o : { ...o, sim, seen: sim.log.length };
  });
  if (!fresh.length) return others.every((o, i) => o === net.others[i]) ? net : { ...net, others };

  // Packets in time order across nodes, so the map and the feed read chronologically.
  fresh.sort((a, b) => a[1].t - b[1].t);
  let seq = net.seq;
  const lastStatus = { ...net.lastStatus };
  const packets = [];
  const feed = [];
  for (const [id, e] of fresh) {
    seq += 1;
    packets.push(makePacket(seq, id, e, net.routes[id]));
    const prev = lastStatus[id];
    if (e.status !== prev && (e.status !== 'aman' || prev !== 'aman')) {
      feed.push({ seq, t: e.t, id, status: e.status, fhi: e.fhi, recover: e.status === 'aman' });
    }
    lastStatus[id] = e.status;
  }
  return {
    ...net,
    mainSeen: main.log.length,
    others,
    seq,
    lastStatus,
    packets: [...net.packets, ...packets].slice(-NETWORK.keepPackets),
    feed: feed.length ? [...net.feed, ...feed].slice(-NETWORK.keepFeed) : net.feed,
  };
}
