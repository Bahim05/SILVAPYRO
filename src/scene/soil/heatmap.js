// Paints every cut face of the peat block: litter, dry peat over wet peat, the water table
// as a solid line with the saturated zone below it, and the temperature from core as a heat
// tint. Temperatures come from the selector's sampler; this file only maps them to color.
import * as THREE from 'three';
import { HEAT_STOPS, ISOTHERMS } from '../palette.js';
import { LITTER_DEPTH, NODE_Z } from './geometry.js';

const rgb = (c) => [c.r, c.g, c.b].map((v) => THREE.MathUtils.clamp(v, 0, 1) * 255);
const toSrgb = (c) => rgb(c.clone().convertLinearToSRGB());
const mix = (a, b, k, out) => {
  out[0] = a[0] + (b[0] - a[0]) * k;
  out[1] = a[1] + (b[1] - a[1]) * k;
  out[2] = a[2] + (b[2] - a[2]) * k;
  return out;
};

/** Fixed fibrous grain: horizontal streaks plus fine speckle, deterministic per face. */
function grain(w, h, seed) {
  const g = new Float32Array(w * h);
  let s = seed * 2654435761;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const rows = new Float32Array(h).map(() => (rnd() - 0.5) * 0.06);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) g[j * w + i] = 1 + rows[j] + (rnd() - 0.5) * 0.07;
  }
  return g;
}

export function createHeatmap(palette) {
  const c = palette.color;
  const col = {
    litter: toSrgb(c.litter),
    dry: toSrgb(c['peat-dry']),
    peat: toSrgb(c.peat),
    deep: mix(toSrgb(c.peat), toSrgb(c.ink), 0.12, []),
    water: toSrgb(c.water),
    line: toSrgb(c['water-ink']),
    ink: toSrgb(c.ink),
  };
  col.sat = mix(col.deep, col.water, 0.1, []);
  const stops = HEAT_STOPS.map(([T, token, k]) => ({ T, rgb: toSrgb(c[token]), k }));
  const tmp = [0, 0, 0];
  const tmp2 = [0, 0, 0];
  const top = [0, 0, 0];

  /** Heat color and strength for temperature T (degC), or strength 0 below the first stop. */
  function heat(T, out) {
    if (T <= stops[0].T) return 0;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1];
      const b = stops[i];
      if (T <= b.T) {
        const k = (T - a.T) / (b.T - a.T);
        mix(a.rgb, b.rgb, k, out);
        return a.k + (b.k - a.k) * k;
      }
    }
    const last = stops[stops.length - 1];
    out[0] = last.rgb[0];
    out[1] = last.rgb[1];
    out[2] = last.rgb[2];
    return last.k;
  }

  /** Builds the canvas texture state for one face definition. */
  function createFace(face, index) {
    const w = Math.max(2, Math.ceil(face.w * face.res));
    const h = Math.max(2, Math.ceil((face.top - face.bot) * face.res));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(w, h);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const temps = new Float32Array(w * h);
    return { face, w, h, ctx, image, texture, temps, grain: grain(w, h, index + 1) };
  }

  /** Repaint one face from the soil view (water table, dryness, temperature sampler). */
  function paint(f, view) {
    const { face, w, h, image, temps, grain: gr } = f;
    const data = image.data;
    const wt = view.waterTableDepth;
    const lineHalf = 1.1 / face.res; // about two texels thick, any face resolution
    mix(col.peat, col.dry, 0.2 + 0.8 * view.dryness, top);
    for (let j = 0; j < h; j++) {
      const y = face.top - ((j + 0.5) / h) * (face.top - face.bot);
      const depth = -y;
      // Base color by depth: litter, peat drying toward the surface, saturated below.
      let base;
      if (Math.abs(depth - wt) < lineHalf) base = col.line;
      else if (depth < LITTER_DEPTH) base = col.litter;
      else if (depth < wt) {
        const k = THREE.MathUtils.smoothstep(
          depth,
          LITTER_DEPTH,
          Math.max(wt, LITTER_DEPTH + 0.01)
        );
        base = mix(top, col.peat, k, tmp2);
      } else base = col.sat;
      const isLine = base === col.line;
      for (let i = 0; i < w; i++) {
        const u = ((i + 0.5) / w) * face.w;
        const x = face.x0 + face.ux * u;
        const z = face.z0 + face.uz * u;
        const g = isLine ? 1 : gr[j * w + i];
        let r = base[0] * g;
        let gg = base[1] * g;
        let b = base[2] * g;
        const T = view.tempAt(depth, x, z - NODE_Z);
        temps[j * w + i] = T;
        const k = heat(T, tmp);
        if (k > 0) {
          r += (tmp[0] - r) * k;
          gg += (tmp[1] - gg) * k;
          b += (tmp[2] - b) * k;
        }
        const o = (j * w + i) * 4;
        data[o] = r;
        data[o + 1] = gg;
        data[o + 2] = b;
        data[o + 3] = 255;
      }
    }
    // Isotherms: an ink hairline about one texel wide along 40, 70 and 125 degC, faded by
    // the distance to the exact crossing (value gap over local gradient) so it stays smooth.
    for (let j = 0; j < h - 1; j++) {
      for (let i = 0; i < w - 1; i++) {
        const a = temps[j * w + i];
        const grad = Math.hypot(temps[j * w + i + 1] - a, temps[(j + 1) * w + i] - a);
        if (grad < 1e-6) continue;
        let k = 0;
        for (const iso of ISOTHERMS) k = Math.max(k, 1 - Math.abs(a - iso) / grad);
        if (k <= 0) continue;
        k *= 0.7;
        const o = (j * w + i) * 4;
        data[o] += (col.ink[0] - data[o]) * k;
        data[o + 1] += (col.ink[1] - data[o + 1]) * k;
        data[o + 2] += (col.ink[2] - data[o + 2]) * k;
      }
    }
    f.ctx.putImageData(image, 0, 0);
    f.texture.needsUpdate = true;
  }

  return { createFace, paint };
}
