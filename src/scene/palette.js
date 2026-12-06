// Reads design tokens from CSS custom properties so 3D materials share one color source
// with the HTML (docs/09). Call createPalette() after tokens.css is loaded.
import * as THREE from 'three';

const COLOR_TOKENS = [
  'paper',
  'paper-2',
  'paper-3',
  'ink',
  'ink-2',
  'line',
  'accent',
  'accent-tint',
  'peat',
  'peat-dry',
  'litter',
  'grass',
  'fern',
  'aman',
  'siaga',
  'darurat',
  'darurat-ink',
  'water',
  'water-ink',
  'ember-glow',
  'sky-top',
  'sky-bottom',
  'metal',
  'steel',
  'plastic',
  'shield-white',
  'pcb',
  'solar-cell',
  'cable',
];

/**
 * Heat colors for the cutaway, as [degC, token, strength 0..1]. Below the first stop the
 * peat keeps its own color; strength is how far the peat color is pushed to the stop color.
 * Design mapping only: the temperatures come from core.
 */
export const HEAT_STOPS = [
  [31, 'darurat', 0],
  [40, 'darurat', 0.32],
  [70, 'darurat', 0.62],
  [125, 'darurat', 0.88],
  [320, 'ember-glow', 1],
];

/** Isotherms drawn as ink hairlines on the cut faces (degC). */
export const ISOTHERMS = [40, 70, 125];

export function createPalette(root = document.documentElement) {
  const css = getComputedStyle(root);
  const read = (name) => css.getPropertyValue(`--${name}`).trim();
  const color = {};
  for (const name of COLOR_TOKENS) color[name] = new THREE.Color(read(name));
  return {
    color,
    /** CSS string of a token, for canvas painting. */
    css: (name) => read(name),
    /** Duration token in ms (e.g. --dur-camera). */
    ms: (name) => parseFloat(read(name)) || 0,
    font: { ui: read('font-ui'), mono: read('font-mono') },
  };
}

/** Matte standard material from a palette color. Each call gives its own material, so a
 * part can be dimmed without touching others. */
export function matte(c, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: c.clone(),
    roughness: 0.85,
    metalness: 0,
    ...opts,
  });
}

/** Brushed metal look for the pole, stake and brackets. */
export function metal(c, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: c.clone(),
    roughness: 0.45,
    metalness: 0.55,
    ...opts,
  });
}

const CURVED = new Set([
  'SphereGeometry',
  'CapsuleGeometry',
  'TubeGeometry',
  'TorusGeometry',
  'RingGeometry',
]);

/**
 * Solid ink hairlines on the hard edges of every mesh under root: the technical-sketch
 * look of a field notebook, and edge definition for pale parts on the pale backdrop.
 * Curved shapes (spheres, tubes) get none, their silhouette is enough.
 */
export function inkEdges(root, c, opacity = 0.45) {
  const meshes = [];
  root.traverse(
    (o) => o.isMesh && !o.isInstancedMesh && !CURVED.has(o.geometry.type) && meshes.push(o)
  );
  for (const m of meshes) {
    const lines = new THREE.LineSegments(
      new THREE.EdgesGeometry(m.geometry, 25),
      new THREE.LineBasicMaterial({ color: c.clone(), transparent: true, opacity })
    );
    lines.userData.inkEdge = true;
    lines.raycast = () => {};
    m.add(lines);
  }
}
