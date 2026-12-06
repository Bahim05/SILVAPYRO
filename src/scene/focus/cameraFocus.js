// Camera tween, highlight outline and dimming of the other parts (docs/06 "Interaksi klik").
// focus(meshId) flies to the preset, draws an Autumn Fern hull around the part, fades every
// other node part toward paper (opaque, so nothing turns into an X-ray ghost) and pins a
// short label to it. focus(null) returns to the overview.
import * as THREE from 'three';
import { Tween, Easing, Group } from '@tweenjs/tween.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { OVERVIEW, PRESETS, INSIDE_ENCLOSURE } from './cameraPresets.js';

const FADE = 0.55; // how far dimmed parts move toward the paper color
const HULL_M = 0.0022; // outline thickness in metres
const EDGE_DIM = 0.12; // ink edge opacity on dimmed parts

const materialsOf = (o) => (Array.isArray(o.material) ? o.material : [o.material]);

/**
 * @param {Map<string, THREE.Object3D>} roots meshId -> component object
 * @param {THREE.Object3D} nodeRoot everything on the node fades when another part is focused
 */
export function createCameraFocus({ camera, controls, palette, reducedMotion }, roots, nodeRoot) {
  const tweens = new Group();
  const duration = palette.ms('dur-camera');
  const paper = palette.color['paper-3'];
  const hullMat = new THREE.MeshBasicMaterial({
    color: palette.color.accent,
    side: THREE.BackSide,
  });

  const meshes = [];
  const edges = [];
  nodeRoot.traverse((o) => {
    if (o.isMesh) meshes.push(o);
    if (o.isLineSegments && o.userData.inkEdge) edges.push(o);
  });
  const saved = new Map();
  for (const m of meshes) {
    for (const mat of materialsOf(m)) {
      if (!saved.has(mat))
        saved.set(mat, { color: mat.color?.clone(), env: mat.envMapIntensity ?? 1 });
    }
  }
  const edgeOpacity = edges.length ? edges[0].material.opacity : 0;

  const labelEl = document.createElement('div');
  labelEl.className = 'stage3d-focus';
  const label = new CSS2DObject(labelEl);
  label.center.set(0, 1);
  let current = null;
  let hulls = [];

  function fly(preset) {
    tweens.removeAll();
    const to = { p: new THREE.Vector3(...preset.position), t: new THREE.Vector3(...preset.target) };
    if (reducedMotion || duration <= 0) {
      camera.position.copy(to.p);
      controls.target.copy(to.t);
      controls.update();
      return;
    }
    const from = { p: camera.position.clone(), t: controls.target.clone() };
    const k = { v: 0 };
    tweens.add(
      new Tween(k)
        .to({ v: 1 }, duration)
        .easing(Easing.Cubic.InOut)
        .onUpdate(() => {
          camera.position.lerpVectors(from.p, to.p, k.v);
          controls.target.lerpVectors(from.t, to.t, k.v);
        })
        .start()
    );
  }

  /** Fade every node part not in `keep` toward paper; an empty keep restores all. */
  function dim(keep) {
    const selected = new Set(keep);
    for (const m of meshes) {
      const fade = keep.length > 0 && !selected.has(m);
      for (const mat of materialsOf(m)) {
        const s = saved.get(mat);
        if (s.color) mat.color.copy(s.color).lerp(paper, fade ? FADE : 0);
        if ('envMapIntensity' in mat) mat.envMapIntensity = fade ? s.env * 0.3 : s.env;
      }
    }
    for (const e of edges) {
      e.material.opacity = keep.length > 0 && !selected.has(e.parent) ? EDGE_DIM : edgeOpacity;
    }
  }

  /** Back-face hull a fixed thickness larger than each mesh, in the accent color. */
  function outline(list) {
    for (const h of hulls) h.removeFromParent();
    hulls = list.map((m) => {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const size = m.geometry.boundingBox.getSize(new THREE.Vector3());
      const centre = m.geometry.boundingBox.getCenter(new THREE.Vector3());
      const world = m.getWorldScale(new THREE.Vector3());
      const hull = new THREE.Mesh(m.geometry, hullMat);
      hull.name = 'deco_hull';
      hull.raycast = () => {};
      // Scale about the geometry centre so the rim is about HULL_M wide on every side.
      const s = ['x', 'y', 'z'].map((a) => 1 + (2 * HULL_M) / Math.max(1e-4, size[a] * world[a]));
      hull.scale.set(...s);
      hull.position.copy(centre).multiply(new THREE.Vector3(1 - s[0], 1 - s[1], 1 - s[2]));
      m.add(hull);
      return hull;
    });
  }

  return {
    /** Whether the current focus needs the enclosure open to be seen. */
    needsOpenEnclosure: () => INSIDE_ENCLOSURE.has(current),
    focus(meshId, text) {
      current = meshId;
      label.removeFromParent();
      const root = meshId ? roots.get(meshId) : null;
      if (!root) {
        outline([]);
        dim([]);
        fly(OVERVIEW);
        return;
      }
      const own = [];
      root.traverse((o) => o.isMesh && o.name !== 'deco_hull' && own.push(o));
      dim(own);
      outline(own);
      labelEl.textContent = text;
      // World matrices may be stale if focus happens before the first render.
      root.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(root);
      const anchor = root.worldToLocal(
        new THREE.Vector3(box.max.x, box.max.y, (box.min.z + box.max.z) / 2)
      );
      label.position.copy(anchor);
      root.add(label);
      labelEl.classList.remove('is-shown');
      requestAnimationFrame(() => labelEl.classList.add('is-shown'));
      fly(PRESETS[meshId] ?? OVERVIEW);
    },
    tick(now) {
      tweens.update(now);
    },
  };
}
