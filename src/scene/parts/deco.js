// Decorative, not components: low grass and fern tufts on the peat surface, and the thin
// cables from the probes up to the enclosure (deco_ names, never in the component list).
import * as THREE from 'three';
import { matte } from '../palette.js';
import { BLOCK, CANAL, PIT } from '../soil/geometry.js';

const TUFTS = 140;
const BLADES = 7;

function onSurface(x, z) {
  const h = BLOCK.half - 0.03;
  if (Math.abs(x) > h || Math.abs(z) > h) return false;
  if (z > CANAL.z0 - 0.02 && z < CANAL.z1 + 0.02) return false;
  if (x > PIT.x0 - 0.02 && x < PIT.x1 + 0.02 && z > -0.02) return false;
  return Math.hypot(x, z) > 0.12; // keep the pole base clear
}

export function createGrass({ palette }) {
  const blade = new THREE.ConeGeometry(0.0035, 1, 3);
  blade.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(
    blade,
    matte(new THREE.Color(1, 1, 1), { flatShading: true }),
    TUFTS * BLADES
  );
  mesh.name = 'deco_grass';
  let s = 11;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const color = new THREE.Color();
  let n = 0;
  while (n < TUFTS * BLADES) {
    const x = (rnd() * 2 - 1) * BLOCK.half;
    const z = (rnd() * 2 - 1) * BLOCK.half;
    if (!onSurface(x, z)) continue;
    const tall = 0.04 + rnd() * 0.08;
    for (let b = 0; b < BLADES && n < TUFTS * BLADES; b++, n++) {
      e.set((rnd() - 0.5) * 0.9, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.9);
      q.setFromEuler(e);
      const h = tall * (0.6 + rnd() * 0.5);
      m.compose(
        new THREE.Vector3(x + (rnd() - 0.5) * 0.03, 0, z + (rnd() - 0.5) * 0.03),
        q,
        new THREE.Vector3(1, h, 1)
      );
      mesh.setMatrixAt(n, m);
      color.copy(palette.color.grass).lerp(palette.color.fern, rnd());
      mesh.setColorAt(n, color);
    }
  }
  return mesh;
}

export function createCables({ palette }) {
  const group = new THREE.Group();
  group.name = 'deco_cable';
  const mat = matte(palette.color.cable, { roughness: 0.6 });
  const runs = [
    [
      [0.004, 0, 0.012],
      [0.02, 0.06, 0.03],
      [0.026, 0.4, 0.032],
      [-0.03, 0.775, 0.06],
    ],
    [
      [0.12, -0.035, 0.002],
      [0.1, 0.02, 0.02],
      [0.03, 0.12, 0.033],
      [0.028, 0.45, 0.034],
      [-0.05, 0.775, 0.07],
    ],
  ];
  for (const pts of runs) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.0028, 6), mat);
    tube.castShadow = true;
    group.add(tube);
  }
  return group;
}
