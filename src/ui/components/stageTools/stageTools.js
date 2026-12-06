// Stage toolbar at the bottom right of the 3D view: "Lihat utuh" (back to the overview
// camera, same as Esc) and the "Buka enklosur" slider that explodes the box (docs/06 layout),
// with a one-line keyboard hint under it so the shortcuts are discoverable.
import { strings } from '../../strings.js';
import { selectSelectedId, selectEnclosureOpen } from '../../../store/selectors.js';
import { selectComponent, setEnclosureOpen, setTouring } from '../../../store/actions.js';
import { icons } from '../../widgets/icons.js';

export function mount(rootEl, { store, dispatch }) {
  const S = strings.stageTools;
  rootEl.innerHTML = `
    <div class="stools">
      <label class="stools__slider">
        <span>${S.enclosure}</span>
        <input type="range" min="0" max="100" step="1" value="0" data-open />
      </label>
      <button type="button" class="btn btn--quiet" data-tour aria-pressed="false"></button>
      <button type="button" class="btn btn--quiet" data-overview disabled>
        ${icons.overview}<span>${S.overview}</span><kbd class="keycap">${S.escKey}</kbd>
      </button>
    </div>
    <p class="stools__keys" aria-label="${S.keysLabel}">
      ${S.keys.map(([k, what]) => `<span><kbd class="keycap">${k}</kbd> ${what}</span>`).join('')}
    </p>`;
  const range = rootEl.querySelector('[data-open]');
  const overview = rootEl.querySelector('[data-overview]');

  range.addEventListener('input', () => dispatch(setEnclosureOpen(range.valueAsNumber / 100)));
  overview.addEventListener('click', () => dispatch(selectComponent(null)));
  const tour = rootEl.querySelector('[data-tour]');
  tour.addEventListener('click', () => dispatch(setTouring(!store.getState().ui.touring)));
  store.subscribe(
    (s) => s.ui.touring,
    (on) => {
      tour.setAttribute('aria-pressed', String(on));
      tour.innerHTML = `${on ? icons.pause : icons.play}<span>${on ? S.tourStop : S.tour}</span>
        <kbd class="keycap">${S.tourKey}</kbd>`;
    }
  );

  store.subscribe(selectEnclosureOpen, (v) => {
    range.value = String(Math.round(v * 100));
    range.style.setProperty('--fill', `${v * 100}%`);
  });
  store.subscribe(selectSelectedId, (id) => {
    overview.disabled = !id;
  });
}
