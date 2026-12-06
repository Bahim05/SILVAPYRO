// Renderer, camera, lights, OrbitControls with limits and the HTML label layer.
// The cut soil faces are painted unlit, so the lights only shape the node and surfaces.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OVERVIEW, FRAME_SHIFT } from './focus/cameraPresets.js';

// Soil block footprint and pit, used to keep the camera out of solid ground.
const BLOCK_HALF = 0.8;
const PIT = { x0: -0.5, x1: 0.6, z0: 0, floor: -0.78 };

function skyTexture(palette) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, palette.css('sky-top'));
  grad.addColorStop(1, palette.css('sky-bottom'));
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** True when a camera position would sit inside solid soil (the pit is open air). */
function insideSoil(p) {
  if (p.y >= 0.02 || p.y < -0.9) return false;
  if (Math.abs(p.x) > BLOCK_HALF || Math.abs(p.z) > BLOCK_HALF) return false;
  const inPit =
    p.x > PIT.x0 + 0.03 && p.x < PIT.x1 - 0.03 && p.z > PIT.z0 + 0.05 && p.y > PIT.floor + 0.03;
  return !inPit;
}

export function createSetup(container, palette) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'stage3d__canvas';
  container.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = 'stage3d__labels';
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = skyTexture(palette);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.02, 40);
  camera.position.fromArray(OVERVIEW.position);

  // Warm sky over peat ground, plus a key light from front-right (opposite the default
  // camera, so the node is modelled rather than flat-lit) that casts soft shadows.
  scene.add(new THREE.HemisphereLight(palette.color['sky-top'], palette.color.peat, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2.0, 3.2, 1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -1.6;
  sun.shadow.camera.right = 1.6;
  sun.shadow.camera.top = 2;
  sun.shadow.camera.bottom = -1.6;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.fromArray(OVERVIEW.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.25;
  controls.maxDistance = 6;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.zoomToCursor = true;
  const safe = new THREE.Vector3();
  controls.addEventListener('change', () => {
    // Never let the camera enter solid soil; slide it back to the last safe position.
    if (insideSoil(camera.position)) camera.position.copy(safe);
    else safe.copy(camera.position);
  });
  safe.copy(camera.position);

  function resize() {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
    camera.aspect = w / h;
    // Shift the picture right (not the orbit pivot): the left of the stage is covered by
    // the field note and inspector, so the subject sits right of centre in every view.
    camera.setViewOffset(w, h, -w * FRAME_SHIFT, 0, w, h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  function render() {
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }

  return { renderer, scene, camera, controls, labels, render };
}
