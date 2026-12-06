// Mesh: CO sensor inlet (meshId "co_inlet"): a thin tube from the enclosure bottom down to
// a small funnel that faces the peat, its mouth at y = 0.2 m (between 10 and 30 cm above).
import * as THREE from 'three';
import { matte } from '../palette.js';

export const INLET = { x: 0.07, z: 0.06, mouthY: 0.2, topY: 0.775 };

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'co_inlet';
  const mat = matte(palette.color.plastic, { roughness: 0.6 });
  const tubeLen = INLET.topY - (INLET.mouthY + 0.035);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, tubeLen, 10), mat);
  tube.position.set(INLET.x, INLET.mouthY + 0.035 + tubeLen / 2, INLET.z);
  tube.castShadow = true;
  group.add(tube);
  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.024, 0.035, 20, 1, true),
    matte(palette.color.plastic, { side: THREE.DoubleSide, roughness: 0.6 })
  );
  funnel.position.set(INLET.x, INLET.mouthY + 0.0175, INLET.z);
  funnel.castShadow = true;
  group.add(funnel);
  return { object3D: group };
}
