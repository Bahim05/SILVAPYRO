// Mesh: IP65 enclosure on the front of the pole (meshId "enclosure") with a front lid that
// swings open on its left hinge, and the parts inside: esp32, lora module, mosfet, cn3791,
// battery_pack. The status LED and buzzer sit on the lid (meshId "status_led").
// setOpen(0..1) is the exploded view: the lid swings, the boards slide out to the front.
import * as THREE from 'three';
import { matte, metal } from '../palette.js';

const W = 0.22;
const H = 0.16;
const D = 0.1;
const WALL = 0.006;
export const ENCLOSURE_CENTER = new THREE.Vector3(0, 0.85, 0.025 + D / 2);
const LID_SWING = THREE.MathUtils.degToRad(105);

function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function board(palette, name, w, h, x, y, extras = []) {
  const g = new THREE.Group();
  g.name = name;
  g.add(box(w, h, 0.003, matte(palette.color.pcb, { roughness: 0.55 }), 0, 0, 0));
  for (const e of extras) g.add(e);
  g.position.set(x, y, -D / 2 + WALL + 0.012);
  return g;
}

function buildInside(palette) {
  const chip = (w, h, x, y, color = palette.color.steel) =>
    box(w, h, 0.004, metal(color), x, y, 0.0035);
  const dark = (w, h, x, y) =>
    box(w, h, 0.005, matte(palette.color.ink, { roughness: 0.5 }), x, y, 0.004);

  const esp32 = board(palette, 'esp32', 0.1, 0.05, -0.035, 0.03, [
    chip(0.018, 0.025, -0.025, 0.004),
    dark(0.085, 0.004, 0, 0.021),
    dark(0.085, 0.004, 0, -0.021),
  ]);
  const lora = board(palette, 'lora', 0.032, 0.032, 0.065, 0.04, [chip(0.022, 0.022, 0, 0)]);
  const cn3791 = board(palette, 'cn3791', 0.036, 0.03, 0.065, -0.03, [
    dark(0.01, 0.01, -0.008, 0.004),
    new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12), matte(palette.color.ink)),
  ]);
  cn3791.children[2].rotation.x = Math.PI / 2;
  cn3791.children[2].position.set(0.008, -0.004, 0.005);

  const mosfet = new THREE.Group();
  mosfet.name = 'mosfet';
  mosfet.add(box(0.011, 0.014, 0.0045, matte(palette.color.ink, { roughness: 0.5 }), 0, 0, 0));
  mosfet.add(box(0.011, 0.007, 0.0012, metal(palette.color.steel), 0, 0.0105, -0.0015));
  for (const dx of [-0.0035, 0, 0.0035]) {
    mosfet.add(box(0.0012, 0.012, 0.0008, metal(palette.color.steel), dx, -0.013, 0));
  }
  mosfet.position.set(0.02, -0.042, -D / 2 + WALL + 0.012);

  const battery = new THREE.Group();
  battery.name = 'battery_pack';
  const cellMat = matte(palette.color.water, { roughness: 0.4 });
  for (const dy of [-0.0105, 0.0105]) {
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.065, 18),
      cellMat.clone()
    );
    cell.rotation.z = Math.PI / 2;
    cell.position.y = dy;
    cell.castShadow = true;
    battery.add(cell);
  }
  battery.add(box(0.07, 0.044, 0.004, matte(palette.color.ink), 0, 0, -0.011));
  battery.position.set(-0.045, -0.045, -D / 2 + WALL + 0.02);

  return [esp32, lora, cn3791, mosfet, battery];
}

/** Paper tag on the lid; the text is drawn again once the local mono font has loaded. */
function nodeTag(palette, text, front) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = () => {
    const g = c.getContext('2d');
    g.fillStyle = palette.css('paper');
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = palette.css('ink');
    g.font = `600 44px ${palette.font.mono}`;
    g.textBaseline = 'middle';
    g.fillText(text, 24, 66);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 0.02),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  tag.position.set(0.055, -0.058, front + 0.0008);
  return tag;
}

