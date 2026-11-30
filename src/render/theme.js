// Colours and sizes that settings can change (colour-blind palette, bigger words).
// Renderers read THEME at draw time, so a change applies on the next frame.
export const THEME = { typed: '#39ff88', bad: '#ff3b5c', badFill: '70,12,24', wordS: 3 };

const NORMAL = { typed: '#39ff88', bad: '#ff3b5c', badFill: '70,12,24' };
// Blue for good and orange for bad are easy to tell apart for the common kinds of colour blindness.
const COLORBLIND = { typed: '#4da3ff', bad: '#ff9f1a', badFill: '74,40,6' };

export function applyTheme(settings) {
  Object.assign(THEME, settings.colorblind ? COLORBLIND : NORMAL, { wordS: settings.bigText ? 3.8 : 3 });
}
