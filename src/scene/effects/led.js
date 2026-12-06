// Status LED color and blink pattern (docs/06): Aman blinks dim green once per packet,
// Siaga glows amber, Darurat blinks red twice a second. Reduced motion: steady light.
import * as THREE from 'three';

const FLASH_S = 0.35;

export function create({ palette, reducedMotion }, enclosure) {
  const mat = enclosure.ledMaterial;
  const colors = {
    aman: palette.color.aman,
    siaga: palette.color.siaga,
    darurat: palette.color.darurat,
  };
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      color: palette.color.aman.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.scale.setScalar(0.035);
  enclosure.led.add(halo);

  let status = 'aman';
  let flashUntil = 0;
  let lastPackets = null;

  return {
    update(nodeStatus, packets, now) {
      status = nodeStatus.status;
      mat.color.copy(colors[status]);
      mat.emissive.copy(colors[status]);
      halo.material.color.copy(colors[status]);
      if (lastPackets !== null && packets > lastPackets) flashUntil = now + FLASH_S * 1000;
      lastPackets = packets;
    },
    tick(now) {
      let k;
      if (status === 'darurat') k = reducedMotion || Math.floor(now / 250) % 2 === 0 ? 1 : 0.1;
      else if (status === 'siaga') k = 0.75;
      else k = now < flashUntil || reducedMotion ? 0.55 : 0.08;
      mat.emissiveIntensity = 0.15 + 2.2 * k;
      halo.material.opacity = 0.9 * k;
    },
  };
}
