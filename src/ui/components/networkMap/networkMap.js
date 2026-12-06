// "Jaringan LoRa" tab (F-09): an illustrative mini map (not a real map) of five nodes on the
// banks of a drainage canal and the gateway at the village office, with the radio routes
// (direct, or relayed through a neighbour, at most 2 hops) and packets moving along them.
// Beside it: the last packet of the chosen node, and the notification feed.
// One dot per node is in flight at a time; at high speed the rest are only counted, so the
// map stays readable. Clicking a node or a moving dot shows that packet.
import { strings } from '../../strings.js';
import { selectNetView, constants } from '../../../store/liveSelectors.js';
import { selectNode, toggleN02Ember } from '../../../store/actions.js';
import { VIEW } from '../../../core/config.js';
import { num } from '../../widgets/format.js';
import { mountPacketCard } from './packetCard.js';
import { mountFeed } from './feed.js';

const N = strings.network;
// Wide sketch (the drawer is wide and short), so labels stay large when it is scaled down.
const SCALE = 125; // px per km on the sketch
const GW = { x: 410, y: 96 };
const px = ([x, y]) => ({ x: GW.x + x * SCALE, y: GW.y - y * SCALE });
// A hand-drawn canal winding across the sketch, nodes on both banks.
const CANAL = 'M -10 112 C 90 92, 200 122, 300 110 S 420 134, 500 128 S 680 108, 830 140';

export function mount(rootEl, { store, dispatch }) {
  const { nodes, range_km } = constants.NETWORK;
  const pos = Object.fromEntries(nodes.map((n) => [n.id, px(n.pos)]));
  pos.GW = GW;
  const routes = selectNetView(store.getState()).routes;
  const links = Object.values(routes)
    .filter(Boolean)
    .map((r) => r.map((id) => `${pos[id].x},${pos[id].y}`).join(' '));

  rootEl.innerHTML = `
    <div class="net">
      <figure class="net__map">
        <svg viewBox="0 0 820 200" role="img" aria-label="${N.map}">
          <circle class="net__range" cx="${GW.x}" cy="${GW.y}" r="${range_km * SCALE}" />
          <path class="net__canal" d="${CANAL}" />
          <text class="net__canal-label" x="16" y="146">${N.canal}</text>
          ${links.map((p) => `<polyline class="net__link" points="${p}" />`).join('')}
          <g class="net__gw" transform="translate(${GW.x} ${GW.y})">
            <path d="M -11 -2 L 0 -12 L 11 -2 Z" /><rect x="-9" y="-2" width="18" height="12" />
            <text y="-18">${N.gateway}</text>
          </g>
          ${nodes
            .map(
              (n) => `
            <g class="net__node" data-node="${n.id}" transform="translate(${pos[n.id].x} ${pos[n.id].y})"
              tabindex="0" role="button" aria-label="${n.id}">
              <circle class="net__ring" r="10" /><circle class="net__dot" r="4.5" />
              <text y="-16">${n.id}</text>
            </g>`
            )
            .join('')}
          <g data-flights></g>
        </svg>
        <figcaption class="net__legend">
          <span>${N.range(num(range_km, 1))}</span><span>${N.relay}</span>
          <span title="${N.slot}">${N.slot.split(':')[0]}</span>
          <label class="net__toggle"><input type="checkbox" data-n02 />
            <span>${N.n02}</span><small>${N.n02Hint}</small></label>
        </figcaption>
      </figure>
      <div class="net__packet" data-packet></div>
      <div class="net__feed" data-feed></div>
    </div>`;

  const $ = (sel) => rootEl.querySelector(sel);
  const flightsEl = $('[data-flights]');
  const card = mountPacketCard($('[data-packet]'));
  const feed = mountFeed($('[data-feed]'));
  let pinned = null; // packet chosen by clicking a dot

  rootEl.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-seq]');
    const node = e.target.closest('[data-node]');
    if (dot) {
      pinned = flights.get(dot.dataset.id)?.packet ?? null;
      dispatch(selectNode(dot.dataset.id));
    } else if (node) {
      pinned = null;
      dispatch(selectNode(node.dataset.node));
    }
  });
  rootEl.addEventListener('keydown', (e) => {
    const node = e.target.closest('[data-node]');
    if (node && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.stopPropagation();
      pinned = null;
      dispatch(selectNode(node.dataset.node));
    }
  });
  $('[data-n02]').addEventListener('change', () => dispatch(toggleN02Ember()));

  // Flights: node id -> { packet, start }. Animated with rAF only while something moves
  // and the tab is visible.
  const flights = new Map();
  let lastSeq = Infinity;
  let raf = 0;
  const visible = () => !rootEl.closest('[hidden]');

  function frame(now) {
    raf = 0;
    let html = '';
    for (const [id, f] of flights) {
      const path = f.packet.path.map((k) => pos[k]);
      const total = (path.length - 1) * VIEW.packetHop_ms;
      const k = (now - f.start) / total;
      if (k >= 1) {
        flights.delete(id);
        continue;
      }
      const seg = Math.min(path.length - 2, Math.floor(k * (path.length - 1)));
      const u = k * (path.length - 1) - seg;
      const x = path[seg].x + (path[seg + 1].x - path[seg].x) * u;
      const y = path[seg].y + (path[seg + 1].y - path[seg].y) * u;
      html += `<circle class="net__packet-dot is-${f.packet.status}" r="5" cx="${x}" cy="${y}"
        data-seq="${f.packet.seq}" data-id="${id}" />`;
    }
    flightsEl.innerHTML = html;
    if (flights.size && visible()) raf = requestAnimationFrame(frame);
  }

  store.subscribe(selectNetView, (v) => {
    // Launch the newest packet of each node that has no dot in flight.
    if (lastSeq !== Infinity) {
      const now = performance.now();
      for (const p of v.packets) {
        if (p.seq > lastSeq && !flights.has(p.id)) flights.set(p.id, { packet: p, start: now });
      }
    }
    lastSeq = v.packets.at(-1)?.seq ?? 0;
    if (flights.size && !raf && visible()) raf = requestAnimationFrame(frame);

    for (const g of rootEl.querySelectorAll('[data-node]')) {
      const id = g.dataset.node;
      g.setAttribute(
        'class',
        `net__node is-${v.lastStatus[id]}${id === v.selected ? ' is-selected' : ''}`
      );
    }
    $('[data-n02]').checked = v.n02Ember;
    if (pinned && pinned.id !== v.selected) pinned = null;
    card.paint(pinned ?? v.lastById[v.selected], v.selected);
    feed.paint(v.feed);
  });
}
