// Scene entry: builds the node, the peat cutaway and the effects, binds them to the store
// and renders one frame per call to frame(). Called only from app/main.js.
import * as THREE from 'three';
import './labels.css';
import { createPalette, inkEdges } from './palette.js';
import { createSetup } from './setup.js';
import { NODE_Z } from './soil/geometry.js';
import * as pole from './parts/pole.js';
import * as enclosure from './parts/enclosure.js';
import * as solarPanel from './parts/solarPanel.js';
import * as antenna from './parts/antenna.js';
import * as radiationShield from './parts/radiationShield.js';
import * as coInlet from './parts/coInlet.js';
import * as stake from './parts/stake.js';
import * as soilMoisture from './parts/soilMoisture.js';
import { createGrass, createCables } from './parts/deco.js';
import * as cutaway from './soil/cutaway.js';
import * as depthRuler from './soil/depthRuler.js';
import * as waterTable from './soil/waterTable.js';
import * as ember from './soil/ember.js';
import * as led from './effects/led.js';
import * as loraWave from './effects/loraWave.js';
import * as smoke from './effects/smoke.js';
import * as statusMarkers from './effects/statusMarkers.js';
import { createCameraFocus } from './focus/cameraFocus.js';
import { createPicking } from './focus/picking.js';
import { bindScene } from './bindings.js';

const OPEN_RATE = 3; // enclosure open/close speed, fraction per second

/**
 * @param {HTMLElement} container the stage element
 * @param {{ store: object, labels: object }} ctx labels: short UI texts from ui/strings.js
 */
export function createScene(container, { store, labels }) {
  container.classList.add('stage3d');
  const palette = createPalette();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setup = createSetup(container, palette);
  const ctx = { palette, labels, reducedMotion };

  // Node: every component is a named object (name = meshId from data/components.json).
  const node = new THREE.Group();
  node.name = 'deco_node';
  node.position.z = NODE_Z;
  const enc = enclosure.create(ctx);
  const nodeParts = [pole, solarPanel, antenna, radiationShield, coInlet, stake, soilMoisture].map(
    (m) => m.create(ctx)
  );
  for (const p of [...nodeParts, enc]) node.add(p.object3D);
  node.add(pole.createStraps(ctx, [0.81, 0.89]), createCables(ctx));
  inkEdges(node, palette.color.ink);
  setup.scene.add(node);

  const soil = cutaway.create(ctx);
  const ruler = depthRuler.create(ctx);
  const water = waterTable.create(ctx);
  const emberPart = ember.create(ctx);
  setup.scene.add(
    soil.object3D,
    ruler.object3D,
    water.object3D,
    emberPart.object3D,
    createGrass(ctx)
  );

  const ledFx = led.create(ctx, enc);
  const wave = loraWave.create(ctx);
  const smokeFx = smoke.create(ctx);
  const markers = statusMarkers.create(ctx);
  setup.scene.add(wave.object3D, smokeFx.object3D, ...markers.objects);

  // Map meshId -> object for picking and focus.
  const roots = new Map();
  node.traverse((o) => {
    if (o.name && !o.name.startsWith('deco_')) roots.set(o.name, o);
  });

  const focus = createCameraFocus({ ...setup, palette, reducedMotion }, roots, node);
  const enclosureState = { user: 0, shown: 0 };
  const binding = bindScene(store, {
    soil,
    water,
    ember: emberPart,
    led: ledFx,
    wave,
    smoke: smokeFx,
    markers,
    ruler,
    focus,
    enclosureState,
  });
  const picking = createPicking(setup, roots, { nameOf: binding.nameOf, onPick: binding.pick });

  return {
    roots,
    /** One animation frame: effects, tweens, controls, render. */
    frame(dt, now) {
      const target = focus.needsOpenEnclosure() ? 1 : enclosureState.user;
      const step = reducedMotion ? 1 : OPEN_RATE * dt;
      enclosureState.shown = THREE.MathUtils.clamp(
        enclosureState.shown + THREE.MathUtils.clamp(target - enclosureState.shown, -step, step),
        0,
        1
      );
      enc.setOpen(enclosureState.shown);
      soil.tick();
      ruler.tick(setup.camera);
      water.tick(setup.camera);
      emberPart.tick(now);
      ledFx.tick(now);
      wave.tick(now);
      smokeFx.tick(now);
      focus.tick(now);
      picking.tick();
      setup.controls.update();
      setup.render();
    },
  };
}
