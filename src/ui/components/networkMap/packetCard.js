// The packet a node sent: compact fields only (that is the point: the node sends a short
// summary, not raw data), its route and size, then where the gateway forwards it.
import { strings } from '../../strings.js';
import { num, signal, esc } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';

const N = strings.network;
const F = N.fields;

export function mountPacketCard(rootEl) {
  rootEl.innerHTML = `
    <h3 class="net__h" data-title></h3>
    <dl class="pkt" data-fields></dl>
    <p class="pkt__meta num" data-meta></p>
    <ol class="pkt__chain">${N.chain.map((c) => `<li>${c}</li>`).join('')}</ol>`;
  const $ = (sel) => rootEl.querySelector(sel);
  let shown = null;
  return {
    paint(p, nodeId) {
      $('[data-title]').textContent = N.packetTitle(nodeId);
      if (p === shown) return;
      shown = p;
      if (!p) {
        $('[data-fields]').innerHTML = '';
        $('[data-meta]').textContent = N.packetHint;
        return;
      }
      const rows = [
        [
          F.status,
          `<span class="status-text status-text--${p.status}">${icons[p.status]}${strings.status[p.status]}</span>`,
        ],
        [F.fhi, num(p.fhi, 2)],
        [F.T10, esc(signal('T10', p.T10))],
        [F.T30, esc(signal('T30', p.T30))],
        [F.CO, esc(signal('CO', p.CO))],
        [F.theta, num(p.theta, 2)],
        [F.vbat, N.volts(num(p.vbat, 2))],
        [F.hops, esc(N.hops(p.hops, p.path.slice(1, -1).join(', ')))],
      ];
      $('[data-fields]').innerHTML = rows
        .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
        .join('');
      const kind = p.priority ? N.priority : p.status === 'aman' ? N.heartbeat : '';
      $('[data-meta]').textContent = `#${p.seq} ; ${N.bytes(p.bytes)}${kind ? ` ; ${kind}` : ''}`;
    },
  };
}
