// "Daya" tab (F-10): battery left and how long it would last without sun, the average
// current at each status (rumus 6, with the report's values), solar charging now, and the
// battery share over the whole scenario. The current status row is highlighted, so a jump
// to Darurat visibly costs power.
import { strings } from '../../strings.js';
import { shallowEqual } from '../../../store/store.js';
import { selectPowerView, selectChartView, constants } from '../../../store/liveSelectors.js';
import { averageCurrent } from '../../../core/formulas.js';
import { num, pct, duration } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';
import { throttled } from '../../widgets/throttle.js';
import { createLineChart, tokens } from '../../widgets/lineChart.js';

const P = strings.power;
const STATES = ['aman', 'siaga', 'darurat'];

export function mount(rootEl, { store }) {
  const { POWER, SLEEP } = constants;
  rootEl.innerHTML = `
    <div class="pwr">
      <section class="pwr__batt">
        <h3 class="net__h">${P.battery}</h3>
        <p class="pwr__pct num" data-pct></p>
        <div class="pwr__cell" aria-hidden="true"><span data-fill></span></div>
        <p class="pwr__line num" data-cap></p>
        <p class="pwr__days" data-days></p>
        <p class="pwr__line num" data-volts></p>
      </section>
      <section>
        <h3 class="net__h">${P.currentTitle}</h3>
        <table class="pwr__table">
          <thead><tr><th></th><th>${P.interval}</th><th>${P.current}</th><th>${P.perDay}</th></tr></thead>
          <tbody>
            ${STATES.map((s) => {
              const i = averageCurrent(SLEEP[s]);
              return `<tr data-row="${s}">
                <th scope="row"><span class="status-text status-text--${s}">${icons[s]}${strings.status[s]}</span></th>
                <td>${duration(SLEEP[s])}</td><td class="num">${num(i, 1)} mA</td>
                <td class="num">${num(i * 24, 0)} mAh</td></tr>`;
            }).join('')}
          </tbody>
        </table>
        <p class="pwr__formula num">${P.formula}</p>
        <p class="pwr__note">${P.formulaVals(POWER.tActive_s, POWER.iActive_mA, POWER.iSleep_mA)}</p>
      </section>
      <section class="pwr__solar">
        <h3 class="net__h">${P.solarTitle}</h3>
        <p class="pwr__sun" data-sun></p>
        <p class="pwr__note">${P.solarNote(POWER.solarStartHour, POWER.solarEndHour, POWER.solarCharge_mA)}</p>
        <figure class="pwr__chart">
          <figcaption class="pwr__note">${P.chart}</figcaption>
          <canvas role="img" aria-label="${P.chart}"></canvas>
        </figure>
      </section>
    </div>`;

  const $ = (sel) => rootEl.querySelector(sel);
  const t = tokens();
  const chart = createLineChart($('canvas'), {
    series: [{ key: 'soc', color: t.ink, width: 2 }],
    yMin: 0,
    yMax: 1,
    format: (v) => pct(v, 0),
  });

  const paint = throttled((v) => {
    $('[data-pct]').textContent = pct(v.soc, 0);
    $('[data-fill]').style.transform = `scaleX(${v.soc})`;
    $('[data-cap]').textContent = P.capacity(num(v.soc_mAh, 0), num(v.capacity, 0));
    $('[data-days]').innerHTML = `<b>${P.days(num(v.days, 0))}</b> ${P.daysNote}`;
    $('[data-volts]').textContent = P.volts(num(v.vbat, 2));
    for (const s of STATES) $(`[data-row="${s}"]`).classList.toggle('is-now', s === v.status);
    const on = v.solar_mA > 0;
    $('[data-sun]').className = `pwr__sun${on ? ' is-on' : ''}`;
    $('[data-sun]').textContent = on ? P.solarOn(num(v.solar_mA, 0)) : P.solarOff;
  });
  store.subscribe(selectPowerView, paint, shallowEqual);

  const paintChart = throttled((v) => {
    if (rootEl.closest('[hidden]')) return;
    chart.draw(v);
  });
  store.subscribe(selectChartView, paintChart);
  new MutationObserver(() => paintChart(selectChartView(store.getState()))).observe(
    rootEl.closest('[role="tabpanel"]') ?? rootEl,
    { attributes: true, attributeFilter: ['hidden'] }
  );
}
