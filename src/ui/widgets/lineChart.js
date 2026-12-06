// Small hand-written Canvas 2D line chart (no chart library, docs/CLAUDE.md).
// x is simulated time from the start: at least VIEW.chartMinWindow_h wide, then growing with
// elapsed time up to the whole scenario, so early data is never a sliver. Every chart shares
// the same window, so key moments line up across charts. The y axis is drawn like a borehole ruler (the
// project's signature): minor ticks, labelled major ticks, no background grid.
import { clockSeconds, clockParts } from '../../core/clock.js';
import { hhmm } from './format.js';
import { strings } from '../strings.js';
import { VIEW } from '../../core/config.js';

const HOUR = 3600;
const X_STEPS = [3, 6, 12, 24, 48, 96].map((h) => h * HOUR);

let tokenCache = null;
/** Colors and fonts from tokens.css (the only source), read once. */
export function tokens() {
  if (tokenCache) return tokenCache;
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(`--${name}`).trim();
  tokenCache = {
    v,
    mono: v('font-mono'),
    ink: v('ink'),
    ink2: v('ink-2'),
    line: v('line'),
    paper: v('paper'),
  };
  return tokenCache;
}

/** Text sizes in px from the rem tokens and the current root size (larger when presenting). */
function textSizes() {
  const cs = getComputedStyle(document.documentElement);
  const root = parseFloat(cs.fontSize) || 15;
  const rem = (name) => parseFloat(cs.getPropertyValue(`--${name}`)) * root;
  return { tick: rem('fs-xs'), label: rem('fs-sm') };
}

function niceStep(span, count) {
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ series: {key:string,color:string,width:number,label?:string}[],
 *   yMin?: number, yMax?: number, minSpan?: number, refs?: {y:number,color:string,label?:string}[],
 *   empty?: [number, number], bands?: {from:number,to:number,color:string}[],
 *   format: (v:number)=>string, suffix?: () => string }} opts  (series may carry labelColor;
 *   refs may carry tick; suffix picks a log variant such as "raw" for every series key)
 */
