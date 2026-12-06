// Mesh: capacitive soil moisture plate buried upright next to the stake (meshId
// "soil_moisture"), x = 0.12 m, from 5 to 15 cm deep.
import * as THREE from 'three';
import { matte } from '../palette.js';

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'soil_moisture';
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.1, 0.0025),
    matte(palette.color.pcb, { roughness: 0.55 })
  );
  board.position.set(0.12, -0.1, 0);
  group.add(board);
  // Sensing tip is a rounded point; the electronics head sits at the top.
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.026, 0.018, 0.008),
    matte(palette.color.ink, { roughness: 0.5 })
  );
  head.position.set(0.12, -0.05 + 0.009, 0);
  group.add(head);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.012, 3), matte(palette.color.pcb));
  tip.rotation.z = Math.PI;
  tip.position.set(0.12, -0.156, 0);
  group.add(tip);
  return { object3D: group };
}
