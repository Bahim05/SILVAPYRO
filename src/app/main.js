// The only glue: wires core + store + scene + ui and starts the loop.
import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource-variable/atkinson-hyperlegible-mono';
import { createStore } from '../store/store.js';
import { reducer, createInitialState, tick } from '../store/actions.js';
import * as actions from '../store/actions.js';
import { mountUI } from '../ui/bindings.js';
import { strings } from '../ui/strings.js';
import { createScene } from '../scene/scene.js';
import { startLoop } from './loop.js';
import { NODE } from '../core/config.js';
import { num } from '../ui/widgets/format.js';

const store = createStore(reducer, createInitialState());
const { stageEl } = mountUI(document.getElementById('app'), { store, dispatch: store.dispatch });
// Without WebGL the 3D stage shows a short note instead, and the simulation and panels run on.
let scene = { frame() {} };
try {
  scene = createScene(stageEl, {
    store,
    labels: {
      ...strings.scene,
      nodeTag: strings.scene.nodeTag(NODE.id),
      temp: (v) => `${num(v, 1)} °C`,
    },
  });
} catch (err) {
  console.error(err);
  const note = document.createElement('p');
  note.className = 'stage-fallback';
  note.textContent = strings.noWebgl;
  stageEl.append(note);
}

startLoop((dt, now) => {
  store.dispatch(tick(dt));
  scene.frame(dt, now);
});

// Development only: expose the store to the console and open a fixed moment for screenshots,
// e.g. ?scenario=bara&t=72000&pause&select=esp32&tab=flow&present
if (import.meta.env.DEV) {
  window.silvapyro = { store, actions, scene };
  const q = new URLSearchParams(location.search);
  if (q.has('scenario')) store.dispatch(actions.setScenario(q.get('scenario')));
  if (q.has('t')) store.dispatch(actions.jumpToTime(Number(q.get('t'))));
  if (q.has('pause')) store.dispatch(actions.pause());
  if (q.has('open')) store.dispatch(actions.setEnclosureOpen(Number(q.get('open'))));
  if (q.has('select')) store.dispatch(actions.selectComponent(q.get('select')));
  if (q.has('tab')) store.dispatch(actions.setActiveTab(q.get('tab')));
  if (q.has('present')) store.dispatch(actions.togglePresenting());
}
