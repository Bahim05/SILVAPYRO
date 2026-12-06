// Mesh: stainless stake (meshId "stake") from the surface to 40 cm, with the two DS18B20
// probes at 10 and 30 cm and the thermocouple tip at 40 cm. Depths come from core config.
import * as THREE from 'three';
import { DEPTH } from '../../core/config.js';
import { matte, metal } from '../palette.js';

const R = 0.008;
const TIP = 0.03;

function probe(name, y, palette) {
  const group = new THREE.Group();
  group.name = name;
  const sleeve = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0115, 0.028, 4, 16),
    metal(palette.color.steel)
  );
  group.add(sleeve);
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0122, 0.0122, 0.006, 16),
    matte(palette.color.ink)
  );
  band.position.y = 0.012;
  group.add(band);
  group.position.y = y;
  return group;
}

export function create({ palette }) {
  const group = new THREE.Group();
  group.name = 'stake';
  const len = DEPTH.TC - TIP;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(R, R, len, 12), metal(palette.color.steel));
  rod.position.y = -len / 2;
  group.add(rod);

  group.add(probe('probe_ds18b20_10', -DEPTH.T10, palette));
  group.add(probe('probe_ds18b20_30', -DEPTH.T30, palette));

  const tc = new THREE.Group();
  tc.name = 'probe_thermocouple';
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(R * 1.15, TIP, 14),
    metal(palette.color.steel)
  );
  cone.rotation.x = Math.PI;
  cone.position.y = -DEPTH.TC + TIP / 2;
  tc.add(cone);
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 1.35, R * 1.35, 0.008, 14),
    matte(palette.color.ink)
  );
  collar.position.y = -DEPTH.TC + TIP + 0.004;
  tc.add(collar);
  group.add(tc);
  return { object3D: group };
}
