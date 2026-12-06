// Right panel, top: the six scenarios (keys 1 to 6), transport (play/pause, reset, speed) and
// a timeline of the whole scenario with its key moments as numbered marks. Clicking a mark
// jumps there. The description and the moment caption live in the stage field note
// (scenarioNote.js), next to the 3D picture they explain.
import { strings } from '../../strings.js';
import { shallowEqual } from '../../../store/store.js';
import {
  scenarioList,
  scenarioById,
  constants,
  selectPlayback,
  selectTimeline,
} from '../../../store/liveSelectors.js';
import {
  setScenario,
  togglePlay,
  resetScenario,
  setSpeed,
  jumpToTime,
  play,
} from '../../../store/actions.js';
import { esc } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';
import { throttled } from '../../widgets/throttle.js';
import { DAY_S } from '../../../core/config.js';
import { clockSeconds } from '../../../core/clock.js';

const S = strings.scenario;

/** Never break a tile label at a hyphen ("siang-malam" stays on one line). */
const keepHyphens = (html) => html.replace(/(\S+-\S+)/g, '<span class="scen__nw">$1</span>');

export function mount(rootEl, { store, dispatch }) {
  rootEl.innerHTML = `
    <section class="panel scen" aria-labelledby="ttl-scen">
      <h2 class="panel__title specimen" id="ttl-scen">${S.title}</h2>
      <div class="scen__grid" role="group" aria-label="${S.title}">
        ${scenarioList
          .map(
            (sc) => `
          <button type="button" class="scen__pick" data-id="${sc.id}" aria-pressed="false">
            <kbd class="scen__key num">${sc.key}</kbd><span>${keepHyphens(esc(sc.name))}</span>
          </button>`
          )
          .join('')}
      </div>
      <div class="scen__transport">
        <button type="button" class="btn btn--primary btn--icon" data-play></button>
        <button type="button" class="btn btn--icon" data-reset aria-label="${S.reset}" title="${S.reset}">
          ${icons.reset}
        </button>
        <div class="seg" role="radiogroup" aria-label="${S.speed}">
          ${constants.speeds
            .map(
              (x) => `<button type="button" role="radio" class="seg__opt num" data-speed="${x}"
                aria-checked="false">${S.speedLabel(x)}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="tl" aria-label="${S.timeline}" role="group">
        <div class="tl__track" data-track title="${S.seek}">
          <div class="tl__ruler" data-ruler></div>
          <div class="tl__fill" data-fill></div>
          <div class="tl__head" data-head></div>
          <div class="tl__marks" data-marks></div>
        </div>
      </div>
    </section>`;

  const $ = (sel) => rootEl.querySelector(sel);
  const picks = [...rootEl.querySelectorAll('.scen__pick')];
  const speeds = [...rootEl.querySelectorAll('.seg__opt')];
  const playBtn = $('[data-play]');
  let scenario = null;

  rootEl.addEventListener('click', (e) => {
    const pick = e.target.closest('.scen__pick');
    if (pick) dispatch(setScenario(pick.dataset.id));
    const sp = e.target.closest('.seg__opt');
    if (sp) dispatch(setSpeed(Number(sp.dataset.speed)));
    const mark = e.target.closest('.tl__mark');
    if (mark) {
      dispatch(jumpToTime(Number(mark.dataset.t)));
      dispatch(play());
      return;
    }
    // Anywhere else on the track seeks to that point (marks remain the precise targets).
    const track = e.target.closest('[data-track]');
    if (track && scenario) {
      const r = track.getBoundingClientRect();
      const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      dispatch(jumpToTime(Math.round(f * scenario.duration)));
    }
  });
  playBtn.addEventListener('click', () => dispatch(togglePlay()));
  // Radiogroup pattern: one tab stop (the checked option), arrows move and select.
  $('.seg').addEventListener('keydown', (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const i = speeds.findIndex((b) => b.getAttribute('aria-checked') === 'true');
    const next = speeds[(i + dir + speeds.length) % speeds.length];
    dispatch(setSpeed(Number(next.dataset.speed)));
    next.focus();
  });
  $('[data-reset]').addEventListener('click', () => dispatch(resetScenario()));

  /** Day ruler under the track (one tick per simulated midnight) and the moment marks. */
  function buildTimeline(sc) {
    const pos = (t) => `${(t / sc.duration) * 100}%`;
    const c0 = clockSeconds(0);
    // A tick every simulated midnight; labels only as often as about 56 px allows.
    const trackW = $('[data-track]').clientWidth || 300;
    const every = Math.max(1, Math.ceil(56 / ((DAY_S / sc.duration) * trackW)));
    let ruler = '';
    for (let m = Math.ceil(c0 / DAY_S) * DAY_S, i = 0; m - c0 < sc.duration; m += DAY_S, i++) {
      const label = i % every === 0 ? `<span class="num">${S.day(m / DAY_S + 1)}</span>` : '';
      ruler += `<span class="tl__day" style="left:${pos(m - c0)}">${label}</span>`;
    }
    $('[data-ruler]').innerHTML = ruler;
    // Marks closer than about one mark width are lifted to a second row so they never touch.
    const width = $('[data-track]').clientWidth || 300;
    let prevRaised = false;
    let anyRaised = false;
    $('[data-marks]').innerHTML = sc.keyMoments
      .map((m, i) => {
        const gap = i ? ((m.t - sc.keyMoments[i - 1].t) / sc.duration) * width : Infinity;
        const raised = gap < 24 && !prevRaised;
        prevRaised = raised;
        anyRaised ||= raised;
        return `
      <button type="button" class="tl__mark num${raised ? ' is-raised' : ''}" data-t="${m.t}"
        style="left:${pos(m.t)}" aria-label="${esc(S.moment(i + 1, m.label))}"
        title="${esc(m.label)}">${i + 1}</button>`;
      })
      .join('');
    $('[data-track]').classList.toggle('has-raised', anyRaised);
  }

  store.subscribe(
    selectPlayback,
    (p) => {
      if (!scenario || scenario.id !== p.scenarioId) {
        scenario = scenarioById(p.scenarioId);
        buildTimeline(scenario);
      }
      for (const b of picks) b.setAttribute('aria-pressed', String(b.dataset.id === p.scenarioId));
      for (const b of speeds) {
        const on = Number(b.dataset.speed) === p.speed;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      }
      playBtn.innerHTML = p.playing && !p.ended ? icons.pause : icons.play;
      playBtn.setAttribute('aria-label', p.playing && !p.ended ? S.pause : S.play);
      playBtn.title = playBtn.getAttribute('aria-label');
    },
    shallowEqual
  );

  const paintTime = throttled(({ t, duration }) => {
    $('[data-fill]').style.transform = `scaleX(${t / duration})`;
    $('[data-head]').style.left = `${(t / duration) * 100}%`;
    const ms = scenario.keyMoments;
    rootEl.querySelectorAll('.tl__mark').forEach((m, i) => {
      m.classList.toggle('is-past', t >= ms[i].t);
    });
  });
  store.subscribe(selectTimeline, paintTime);
}
