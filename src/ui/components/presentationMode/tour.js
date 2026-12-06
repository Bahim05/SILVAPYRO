// Auto tour (F-11, P1): the camera visits every component for VIEW.tourStep_ms with its
// detail card, then the bara scenario starts. Driven by store.ui.touring, so the toolbar
// button and the T key only flip that flag. Any click, key or Esc during the tour stops it
// and leaves the current view as it is, so a recording can be taken over by hand.
import { selectComponents } from '../../../store/selectors.js';
import {
  selectComponent,
  setScenario,
  play,
  setTouring,
  setActiveTab,
} from '../../../store/actions.js';
import { VIEW } from '../../../core/config.js';

export function mountTour(appEl, { store, dispatch }) {
  const order = selectComponents().components.map((c) => c.id);
  let timer = 0;
  let i = 0;

  function next() {
    if (i < order.length) {
      dispatch(selectComponent(order[i++]));
      timer = setTimeout(next, VIEW.tourStep_ms);
      return;
    }
    // Finale: back to the overview and run the ember story with the charts open.
    dispatch(selectComponent(null));
    dispatch(setScenario('bara'));
    dispatch(setActiveTab('charts'));
    dispatch(play());
    dispatch(setTouring(false));
  }

  const stopByUser = (e) => {
    if (e.target.closest?.('[data-tour]')) return; // the toolbar button toggles itself
    if (e.type === 'keydown' && e.key.toLowerCase() === 't') return; // handled as a toggle
    dispatch(setTouring(false));
  };

  store.subscribe(
    (s) => s.ui.touring,
    (on) => {
      clearTimeout(timer);
      if (on) {
        i = 0;
        next();
        appEl.addEventListener('pointerdown', stopByUser, true);
        window.addEventListener('keydown', stopByUser, true);
      } else {
        appEl.removeEventListener('pointerdown', stopByUser, true);
        window.removeEventListener('keydown', stopByUser, true);
      }
    }
  );
}
