// Horizontal value bar 0..1: a recessed track with a fill whose width is the value.
// Width animates with a short transition from tokens, so live updates glide instead of jump.

/** Markup for a bar; set its value later with setBar. */
export const barHtml = (cls = '') =>
  `<span class="bar ${cls}" aria-hidden="true"><span class="bar__fill"></span></span>`;

/** Set the fill (0..1) of a bar element created by barHtml. */
export function setBar(el, value) {
  el.firstElementChild.style.transform = `scaleX(${Math.min(1, Math.max(0, value))})`;
}
