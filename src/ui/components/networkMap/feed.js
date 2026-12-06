// Notification feed in a chat style of its own (no messenger branding): one message per
// status change to Siaga or Darurat, and one when a node recovers to Aman.
import { strings } from '../../strings.js';
import { clockParts } from '../../../core/clock.js';
import { num, hhmm, esc } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';

const N = strings.network;

export function mountFeed(rootEl) {
  rootEl.innerHTML = `
    <h3 class="net__h">${N.feedTitle}</h3>
    <ol class="feed" data-list aria-live="polite"></ol>`;
  const list = rootEl.querySelector('[data-list]');
  let shown = null;
  return {
    paint(items) {
      if (items === shown) return;
      shown = items;
      if (!items.length) {
        list.innerHTML = `<li class="feed__empty">${N.feedEmpty}</li>`;
        return;
      }
      list.innerHTML = items
        .map((m) => {
          const c = clockParts(m.t);
          const text = m.recover
            ? N.recover(m.id, num(m.fhi, 2))
            : N.alert(m.id, strings.status[m.status].toUpperCase(), num(m.fhi, 2));
          return `<li class="feed__msg is-${m.status}">
            <p class="feed__who"><b>${N.feedBot}</b>
              <span class="num">${strings.scenario.day(c.day)} ${hhmm(c)}</span></p>
            <p class="feed__text"><span class="status-text status-text--${m.status}">${icons[m.status]}</span>${esc(text)}</p>
          </li>`;
        })
        .join('');
      list.scrollTop = list.scrollHeight;
    },
  };
}
