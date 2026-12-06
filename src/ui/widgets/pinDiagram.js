// ESP32 DevKit pin diagram for the inspector card (F-03, docs/07): the two header rows as
// small squares; the pins of the chosen component are filled, pins used by other parts are
// outlined, free pins stay faint. On the ESP32 card every used pin is filled and a legend
// lists which part sits on which GPIO. Layout and pin numbers come from components.json.
import { esc } from './format.js';

const SHORT = { GND: 'G', VIN: 'V', '3V3': '3V' };

/**
 * @param {{ components: object[], esp32Header: { left: (number|string)[], right: (number|string)[] } }} data
 * @param {object} active the component shown in the card
 * @param {{ title: string, legend: (pins: string, name: string) => string }} S strings
 */
export function pinDiagramHtml(data, active, S) {
  const all = active.id === 'esp32';
  const users = new Map();
  for (const c of data.components) {
    for (const g of c.gpio ?? []) users.set(g, [...(users.get(g) ?? []), c.label3d]);
  }
  const mine = new Set(active.gpio ?? []);
  if (!all && !mine.size) return '';
  const pin = (p) => {
    const used = typeof p === 'number' && users.has(p);
    const cls = (all && used) || mine.has(p) ? 'is-mine' : used ? 'is-used' : '';
    const title =
      typeof p === 'number' ? `GPIO ${p}${used ? `: ${users.get(p).join(', ')}` : ''}` : p;
    return `<li class="pins__pin ${cls}" title="${esc(title)}">${SHORT[p] ?? p}</li>`;
  };
  const row = (r) => `<ol class="pins__row">${r.map(pin).join('')}</ol>`;
  const legend = all
    ? `<ul class="pins__legend">${data.components
        .filter((c) => c.gpio?.length)
        .map((c) => `<li>${S.legend(c.gpio.join(', '), esc(c.label3d))}</li>`)
        .join('')}</ul>`
    : '';
  return `<figure class="pins" aria-label="${S.title}">
      <figcaption>${S.title}</figcaption>
      <div class="pins__board">${row(data.esp32Header.left)}${row(data.esp32Header.right)}</div>
      ${legend}
    </figure>`;
}
