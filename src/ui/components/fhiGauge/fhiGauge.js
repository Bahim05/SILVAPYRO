// Node status: a vertical FHI gauge drawn as a borehole ruler (0 at the bottom, 1 at the top,
// Aman / Siaga / Darurat zones), the status in text plus icon, the reporting interval, the
// frozen-baseline and buzzer flags, and FHI split into w1·P_bara + w2·PDI + w3·skor ΔT (F-07).
// The three contributions fill the gauge column itself, stacked from the bottom, so one
// picture shows both the level and what makes it up. "Lihat rumus" opens the Rumus tab.
import { strings } from '../../strings.js';
import { selectFhiView, constants } from '../../../store/liveSelectors.js';
import { setActiveTab } from '../../../store/actions.js';
import { num, duration } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';
import { throttled } from '../../widgets/throttle.js';

const F = strings.fhi;
const PARTS = ['pBara', 'pdi', 'dT'];

/**
 * Round the parts to 2 decimals so they add up to the FHI shown (largest remainder), or a
 * lecturer adding 0,00 + 0,05 + 0,03 would find 0,08 next to an FHI of 0,07.
 */
function roundParts(parts, fhi) {
  const target = Math.round(fhi * 100);
  const raw = PARTS.map((k) => parts[k] * 100);
  const out = raw.map(Math.floor);
  let left = target - out.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (let j = 0; left > 0 && j < order.length; j++, left--) out[order[j][1]] += 1;
  return Object.fromEntries(PARTS.map((k, i) => [k, out[i] / 100]));
}

/** Ruler ticks every 0.05, labelled at 0, the two status thresholds and 1. */
function rulerTicks() {
  const { siagaMin, daruratMin } = constants.STATUS;
  const labelled = [0, siagaMin, daruratMin, 1];
  let html = '';
  for (let i = 0; i <= 20; i++) {
    const v = i / 20;
    const major = labelled.some((x) => Math.abs(x - v) < 1e-9);
    html += `<span class="gauge__tick${major ? ' is-major' : ''}" style="bottom:${v * 100}%">${
      major ? `<span class="num">${num(v, 1)}</span>` : ''
    }</span>`;
  }
  return html;
}

export function mount(rootEl, { store, dispatch }) {
  const { siagaMin, daruratMin } = constants.STATUS;
  rootEl.innerHTML = `
    <section class="panel fhi" aria-labelledby="ttl-fhi">
      <div class="panel__head">
        <h2 class="panel__title specimen" id="ttl-fhi">${F.title}</h2>
        <button type="button" class="btn btn--quiet btn--small" data-formula>
          ${icons.formula}<span>${F.showFormula}</span>
        </button>
      </div>
      <div class="fhi__body">
        <div class="gauge" role="meter" aria-label="${F.gauge}" aria-valuemin="0" aria-valuemax="1"
          style="--siaga-at:${siagaMin * 100}%;--darurat-at:${daruratMin * 100}%">
          <div class="gauge__ticks">${rulerTicks()}</div>
          <div class="gauge__column">
            <div class="gauge__fill" data-fill>
              ${PARTS.map((k) => `<span class="gauge__seg parts__seg--${k}" data-seg="${k}"></span>`).join('')}
            </div>
            <span class="gauge__line" data-line></span>
          </div>
        </div>
        <div class="fhi__main">
          <p class="status-text fhi__status" data-status aria-live="polite"></p>
          <p class="fhi__value"><span class="fhi__label">${F.fhi}</span>
            <span class="num" data-fhi></span></p>
          <p class="fhi__sleep" data-sleep></p>
          <p class="fhi__flags">
            <span class="flag" data-frozen hidden>${icons.frozen}<span data-frozen-text></span></span>
            <span class="flag flag--alarm" data-alarm hidden>${icons.buzzer}${F.buzzer}</span>
          </p>
        </div>
      </div>
      <div class="parts" aria-label="${F.parts}">
        <dl class="parts__legend">
          ${PARTS.map(
            (k) => `<div><dt><span class="parts__swatch parts__seg--${k}"></span>${F[k]}</dt>
              <dd class="num" data-part="${k}"></dd></div>`
          ).join('')}
        </dl>
      </div>
    </section>`;

  const $ = (sel) => rootEl.querySelector(sel);
  const meter = $('.gauge');
  $('[data-formula]').addEventListener('click', () => dispatch(setActiveTab('formulas')));

  let shownStatus = null;
  const paint = throttled((v) => {
    if (!v) {
      $('[data-status]').textContent = F.waiting;
      return;
    }
    rootEl.querySelector('.fhi').dataset.level = v.status;
    // Rewrite the status only when it changes, so the live region announces transitions.
    if (v.status !== shownStatus) {
      shownStatus = v.status;
      $('[data-status]').className = `status-text fhi__status status-text--${v.status}`;
      $('[data-status]').innerHTML = `${icons[v.status]}${strings.status[v.status]}`;
    }
    $('[data-fhi]').textContent = num(v.fhi, 2);
    const level = Math.min(1, v.fhi);
    $('[data-fill]').style.height = `${level * 100}%`;
    $('[data-line]').style.bottom = `${level * 100}%`;
    meter.setAttribute('aria-valuenow', v.fhi.toFixed(2));
    $('[data-sleep]').textContent = F.sleep(duration(v.sleep_s));
    $('[data-frozen]').hidden = !v.baselineFrozen;
    $('[data-frozen-text]').textContent =
      v.status === 'aman'
        ? F.baselineFrozenDt(num(constants.BASELINE.freezeDeltaT, 1))
        : F.baselineFrozen;
    $('[data-alarm]').hidden = !v.alarm;
    const shown = roundParts(v.parts, v.fhi);
    const total = PARTS.reduce((a, k) => a + v.parts[k], 0) || 1;
    for (const k of PARTS) {
      // Segment heights are shares of the fill, which is itself FHI tall.
      $(`[data-seg="${k}"]`).style.flexGrow = String(v.parts[k] / total);
      $(`[data-part="${k}"]`).textContent = num(shown[k], 2);
    }
  });
  store.subscribe(selectFhiView, paint);
}
