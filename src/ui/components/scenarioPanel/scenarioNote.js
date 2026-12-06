// Field note at the top left of the 3D stage: the scenario's name and what should happen,
// then the latest key moment passed and, smaller, the next one ahead, so the narrator can
// cue the next beat. Moments say "Momen 4" in words: the filled squares belong to the
// timeline marks and the outlined keycap to the scenario key, so no number means two things.
// It sits next to the picture so the story reads on video without looking away.
import { strings } from '../../strings.js';
import { scenarioById, selectTimeline } from '../../../store/liveSelectors.js';
import { esc } from '../../widgets/format.js';
import { throttled } from '../../widgets/throttle.js';

const S = strings.scenario;

export function mount(rootEl, { store }) {
  rootEl.innerHTML = `
    <section class="note" aria-live="polite">
      <h2 class="note__title"><kbd class="note__key num" data-key></kbd><span data-name></span></h2>
      <p class="note__desc" data-desc></p>
      <div class="note__moments" data-moment></div>
    </section>`;
  const $ = (sel) => rootEl.querySelector(sel);
  let id = null;
  let shown = '';

  store.subscribe(
    selectTimeline,
    throttled(({ scenarioId, t, duration }) => {
      const sc = scenarioById(scenarioId);
      if (scenarioId !== id) {
        id = scenarioId;
        $('[data-key]').textContent = sc.key;
        $('[data-name]').textContent = sc.name;
        $('[data-desc]').textContent = sc.description;
      }
      const ms = sc.keyMoments;
      let past = -1;
      ms.forEach((m, i) => {
        if (t >= m.t) past = i;
      });
      const line = (cls, word, i) =>
        `<p class="note__moment ${cls}"><span class="note__when">${word}</span>` +
        `<span><b class="note__tag">${S.momentTag(i + 1)}</b> ${esc(ms[i].label)}</span></p>`;
      let html;
      if (t >= duration) html = `<p class="note__moment">${esc(S.ended)}</p>`;
      else {
        html = past >= 0 ? line('is-last', S.lastMoment, past) : '';
        if (past + 1 < ms.length) html += line('is-next', S.nextMoment, past + 1);
      }
      if (html !== shown) {
        shown = html;
        $('[data-moment]').innerHTML = html;
      }
    })
  );
}
