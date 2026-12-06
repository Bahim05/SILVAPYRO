// Peat block with an open soil pit in front of the node: cut faces painted by heatmap.js,
// lit litter surfaces on top, wet peat on the pit floor and canal bed, and a soft contact
// shadow under the block. update(view) repaints the faces at most a few times per second.
import * as THREE from 'three';
import { matte } from '../palette.js';
import { createHeatmap } from './heatmap.js';
import { BLOCK, FACES, TOPS } from './geometry.js';

const REPAINT_MS = 140;

/** Shade by facing direction so the block reads as a solid even with unlit faces. */
function faceShade(face) {
  const nx = -face.uz;
  const nz = face.ux;
  if (nz > 0.5) return 1;
  if (Math.abs(nx) > 0.5) return 0.9;
  return 0.8;
}

/** Slightly uneven surface: interior vertices jitter, edges stay flush with the faces. */
function surface(x0, x1, z0, z1, y, material, jitter) {
  const w = x1 - x0;
  const d = z1 - z0;
  const geo = new THREE.PlaneGeometry(
    w,
    d,
    Math.max(1, Math.round(w * 30)),
    Math.max(1, Math.round(d * 30))
  );
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  let s = Math.round((x0 + 3) * 1000 + (z0 + 3) * 7);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    const edge = Math.abs(Math.abs(px) - w / 2) < 1e-6 || Math.abs(Math.abs(pz) - d / 2) < 1e-6;
    s = (s * 1664525 + 1013904223) >>> 0;
    if (!edge) pos.setY(i, (s / 4294967296 - 0.5) * jitter);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  return mesh;
}

/** Soft baked shadow right under the block, so it sits on the page instead of floating. */
function contactShadow(palette) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.filter = 'blur(18px)';
  g.fillStyle = palette.css('ink');
  g.globalAlpha = 0.28;
  g.fillRect(52, 52, 152, 152);
  const tex = new THREE.CanvasTexture(c);
  const size = BLOCK.half * 2 * (256 / 152);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = BLOCK.bottom - 0.002;
  plane.raycast = () => {};
  return plane;
}

/** Ink hairlines along every cut face edge: the block reads as a drawn section. */
function outlines(palette) {
  const pts = [];
  for (const f of FACES) {
    const x1 = f.x0 + f.ux * f.w;
    const z1 = f.z0 + f.uz * f.w;
    const c = [
      [f.x0, f.top, f.z0],
      [x1, f.top, z1],
      [x1, f.bot, z1],
      [f.x0, f.bot, f.z0],
    ].map((p) => new THREE.Vector3(...p));
    for (let i = 0; i < 4; i++) pts.push(c[i], c[(i + 1) % 4]);
  }
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: palette.color.ink, transparent: true, opacity: 0.5 })
  );
  lines.name = 'deco_soil_outline';
  return lines;
}

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'deco_soil';
  const heatmap = createHeatmap(palette);

  const faces = FACES.map((face, i) => {
    const f = heatmap.createFace(face, i);
    const mat = new THREE.MeshBasicMaterial({
      map: f.texture,
      color: new THREE.Color(faceShade(face), faceShade(face), faceShade(face)),
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(face.w, face.top - face.bot), mat);
    const nx = -face.uz;
    const nz = face.ux;
    mesh.rotation.y = Math.atan2(nx, nz);
    mesh.position.set(
      face.x0 + (face.ux * face.w) / 2,
      (face.top + face.bot) / 2,
      face.z0 + (face.uz * face.w) / 2
    );
    mesh.name = `deco_face_${face.id}`;
    group.add(mesh);
    return f;
  });

  const litter = matte(palette.color.litter, { roughness: 0.95, flatShading: true });
  const wet = matte(palette.color.peat.clone().lerp(palette.color.ink, 0.3), {
    roughness: 0.9,
    flatShading: true,
  });
  for (const [x0, x1, z0, z1, y, kind] of TOPS) {
    group.add(
      surface(
        x0,
        x1,
        z0,
        z1,
        y,
        kind === 'surface' ? litter : wet,
        kind === 'surface' ? 0.008 : 0.012
      )
    );
  }

  group.add(contactShadow(palette), outlines(palette));

  let lastPaint = -Infinity;
  let lastScenario = null;
  let pending = null;

  function paintAll(view) {
    for (const f of faces) heatmap.paint(f, view);
    lastPaint = performance.now();
    lastScenario = view.scenarioId;
    pending = null;
  }

  return {
    object3D: group,
    /** Repaint when the view changes, throttled; a new scenario repaints at once. */
    update(view) {
      if (view.scenarioId !== lastScenario || performance.now() - lastPaint >= REPAINT_MS)
        paintAll(view);
      else pending = view;
    },
    /** Called every frame so a throttled repaint is never lost when the sim pauses. */
    tick() {
      if (pending && performance.now() - lastPaint >= REPAINT_MS) paintAll(pending);
    },
  };
}
