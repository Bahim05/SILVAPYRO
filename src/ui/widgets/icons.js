// Line icons (16 px grid, 1.5 stroke, currentColor), authored for this project.
// Status icons match the 3D status tags so the meaning reads the same everywhere.
const svg = (body) =>
  `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const icons = {
  aman: svg('<circle cx="8" cy="8" r="6.25"/><path d="M5.2 8.2l1.9 1.9 3.7-4"/>'),
  siaga: svg(
    '<path d="M8 2.2l6.2 11H1.8z"/><path d="M8 6.5v3.2"/><circle cx="8" cy="11.4" r=".5" fill="currentColor"/>'
  ),
  darurat: svg(
    '<path d="M5.3 1.8h5.4l3.5 3.5v5.4l-3.5 3.5H5.3l-3.5-3.5V5.3z"/><path d="M8 4.8v3.8"/><circle cx="8" cy="11" r=".5" fill="currentColor"/>'
  ),
  frozen: svg('<circle cx="8" cy="8" r="6.25"/><path d="M6.25 5.5v5M9.75 5.5v5"/>'),
  buzzer: svg(
    '<path d="M2.5 6h2.5l3.5-3v10l-3.5-3h-2.5z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.75 3.75a6 6 0 0 1 0 8.5"/>'
  ),
  play: svg('<path d="M5 3.2l7.5 4.8L5 12.8z" fill="currentColor"/>'),
  pause: svg('<path d="M5.5 3.5v9M10.5 3.5v9" stroke-width="2.2"/>'),
  reset: svg('<path d="M3 8a5 5 0 1 0 1.6-3.7"/><path d="M3 2.8v2.6h2.6"/>'),
  overview: svg(
    '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/><circle cx="8" cy="8" r="1.6"/>'
  ),
  formula: svg(
    '<path d="M10.5 2.5H8.2L6.6 13.5H4.5M4.6 7h5"/><path d="M9.5 9.5l3 3M12.5 9.5l-3 3"/>'
  ),
  chevronDown: svg('<path d="M4 6l4 4 4-4"/>'),
  chevronUp: svg('<path d="M4 10l4-4 4 4"/>'),
  close: svg('<path d="M4 4l8 8M12 4l-8 8"/>'),
  check: svg('<path d="M3.5 8.5l3 3 6-7"/>'),
  cross: svg('<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>'),
  dot: svg('<circle cx="8" cy="8" r="2.5" fill="currentColor" stroke="none"/>'),
};
