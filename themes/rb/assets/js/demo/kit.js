/**
 * Ready-made parts for explaining machine learning, with the look of Kinema's kit (chip, cells,
 * network), so an interactive demo matches the animations around it. Colours are the site palette's
 * ('kn-sky' …, assets/scss/_palette.scss) and follow the theme.
 */

import { css, draw, shade } from './plot.js';
import { esc } from './ui.js';

/**
 * Words as pills, in HTML so they wrap on a phone: tokens, choices. With pick, each is a button:
 * pick(i) is called when the reader presses word i. Call chips again to redraw.
 *
 *   chips($(root, '[data-words]'), words, { active: 2, pick: (i) => … });
 *
 * color is one colour for all, or a function of i. active is the index, or indices, shown filled.
 */
export function chips(el, words, { color = 'kn-sky', active = [], pick } = {}) {
  const on = [active].flat(), tag = pick ? 'button type="button"' : 'span';
  // Redrawn by a press on one of them: give the new one the focus the old one had.
  const focused = [...el.querySelectorAll('.demo-chip')].indexOf(document.activeElement);
  el.innerHTML = `<div class="demo-chips">${words.map((w, i) => {
    const c = typeof color === 'function' ? color(i) : color;
    return `<${tag} class="demo-chip" ${pick ? `aria-pressed="${on.includes(i)}"` : ''} style="--line:var(--${c});--fill:var(--${c}-fill);--on:var(--${c}-on)">${esc(w)}</${tag.split(' ')[0]}>`;
  }).join('')}</div>`;
  const all = [...el.querySelectorAll('.demo-chip')];
  if (!pick) return;
  all.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  if (focused >= 0) all[focused]?.focus();
}

/**
 * A grid of rounded cells coloured by value, drawn into an <svg>: a matrix, a kernel, an embedding.
 * For a table with row and column names and numbers, use heatmap() in plot.js.
 *
 *   const k = cells(svg, kernel, { x: 20, y: 20, size: 36, color: 'kn-coral' });
 *   k.set(0, 2, 0.8);
 *
 * values[r][c] runs from 0 (barely there) to 1 (full colour); a negative value takes the colour
 * `negative`. (x, y) is the top left corner, in viewBox units. Returns { el, at, set, width, height }:
 * at[r][c] is the cell's <rect>.
 */
export function cells(svg, values, { x = 0, y = 0, size = 36, gap = size * 0.12, color = 'kn-grape', negative = 'kn-coral' } = {}) {
  const el = draw(svg, 'g');
  const paint = (t) => shade(t < 0 ? negative : color, Math.abs(t));
  const at = values.map((row, r) => row.map((t, c) => draw(el, 'rect',
    { x: x + c * (size + gap), y: y + r * (size + gap), width: size, height: size, rx: size * 0.18 }, { fill: paint(t) })));
  return {
    el, at,
    set(r, c, t) { at[r][c].style.fill = paint(t); },
    width: values[0].length * (size + gap) - gap,
    height: values.length * (size + gap) - gap,
  };
}

/**
 * A fully connected network, left to right, filling an <svg> with a viewBox.
 *
 *   const net = network(svg, { layers: [3, 5, 2] });
 *   net.activate(1, 0, 0.9);         // layer 1, neuron 0: how filled it is, 0 to 1
 *   net.weight(0, 2, 1, -0.5);       // the edge from layer 0's neuron 2 to layer 1's neuron 1
 *
 * colors are the input, hidden and output layers'. Returns { el, nodes, edges, activate, weight }:
 * nodes[l][i] is a neuron's <circle> and edges[l][i][j] the <line> to neuron j of the next layer.
 */
export function network(svg, { layers = [3, 4, 2], radius = 18, colors = ['kn-aqua', 'kn-indigo', 'kn-pink'], pad = radius + 8 } = {}) {
  const { width: W, height: H } = svg.viewBox.baseVal;
  const last = layers.length - 1;
  const color = (l) => (l === 0 ? colors[0] : l === last ? colors.at(-1) : colors[Math.min(1, colors.length - 1)]);
  const gap = Math.min(...layers.filter((n) => n > 1).map((n) => (H - 2 * pad) / (n - 1)), radius * 3.6);
  const at = layers.map((n, l) => Array.from({ length: n }, (_, i) =>
    [last ? pad + (l * (W - 2 * pad)) / last : W / 2, H / 2 + (i - (n - 1) / 2) * gap]));
  const el = draw(svg, 'g');
  const thin = { stroke: css('border-strong'), 'stroke-width': 1.5 };
  // From rim to rim: the neurons are translucent, and a line inside would show.
  const edges = at.slice(0, -1).map((from, l) => from.map(([ax, ay]) => at[l + 1].map(([bx, by]) => {
    const d = Math.hypot(bx - ax, by - ay), u = ((bx - ax) / d) * radius, w = ((by - ay) / d) * radius;
    return draw(el, 'line', { x1: ax + u, y1: ay + w, x2: bx - u, y2: by - w }, thin);
  })));
  const nodes = at.map((layer, l) => layer.map(([cx, cy]) => draw(el, 'circle', { cx, cy, r: radius },
    { fill: shade(color(l), 0.1), stroke: css(color(l)), 'stroke-width': 2.5 })));
  return {
    el, nodes, edges,
    activate(l, i, t) { nodes[l][i].style.fill = shade(color(l), 0.1 + 0.9 * t); },
    /** Thickness for size (|w| of 1 is thick), colour for sign. */
    weight(l, i, j, w) {
      const s = edges[l][i][j].style;
      s.stroke = css(w < 0 ? 'kn-coral' : 'kn-sky');
      s.strokeWidth = 0.5 + 4 * Math.min(1, Math.abs(w));
      s.opacity = 0.25 + 0.75 * Math.min(1, Math.abs(w));
    },
  };
}
