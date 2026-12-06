// Mesh: tilted 0.30 x 0.20 m solar panel near the top of the pole (meshId "solar_panel"),
// facing the default camera side and tilted 30 degrees up.
import * as THREE from 'three';
import { metal } from '../palette.js';

const W = 0.3;
const D = 0.2;
const TILT = THREE.MathUtils.degToRad(30);

/** Cell grid drawn as solid hairlines on the dark cell color. */
function cellTexture(palette) {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = palette.css('solar-cell');
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = palette.css('paper-2');
  g.globalAlpha = 0.35;
  g.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    g.beginPath();
    g.moveTo((i * c.width) / 6, 0);
    g.lineTo((i * c.width) / 6, c.height);
    g.stroke();
  }
  for (let j = 1; j < 4; j++) {
    g.beginPath();
    g.moveTo(0, (j * c.height) / 4);
    g.lineTo(c.width, (j * c.height) / 4);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'solar_panel';
  const frame = metal(palette.color.metal);
  const cells = new THREE.MeshStandardMaterial({
    map: cellTexture(palette),
    roughness: 0.35,
    metalness: 0.2,
  });
  // Box faces: +x, -x, +y (cells), -y, +z, -z.
  const panel = new THREE.Mesh(new THREE.BoxGeometry(W, 0.014, D), [
    frame,
    frame,
    cells,
    frame,
    frame,
    frame,
  ]);
  panel.position.set(0, 1.115, 0.105);
  panel.rotation.x = TILT;
  panel.castShadow = true;
  group.add(panel);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.09), frame.clone());
  arm.position.set(0, 1.1, 0.045);
  group.add(arm);
  return { object3D: group };
}
