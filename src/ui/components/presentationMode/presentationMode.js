// Presentation mode and keyboard shortcuts (F-11, F-02):
//   P presentation mode, C show/hide the component list while presenting,
//   1 to 6 scenarios, Space play/pause, arrow up/down previous/next component, Esc overview,
//   T auto tour (tour.js).
// Presentation mode hides the left column and raises the root font size (html.is-presenting),
// so everything scales together; the "Simulasi" label in the header stays.
import { selectComponents } from '../../../store/selectors.js';
import { scenarioList } from '../../../store/liveSelectors.js';
import {
  togglePresenting,
  toggleLeft,
  setScenario,
  togglePlay,
  selectComponent,
  setTouring,
} from '../../../store/actions.js';
import { mountTour } from './tour.js';

export function mount(appEl, { store, dispatch }) {
  const order = selectComponents().components.map((c) => c.id);

  function step(dir) {
    const cur = order.indexOf(store.getState().ui.selectedComponentId);
    const next =
      cur < 0 ? (dir > 0 ? 0 : order.length - 1) : (cur + dir + order.length) % order.length;
    dispatch(selectComponent(order[next]));
  }

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Leave keys to form fields (the enclosure slider uses the arrows) and the About dialog.
    if (e.target.closest?.('input, textarea, select, dialog')) return;
    // Arrows belong to composite widgets (speed radiogroup, tab list) when focus is in one;
    // Space opens a <details> summary natively. Space stays play/pause on buttons on
    // purpose: after clicking a scenario tile, Space must not restart the take.
    const inComposite = e.target.closest?.('[role="radiogroup"], [role="tablist"]');
    if (inComposite && e.key.startsWith('Arrow')) return;
    if (e.key === ' ' && e.target.closest?.('summary')) return;
    const key = e.key.toLowerCase();
    const sc = scenarioList.find((x) => x.key === e.key);
    if (sc) dispatch(setScenario(sc.id));
    else if (key === 'p') dispatch(togglePresenting());
    else if (key === 't') dispatch(setTouring(!store.getState().ui.touring));
    else if (key === 'c' && store.getState().ui.presenting) dispatch(toggleLeft());
    else if (e.key === ' ') dispatch(togglePlay());
    else if (e.key === 'ArrowDown') step(1);
    else if (e.key === 'ArrowUp') step(-1);
    else if (e.key === 'Escape') dispatch(selectComponent(null));
    else return;
    e.preventDefault();
  });

  mountTour(appEl, { store, dispatch });

  store.subscribe(
    (s) => s.ui.presenting,
    (on) => {
      document.documentElement.classList.toggle('is-presenting', on);
      appEl.classList.toggle('is-presenting', on);
    }
  );
  store.subscribe(
    (s) => s.ui.simple,
    (on) => appEl.classList.toggle('is-simple', on)
  );
  store.subscribe(
    (s) => s.ui.leftShown,
    (on) => appEl.classList.toggle('is-left-shown', on)
  );
  store.subscribe(
    (s) => s.ui.drawerCollapsed,
    (on) => appEl.classList.toggle('is-drawer-collapsed', on)
  );
}
