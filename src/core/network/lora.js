// LoRa links on the illustrative mini map: which nodes reach the gateway directly, which
// relay through a neighbour (at most NETWORK.maxHops radio hops), and the packet each
// node cycle sends (docs/04 9). Pure functions.
import { NETWORK } from '../config.js';
import { voltageFromSoc } from '../power.js';

export const GATEWAY = 'GW';
const GW_POS = [0, 0];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Route of every node to the gateway as a list of ids ending in 'GW'. Direct when in range;
 * otherwise through the nearest node that is itself in range of the gateway.
 * @returns {Record<string, string[] | null>} null when a node cannot reach within maxHops
 */
export function computeRoutes(nodes = NETWORK.nodes, range = NETWORK.range_km) {
  const direct = nodes.filter((n) => dist(n.pos, GW_POS) <= range);
  const routes = {};
  for (const n of nodes) {
    if (direct.includes(n)) {
      routes[n.id] = [n.id, GATEWAY];
      continue;
    }
    const relays = direct
      .filter((r) => dist(n.pos, r.pos) <= range)
      .sort((a, b) => dist(n.pos, a.pos) - dist(n.pos, b.pos));
    routes[n.id] = relays.length && NETWORK.maxHops >= 2 ? [n.id, relays[0].id, GATEWAY] : null;
  }
  return routes;
}

/** Packet sent at the end of a cycle, built from that cycle's log entry. */
export function makePacket(seq, id, entry, path) {
  const heartbeat = entry.status === 'aman';
  return {
    seq,
    id,
    ts: entry.t,
    status: entry.status,
    fhi: entry.fhi,
    T10: entry.T10,
    T30: entry.T30,
    CO: entry.CO,
    theta: entry.theta,
    vbat: voltageFromSoc(entry.soc),
    hops: path.length - 1,
    path,
    priority: entry.status === 'darurat',
    bytes: heartbeat ? NETWORK.packetBytes.heartbeat : NETWORK.packetBytes.full,
  };
}
