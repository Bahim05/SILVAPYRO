// Inspector card floating at the bottom left of the 3D stage while a component is selected:
// one-sentence function, live values from the simulation, then the JSON facts (specs, ESP32
// pins, why this part, price, datasheet source). Fades and slides in 8 px (docs/06).
import { strings } from '../../strings.js';
import { componentById, selectSelectedId, selectComponents } from '../../../store/selectors.js';
import { selectLiveSignals, selectPacketTotal } from '../../../store/liveSelectors.js';
import { selectComponent } from '../../../store/actions.js';
import { esc, num, signal } from '../../widgets/format.js';
import { throttled } from '../../widgets/throttle.js';
import { icons } from '../../widgets/icons.js';
import { onPhase, noteCycles } from '../../widgets/cyclePhase.js';
import { pinDiagramHtml } from '../../widgets/pinDiagram.js';

const L = strings.liveText;

/** Full-width row with the ESP32 header diagram (empty for parts with no pins). */
function pinRow(c) {
  const I = strings.inspector;
  const html = pinDiagramHtml(selectComponents(), c, {
    title: c.id === 'esp32' ? I.pinDiagramAll : I.pinDiagram,
    legend: I.pinLegend,
  });
  return html ? `<dd class="insp__pins">${html}</dd>` : '';
}

/** One live cell: label above, value below. Returns '' when the value is not known yet. */
function cell(id, live, phase) {
  const v = live[id];
  let label = strings.signals[id]?.label;
  let value;
  let extra = '';
  if (strings.signals[id]) {
    if (v === null || v === undefined) return '';
    value = signal(id, v);
    if ((id === 'T10' && live.saturated10) || (id === 'T30' && live.saturated30)) {
      extra = `<span class="insp__flag">${L.saturated}</span>`;
    }
  } else if (id === 'nodeState') {
    label = L.nodeState;
    value = `<span class="status-text status-text--${v}">${icons[v]}${strings.status[v]}</span>`;
  } else if (id === 'rfClass') {
    label = L.rfClass;
    value = strings.classes[v];
  } else if (id === 'alarm') {
    label = L.alarm;
    value = v ? L.alarmOn : L.alarmOff;
  } else if (id === 'lastPacket') {
    label = L.lastPacket;
    value = L.packet(strings.status[v.status], num(v.fhi, 2));
  } else if (id === 'solarCharging') {
    label = L.solarCharging;
    value = v ? L.solarOn : L.solarOff;
  } else if (id === 'sensorPower') {
    label = L.sensorPower;
    value = phase > 0 ? L.on : L.off;
  } else {
    return '';
  }
  return `<div class="insp__cell"><dt>${label}</dt><dd class="num">${value}${extra}</dd></div>`;
}

export function mount(rootEl, { store, dispatch }) {
  // Only the component name is announced on selection; the live values refresh up to
  // 10 times a second and would flood a screen reader if the whole card were live.
  rootEl.innerHTML = `<aside class="insp" hidden></aside>
    <p class="sr-only" aria-live="polite" data-announce></p>`;
  const card = rootEl.firstElementChild;
  const announce = rootEl.querySelector('[data-announce]');
  let current = null;
  let phase = 0;

  function paintLive() {
    const box = card.querySelector('[data-live]');
    if (!box || !current) return;
    const live = selectLiveSignals(store.getState());
    if (!live) {
      box.innerHTML = `<p class="insp__muted">${strings.inspector.waiting}</p>`;
      return;
    }
    const cells = current.liveSignals.map((id) => cell(id, live, phase)).join('');
    box.innerHTML = cells
      ? `<dl class="insp__live">${cells}</dl>`
      : `<p class="insp__muted">${strings.inspector.noLive}</p>`;
  }

  function render(c) {
    current = c;
    if (!c) {
      announce.textContent = '';
      card.classList.remove('is-in');
      card.hidden = true;
      return;
    }
    const I = strings.inspector;
    card.innerHTML = `
      <header class="insp__head">
        <h2 class="insp__name">${esc(c.name)}</h2>
        <button type="button" class="insp__close" data-close aria-label="${strings.stageTools.overview}">
          ${icons.close}
        </button>
      </header>
      <p class="insp__fn">${esc(c.function)}</p>
      <div data-live></div>
      <dl class="insp__facts">
        <dt>${I.specs}</dt>
        <dd><ul>${c.specs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></dd>
        ${c.pins && c.pins !== '-' ? `<dt>${I.pins}</dt><dd class="num">${esc(c.pins)}</dd>` : ''}
        ${pinRow(c)}
        <dt>${I.why}</dt><dd>${esc(c.why)}</dd>
        <dt>${I.price}</dt><dd>${esc(c.price)}</dd>
        <dt>${I.source}</dt><dd>${esc(c.source)}</dd>
      </dl>`;
    paintLive();
    announce.textContent = c.name;
    card.hidden = false;
    card.scrollTop = 0;
    // Restart the entrance on every new selection.
    card.classList.remove('is-in');
    requestAnimationFrame(() => card.classList.add('is-in'));
  }

  card.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) dispatch(selectComponent(null));
  });

  store.subscribe(selectSelectedId, (id) => render(id ? componentById(id) : null));
  store.subscribe(selectLiveSignals, throttled(paintLive));
  // The MOSFET row follows the cycle animation (ON while the node is awake).
  store.subscribe(selectPacketTotal, noteCycles);
  onPhase((p) => {
    const on = p > 0;
    if (on !== phase > 0) {
      phase = p;
      if (current?.liveSignals.includes('sensorPower')) paintLive();
    }
    phase = p;
  });
}
