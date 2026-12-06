// The signature borehole-log ruler: a paper tape pinned on the pit wall beside the stake,
// ticked every centimetre, with hairline leaders from the 10, 30 and 40 cm marks to the
// probes. Depth labels are HTML (crisp at any zoom); depths come from core config. Each
// probe mark also carries its live reading, so the picture itself shows heat rising from
// below (T30 warms before T10) without looking away to the charts.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { DEPTH } from '../../core/config.js';
import { NODE_Z } from './geometry.js';

const X = -0.115; // ruler centre, left of the stake
const W = 0.034;
const TOP = 0.012;
const BOTTOM = -0.452;
const PX_PER_M = 1400;

function tapeTexture(palette) {
  const h = Math.round((TOP - BOTTOM) * PX_PER_M);
  const w = Math.round(W * PX_PER_M);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = palette.css('paper');
  g.fillRect(0, 0, w, h);
  g.fillStyle = palette.css('ink');
  for (let cm = 0; cm <= 45; cm++) {
    const y = Math.round((TOP + cm / 100) * PX_PER_M);
    const len = cm % 10 === 0 ? w * 0.62 : cm % 5 === 0 ? w * 0.42 : w * 0.24;
    const thick = cm % 10 === 0 ? 4 : 2;
    g.fillRect(w - len, y - thick / 2, len, thick);
  }
  // Hairline edge so the tape separates from light, dry peat.
  g.fillStyle = palette.css('line');
  g.fillRect(0, 0, 2, h);
  g.fillRect(w - 2, 0, 2, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function label(text, className) {
  const el = document.createElement('div');
  el.className = className;
  el.innerHTML = '<span></span><b class="stage3d-depth__val"></b>';
  el.firstChild.textContent = text;
  return new CSS2DObject(el);
}

const KEYS = [null, 'T10', 'T30', 'Ttc']; // reading shown at the 0, 10, 30, 40 cm marks

export function create({ palette, labels }) {
  const group = new THREE.Group();
  group.name = 'deco_depth_ruler';
  const tape = new THREE.Mesh(
    new THREE.PlaneGeometry(W, TOP - BOTTOM),
    new THREE.MeshBasicMaterial({ map: tapeTexture(palette) })
  );
  tape.position.set(X, (TOP + BOTTOM) / 2, 0.002);
  group.add(tape);

  const marks = [0, DEPTH.T10, DEPTH.T30, DEPTH.TC];
  const leaderMat = new THREE.LineBasicMaterial({
    color: palette.color.ink,
    transparent: true,
    opacity: 0.55,
  });
  const points = [];
  for (const d of marks.slice(1)) {
    points.push(new THREE.Vector3(X + W / 2, -d, 0.003), new THREE.Vector3(-0.014, -d, NODE_Z));
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), leaderMat));

  // Each mark names its sensor (T10, T30, TC) so "T30 before T10" maps onto the ruler.
  const depthLabels = marks.map((d, i) => {
    const l = label(labels.depth(Math.round(d * 100), labels.depthSensors[i]), 'stage3d-depth');
    l.position.set(X - W / 2, -d, 0.003);
    l.center.set(1, 0.5);
    group.add(l);
    return l;
  });

  return {
    object3D: group,
    /** Live readings next to the sensor names (formatter from ui strings, via main.js). */
    update(readings) {
      depthLabels.forEach((l, i) => {
        const k = KEYS[i];
        const v = k ? readings[k] : null;
        l.element.lastChild.textContent = v === null ? '' : labels.temp(v);
      });
    },
    /** Hide the HTML labels when the camera is behind the wall (CSS labels ignore depth). */
    tick(camera) {
      const show = camera.position.z > 0.02;
      for (const l of depthLabels) l.visible = show;
    },
  };
}
