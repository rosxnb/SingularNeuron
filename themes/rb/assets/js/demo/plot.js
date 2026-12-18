/**
 * Drawing: line plots in an <svg>, and bar charts and heatmap tables in HTML.
 *
 * Colours are theme names ('accent', 'term', 'paper', 'amber', 'red', 'violet', 'text-tertiary' …),
 * or the drawing palette's ('kn-sky', 'kn-coral' …, assets/scss/_palette.scss), and are written as
 * var(--name), so everything drawn here follows the theme toggle with no redraw.
 */

import { clamp } from './math.js';
import { esc, fmt } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
/** A colour as CSS: a theme name as its variable, anything else as it is. */
export const css = (c) => (c.startsWith('#') || c.startsWith('rgb') || c === 'none' || c === 'currentColor' ? c : `var(--${c})`);

const v = css;

// The latest plot drawn in each <svg>, for drag().
const latest = new WeakMap();

/** An SVG element with attributes and styles, added to parent. Undefined ones are left out. */
export function draw(parent, tag, attrs = {}, style = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, val] of Object.entries(attrs)) if (val !== undefined) e.setAttribute(k, val);
  e.style.cssText = Object.entries(style).filter(([, val]) => val !== undefined).map(([k, val]) => `${k}:${val}`).join(';');
  parent.append(e);
  return e;
}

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
 *
 * To draw over axes that are already there, see plotOn().
 */
export function plot(svg, { x, y, pad = [12, 16, 30, 40], box, into = svg }) {
  if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 560 300');
  const { width: W, height: H } = svg.viewBox.baseVal;
  // The drawing scales to the column, text with it: on a phone, enlarge text (and the margins that
  // hold the numbers) so it stays about 10px or more on screen.
  const shown = svg.getBoundingClientRect().width;
  const grow = shown ? Math.max(1, (10.5 * W) / shown / 11) : 1;
  let [pt, pr, pb, pl] = typeof pad === 'number' ? [pad, pad, pad, pad] : pad;
  pb *= grow;
  pl *= grow;
  // Where the ranges sit in the drawing: left, top, right, bottom.
  const [l, t, r, b] = box || [pl, pt, W - pr, H - pb];
  const sx = (a) => l + ((a - x[0]) / (x[1] - x[0])) * (r - l);
  const sy = (c) => b - ((c - y[0]) / (y[1] - y[0])) * (b - t);

  const el = (tag, attrs, style) => draw(into, tag, attrs, style);
  const stroke = ({ color = 'text', width = 2, dash, opacity }) =>
    ({ stroke: v(color), 'stroke-width': width, 'stroke-dasharray': dash, opacity, fill: 'none' });
  const inside = (a, b) => a >= x[0] && a <= x[1] && b >= y[0] && b <= y[1];

  const p = {
    sx, sy, svg, x, y,
    /** From the drawing's coordinates back to data: the inverse of sx and sy. */
    ix: (u) => x[0] + ((u - l) / (r - l)) * (x[1] - x[0]),
    iy: (u) => y[0] + ((b - u) / (b - t)) * (y[1] - y[0]),

    /** Removes everything drawn so far (by plotOn(): only what was drawn over the drawing). */
    clear() { into.replaceChildren(); return p; },

    /** Moves an element that is already in the drawing so that its middle is at (a, c). */
    put(el, a, c) {
      const { x: ex, y: ey, width, height } = el.getBBox();
      el.setAttribute('transform', `translate(${sx(a) - ex - width / 2} ${sy(c) - ey - height / 2})`);
      return p;
    },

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
  latest.set(svg, p);
  return p;
}

/**
 * A plot over a drawing that already has axes, such as one exported by Kinema: the drawing is the
 * stage and the demo adds what moves. Marks go in a layer on top, and clear() empties only that.
 *
 *   const p = plotOn(svg, { x: [-6, 6], y: [0, 1], box: [53, 30, 653, 280] });
 *   p.clear().point(z, sigmoid(z), { color: 'kn-coral' });
 *
 * x and y are the axes' ranges, and box is where they run in the drawing (left, top, right, bottom,
 * in viewBox units). A drawing that carries data-axes on its <svg>, {"main": {x, y, box}}, says all
 * that itself: plotOn(svg), or plotOn(svg, { axes: 'name' }) when it has several.
 */
export function plotOn(svg, { axes, ...given } = {}) {
  const known = JSON.parse(svg.dataset.axes || '{}');
  const at = axes ? known[axes] : Object.values(known)[0];
  const opts = { ...at, ...given };
  if (!opts.x || !opts.y || !opts.box) throw new Error(`plotOn: no axes${axes ? ` "${axes}"` : ''} in the drawing; pass x, y and box`);
  const into = svg.querySelector(':scope > [data-layer=plot]') || draw(svg, 'g', { 'data-layer': 'plot' });
  return plot(svg, { ...opts, into });
}

/**
 * Lets the reader drag points of a plot, with a mouse or a finger. Set it up once, after the first
 * draw; it follows the plot as the demo redraws it.
 *
 *   drag(svg, {
 *     points: () => [[z, sigmoid(z)]],          // where they are now; y null: grab anywhere along x
 *     move: (i, x) => set(root, 'z', x),        // point i is dragged to (x, y), kept in range
 *   });
 *
 * Moving a control with set(), as here, keeps the demo usable from the keyboard: a dragged point
 * can't be reached with it, so give whatever it changes a slider or a number box too.
 */
export function drag(svg, { points, move }) {
  const REACH = 28;   // how near, in px on screen, counts as on the point
  let held = -1;
  const screen = (u, w) => new DOMPoint(u, w).matrixTransform(svg.getScreenCTM());
  const nearest = (e) => {
    const p = latest.get(svg);
    let best = -1, dist = REACH;
    points().forEach(([a, b], i) => {
      const q = screen(p.sx(a), p.sy(b ?? p.y[0]));
      const d = b == null ? Math.abs(q.x - e.clientX) : Math.hypot(q.x - e.clientX, q.y - e.clientY);
      if (d < dist) { best = i; dist = d; }
    });
    return best;
  };
  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (held = nearest(e)) < 0) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    svg.style.cursor = 'grabbing';
  });
  svg.addEventListener('pointermove', (e) => {
    if (held < 0) { svg.style.cursor = nearest(e) < 0 ? '' : 'grab'; return; }
    const p = latest.get(svg), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    move(held, clamp(p.ix(q.x), ...p.x), clamp(p.iy(q.y), ...p.y));
  });
  const drop = () => { held = -1; svg.style.cursor = ''; };
  svg.addEventListener('pointerup', drop);
  svg.addEventListener('pointercancel', drop);
  // A finger on a point drags it; anywhere else it scrolls the page as usual.
  svg.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && nearest(e.touches[0]) >= 0) e.preventDefault(); }, { passive: false });
}

