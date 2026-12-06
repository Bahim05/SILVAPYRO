// Header band: wordmark with the synthetic-data qualifier set right beside it
// (always visible, required by docs/06), and the simulation clock as an ink date stamp.
// The qualifier reads as part of the title, not a badge: "SILVAPYRO | Simulasi". The note
// explaining the synthetic data appears on hover, focus or click.
import { strings } from '../../strings.js';
import { shallowEqual } from '../../../store/store.js';
import { selectClock, selectPlayback } from '../../../store/liveSelectors.js';
import { hhmm } from '../../widgets/format.js';
import { setAboutOpen, toggleSimple } from '../../../store/actions.js';

export function mount(rootEl, { store, dispatch }) {
  rootEl.innerHTML = `
    <header class="hdr">
      <div class="hdr__brand">
        <h1 class="hdr__wordmark">${strings.appTitle}</h1>
        <button type="button" class="hdr__synthetic" aria-describedby="synthetic-note" aria-expanded="false">
          <span class="hdr__synthetic-text">${strings.syntheticChip}</span>
          <svg class="hdr__synthetic-icon" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.4" />
            <path d="M8 7.3v3.9M8 4.7v.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
        </button>
        <p id="synthetic-note" class="hdr__note" role="tooltip">${strings.syntheticNote}</p>
      </div>
      <div class="hdr__time">
      <button type="button" class="hdr__about" data-view></button>
      <button type="button" class="hdr__about" data-about>${strings.about.open}</button>
      <span class="hdr__run num" data-run></span>
      <div class="hdr__stamp" role="timer" aria-label="${strings.clockLabel}">
        <span class="hdr__stamp-day">${strings.clockDay} <span class="num" data-clock-day>1</span></span>
        <span class="hdr__stamp-time num" data-clock-time>06:00</span>
      </div>
      </div>
    </header>`;

  rootEl
    .querySelector('[data-about]')
    .addEventListener('click', () => dispatch(setAboutOpen(true)));

  // The view switch names the view it leads to.
  const view = rootEl.querySelector('[data-view]');
  view.addEventListener('click', () => dispatch(toggleSimple()));
  store.subscribe(
    (s) => s.ui.simple,
    (on) => {
      view.textContent = on ? strings.view.full : strings.view.simple;
    }
  );

  // Click pins the note open for the operator; hover/focus shows it via CSS.
  const trigger = rootEl.querySelector('.hdr__synthetic');
  trigger.addEventListener('click', () => {
    const open = trigger.getAttribute('aria-expanded') !== 'true';
    trigger.setAttribute('aria-expanded', String(open));
  });

  // The stamp shows simulated day and time; it changes once per simulated minute.
  const day = rootEl.querySelector('[data-clock-day]');
  const time = rootEl.querySelector('[data-clock-time]');
  store.subscribe(
    selectClock,
    (c) => {
      day.textContent = c.day;
      time.textContent = hhmm(c);
    },
    shallowEqual
  );

  // Beside the stamp: the speed while running, "Dijeda" while paused, so a still frame of
  // the video says whether time is moving.
  const run = rootEl.querySelector('[data-run]');
  store.subscribe(
    selectPlayback,
    (p) => {
      const paused = !p.playing || p.ended;
      run.textContent = paused ? strings.paused : strings.scenario.speedLabel(p.speed);
      run.classList.toggle('is-paused', paused);
    },
    shallowEqual
  );
}
