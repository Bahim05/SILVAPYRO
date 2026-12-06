// Expanding ring from the antenna on each sent packet (water blue). In Darurat the rings
// are wider and stronger. Rings are rate-limited in real time, so very fast simulation
// speeds stay readable instead of turning into a solid blur.
import * as THREE from 'three';
import { ANTENNA } from '../parts/antenna.js';
import { NODE_Z } from '../soil/geometry.js';

const LIFE_S = 1.4;
const MIN_GAP_S = 0.55;
const POOL = 4;

export function create({ palette, reducedMotion }) {
  const group = new THREE.Group();
  group.name = 'deco_lora_wave';
  const rings = Array.from({ length: POOL }, () => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1, 64),
      new THREE.MeshBasicMaterial({
        color: palette.color.water.clone(),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, ANTENNA.baseY + ANTENNA.height * 0.6, NODE_Z);
    m.visible = false;
    m.userData.born = -Infinity;
    group.add(m);
    return m;
  });
  let lastPackets = null;
  let lastSpawn = -Infinity;
  let strong = false;
  let next = 0;

  return {
    object3D: group,
    update(nodeStatus, packets, now) {
      strong = nodeStatus.status === 'darurat';
      const sent = lastPackets !== null && packets > lastPackets;
      lastPackets = packets;
      if (!sent || reducedMotion || now - lastSpawn < MIN_GAP_S * 1000) return;
      lastSpawn = now;
      const r = rings[next];
      next = (next + 1) % POOL;
      r.userData.born = now;
      r.userData.strong = strong;
      r.visible = true;
    },
    tick(now) {
      for (const r of rings) {
        if (!r.visible) continue;
        const k = (now - r.userData.born) / (LIFE_S * 1000);
        if (k >= 1) {
          r.visible = false;
          continue;
        }
        const ease = 1 - Math.pow(1 - k, 3);
        const reach = r.userData.strong ? 0.75 : 0.45;
        r.scale.setScalar(0.03 + reach * ease);
        r.material.opacity = (r.userData.strong ? 0.85 : 0.6) * (1 - k);
      }
    },
  };
}
