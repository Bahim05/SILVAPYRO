// Mesh: LoRa antenna on top of the pole (meshId "lora_antenna"), 0.25 m whip on a base.
import * as THREE from 'three';
import { matte, metal } from '../palette.js';

export const ANTENNA = { baseY: 1.205, height: 0.25 };

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'lora_antenna';
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.015, 0.03, 16),
    metal(palette.color.steel)
  );
  base.position.y = ANTENNA.baseY + 0.015;
  group.add(base);
  const whip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.006, ANTENNA.height, 10),
    matte(palette.color.ink, { roughness: 0.6 })
  );
  whip.position.y = ANTENNA.baseY + 0.03 + ANTENNA.height / 2;
  whip.castShadow = true;
  group.add(whip);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), matte(palette.color.ink));
  tip.position.y = ANTENNA.baseY + 0.03 + ANTENNA.height;
  group.add(tip);
  return { object3D: group };
}
