// "Grafik sensor" tab: four small charts side by side over the whole scenario.
// Soil temperature (T10, T30 and the thermocouple), CO with the threshold rule's 15 ppm line,
// peat moisture θ, and FHI with its Aman / Siaga / Darurat bands and the 0,3 and 0,6 lines.
// T10 and T30 differ in tone, weight and the label at the line end, so they read without
// relying on color (no dashed lines, per the user's style rule). T10 stays neutral: the
// accent and the status reds would read as danger for the sun-warmed shallow sensor.
// Readouts name every value (T10, T30, TC), so the thermocouple takeover is visible.
// A segmented control switches the sensor charts between the value after the EMA (what the
// node uses), the raw reading (with noise) and the physical value (before any sensor).
import { strings } from '../../strings.js';
import { selectChartView, constants } from '../../../store/liveSelectors.js';
import { setChartData } from '../../../store/actions.js';
import { num, signal, esc } from '../../widgets/format.js';
import { createLineChart, tokens } from '../../widgets/lineChart.js';
import { throttled } from '../../widgets/throttle.js';

const C = strings.charts;

/** One labelled reading in a readout: name, value, optional "jenuh" mark. */
const reading = (name, text, flag = '') =>
  `<span class="chart__val">${esc(name)} <b>${text}</b>${flag}</span>`;

let mode = ''; // log key suffix of the chosen data variant ('' | 'raw' | 'phys')
const suffix = () => mode;
const v = (e, k) => e[k + mode];

function specs() {
  const t = tokens();
  const { siagaMin, daruratMin } = constants.STATUS;
  const rule = constants.THRESHOLD_RULE;
  return [
    {
      id: 'soil',
      title: C.soil,
      now: (e) =>
        reading(C.seriesT10, num(v(e, 'T10'), 1)) +
        reading(
          C.seriesT30,
          num(v(e, 'T30'), 1),
          e.saturated && mode !== 'phys' ? ` <em class="chart__flag">${C.saturated}</em>` : ''
        ) +
        reading(C.seriesTc, signal('Ttc', v(e, 'Ttc'))),
      opts: {
        series: [
          { key: 'Ttc', color: t.v('khaki'), labelColor: t.ink2, width: 1.5, label: C.seriesTc },
          { key: 'T30', color: t.ink, width: 2.5, label: C.seriesT30 },
          { key: 'T10', color: t.ink2, width: 1.5, label: C.seriesT10 },
        ],
        minSpan: 4,
        empty: [20, 35],
        suffix,
        format: (v) => num(v, 0),
      },
    },
    {
      id: 'co',
      title: C.co,
      now: (e) => reading('', signal('CO', v(e, 'CO'))),
      opts: {
        suffix,
        series: [{ key: 'CO', color: t.ink, width: 2 }],
        yMin: 0,
        minSpan: 20,
        refs: [{ y: rule.co, color: t.v('darurat-ink'), label: C.threshold(rule.co) }],
        format: (v) => num(v, 0),
      },
    },
    {
      id: 'theta',
      title: C.theta,
      now: (e) => reading('', signal('theta', v(e, 'theta'))),
      opts: {
        suffix,
        series: [{ key: 'theta', color: t.v('water-ink'), width: 2 }],
        yMin: 0,
        yMax: 0.9,
        format: (v) => num(v, 1),
      },
    },
    {
      id: 'fhi',
      title: C.fhi,
      now: (e) => reading('', num(e.fhi, 2)),
      opts: {
        series: [{ key: 'fhi', color: t.ink, width: 2 }],
        yMin: 0,
        yMax: 1,
        bands: [
          { from: 0, to: siagaMin, color: t.v('aman-tint') },
          { from: siagaMin, to: daruratMin, color: t.v('siaga-tint') },
          { from: daruratMin, to: 1, color: t.v('darurat-tint') },
        ],
        refs: [
          { y: siagaMin, color: t.v('siaga-ink'), tick: true },
          { y: daruratMin, color: t.v('darurat-ink'), tick: true },
        ],
        format: (v) => num(v, 1),
      },
    },
  ];
}

export function mount(rootEl, { store, dispatch }) {
  const list = specs();
  rootEl.innerHTML = `
    <div class="charts__bar">
      <span class="charts__bar-label">${C.dataLabel}</span>
      <div class="seg seg--small" role="radiogroup" aria-label="${C.dataLabel}">
        ${C.modes
          .map(
            ([id, label]) => `<button type="button" role="radio" class="seg__opt" data-mode="${id}"
              aria-checked="false">${label}</button>`
          )
          .join('')}
      </div>
      <span class="charts__bar-note" data-mode-note></span>
    </div>
    <div class="charts">
      ${list
        .map(
          (c) => `
        <figure class="chart" data-chart="${c.id}">
          <figcaption class="chart__head">
            <span class="chart__title">${c.title}</span>
            <span class="chart__now num" data-now></span>
          </figcaption>
          <canvas class="chart__canvas" role="img" aria-label="${c.title}"></canvas>
        </figure>`
        )
        .join('')}
    </div>`;
  const charts = list.map((c) => {
    const fig = rootEl.querySelector(`[data-chart="${c.id}"]`);
    return {
      spec: c,
      now: fig.querySelector('[data-now]'),
      chart: createLineChart(fig.querySelector('canvas'), c.opts),
    };
  });

  const paint = throttled((view) => {
    // Skip work while the tab is hidden; the next visible frame repaints.
    if (rootEl.closest('[hidden]')) return;
    const last = view.n ? view.log[view.n - 1] : null;
    for (const c of charts) {
      c.chart.draw(view);
      c.now.innerHTML = last ? c.spec.now(last) : C.empty;
    }
  });

  // Data variant: radiogroup with arrow keys, one tab stop.
  const opts = [...rootEl.querySelectorAll('[data-mode]')];
  rootEl.querySelector('.charts__bar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (b) dispatch(setChartData(b.dataset.mode));
  });
  rootEl.querySelector('.seg').addEventListener('keydown', (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const i = opts.findIndex((b) => b.dataset.mode === mode);
    const next = opts[(i + dir + opts.length) % opts.length];
    dispatch(setChartData(next.dataset.mode));
    next.focus();
  });
  store.subscribe(
    (s) => s.ui.chartData,
    (m) => {
      mode = m;
      for (const b of opts) {
        const on = b.dataset.mode === m;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      }
      rootEl.querySelector('[data-mode-note]').textContent = C.modeNote[m];
      paint(selectChartView(store.getState()));
    }
  );
  store.subscribe(selectChartView, paint);
  // Repaint when the tab becomes visible again.
  new MutationObserver(() => paint(selectChartView(store.getState()))).observe(
    rootEl.closest('[role="tabpanel"]') ?? rootEl,
    { attributes: true, attributeFilter: ['hidden'] }
  );
}
