// Small notebook tags left of the enclosure: the node status (always shown, text plus icon,
// so the LED color is never the only channel), "Baseline beku" while the baseline is frozen
// (Siaga or ember heat) and "Buzzer aktif" while the alarm sounds (Darurat). One HTML
// column, so the tags stack cleanly at any zoom; texts come from ui strings passed in by
// app/main.js.
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { ENCLOSURE_CENTER, ENCLOSURE_SIZE } from '../parts/enclosure.js';
import { NODE_Z } from '../soil/geometry.js';

const ICONS = {
  aman: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.2 8.2l1.9 1.9 3.7-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  siaga:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2l6.2 11H1.8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.5v3.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="11.4" r="0.9" fill="currentColor"/></svg>',
  darurat:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.3 1.8h5.4l3.5 3.5v5.4l-3.5 3.5H5.3l-3.5-3.5V5.3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 4.8v3.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="11" r="0.9" fill="currentColor"/></svg>',
  // A held baseline: a pause mark (two bars in a circle).
  frozen:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6.25 5.5v5M9.75 5.5v5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  buzzer:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6h2.5l3.5-3v10l-3.5-3h-2.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.75 3.75a6 6 0 0 1 0 8.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
};

function tag(kind, text) {
  const el = document.createElement('div');
  el.className = `stage3d-tag stage3d-tag--${kind}`;
  el.innerHTML = `${ICONS[kind]}<span></span>`;
  el.querySelector('span').textContent = text;
  el.hidden = true;
  return el;
}

export function create({ labels }) {
  const column = document.createElement('div');
  column.className = 'stage3d-tags';
  const status = tag('aman', labels.status.aman);
  status.hidden = false;
  const frozen = tag('frozen', labels.baselineFrozen);
  const buzzer = tag('buzzer', labels.buzzerOn);
  column.append(status, frozen, buzzer);
  const obj = new CSS2DObject(column);
  // Right-aligned just left of the enclosure, clear of the focus label on its top right.
  obj.center.set(1, 0.5);
  obj.position.set(
    ENCLOSURE_CENTER.x - ENCLOSURE_SIZE.W / 2 - 0.02,
    ENCLOSURE_CENTER.y,
    ENCLOSURE_CENTER.z + NODE_Z
  );
  // Hidden before the first cycle (no reading yet) and while a part is inspected (the
  // inspector card shows the status itself, and the tags would crowd the close-up).
  let ready = false;
  let inspecting = false;
  const sync = () => column.classList.toggle('is-quiet', !ready || inspecting);
  sync();
  return {
    objects: [obj],
    setInspecting(on) {
      inspecting = on;
      sync();
    },
    update(nodeStatus) {
      ready = nodeStatus.ready;
      sync();
      const st = nodeStatus.status;
      status.className = `stage3d-tag stage3d-tag--${st}`;
      status.innerHTML = `${ICONS[st]}<span></span>`;
      status.querySelector('span').textContent = labels.status[st];
      frozen.hidden = !nodeStatus.baselineFrozen;
      buzzer.hidden = !nodeStatus.alarm;
    },
  };
}