export function create({ palette, labels }) {
  const group = new THREE.Group();
  group.name = 'enclosure';
  group.position.copy(ENCLOSURE_CENTER);
  const shell = matte(palette.color.plastic, { roughness: 0.65 });

  // Open box: back, top, bottom, sides. The front is the lid.
  group.add(box(W, H, WALL, shell.clone(), 0, 0, -D / 2 + WALL / 2));
  group.add(box(W, WALL, D, shell.clone(), 0, H / 2 - WALL / 2, 0));
  group.add(box(W, WALL, D, shell.clone(), 0, -H / 2 + WALL / 2, 0));
  group.add(box(WALL, H, D, shell.clone(), -W / 2 + WALL / 2, 0, 0));
  group.add(box(WALL, H, D, shell.clone(), W / 2 - WALL / 2, 0, 0));

  // Lid hinged on the left edge: the pivot sits on the hinge line.
  const hinge = new THREE.Group();
  hinge.position.set(-W / 2, 0, D / 2);
  const lid = box(W, H, WALL * 1.4, shell.clone(), W / 2, 0, WALL * 0.7);
  hinge.add(lid);
  const gasket = box(
    W - 0.012,
    H - 0.012,
    0.002,
    matte(palette.color.ink, { roughness: 0.9 }),
    W / 2,
    0,
    -0.001
  );
  hinge.add(gasket);

  // Status LED (large enough to read on video, in a paper bezel) and buzzer on the lid.
  const front = WALL * 1.4;
  const statusLed = new THREE.Group();
  statusLed.name = 'status_led';
  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.019, 0.003, 28),
    matte(palette.color.paper)
  );
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(W / 2 + 0.07, 0.045, front + 0.0015);
  statusLed.add(bezel);
  const ledMat = new THREE.MeshStandardMaterial({
    color: palette.color.aman.clone(),
    emissive: palette.color.aman.clone(),
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    ledMat
  );
  led.rotation.x = Math.PI / 2;
  led.position.set(W / 2 + 0.07, 0.045, front + 0.003);
  led.name = 'led_dome';
  statusLed.add(led);
  const buzzer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.007, 24),
    matte(palette.color.ink, { roughness: 0.5 })
  );
  buzzer.rotation.x = Math.PI / 2;
  buzzer.position.set(W / 2 + 0.07, 0.0, front + 0.0035);
  statusLed.add(buzzer);
  hinge.add(statusLed);

  // Latches on the free edge, and a paper specimen tag with the node id.
  for (const y of [-0.05, 0.05]) {
    hinge.add(box(0.007, 0.018, 0.006, metal(palette.color.steel), W - 0.004, y, front + 0.003));
  }
  hinge.add(nodeTag(palette, labels.nodeTag, front));
  group.add(hinge);

  // Cable glands under the box where the probe cables and the CO inlet arrive.
  for (const [x, z] of [
    [-0.03, -0.015],
    [-0.05, -0.005],
    [0.07, -0.015],
  ]) {
    const gland = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.0075, 0.012, 14),
      matte(palette.color.ink, { roughness: 0.6 })
    );
    gland.position.set(x, -H / 2 - 0.006, z);
    group.add(gland);
  }

  const inside = buildInside(palette);
  const restZ = inside.map((p) => p.position.z);
  for (const p of inside) group.add(p);

  /** Exploded view: 0 closed, 1 open. Boards slide out in a slight stagger. */
  function setOpen(v) {
    const e = THREE.MathUtils.smootherstep(v, 0, 1);
    hinge.rotation.y = -LID_SWING * e;
    inside.forEach((p, i) => {
      p.position.z = restZ[i] + e * (0.1 + i * 0.006);
    });
  }

  return { object3D: group, setOpen, led, ledMaterial: ledMat };
}

export const ENCLOSURE_SIZE = { W, H, D };
