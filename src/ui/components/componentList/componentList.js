// Left panel: every component from components.json, grouped (Sensing, Pemrosesan, Komunikasi,
// Daya, Struktur). Clicking selects it (the 3D camera reacts through the store). Sensor rows
// also show their main live reading, so the list itself shows the node is alive.
import { strings } from '../../strings.js';
import { selectComponents, selectSelectedId } from '../../../store/selectors.js';
import { selectLiveSignals } from '../../../store/liveSelectors.js';
import { selectComponent } from '../../../store/actions.js';
import { esc, signal } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';
import { throttled } from '../../widgets/throttle.js';

/** Short HTML for a row: the first live signal that has a number, or the node status
 *  (in the status style with its icon, like every other status display). */
function rowValue(c, live) {
  if (!live) return '';
  for (const id of c.liveSignals) {
    if (strings.signals[id] && live[id] !== null && live[id] !== undefined)
      return esc(signal(id, live[id]));
    if (id === 'nodeState') {
      const st = live.nodeState;
      return `<span class="status-text status-text--${st}">${icons[st]}${strings.status[st]}</span>`;
    }
  }
  return '';
}

/** A DS18B20 that has hit its 125 degC limit gets a "jenuh" mark next to its reading. */
function saturated(c, live) {
  if (!live) return false;
  return (c.id === 'ds18b20_10' && live.saturated10) || (c.id === 'ds18b20_30' && live.saturated30);
}

export function mount(rootEl, { store, dispatch }) {
  const data = selectComponents();
  rootEl.innerHTML = `
    <section class="panel clist" aria-labelledby="ttl-components">
      <h2 class="panel__title specimen" id="ttl-components">${strings.componentList.title}</h2>
      <p class="clist__hint">${strings.componentList.hint}</p>
      ${data.groups
        .map(
          (g) => `
        <div class="clist__group" role="group" aria-labelledby="grp-${g}">
          <h3 class="clist__group-title" id="grp-${g}">${esc(g)}</h3>
          <ul class="clist__items">
            ${data.components
              .filter((c) => c.group === g)
              .map(
                (c) => `
              <li><button type="button" class="clist__item" data-id="${c.id}" aria-pressed="false">
                <span class="clist__name">${esc(c.label3d)}</span>
                <span class="clist__value num" data-value data-flag="${strings.liveText.saturatedShort}"></span>
              </button></li>`
              )
              .join('')}
          </ul>
        </div>`
        )
        .join('')}
      <p class="clist__cost">${strings.componentList.costPerNode}
        <span class="num">${esc(data.totalCostPerNode)}</span></p>
    </section>`;

  const rows = new Map([...rootEl.querySelectorAll('.clist__item')].map((b) => [b.dataset.id, b]));
  rootEl.addEventListener('click', (e) => {
    const b = e.target.closest('.clist__item');
    if (!b) return;
    const id = b.dataset.id;
    dispatch(selectComponent(store.getState().ui.selectedComponentId === id ? null : id));
  });

  store.subscribe(selectSelectedId, (id) => {
    for (const [rid, b] of rows) b.setAttribute('aria-pressed', String(rid === id));
    // Keep the active row visible when it is chosen with the arrow keys.
    rows.get(id)?.scrollIntoView({ block: 'nearest' });
  });

  const paint = throttled((live) => {
    for (const c of data.components) {
      const cell = rows.get(c.id).querySelector('[data-value]');
      const html = rowValue(c, live);
      if (cell.innerHTML !== html) cell.innerHTML = html;
      cell.classList.toggle('is-saturated', saturated(c, live));
    }
  });
  store.subscribe(selectLiveSignals, paint);
}
