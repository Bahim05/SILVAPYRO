// Mesh: pole (meshId "pole"), 1.2 m galvanised tube with a short footing in the peat,
// plus the two straps that hold the enclosure (decorative).
import * as THREE from 'three';
import { metal } from '../palette.js';

const R = 0.025;
const HEIGHT = 1.2;

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'pole';
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, HEIGHT + 0.06, 20),
    metal(palette.color.metal)
  );
  tube.position.y = (HEIGHT - 0.06) / 2;
  tube.castShadow = true;
  group.add(tube);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 1.1, R * 1.1, 0.01, 20),
    metal(palette.color.metal)
  );
  cap.position.y = HEIGHT;
  group.add(cap);
  return { object3D: group };
}

/** Straps around the pole at the given heights (not a component, deco_ prefix). */
export function createStraps({ palette }, heights) {
  const group = new THREE.Group();
  group.name = 'deco_straps';
  for (const y of heights) {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(R + 0.003, 0.004, 6, 24),
      metal(palette.color.steel)
    );
    strap.rotation.x = Math.PI / 2;
    strap.position.y = y;
    group.add(strap);
  }
  return group;
}
