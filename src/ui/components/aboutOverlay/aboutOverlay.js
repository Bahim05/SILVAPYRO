// About overlay (F-12): the problem, the solution, what sets SILVAPYRO apart, the team
// (member names are placeholders) and the synthetic-data disclaimer. Long texts live in
// data/about.json. A native <dialog>: focus is trapped and Esc closes it.
import about from '../../../../data/about.json';
import { strings } from '../../strings.js';
import { setAboutOpen } from '../../../store/actions.js';
import { esc } from '../../widgets/format.js';
import { icons } from '../../widgets/icons.js';

const paras = (list = []) => list.map((p) => `<p>${esc(p)}</p>`).join('');
const items = (list) => (list ? `<ul>${list.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : '');

export function mount(rootEl, { store, dispatch }) {
  rootEl.innerHTML = `
    <dialog class="about" aria-labelledby="about-title">
      <header class="about__head">
        <div>
          <h2 id="about-title" class="about__title">${esc(about.title)}</h2>
          <p class="about__sub">${esc(about.subtitle)}</p>
        </div>
        <button type="button" class="insp__close" data-close aria-label="${strings.about.close}">${icons.close}</button>
      </header>
      <div class="about__body">
        <div class="about__main">
          ${about.sections
            .map(
              (s) =>
                `<section><h3>${esc(s.heading)}</h3>${paras(s.paragraphs)}${items(s.list)}</section>`
            )
            .join('')}
        </div>
        <aside class="about__side">
          <section><h3>${esc(about.team.heading)}</h3>${paras(about.team.lines)}
            <ul class="about__members">${about.team.members.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
          </section>
          <section class="about__disclaimer"><h3>${esc(about.disclaimer.heading)}</h3>${paras(about.disclaimer.paragraphs)}</section>
        </aside>
      </div>
    </dialog>`;
  const dialog = rootEl.querySelector('dialog');
  rootEl
    .querySelector('[data-close]')
    .addEventListener('click', () => dispatch(setAboutOpen(false)));
  // Esc or a click on the backdrop closes; keep the store in step with the native state.
  dialog.addEventListener('close', () => dispatch(setAboutOpen(false)));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dispatch(setAboutOpen(false));
  });
  store.subscribe(
    (s) => s.ui.aboutOpen,
    (open) => {
      if (open && !dialog.open) dialog.showModal();
      if (!open && dialog.open) dialog.close();
    }
  );
}
