// Pointer picking on the 3D stage: hover shows the component name beside the cursor,
// a click (not a drag) selects the component through the store.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const DRAG_PX = 5;

export function createPicking({ renderer, camera, scene }, roots, { nameOf, onPick }) {
  const el = renderer.domElement;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const targets = [...roots.values()];
  const meshIdOf = (obj) => {
    for (let o = obj; o; o = o.parent) if (roots.has(o.name)) return o.name;
    return null;
  };

  const tipEl = document.createElement('div');
  tipEl.className = 'stage3d-hover';
  const tip = new CSS2DObject(tipEl);
  tip.center.set(-0.08, 1.4);
  tip.visible = false;
  scene.add(tip);

  let pending = null;
  let down = null;

  function hit(event) {
    const r = el.getBoundingClientRect();
    pointer.set(
      ((event.clientX - r.left) / r.width) * 2 - 1,
      -((event.clientY - r.top) / r.height) * 2 + 1
    );
    ray.setFromCamera(pointer, camera);
    for (const h of ray.intersectObjects(targets, true)) {
      if (!h.object.visible) continue;
      const id = meshIdOf(h.object);
      if (id) return { id, point: h.point };
    }
    return null;
  }

  el.addEventListener('pointermove', (e) => {
    pending = e;
  });
  el.addEventListener('pointerleave', () => {
    pending = null;
    tip.visible = false;
    el.style.cursor = '';
  });
  el.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_PX) return;
    down = null;
    const h = hit(e);
    if (h) onPick(h.id);
  });

  return {
    /** Hover raycast at most once per frame. */
    tick() {
      if (!pending) return;
      const h = hit(pending);
      pending = null;
      tip.visible = Boolean(h);
      el.style.cursor = h ? 'pointer' : '';
      if (h) {
        tip.position.copy(h.point);
        tipEl.textContent = nameOf(h.id);
      }
    },
  };
}
