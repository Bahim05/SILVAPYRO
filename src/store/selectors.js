// Display-ready derived values. scene/ and ui/ read these instead of computing anything.
import components from '../../data/components.json';
import { MOISTURE, VIEW } from '../core/config.js';
import { soilTempAtPoint } from '../core/physics/soilTemp.js';

const byId = new Map(components.components.map((c) => [c.id, c]));
const byMesh = new Map(components.components.map((c) => [c.meshId, c]));

export const selectComponents = () => components;
export const componentById = (id) => byId.get(id) ?? null;
export const componentByMesh = (meshId) => byMesh.get(meshId) ?? null;

export const selectSelectedId = (s) => s.ui.selectedComponentId;
export const selectSelectedMeshId = (s) => byId.get(s.ui.selectedComponentId)?.meshId ?? null;
export const selectEnclosureOpen = (s) => s.ui.enclosureOpen;

/** Node status for the LED, alarms and the frozen-baseline marker. */
export function selectNodeStatus(s) {
  const c = s.sim.lastCycle;
  return {
    ready: c != null,
    status: c?.status ?? 'aman',
    alarm: c?.alarm ?? false,
    baselineFrozen: c?.baselineFrozen ?? false,
    sleep_s: c?.sleep_s ?? null,
  };
}

/** Filtered readings at the three probe depths (10, 30, 40 cm), for the depth ruler. */
export function selectDepthReadings(s) {
  const f = s.sim.lastCycle?.f;
  return f ? { T10: f.T10, T30: f.T30, Ttc: f.Ttc } : { T10: null, T30: null, Ttc: null };
}

/** Grows by one each time the node sends a LoRa packet (one per cycle). */
export const selectPacketCount = (s) => s.sim.log.length;

/** Smoke strength 0..1 at the CO inlet, from the physical CO above its base level. */
export function selectSmokeLevel(s) {
  const w = s.sim.world;
  const extra = w.CO - s.sim.scenario.p.CObase;
  return Math.min(1, Math.max(0, extra / VIEW.coSmokeFull_ppm));
}

let soilCache = { sim: null, view: null };

/**
 * Everything the soil cutaway needs at the current simulated time:
 * water table depth, dryness 0..1 (wet to dry anchors of the water table), the ember
 * front (hidden ground truth, shown only in the picture) and a temperature sampler.
 */
export function selectSoilView(s) {
  const sim = s.sim;
  if (soilCache.sim && soilCache.sim.t === sim.t && soilCache.sim.scenario === sim.scenario) {
    return soilCache.view;
  }
  const w = sim.world;
  const p = sim.scenario.p;
  const wt = MOISTURE.waterTable;
  const front = w.ember;
  const view = {
    t: sim.t,
    scenarioId: sim.scenario.id,
    waterTableDepth: w.waterTableDepth,
    dryness: Math.min(
      1,
      Math.max(0, (wt.thetaWet - w.thetaSeasonal) / (wt.thetaWet - wt.thetaDry))
    ),
    ember: front.active
      ? {
          r: front.r,
          z: front.z,
          fadeIn: Math.min(1, front.tau_h / VIEW.emberFadeIn_h),
          growth: Math.min(1, front.tau_h / VIEW.emberGrowth_h),
        }
      : null,
    /** Physical soil temperature (degC) at depth (m) and offset (dx, dz) from the stake. */
    tempAt: (depth, dx, dz) => soilTempAtPoint(depth, dx, dz, sim.t, p, front),
  };
  soilCache = { sim, view };
  return view;
}