export function createLineChart(canvas, opts) {
  const ctx = canvas.getContext('2d');
  let last = null;
  let w = 0;
  let h = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (last) draw(last);
  }
  new ResizeObserver(resize).observe(canvas);

  const key = (s) => s.key + (opts.suffix?.() ?? '');

  function yDomain(log, n) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < n; i++) {
      for (const s of opts.series) {
        const v = log[i][key(s)];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    for (const r of opts.refs ?? []) hi = Math.max(hi, r.y * 1.1);
    if (opts.yMin !== undefined) lo = opts.yMin;
    if (opts.yMax !== undefined) hi = opts.yMax;
    // No data yet: a plausible default range instead of an axis around zero.
    if (!Number.isFinite(lo)) [lo, hi] = opts.empty ?? [0, 1];
    const span = Math.max(hi - lo, opts.minSpan ?? 1);
    const mid = (hi + lo) / 2;
    if (opts.yMin === undefined) lo = Math.min(lo, mid - span / 2);
    if (opts.yMax === undefined) hi = Math.max(hi, mid + span / 2);
    const step = niceStep(hi - lo, 3);
    return {
      lo: opts.yMin ?? Math.floor(lo / step) * step,
      hi: opts.yMax ?? Math.ceil(hi / step) * step,
      step,
    };
  }

  function draw(data) {
    last = data;
    if (!w || !h) return;
    const T = tokens();
    const { log, n, t } = data;
    const duration = Math.min(data.duration, Math.max(t, VIEW.chartMinWindow_h * HOUR));
    const fs = textSizes();
    const PAD = {
      left: Math.round(fs.tick * 3.6),
      right: Math.round(fs.label * 2.6),
      top: 10,
      bottom: Math.round(fs.tick + 9),
    };
    const pw = w - PAD.left - PAD.right;
    const ph = h - PAD.top - PAD.bottom;
    const { lo, hi, step } = yDomain(log, n);
    const X = (tt) => PAD.left + (tt / duration) * pw;
    const Y = (v) => PAD.top + (1 - (v - lo) / (hi - lo)) * ph;
    ctx.clearRect(0, 0, w, h);
    const tickFont = `${fs.tick}px ${T.mono}`;
    ctx.font = tickFont;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Zone bands (FHI Aman / Siaga / Darurat), clipped to the domain.
    for (const b of opts.bands ?? []) {
      const y0 = Y(Math.min(hi, b.to));
      const y1 = Y(Math.max(lo, b.from));
      ctx.fillStyle = b.color;
      ctx.fillRect(PAD.left, y0, pw, y1 - y0);
    }

    // Ruler on the left: labelled major ticks, four minor ticks between them.
    ctx.strokeStyle = T.ink2;
    ctx.fillStyle = T.ink2;
    ctx.lineWidth = 1;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.beginPath();
    ctx.moveTo(PAD.left + 0.5, PAD.top);
    ctx.lineTo(PAD.left + 0.5, PAD.top + ph);
    const minor = step / 5;
    for (let v = Math.ceil(lo / minor) * minor; v <= hi + 1e-9; v += minor) {
      const major = Math.abs(v / step - Math.round(v / step)) < 1e-6;
      const y = Math.round(Y(v)) + 0.5;
      ctx.moveTo(PAD.left - (major ? 6 : 3), y);
      ctx.lineTo(PAD.left, y);
      // A ref value written on the ruler (FHI 0,3 / 0,6) takes precedence over a close label.
      const crowded = (opts.refs ?? []).some((r) => r.tick && Math.abs(Y(r.y) - y) < fs.tick);
      if (major && !crowded) ctx.fillText(opts.format(v), PAD.left - 9, y);
    }
    ctx.stroke();

    // Time axis: hairline with ticks at round clock hours; "Hari N" at midnight.
    // Pick the finest step that leaves about 64 px per label.
    const xStep = X_STEPS.find((s) => (duration / s) * 64 <= pw) ?? X_STEPS.at(-1);
    const c0 = clockSeconds(0);
    ctx.strokeStyle = T.line;
    ctx.beginPath();
    ctx.moveTo(PAD.left, PAD.top + ph + 0.5);
    ctx.lineTo(PAD.left + pw, PAD.top + ph + 0.5);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = T.ink2;
    ctx.strokeStyle = T.ink2;
    ctx.beginPath();
    for (let cs = Math.ceil(c0 / xStep) * xStep; cs - c0 <= duration; cs += xStep) {
      const x = Math.round(X(cs - c0)) + 0.5;
      ctx.moveTo(x, PAD.top + ph);
      ctx.lineTo(x, PAD.top + ph + 4);
      const parts = clockParts(cs - c0);
      const label =
        parts.hour === 0 && parts.minute === 0 ? strings.scenario.day(parts.day) : hhmm(parts);
      ctx.fillText(label, x, PAD.top + ph + 6);
    }
    ctx.stroke();

    // Reference lines (thresholds): solid hairlines. Labels are drawn after the series.
    const refs = (opts.refs ?? []).filter((r) => r.y >= lo && r.y <= hi);
    for (const r of refs) {
      const y = Math.round(Y(r.y)) + 0.5;
      ctx.strokeStyle = r.color;
      ctx.beginPath();
      ctx.moveTo(PAD.left, y);
      ctx.lineTo(PAD.left + pw, y);
      ctx.stroke();
      // Value on the ruler too, so 0,3 and 0,6 read like the gauge.
      if (r.tick) {
        ctx.fillStyle = r.color;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(opts.format(r.y), PAD.left - 9, y);
      }
    }

    // "Now" hairline.
    if (t > 0 && t < duration) {
      ctx.strokeStyle = T.line;
      ctx.beginPath();
      ctx.moveTo(Math.round(X(t)) + 0.5, PAD.top);
      ctx.lineTo(Math.round(X(t)) + 0.5, PAD.top + ph);
      ctx.stroke();
    }

    // Series: downsample to about two points per pixel, label at the line end.
    const stride = Math.max(1, Math.floor(n / (pw * 2)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(PAD.left, PAD.top - 2, pw + 2, ph + 4);
    ctx.clip();
    for (const s of opts.series) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      for (let i = 0; i < n; i += stride) {
        const e = log[i];
        const x = X(e.t);
        const y = Y(e[key(s)]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (n > 1 && (n - 1) % stride) ctx.lineTo(X(log[n - 1].t), Y(log[n - 1][key(s)]));
      ctx.stroke();
    }
    ctx.restore();

    // Ref labels at the left end, on a paper halo so the series and "now" line never cut them.
    ctx.font = tickFont;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4;
    ctx.strokeStyle = T.paper;
    for (const r of refs) {
      if (!r.label) continue;
      const y = Math.round(Y(r.y)) - 2;
      ctx.strokeText(r.label, PAD.left + 6, y);
      ctx.fillStyle = r.color;
      ctx.fillText(r.label, PAD.left + 6, y);
    }

    if (n > 0) {
      const e = log[n - 1];
      ctx.font = `600 ${fs.label}px ${T.mono}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      // Stack end labels so close lines (T10 and T30 at night) never overlap.
      const placed = [];
      const ends = opts.series
        .filter((s) => s.label)
        .map((s) => ({ s, y: Y(e[key(s)]) }))
        .sort((a, b) => a.y - b.y);
      const gap = fs.label + 1;
      for (const it of ends) {
        let y = Math.min(PAD.top + ph, Math.max(PAD.top, it.y));
        for (const p of placed) if (Math.abs(y - p) < gap) y = p + gap;
        placed.push(y);
        ctx.fillStyle = it.s.labelColor ?? it.s.color;
        ctx.fillText(it.s.label, Math.min(X(e.t), PAD.left + pw) + 5, y);
      }
    }
  }

  return { draw };
}
