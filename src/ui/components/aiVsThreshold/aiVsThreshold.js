// AI vs threshold (F-08): the Random Forest and the plain rule judge the same cycle, and
// both are checked against the simulation's hidden truth (is there an ember right now).
// Below: false alarms counted since the start, and the model's test metrics, small and
// labelled as measured on synthetic data (docs/05).
import { strings } from '../../strings.js';
import { selectVsView, constants, modelMetrics } from '../../../store/liveSelectors.js';
import { num, pct } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';
import { throttled } from '../../widgets/throttle.js';

const V = strings.vs;

/** Verdict tag: correct, false alarm, or not detected yet (ember present, no alarm). */
function judge(alarm, truth) {
  if (alarm === truth) return { kind: 'ok', text: V.correct, icon: icons.check };
  if (alarm) return { kind: 'false', text: V.falseAlarm, icon: icons.cross };
  return { kind: 'miss', text: V.notYet, icon: icons.dot };
}

export function mount(rootEl, { store }) {
  const rule = constants.THRESHOLD_RULE;
  const rf = modelMetrics.random_forest;
  const thr = modelMetrics.threshold;
  rootEl.innerHTML = `
    <section class="panel vs" aria-labelledby="ttl-vs">
      <h2 class="panel__title specimen" id="ttl-vs">${V.title}</h2>
      <p class="vs__truth"><span>${V.truth}</span> <b data-truth></b></p>
      <dl class="vs__rows">
        <div class="vs__row" data-rf>
          <dt>${V.rf}</dt>
          <dd class="vs__verdict" data-verdict></dd>
          <dd class="vs__judge" data-judge></dd>
        </div>
        <div class="vs__row" data-thr>
          <dt>${V.thr}</dt>
          <dd class="vs__verdict" data-verdict></dd>
          <dd class="vs__judge" data-judge></dd>
          <dd class="vs__rule num">${V.rule(num(rule.dTmax, 1), rule.co)}</dd>
        </div>
      </dl>
      <div class="vs__tally">
        <p class="vs__tally-title">${V.tally} <span data-cycles></span></p>
        <dl class="vs__counts">
          <div><dt>${V.rf}</dt><dd class="num" data-false-rf>0</dd></div>
          <div><dt>${V.thr}</dt><dd class="num" data-false-thr>0</dd></div>
        </dl>
      </div>
      <details class="vs__metrics">
        <summary>${V.metricsTitle}</summary>
        <table class="vs__mtable num">
          <thead><tr><th></th><th>${V.rf}</th><th>${V.thr}</th></tr></thead>
          <tbody>
            <tr><th scope="row">${V.recall}</th><td>${pct(rf.recall_bara, 1)}</td><td>${pct(thr.recall_bara, 1)}</td></tr>
            <tr><th scope="row">${V.falseRate}</th><td>${pct(rf.alarm_palsu, 1)}</td><td>${pct(thr.alarm_palsu, 1)}</td></tr>
            <tr><th scope="row">${V.detect}</th><td>${V.minutes(num(rf.waktu_deteksi.median_menit, 0))}</td><td>${V.minutes(num(thr.waktu_deteksi.median_menit, 0))}</td></tr>
          </tbody>
        </table>
        <p class="vs__note">${V.metricsNote}</p>
      </details>
    </section>`;

  const $ = (sel) => rootEl.querySelector(sel);
  function row(tr, alarm, truth, yes, no) {
    const j = judge(alarm, truth);
    tr.querySelector('[data-verdict]').textContent = alarm ? yes : no;
    tr.querySelector('[data-verdict]').classList.toggle('is-alarm', alarm);
    // The row that is wrong right now carries the tint: the false alarm is the moment
    // the whole demo is built to show, so it must read from across the room.
    tr.classList.toggle('is-false', j.kind === 'false');
    tr.classList.toggle('is-miss', j.kind === 'miss');
    const tag = tr.querySelector('[data-judge]');
    tag.innerHTML = `<span class="judge judge--${j.kind}">${j.icon}${j.text}</span>`;
  }

  const paint = throttled((v) => {
    if (!v) return;
    $('[data-truth]').textContent = v.truth ? V.truthEmber : V.truthNone;
    $('[data-truth]').classList.toggle('is-ember', v.truth);
    row($('[data-rf]'), v.rfBara, v.truth, V.rfBara, V.rfNot);
    row($('[data-thr]'), v.thrAlarm, v.truth, V.thrAlarm, V.thrNot);
    $('[data-false-rf]').textContent = v.falseRf;
    $('[data-false-thr]').textContent = v.falseThr;
    $('[data-cycles]').textContent = `(${V.cycles(v.cycles)})`;
  });
  store.subscribe(selectVsView, paint);
}
