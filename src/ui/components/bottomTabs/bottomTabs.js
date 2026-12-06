// Bottom tab drawer: Grafik sensor, Alur node, Jaringan LoRa, Daya, Rumus.
// The active tab lives in store.ui so "Lihat rumus" and shortcuts can switch it; the drawer
// collapses to its tab strip with the button at the right end of the band.
// Returns the panel element of each tab so ui/bindings.js can mount their content.
import { strings } from '../../strings.js';
import { setActiveTab, toggleDrawer } from '../../../store/actions.js';
import { icons } from '../../widgets/icons.js';

export function mount(rootEl, { store, dispatch }) {
  const tabs = strings.tabs;
  rootEl.innerHTML = `
    <div class="tabs">
      <div class="tabs__list" role="tablist" aria-label="Panel bawah">
        ${tabs
          .map(
            (t) => `
          <button type="button" role="tab" class="tabs__tab" id="tab-${t.id}" data-tab="${t.id}"
            aria-controls="panel-${t.id}" aria-selected="false" tabindex="-1">${t.label}</button>`
          )
          .join('')}
      </div>
      <p class="tabs__note">${strings.drawer.synthetic}</p>
      <button type="button" class="tabs__toggle" data-toggle aria-expanded="true"></button>
    </div>
    ${tabs
      .map(
        (t) => `
      <section class="tabs__panel" role="tabpanel" id="panel-${t.id}" aria-labelledby="tab-${t.id}" hidden></section>`
      )
      .join('')}`;

  const buttons = [...rootEl.querySelectorAll('[role="tab"]')];
  const toggle = rootEl.querySelector('[data-toggle]');
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => dispatch(setActiveTab(b.dataset.tab)));
    // Arrow keys move between tabs (WAI-ARIA tabs pattern).
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next =
        buttons[(i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length];
      dispatch(setActiveTab(next.dataset.tab));
      next.focus();
    });
  });
  toggle.addEventListener('click', () => dispatch(toggleDrawer()));

  store.subscribe(
    (s) => s.ui.activeTab,
    (id) => {
      for (const b of buttons) {
        const on = b.dataset.tab === id;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        rootEl.querySelector(`#panel-${b.dataset.tab}`).hidden = !on;
      }
    }
  );
  store.subscribe(
    (s) => s.ui.drawerCollapsed,
    (collapsed) => {
      const D = strings.drawer;
      toggle.setAttribute('aria-expanded', String(!collapsed));
      toggle.setAttribute('aria-label', collapsed ? D.expand : D.collapse);
      toggle.title = collapsed ? D.expand : D.collapse;
      toggle.innerHTML = collapsed ? icons.chevronUp : icons.chevronDown;
    }
  );

  return Object.fromEntries(tabs.map((t) => [t.id, rootEl.querySelector(`#panel-${t.id}`)]));
}
