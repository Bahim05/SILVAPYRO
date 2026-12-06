// Camera position/target per meshId (world metres, y up, ground at y = 0). Plain data:
// tune a view here without touching any logic. Underground parts are seen from inside
// the soil pit, in front of the cut face. Inner enclosure parts assume the enclosure is
// open (cameraFocus opens it while one of them is selected).

/** Share of the stage width the picture is shifted right, clear of the left overlays. */
export const FRAME_SHIFT = 0.1;

export const OVERVIEW = { position: [-1.58, 1.11, 4.5], target: [0.08, 0.11, 0] };

export const PRESETS = {
  probe_ds18b20_10: { position: [-0.14, 0.0, 0.98], target: [0.03, -0.12, 0.014] },
  probe_ds18b20_30: { position: [-0.12, -0.17, 1.05], target: [0.04, -0.26, 0.014] },
  probe_thermocouple: { position: [-0.1, -0.28, 0.96], target: [0.04, -0.38, 0.014] },
  soil_moisture: { position: [-0.06, -0.02, 0.88], target: [0.1, -0.1, 0.014] },
  stake: { position: [-0.3, 0.02, 1.25], target: [0.04, -0.2, 0.014] },
  co_inlet: { position: [-0.32, 0.45, 1.0], target: [0.07, 0.34, 0.07] },
  radiation_shield: { position: [-0.62, 1.15, 0.72], target: [-0.17, 1.0, 0.014] },
  enclosure: { position: [-0.3, 1.0, 0.95], target: [0.01, 0.85, 0.09] },
  esp32: { position: [-0.14, 0.98, 0.78], target: [0.0, 0.86, 0.14] },
  lora: { position: [-0.08, 0.98, 0.74], target: [0.04, 0.87, 0.15] },
  mosfet: { position: [-0.1, 0.92, 0.66], target: [0.02, 0.82, 0.16] },
  cn3791: { position: [-0.06, 0.94, 0.7], target: [0.05, 0.83, 0.15] },
  battery_pack: { position: [-0.18, 0.92, 0.68], target: [-0.04, 0.81, 0.16] },
  status_led: { position: [0.02, 0.95, 0.78], target: [0.06, 0.87, 0.13] },
  lora_antenna: { position: [-0.45, 1.45, 1.15], target: [0, 1.3, 0.014] },
  solar_panel: { position: [-0.5, 1.45, 1.0], target: [0, 1.12, 0.1] },
  pole: { position: [-0.95, 0.85, 2.2], target: [0, 0.55, 0.014] },
};

/** Meshes that live inside the enclosure: selecting one opens it. */
export const INSIDE_ENCLOSURE = new Set(['esp32', 'lora', 'mosfet', 'cn3791', 'battery_pack']);