function fmtTick(a, step) {
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return a.toFixed(d).replace('-', '−');
}

/**
 * A palette colour at strength t from 0 to 1, as CSS: its wash at 0, its fill at 1. For cells,
 * neurons and anything else whose colour is a value.
 */
export const shade = (color, t) => `color-mix(in oklab, var(--${color}-fill) ${(100 * clamp(t, 0, 1)).toFixed(1)}%, var(--${color}-wash))`;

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
 * to full colour at `max` (by default the smallest and largest cells). A palette colour ('kn-grape')
 * runs from its own pale wash instead, which keeps the middle of the scale vivid. A cell that is NaN
 * (masked out, say) is left empty.
 */
export function heatmap(el, rows, cols, cells, { digits = 2, color = 'accent', min, max, values = true } = {}) {
  const flat = cells.flat().filter(Number.isFinite);
  const lo = min ?? Math.min(...flat), hi = max ?? Math.max(...flat);
  const pct = (x) => (hi > lo ? Math.round((100 * (x - lo)) / (hi - lo)) : 0);
  const kn = color.startsWith('kn-');
  const cell = (k) => (kn ? `background:${shade(color, k / 100)}${k > 60 ? `;color:var(--${color}-on)` : ''}`
    : `background:color-mix(in srgb, ${v(color)} ${k}%, transparent)${k > 55 ? ';color:var(--bg-elevated)' : ''}`);
  el.innerHTML = `<div class="demo-scroll"><table class="demo-heat"><thead><tr><th></th>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r, i) => `<tr><th scope="row">${esc(r)}</th>${cells[i].map((x) => {
      if (!Number.isFinite(x)) return '<td></td>';
      return `<td style="${cell(pct(x))}">${values ? fmt(x, digits) : ''}</td>`;
    }).join('')}</tr>`).join('')
  }</tbody></table></div>`;
}
