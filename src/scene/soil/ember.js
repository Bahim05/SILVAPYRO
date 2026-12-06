// Smouldering ember pocket at the ember front (hidden ground truth from core), drawn as a
// flat decal on the pit's back wall at distance r from the stake along +x and depth z: an
// irregular glowing core inside a charred rim, not a glowing orb. It fades in after
// ignition, grows slowly, and burns brighter while the node is in Darurat. The heat tint
// and isotherms around it carry the warmth.
import * as THREE from 'three';

function pocketTexture(palette) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  let s = 5;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  // Irregular outline: a closed curve with a jittered radius.
  const blob = (radius, jitter) => {
    const n = 22;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const r = radius * (1 - jitter / 2 + rnd() * jitter);
      return [128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.82];
    });
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % n];
      const mx = (x + nx) / 2;
      const my = (y + ny) / 2;
      if (i === 0) g.moveTo(mx, my);
      else g.quadraticCurveTo(x, y, mx, my);
    });
    g.closePath();
  };
  g.fillStyle = palette.css('ink');
  g.globalAlpha = 0.85;
  blob(118, 0.3);
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = palette.css('darurat');
  blob(92, 0.35);
  g.fill();
  g.fillStyle = palette.css('ember-glow');
  blob(62, 0.4);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function create({ palette, reducedMotion }) {
  const group = new THREE.Group();
  group.name = 'deco_ember';
  group.visible = false;
  const decal = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    // Not tone mapped, so the hot core keeps its full orange instead of washing to peach.
    new THREE.MeshBasicMaterial({
      map: pocketTexture(palette),
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    })
  );
  decal.position.z = 0.002;
  decal.raycast = () => {};
  group.add(decal);
  const light = new THREE.PointLight(palette.color['ember-glow'], 0, 0.5, 2);
  light.position.z = 0.03;
  group.add(light);

  let target = { fade: 0, size: 0, boost: 1 };

  return {
    object3D: group,
    update(view, status) {
      const e = view.ember;
      group.visible = Boolean(e);
      if (!e) return;
      group.position.set(e.r, -e.z, 0);
      target = {
        fade: e.fadeIn,
        size: 0.05 + 0.035 * e.growth,
        boost: status === 'darurat' ? 1.5 : 1,
      };
    },
    tick(now) {
      if (!group.visible) return;
      const flicker = reducedMotion
        ? 1
        : 1 + 0.06 * Math.sin(now * 0.011) + 0.04 * Math.sin(now * 0.027);
      decal.scale.setScalar(target.size * (0.6 + 0.4 * target.fade));
      decal.material.opacity = target.fade;
      decal.material.color.setScalar(Math.min(1, (0.82 + 0.12 * target.boost) * flicker));
      light.intensity = 0.25 * target.fade * target.boost * flicker;
    },
  };
}
