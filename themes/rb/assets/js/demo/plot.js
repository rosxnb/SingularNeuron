/**
 * Drawing: line plots in an <svg>, and bar charts and heatmap tables in HTML.
 *
 * Colours are theme names ('accent', 'term', 'paper', 'amber', 'red', 'violet', 'text-tertiary' …)
 * and are written as var(--name), so everything drawn here follows the theme toggle with no redraw.
 */

import { esc, fmt } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const v = (c) => (c.startsWith('#') || c.startsWith('rgb') || c === 'none' || c === 'currentColor' ? c : `var(--${c})`);

/** A step of 1, 2 or 5 × 10ⁿ that cuts span into about `count` pieces. */
export function niceStep(span, count = 6) {
  const raw = span / count, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  return p * (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10);
}

/**
 * A plot in data coordinates, drawn into an <svg> from the demo's markup. Give the <svg> a viewBox
 * (its size in drawing units; it scales to the column): <svg viewBox="0 0 560 300"></svg>.
 *
 *   const p = plot($(root, 'svg'), { x: [-4, 4], y: [-1.2, 2] });
 *   p.clear().grid().axes();
 *   p.fn(Math.tanh, { color: 'violet' });
 *   p.point(z, Math.tanh(z), { color: 'violet' });
 *
 * Every method but sx/sy returns the plot, so calls chain. Options common to the marks:
 * color (a theme name), width (stroke width), dash (e.g. '5 4'), opacity.
 */
export function plot(svg, { x, y, pad = [12, 16, 30, 40] }) {
  if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 560 300');
  const { width: W, height: H } = svg.viewBox.baseVal;
  // The drawing scales to the column, text with it: on a phone, enlarge text (and the margins that
  // hold the numbers) so it stays about 10px or more on screen.
  const shown = svg.getBoundingClientRect().width;
  const grow = shown ? Math.max(1, (10.5 * W) / shown / 11) : 1;
  let [pt, pr, pb, pl] = typeof pad === 'number' ? [pad, pad, pad, pad] : pad;
  pb *= grow;
  pl *= grow;
  const sx = (a) => pl + ((a - x[0]) / (x[1] - x[0])) * (W - pl - pr);
  const sy = (b) => H - pb - ((b - y[0]) / (y[1] - y[0])) * (H - pt - pb);

  const el = (tag, attrs, style = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, val] of Object.entries(attrs)) if (val !== undefined) e.setAttribute(k, val);
    e.style.cssText = Object.entries(style).filter(([, val]) => val !== undefined).map(([k, val]) => `${k}:${val}`).join(';');
    svg.append(e);
    return e;
  };
  const stroke = ({ color = 'text', width = 2, dash, opacity }) =>
    ({ stroke: v(color), 'stroke-width': width, 'stroke-dasharray': dash, opacity, fill: 'none' });
  const inside = (a, b) => a >= x[0] && a <= x[1] && b >= y[0] && b <= y[1];

  const p = {
    sx, sy, svg,

    /** Removes everything drawn so far. */
    clear() { svg.replaceChildren(); return p; },

    /** Faint lines every dx and dy (by default about 6 across each way). */
    grid({ dx = niceStep(x[1] - x[0]), dy = niceStep(y[1] - y[0]), color = 'border-light' } = {}) {
      for (let a = Math.ceil(x[0] / dx) * dx; a <= x[1] + 1e-9; a += dx) el('line', { x1: sx(a), x2: sx(a), y1: sy(y[0]), y2: sy(y[1]) }, stroke({ color, width: 1 }));
      for (let b = Math.ceil(y[0] / dy) * dy; b <= y[1] + 1e-9; b += dy) el('line', { x1: sx(x[0]), x2: sx(x[1]), y1: sy(b), y2: sy(b) }, stroke({ color, width: 1 }));
      return p;
    },

    /**
     * The axes through 0 (or along the edge when 0 is out of view), numbered every dx and dy along
     * the left and bottom edges, where curves don't run over the numbers, and optional labels at
     * the axes' ends.
     */
    axes({ dx = niceStep(x[1] - x[0]), dy = niceStep(y[1] - y[0]), xLabel, yLabel, color = 'text-tertiary' } = {}) {
      const ax = Math.min(Math.max(0, y[0]), y[1]), ay = Math.min(Math.max(0, x[0]), x[1]);
      el('line', { x1: sx(x[0]), x2: sx(x[1]), y1: sy(ax), y2: sy(ax) }, stroke({ color, width: 1.25 }));
      el('line', { x1: sx(ay), x2: sx(ay), y1: sy(y[0]), y2: sy(y[1]) }, stroke({ color, width: 1.25 }));
      const label = (str, a, b, anchor, ddx, ddy) => p.text(a, b, str, { color, anchor, dx: ddx, dy: ddy, size: 11 });
      for (let a = Math.ceil(x[0] / dx) * dx; a <= x[1] + 1e-9; a += dx) label(fmtTick(a, dx), a, y[0], 'middle', 0, 16 * grow);
      for (let b = Math.ceil(y[0] / dy) * dy; b <= y[1] + 1e-9; b += dy) label(fmtTick(b, dy), x[0], b, 'end', -7, 4 * grow);
      if (xLabel) p.text(x[1], ax, xLabel, { color, anchor: 'end', dy: -6 * grow, size: 12 });
      if (yLabel) p.text(ay, y[1], yLabel, { color, anchor: 'start', dx: 6, dy: 10 * grow, size: 12 });
      return p;
    },

    /** The graph of f over the visible x range, sampled at n points; breaks where f leaves the view. */
    fn(f, opts = {}) {
      const n = opts.n || 240, xs = [], ys = [];
      for (let i = 0; i <= n; i++) { const a = x[0] + ((x[1] - x[0]) * i) / n; xs.push(a); ys.push(f(a)); }
      return p.line(xs, ys, opts);
    },

    /** A line through the points (xs[i], ys[i]); breaks where a point is missing or out of view. */
    line(xs, ys, opts = {}) {
      const margin = (y[1] - y[0]) * 0.02;
      let d = '', pen = false;
      xs.forEach((a, i) => {
        const b = ys[i];
        if (!Number.isFinite(b) || b < y[0] - margin || b > y[1] + margin) { pen = false; return; }
        d += `${pen ? 'L' : 'M'}${sx(a).toFixed(2)},${sy(b).toFixed(2)}`;
        pen = true;
      });
      if (d) el('path', { d, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, stroke(opts));
      return p;
    },

    /** A dot at (a, b), if it is in view. */
    point(a, b, { color = 'text', r = 4.5, ring = true } = {}) {
      if (inside(a, b)) el('circle', { cx: sx(a), cy: sy(b), r }, { fill: v(color), stroke: ring ? 'var(--bg-elevated)' : undefined, 'stroke-width': ring ? 2 : undefined });
      return p;
    },

    /** A vertical line at x = a. */
    vline(a, opts = {}) {
      if (a >= x[0] && a <= x[1]) el('line', { x1: sx(a), x2: sx(a), y1: sy(y[0]), y2: sy(y[1]) }, stroke({ color: 'text-tertiary', width: 1, dash: '4 4', ...opts }));
      return p;
    },

    /** A horizontal line at y = b. */
    hline(b, opts = {}) {
      if (b >= y[0] && b <= y[1]) el('line', { x1: sx(x[0]), x2: sx(x[1]), y1: sy(b), y2: sy(b) }, stroke({ color: 'text-tertiary', width: 1, dash: '4 4', ...opts }));
      return p;
    },

    /** Text at (a, b), nudged by dx, dy drawing units. anchor: 'start', 'middle' or 'end'. */
    text(a, b, str, { color = 'text-secondary', anchor = 'start', dx = 0, dy = 0, size = 12, weight } = {}) {
      const t = el('text', { x: sx(a) + dx, y: sy(b) + dy, 'text-anchor': anchor, 'font-size': +(size * grow).toFixed(1), 'font-weight': weight }, { fill: v(color) });
      t.textContent = str;
      return p;
    },
  };
  return p;
}

