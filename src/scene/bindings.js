// The only scene file that subscribes to the store: maps state to 3D updates, and turns
// 3D clicks into actions. Everything it reads comes from store/selectors.
import { shallowEqual } from '../store/store.js';
import { selectComponent } from '../store/actions.js';
import {
  componentById,
  componentByMesh,
  selectEnclosureOpen,
  selectNodeStatus,
  selectDepthReadings,
  selectPacketCount,
  selectSelectedId,
  selectSmokeLevel,
  selectSoilView,
} from '../store/selectors.js';

export function bindScene(store, parts) {
  const { soil, water, ember, led, wave, smoke, markers, ruler, focus, enclosureState } = parts;
  const now = () => performance.now();
  let status = selectNodeStatus(store.getState());

  store.subscribe(selectSoilView, (view) => {
    soil.update(view);
    water.update(view);
    ember.update(view, status.status);
  });

  const statusAndPackets = (s) => ({ ...selectNodeStatus(s), packets: selectPacketCount(s) });
  store.subscribe(
    statusAndPackets,
    (v) => {
      status = v;
      led.update(v, v.packets, now());
      wave.update(v, v.packets, now());
      markers.update(v);
      ember.update(selectSoilView(store.getState()), v.status);
    },
    shallowEqual
  );

  store.subscribe(selectDepthReadings, (r) => ruler.update(r), shallowEqual);
  store.subscribe(selectSmokeLevel, (level) => smoke.update(level));
  store.subscribe(selectEnclosureOpen, (v) => {
    enclosureState.user = v;
  });
  store.subscribe(selectSelectedId, (id) => {
    const c = id ? componentById(id) : null;
    focus.focus(c?.meshId ?? null, c?.label3d ?? '');
    markers.setInspecting(c != null);
  });

  return {
    nameOf: (meshId) => componentByMesh(meshId)?.name ?? meshId,
    pick: (meshId) => {
      const c = componentByMesh(meshId);
      if (c) store.dispatch(selectComponent(c.id));
    },
  };
}
