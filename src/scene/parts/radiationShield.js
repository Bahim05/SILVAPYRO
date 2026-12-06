// Mesh: radiation shield of 5 stacked white plates on a side arm at y ~ 1.0, holding the
// SHT40 inside (meshId "radiation_shield").
import * as THREE from 'three';
import { matte, metal } from '../palette.js';

const CENTER = new THREE.Vector3(-0.17, 1.0, 0);
const PLATES = 5;
const GAP = 0.015;

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'radiation_shield';
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.13, 8),
    metal(palette.color.metal)
  );
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-0.085, CENTER.y + 0.04, 0);
  group.add(arm);
  const white = matte(palette.color['shield-white'], { roughness: 0.7 });
  for (let i = 0; i < PLATES; i++) {
    // Each plate is a shallow cone opening downwards, like a stack of saucers.
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.048, 0.01, 24), white.clone());
    plate.position.set(CENTER.x, CENTER.y - 0.03 + i * GAP, CENTER.z);
    plate.castShadow = true;
    group.add(plate);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.012, 24), white.clone());
  cap.position.set(CENTER.x, CENTER.y - 0.03 + PLATES * GAP, CENTER.z);
  group.add(cap);
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.1, 8),
    metal(palette.color.steel)
  );
  post.position.set(CENTER.x, CENTER.y, CENTER.z);
  group.add(post);
  return { object3D: group };
}
