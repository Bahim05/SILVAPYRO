// Faint smoke drawn into the CO inlet when CO rises above its base level: particles rise
// from the peat surface and converge on the funnel mouth. Strength 0..1 from the selector.
import * as THREE from 'three';
import { INLET } from '../parts/coInlet.js';
import { NODE_Z } from '../soil/geometry.js';

const COUNT = 36;
const LIFE_S = 2.6;

function puffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function create({ palette, reducedMotion }) {
  const group = new THREE.Group();
  group.name = 'deco_smoke';
  const mouth = new THREE.Vector3(INLET.x, INLET.mouthY, INLET.z + NODE_Z);
  const tex = puffTexture();
  let seed = 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const puffs = Array.from({ length: COUNT }, (_, i) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        color: palette.color['ink-2'].clone(),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    s.userData = { phase: i / COUNT, from: new THREE.Vector3() };
    group.add(s);
    return s;
  });
  const respawn = (s) => {
    const a = rnd() * Math.PI * 2;
    const r = 0.06 + rnd() * 0.16;
    s.userData.from.set(mouth.x + Math.cos(a) * r, 0.01, Math.max(0.02, mouth.z + Math.sin(a) * r));
  };
  puffs.forEach(respawn);
  let level = 0;
  const p = new THREE.Vector3();

  return {
    object3D: group,
    update(smokeLevel) {
      level = reducedMotion ? 0 : smokeLevel;
      group.visible = level > 0.02;
    },
    tick(now) {
      if (!group.visible) return;
      const active = Math.round(COUNT * level);
      puffs.forEach((s, i) => {
        const k = (now / 1000 / LIFE_S + s.userData.phase) % 1;
        if (k < 0.02) respawn(s);
        if (i >= active) {
          s.material.opacity = 0;
          return;
        }
        // Rise, then curve in toward the funnel mouth.
        const pull = k * k;
        p.copy(s.userData.from).lerp(mouth, pull);
        p.y = s.userData.from.y + (mouth.y - s.userData.from.y) * Math.sqrt(k);
        s.position.copy(p);
        s.scale.setScalar(0.03 + 0.04 * (1 - k));
        s.material.opacity = 0.32 * Math.sin(Math.PI * k);
      });
    },
  };
}
