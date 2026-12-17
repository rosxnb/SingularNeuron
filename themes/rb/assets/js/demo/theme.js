/**
 * The page's theme, for a demo that works out colours in JavaScript: a <canvas>, a colour scale.
 *
 * Markup and plot.js drawings need none of this. Their colours are CSS variables
 * (style="fill: var(--accent)"), which follow the theme toggle by themselves.
 */

const html = document.documentElement;

/** 'light' or 'dark'. */
export function theme() {
  return html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

/**
 * A theme colour as the page has it now, e.g. color('accent') → '#1f4fa3'. Names are those of
 * themes/rb/assets/scss/_variables.scss without the leading --.
 */
export function color(name) {
  return getComputedStyle(html).getPropertyValue('--' + name).trim();
}

/** Calls fn(theme) each time the reader switches theme. Returns a function that stops it. */
export function onTheme(fn) {
  const handler = (e) => fn((e.detail && e.detail.theme) || theme());
  document.addEventListener('themechange', handler);
  return () => document.removeEventListener('themechange', handler);
}

/** True if the reader's system asks for less motion: start animations paused, or skip them. */
export function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