function fmtTick(a, step) {
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return a.toFixed(d).replace('-', '−');
}

/**
 * Horizontal bars, as HTML, into el: one row per item, scaled so the largest |value| (or max)
 * fills the row.
 *
 *   bars($(root, '[data-out=probs]'), words.map((w, i) => ({ label: w, value: p[i] })), { digits: 3 });
 */
export function bars(el, items, { max, digits, color = 'accent' } = {}) {
  const top = max ?? Math.max(...items.map((it) => Math.abs(it.value)), 1e-12);
  el.innerHTML = `<div class="demo-bars">${items.map((it) => {
    const w = Math.max(0, Math.min(100, (100 * Math.abs(it.value)) / top));
    return `<span class="demo-bars__label">${esc(it.label)}</span>`
      + `<span class="demo-bars__track"><span style="width:${w}%;background:${v(it.color || color)}"></span></span>`
      + `<span class="demo-bars__value">${esc(it.text ?? fmt(it.value, digits))}</span>`;
  }).join('')}</div>`;
}

/**
 * A table whose cells are shaded by value, as HTML, into el: attention weights, a confusion
 * matrix, similarities. cells[i][j] belongs to row i and column j. Shading runs from none at `min`
 * to full colour at `max` (by default the smallest and largest cells).
 */
export function heatmap(el, rows, cols, cells, { digits = 2, color = 'accent', min, max, values = true } = {}) {
  const flat = cells.flat().filter(Number.isFinite);
  const lo = min ?? Math.min(...flat), hi = max ?? Math.max(...flat);
  const pct = (x) => (hi > lo ? Math.round((100 * (x - lo)) / (hi - lo)) : 0);
  el.innerHTML = `<table class="demo-heat"><thead><tr><th></th>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r, i) => `<tr><th scope="row">${esc(r)}</th>${cells[i].map((x) => {
      const k = Number.isFinite(x) ? pct(x) : 0;
      return `<td style="background:color-mix(in srgb, ${v(color)} ${k}%, transparent)${k > 55 ? ';color:var(--bg-elevated)' : ''}">${values ? fmt(x, digits) : ''}</td>`;
    }).join('')}</tr>`).join('')
  }</tbody></table>`;
}
