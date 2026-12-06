// "Alur node" tab: the wake cycle as a row of steps joined by arrows, with a return path from
// "Kirim LoRa" back to "Tidur". The lit step follows the readable animation in
// widgets/cyclePhase.js; each step shows the value it produced in the last cycle.
// Below the row: cycle counter, sensor power (MOSFET), baseline state and sleep interval.
import { strings } from '../../strings.js';
import { selectFlowView, selectTimeline } from '../../../store/liveSelectors.js';
import { NODE } from '../../../core/config.js';
import { num, signal, duration, esc } from '../../widgets/format.js';
import { onPhase, noteCycles, PHASES } from '../../widgets/cyclePhase.js';
import { throttled } from '../../widgets/throttle.js';
import { icons } from '../../widgets/icons.js';

const F = strings.flow;

/** The value each step shows for the last cycle. */
function detail(phase, c, count, wakeIn) {
  switch (phase) {
    case 'SLEEP':
      return F.wakeIn(duration(wakeIn));
    case 'WAKE':
      return F.mosfetOn;
    case 'STABILIZE':
      return F.stabilize(NODE.stabilize_s);
    case 'READ':
      // One value per line (pre-line in CSS) so numbers never wrap mid-phrase.
      return `${signal('T30', c.f.T30)}
${signal('CO', c.f.CO)}`;
    case 'COMPUTE':
      return F.compute(num(c.dTmax, 1, true), num(c.pdi, 2));
    case 'INFER':
      return `${strings.classes[c.rf.cls]} ${num(c.rf.probs[c.rf.cls], 2)}`;
    case 'FHI':
      return F.fhiValue(num(c.fhi.fhi, 2));
    case 'ACT':
      return `${strings.status[c.status]}
${duration(c.sleep_s)}`;
    case 'SEND':
      return F.packet(count);
    default:
      return '';
  }
}

export function mount(rootEl, { store }) {
  rootEl.innerHTML = `
    <div class="flow">
      <ol class="flow__row" aria-label="${F.title}">
        ${PHASES.map(
          (p, i) => `
          <li class="flow__step" data-step="${i}">
            <span class="flow__name">${F.phases[p]}</span>
            <span class="flow__detail num" data-detail></span>
          </li>`
        ).join('')}
      </ol>
      <div class="flow__return" aria-hidden="true"><span class="flow__tip">${icons.chevronUp}</span></div>
      <dl class="flow__facts">
        <div><dt>${F.cycle}</dt><dd class="num" data-count>0</dd></div>
        <div><dt>${F.mosfet}</dt><dd class="num" data-mosfet></dd></div>
        <div><dt>${F.baseline}</dt><dd data-baseline></dd></div>
        <div><dt>${F.interval}</dt><dd class="num" data-interval></dd></div>
      </dl>
    </div>`;

  const steps = [...rootEl.querySelectorAll('.flow__step')];
  const $ = (sel) => rootEl.querySelector(sel);
  let view = selectFlowView(store.getState());
  let t = 0;
  let lit = -1;

  function paintDetails() {
    const c = view.cycle;
    steps.forEach((s, i) => {
      s.querySelector('[data-detail]').textContent = c
        ? detail(PHASES[i], c, view.count, view.nextWake - t)
        : i === 0
          ? F.waiting
          : '';
    });
    $('[data-count]').textContent = view.count;
    $('[data-interval]').textContent = c ? duration(c.sleep_s) : '';
    $('[data-baseline]').innerHTML = c?.baselineFrozen
      ? `<span class="flag">${icons.frozen}${esc(F.baselineFrozen)}</span>`
      : esc(F.baselineLive);
  }

  function paintPhase(p) {
    if (p === lit) return;
    lit = p;
    steps.forEach((s, i) => {
      s.classList.toggle('is-active', i === p);
      s.classList.toggle('is-done', p > 0 && i > 0 && i < p);
    });
    const on = p > 0;
    $('[data-mosfet]').textContent = on ? strings.liveText.on : strings.liveText.off;
    $('[data-mosfet]').classList.toggle('is-on', on);
  }

  store.subscribe(selectFlowView, (v) => {
    view = v;
    noteCycles(v.count);
    paintDetails();
  });
  // The sleep countdown follows simulated time.
  store.subscribe(
    selectTimeline,
    throttled((tl) => {
      t = tl.t;
      if (view.cycle)
        steps[0].querySelector('[data-detail]').textContent = detail(
          'SLEEP',
          view.cycle,
          view.count,
          view.nextWake - t
        );
    })
  );
  onPhase(paintPhase);
}
