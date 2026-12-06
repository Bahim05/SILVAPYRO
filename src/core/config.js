// All numeric constants and simulation assumptions. The ONLY place for numbers.
// Mirrored exactly in tools/config.py; change both together (then retrain the RF).
//
// Marked ASUMSI: simulation defaults not written in the team report. They are shown
// in the Rumus panel as "nilai awal (asumsi simulasi)". Scenario-specific numbers
// (amplitudes, ember start, CO events) live in data/scenarios.json, not here.

// Simulated time. t = 0 is day 1, 06:00. Speeds are simulated seconds per real second.
export const TIME = {
  startHour: 6,
  speeds: [1, 60, 180, 600, 1800],
  defaultSpeed: 600,
};

export const DAY_S = 86400;

// Sensor depths below the surface, metres (positive downwards).
export const DEPTH = {
  T10: 0.1,
  T30: 0.3,
  TC: 0.4, // thermocouple tip at the bottom of the stake
};

// Daily soil heat wave (docs/04 3a).
export const SOIL = {
  surfacePeakHour: 13, // phase phi is chosen so the surface peaks at 13:00
};

// Ember source (docs/04 3b). Per-scenario values (z0, r0, v, TEmberCore, L) are in scenarios.json.
export const EMBER = {
  coDepthScale: 0.25, // m, CO_ember falls with exp(-zEmber / 0.25)
  coRadiusScale: 0.6, // m, and with exp(-rEmber / 0.6)
};

// Peat moisture (docs/04 4).
export const MOISTURE = {
  thetaSat: 0.85, // ASUMSI
  emberDryRatePerDegH: 0.0005, // theta lost per hour per degC of T_ember(0.10) above the offset
  emberDryOffset: 5, // degC
  thetaMin: 0.05,
  integrationStep_s: 600, // numeric step for the ember drying integral
  // Visual water table depth follows theta linearly between these anchors (ASUMSI).
  waterTable: { thetaWet: 0.75, depthWet: 0.05, thetaDry: 0.25, depthDry: 0.8 },
};

// Sensor noise (sigma) and resolution (docs/04 6). Ranges from the datasheets.
export const SENSORS = {
  ds18b20: { sigma: 0.1, resolution: 0.0625, min: -55, max: 125 },
  thermocouple: { sigma: 0.25, resolution: 0.25, min: -200, max: 1350 },
  sht40Temp: { sigma: 0.05, resolution: 0.01, min: -40, max: 125 },
  sht40RH: { sigma: 0.5, resolution: 0.01, min: 0, max: 100 },
  ze07co: { sigma: 0.3, resolution: 0.1, min: 0, max: 500, tau_s: 30 },
  soilMoisture: { sigma: 0.01, resolution: 0.001, min: 0, max: 1 },
};

export const EMA_ALPHA = 0.3; // ASUMSI

// SILVAPYRO formulas (1)-(6), docs/04 7.
export const FORMULA = {
  tetens: { a: 0.6108, b: 17.27, c: 237.3 }, // FAO-56, Allen et al. 1998
  pdiAlpha: 0.6, // nilai awal dari laporan
  vpdCrit: 2.0, // kPa, ASUMSI
  weights: { pBara: 0.5, pdi: 0.25, dT: 0.25 }, // nilai awal dari laporan
  dTCrit: 8, // degC, ASUMSI
};

// FHI status bands and duty cycle (docs/04 8). Hysteresis values are ASUMSI.
export const STATUS = {
  siagaMin: 0.3,
  daruratMin: 0.6,
  sleep_s: { aman: 900, siaga: 180, darurat: 30 },
  hysteresis: { daruratToSiagaBelow: 0.55, siagaToAmanBelow: 0.25, consecutive: 2 },
};

// 24 h baseline for deltaT and its freeze rule (docs/04 7, rumus 3).
export const BASELINE = {
  window_s: 86400,
  freezeDeltaT: 1.5, // degC, ASUMSI: freeze when dTmax reaches this, even while Aman
  releaseHold_s: 3600, // must be clear of both freeze conditions this long before thawing
};

// Node timing (docs/04 8).
export const NODE = {
  id: 'N-01',
  stabilize_s: 20, // ASUMSI
  // Rates (rateT10, rateT30, rateCO) are measured over a fixed look-back window, so they mean
  // the same thing whether the node wakes every 15 min, 3 min or 30 s (ASUMSI).
  rateWindow_s: 900,
  warmup_s: 86400, // fast pre-run that fills the 24 h baseline before t = 0
  warmupStep_s: 900,
};

// Power budget (docs/04 7, rumus 6).
export const POWER = {
  tActive_s: 30,
  iActive_mA: 120,
  iSleep_mA: 1,
  cellCapacity_mAh: 3000,
  cells: 2,
  depthOfDischarge: 0.8,
  solarStartHour: 7,
  solarEndHour: 17,
  solarCharge_mA: 300, // ASUMSI, scaled by a sine over daylight hours
  initialSoc: 0.8, // ASUMSI: battery starts 80 % full (share of the usable capacity)
  vEmpty: 3.3, // ASUMSI: Li-ion cell voltage at the usable floor, V (linear in between)
  vFull: 4.2, // V
  integrateStep_s: 600, // battery is integrated in chunks of at most 10 simulated minutes
};

// LoRa network for the mini map (docs/04 9). Positions are illustrative km on a flat
// sketch, gateway "Kantor Desa" at the origin; every node reaches it within maxHops.
export const NETWORK = {
  range_km: 1.5, // ASUMSI illustrative range
  maxHops: 2,
  nodes: [
    { id: 'N-01', pos: [-0.9, 0.2] }, // the node shown in 3D
    { id: 'N-02', pos: [-2.0, 0.55] },
    { id: 'N-03', pos: [1.0, -0.1] },
    { id: 'N-04', pos: [2.1, 0.35] },
    { id: 'N-05', pos: [2.3, -0.6] },
  ],
  packetBytes: { full: 24, heartbeat: 12 }, // ASUMSI: Aman sends a short heartbeat
  n02EmberDelay_s: 10800, // "N-02 ikut membara": bara scenario, ember 3 h later than usual
  seedStep: 101, // other nodes use seed + k * seedStep so their noise differs
  keepPackets: 40, // recent packets kept for the map
  keepFeed: 30, // notifications kept for the feed
};

// Simple comparison rule for F-08 (docs/04 10).
export const THRESHOLD_RULE = {
  dTmax: 2.0, // degC
  co: 15, // ppm
};

// Display-only mappings from simulated values to the picture (no effect on the node).
export const VIEW = {
  coSmokeFull_ppm: 40, // CO above the base level at which the inlet smoke is at full strength
  emberFadeIn_h: 1, // the ember pocket fades in over its first simulated hour
  emberGrowth_h: 12, // and grows to full size over 12 h (illustrative)
  flowStep_ms: 160, // each awake phase of the node flow diagram is lit this long (real time)
  uiRefresh_ms: 100, // live numbers redraw at most 10 times per second (docs/06)
  tourStep_ms: 4000, // auto tour: each component is shown this long (F-11)
  packetHop_ms: 650, // a packet dot takes this long per radio hop on the mini map (real time)
  chartMinWindow_h: 6, // charts show at least 6 h, then grow with elapsed time to the full scenario
};

// Seed used for recording so every take is identical.
export const DEFAULT_SEED = 20261205;
