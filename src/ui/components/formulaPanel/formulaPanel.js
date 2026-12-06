// "Rumus" tab: SILVAPYRO formulas (1) to (5) set in HTML math, each with the current values
// substituted in, and the starting values with their origin (report or simulation
// assumption). The constants come from core/config.js, the live numbers from the store.
import { strings } from '../../strings.js';
import { selectFormulaView, constants } from '../../../store/liveSelectors.js';
import { BASELINE, EMA_ALPHA, NODE } from '../../../core/config.js';
import { num } from '../../widgets/format.js';
import { throttled } from '../../widgets/throttle.js';

const R = strings.formulas;
const { FORMULA, MOISTURE, STATUS } = constants;
const k = FORMULA.tetens;
const w = FORMULA.weights;
const n = (v, d = 2) => num(v, d);

// Formula bodies: <var> for variables, <sub> for indices. Numbers use the decimal comma.
const BODIES = [
  {
    id: 'es',
    title: R.es,
    math: `<var>e</var><sub>s</sub>(<var>T</var>) = ${n(k.a, 4)} · exp(${n(k.b)} <var>T</var> / (<var>T</var> + ${n(k.c, 1)}))`,
    sub: (v) => `<var>T</var> = ${n(v.T, 1)} °C → <var>e</var><sub>s</sub> = <b>${n(v.es)} kPa</b>`,
  },
  {
    id: 'vpd',
    title: R.vpd,
    math: `VPD = <var>e</var><sub>s</sub> · (1 − RH / 100)`,
    sub: (v) => `${n(v.es)} · (1 − ${n(v.RH, 0)} / 100) = <b>${n(v.vpd)} kPa</b>`,
  },
  {
    id: 'dT',
    title: R.dT,
    math: `Δ<var>T</var><sub>k</sub> = <var>T</var><sub>k</sub> − <var>T̄</var><sub>k, 24 jam</sub>`,
    sub: (v) =>
      `Δ<var>T</var><sub>10</sub> = ${n(v.T10, 1)} − ${n(v.base10, 1)} = <b>${num(v.dT10, 1, true)} °C</b><br>
       Δ<var>T</var><sub>30</sub> = ${n(v.T30, 1)} − ${n(v.base30, 1)} = <b>${num(v.dT30, 1, true)} °C</b>${
         v.frozen ? ` <span class="fx__frozen">${R.frozen}</span>` : ''
       }`,
  },
  {
    id: 'pdi',
    title: R.pdi,
    math: `PDI = α (1 − θ / θ<sub>jenuh</sub>) + (1 − α) · min(1, VPD / VPD<sub>krit</sub>)`,
    sub: (v) =>
      `${n(FORMULA.pdiAlpha, 1)} (1 − ${n(v.theta)} / ${n(MOISTURE.thetaSat)}) + ${n(1 - FORMULA.pdiAlpha, 1)} · min(1, ${n(v.vpd)} / ${n(FORMULA.vpdCrit, 1)}) = <b>${n(v.pdi)}</b>`,
  },
  {
    id: 'fhi',
    title: R.fhi,
    math: `FHI = <var>w</var><sub>1</sub> · P<sub>bara</sub> + <var>w</var><sub>2</sub> · PDI + <var>w</var><sub>3</sub> · min(1, max(0, Δ<var>T</var><sub>maks</sub> / Δ<var>T</var><sub>krit</sub>))`,
    sub: (v) =>
      `${n(w.pBara)} · ${n(v.pBara)} + ${n(w.pdi)} · ${n(v.pdi)} + ${n(w.dT)} · ${n(v.dTscore)} = <b>${n(v.fhi)}</b>`,
  },
];

const I = R.items;
const ITEMS = [
  [I.alpha, n(FORMULA.pdiAlpha, 1), false],
  // Lists use " ; " ("·" means multiplication in this panel, and "," is the decimal mark).
  [I.weights, `${n(w.pBara)} ; ${n(w.pdi)} ; ${n(w.dT)}`, false],
  [I.bands, `${n(STATUS.siagaMin, 1)} ; ${n(STATUS.daruratMin, 1)}`, false],
  [I.vpdCrit, `${n(FORMULA.vpdCrit, 1)} kPa`, true],
  [I.thetaSat, n(MOISTURE.thetaSat), true],
  [I.dTCrit, `${n(FORMULA.dTCrit, 0)} °C`, true],
  [I.freeze, `${n(BASELINE.freezeDeltaT, 1)} °C`, true],
  [I.ema, n(EMA_ALPHA, 1), true],
  [I.stabilize, `${NODE.stabilize_s} s`, true],
  [
    I.hysteresis,
    `${n(STATUS.hysteresis.daruratToSiagaBelow)} ; ${n(STATUS.hysteresis.siagaToAmanBelow)}`,
    true,
  ],
];

export function mount(rootEl, { store }) {
  rootEl.innerHTML = `
    <div class="fx">
      <ol class="fx__list" aria-label="${R.title}">
        ${BODIES.map(
          (b, i) => `
          <li class="fx__item">
            <h3 class="fx__title"><span class="num">(${i + 1})</span> ${b.title}</h3>
            <p class="fx__math">${b.math}</p>
            <p class="fx__sub num" data-sub="${b.id}"></p>
          </li>`
        ).join('')}
      </ol>
      <aside class="fx__aside" aria-label="${R.assumptions}">
        ${[false, true]
          .map(
            (assumed) => `
          <h4 class="fx__origin${assumed ? ' is-assumed' : ''}">${assumed ? R.assumed : R.fromReport}</h4>
          <dl class="fx__assume">
            ${ITEMS.filter((it) => it[2] === assumed)
              .map(([name, value]) => `<div><dt>${name}</dt><dd class="num">${value}</dd></div>`)
              .join('')}
          </dl>`
          )
          .join('')}
        <p class="fx__note">${R.calibrate}</p>
      </aside>
    </div>`;

  const subs = new Map(
    [...rootEl.querySelectorAll('[data-sub]')].map((el) => [el.dataset.sub, el])
  );
  const paint = throttled((v) => {
    if (!v || rootEl.closest('[hidden]')) return;
    for (const b of BODIES) subs.get(b.id).innerHTML = b.sub(v);
  });
  store.subscribe(selectFormulaView, paint);
  new MutationObserver(() => paint(selectFormulaView(store.getState()))).observe(
    rootEl.closest('[role="tabpanel"]') ?? rootEl,
    { attributes: true, attributeFilter: ['hidden'] }
  );
}
