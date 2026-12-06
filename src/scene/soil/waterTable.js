// Drainage canal along the back of the block (deco_drainage). Its water stands at the
// water table depth from core, so drying peat shows as a falling canal level. A label with
// the depth marks the water table: on the pit wall while the line is inside the pit, at
// the canal's cut end once it drops below the pit floor.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { BLOCK, CANAL, PIT } from './geometry.js';

export function create({ palette, labels }) {
  const group = new THREE.Group();
  group.name = 'deco_drainage';
  const width = 2 * BLOCK.half - 0.002;
  const depth = CANAL.z1 - CANAL.z0 - 0.002;
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(width, 1, depth),
    new THREE.MeshStandardMaterial({
      color: palette.color.water.clone(),
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
    })
  );
  water.position.z = (CANAL.z0 + CANAL.z1) / 2;
  water.raycast = () => {};
  group.add(water);

  // Solid water-ink rim on the water surface, so the cut end reads as a channel.
  const rim = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      [
        [-width / 2, 0, CANAL.z0],
        [width / 2, 0, CANAL.z0],
        [width / 2, 0, CANAL.z1],
        [-width / 2, 0, CANAL.z1],
      ].map((p) => new THREE.Vector3(...p))
    ),
    new THREE.LineBasicMaterial({ color: palette.color['water-ink'] })
  );
  group.add(rim);

  const el = document.createElement('div');
  el.className = 'stage3d-water';
  const tag = new CSS2DObject(el);
  group.add(tag);

  return {
    object3D: group,
    update(view) {
      const top = -view.waterTableDepth;
      const h = Math.max(0.002, top - CANAL.bed);
      water.scale.y = h;
      water.position.y = CANAL.bed + h / 2;
      rim.position.y = top + 0.001;
      el.textContent = labels.waterTable(Math.round(view.waterTableDepth * 100));
      if (top > PIT.floor + 0.02) {
        // On the pit's right wall, toward the front: visible from the default camera.
        tag.position.set(PIT.x1 - 0.004, top, PIT.z1 * 0.62);
        tag.center.set(0.5, 1.25);
      } else {
        tag.position.set(-BLOCK.half, top, (CANAL.z0 + CANAL.z1) / 2);
        tag.center.set(1.05, 0.5);
      }
    },
    tick(camera) {
      el.hidden = camera.position.z < 0.02;
    },
  };
}
