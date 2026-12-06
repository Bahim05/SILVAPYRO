// All actions and the reducer. The reducer is the only place that advances the simulation
// (through core's step), so scene/ and ui/ only ever send intents.
import { createSimState, step, jumpTo } from '../core/simulation.js';
import { createNetwork, stepNetwork } from '../core/network/gateway.js';
import { TIME, DEFAULT_SEED } from '../core/config.js';

export const initialUi = {
  selectedComponentId: null,
  enclosureOpen: 0, // 0 closed .. 1 fully exploded
  playing: true,
  speed: TIME.defaultSpeed,
  activeTab: 'charts',
  presenting: false,
  leftShown: false, // in presentation mode the component list is hidden until C
  // First open is the simple view: 3D, scenario and status only; the rest is one click away.
  simple: true,
  drawerCollapsed: true,
  selectedNodeId: 'N-01', // node whose last packet the network tab shows
  chartData: '', // '' after EMA, 'raw' before the EMA, 'phys' physical value before noise
  aboutOpen: false,
  touring: false,
};

export function createInitialState(scenarioId = 'normal', seed = DEFAULT_SEED) {
  const sim = createSimState(scenarioId, seed);
  return { sim, net: createNetwork(sim), ui: { ...initialUi } };
}

/** New N-01 run plus a fresh network around it (keeps the N-02 toggle). */
function withSim(state, sim) {
  return { ...state, sim, net: createNetwork(sim, { n02Ember: state.net.n02Ember }) };
}

// Action creators.
export const tick = (dtReal) => ({ type: 'tick', dtReal });
export const setScenario = (id) => ({ type: 'setScenario', id });
export const resetScenario = () => ({ type: 'resetScenario' });
export const jumpToTime = (t) => ({ type: 'jumpTo', t });
export const play = () => ({ type: 'setPlaying', playing: true });
export const pause = () => ({ type: 'setPlaying', playing: false });
export const togglePlay = () => ({ type: 'togglePlay' });
export const setSpeed = (speed) => ({ type: 'setSpeed', speed });
export const selectComponent = (id) => ({ type: 'selectComponent', id });
export const setEnclosureOpen = (value) => ({ type: 'setEnclosureOpen', value });
export const setActiveTab = (id) => ({ type: 'setActiveTab', id });
export const togglePresenting = () => ({ type: 'togglePresenting' });
export const toggleLeft = () => ({ type: 'toggleLeft' });
export const toggleDrawer = () => ({ type: 'toggleDrawer' });
export const toggleSimple = () => ({ type: 'toggleSimple' });
export const toggleN02Ember = () => ({ type: 'toggleN02Ember' });
export const selectNode = (id) => ({ type: 'selectNode', id });
export const setChartData = (mode) => ({ type: 'setChartData', mode });
export const setAboutOpen = (open) => ({ type: 'setAboutOpen', open });
export const setTouring = (on) => ({ type: 'setTouring', on });

const withUi = (state, patch) => ({ ...state, ui: { ...state.ui, ...patch } });

export function reducer(state, action) {
  switch (action.type) {
    case 'tick': {
      if (!state.ui.playing || state.sim.ended) return state;
      const sim = step(state.sim, action.dtReal * state.ui.speed);
      return { ...state, sim, net: stepNetwork(state.net, sim) };
    }
    case 'setScenario':
      return withSim(state, createSimState(action.id, state.sim.seed));
    case 'resetScenario':
      return withSim(state, createSimState(state.sim.scenario.id, state.sim.seed));
    case 'jumpTo': {
      // The simulation only runs forward; jumping back replays from the start.
      if (action.t < state.sim.t) {
        return withSim(
          state,
          jumpTo(createSimState(state.sim.scenario.id, state.sim.seed), action.t)
        );
      }
      const sim = jumpTo(state.sim, action.t);
      return { ...state, sim, net: stepNetwork(state.net, sim) };
    }
    case 'toggleN02Ember':
      return { ...state, net: createNetwork(state.sim, { n02Ember: !state.net.n02Ember }) };
    case 'selectNode':
      return withUi(state, { selectedNodeId: action.id });
    case 'setChartData':
      return withUi(state, { chartData: action.mode });
    case 'setAboutOpen':
      return withUi(state, { aboutOpen: action.open });
    case 'setTouring':
      return withUi(state, { touring: action.on });
    case 'setPlaying':
      return withUi(state, { playing: action.playing });
    case 'togglePlay':
      return withUi(state, { playing: !state.ui.playing });
    case 'setSpeed':
      return withUi(state, { speed: action.speed });
    case 'selectComponent':
      return action.id === state.ui.selectedComponentId
        ? state
        : withUi(state, { selectedComponentId: action.id });
    case 'setEnclosureOpen':
      return withUi(state, { enclosureOpen: Math.min(1, Math.max(0, action.value)) });
    case 'setActiveTab':
      // Opening a tab also opens the drawer, so "Lihat rumus" always shows the formulas.
      return withUi(state, { activeTab: action.id, drawerCollapsed: false });
    case 'togglePresenting':
      return withUi(state, { presenting: !state.ui.presenting, leftShown: false });
    case 'toggleLeft':
      return withUi(state, { leftShown: !state.ui.leftShown });
    case 'toggleSimple':
      // Leaving the simple view opens the charts drawer too; returning closes it again.
      return withUi(state, { simple: !state.ui.simple, drawerCollapsed: !state.ui.simple });
    case 'toggleDrawer':
      return withUi(state, { drawerCollapsed: !state.ui.drawerCollapsed });
    default:
      return state;
  }
}
