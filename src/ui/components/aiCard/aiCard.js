// "Hasil AI": the Random Forest's predicted class in large type and a probability bar for
// each of the four classes. The bara row is P_bara, the input to FHI.
import { strings } from '../../strings.js';
import { selectAiView, classList } from '../../../store/liveSelectors.js';
import { pct } from '../../widgets/format.js';
import { barHtml, setBar } from '../../widgets/bar.js';
import { throttled } from '../../widgets/throttle.js';

const A = strings.ai;

export function mount(rootEl, { store }) {
  rootEl.innerHTML = `
    <section class="panel ai" aria-labelledby="ttl-ai">
      <div class="panel__head">
        <h2 class="panel__title specimen" id="ttl-ai">${A.title}</h2>
        <p class="ai__cls" data-cls aria-live="polite"></p>
      </div>
      <dl class="ai__probs" aria-label="${A.probs}">
        ${classList
          .map(
            (c) => `
          <div class="ai__row" data-row="${c.id}">
            <dt>${strings.classes[c.id]}${c.id === 'bara' ? ' <span class="num ai__pb">P_bara</span>' : ''}</dt>
            <dd>${barHtml(`bar--${c.id}`)}<span class="num" data-p></span></dd>
          </div>`
          )
          .join('')}
      </dl>
    </section>`;

  const rows = new Map([...rootEl.querySelectorAll('[data-row]')].map((r) => [r.dataset.row, r]));
  const paint = throttled((v) => {
    if (!v) return;
    const cls = rootEl.querySelector('[data-cls]');
    cls.textContent = strings.classes[v.cls];
    cls.dataset.cls = v.cls;
    for (const [id, row] of rows) {
      setBar(row.querySelector('.bar'), v.probs[id]);
      row.querySelector('[data-p]').textContent = pct(v.probs[id]);
      row.classList.toggle('is-top', id === v.cls);
    }
  });
  store.subscribe(selectAiView, paint);
}
