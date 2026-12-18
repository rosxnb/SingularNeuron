/**
 * Controls and the plumbing between them and a demo's drawing.
 *
 * A demo's markup names its controls with name="…" and marks other elements with data-…, never id:
 * a page can hold two copies of a demo, and an id would clash. Everything here looks only inside
 * the demo's root, the box the runner hands to the demo.
 */

import { glide, lerp } from './math.js';
import { reducedMotion } from './theme.js';

/** The first element in root that matches a CSS selector. Throws if none does, so a typo is loud. */
export function $(root, selector) {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`nothing in the demo matches "${selector}"`);
  return el;
}

/** Every element in root that matches a CSS selector, as an array. */
export function $$(root, selector) {
  return [...root.querySelectorAll(selector)];
}

const fields = (root) => $$(root, 'input[name], select[name], textarea[name]');

/**
 * The value of every named control in root, as an object keyed by name:
 *   range, number      → a number
 *   checkbox           → true or false; several checkboxes with one name → an array of the checked values
 *   radio              → the value of the checked one
 *   select, text, textarea → a string
 */
export function values(root) {
  const out = {};
  const boxes = {};
  for (const el of fields(root)) if (el.type === 'checkbox') boxes[el.name] = (boxes[el.name] || 0) + 1;
  for (const el of fields(root)) {
    const { name, type } = el;
    if (type === 'checkbox') {
      if (boxes[name] === 1) out[name] = el.checked;
      else {
        out[name] ||= [];
        if (el.checked) out[name].push(el.value);
      }
    } else if (type === 'radio') {
      if (el.checked) out[name] = el.value;
      else if (!(name in out)) out[name] = null;
    } else if (type === 'range' || type === 'number') {
      out[name] = el.valueAsNumber;
    } else {
      out[name] = el.value;
    }
  }
  return out;
}

/**
 * Calls draw(values) now, and again after every change to a control in root. Before each call it
 * writes every value into the elements marked data-show="name" (a number to data-digits="2"
 * decimals, else as fmt() writes it).
 *
 * Returns { values, redraw }: redraw() runs draw again, say after a button changed the demo's state.
 */
export function bind(root, draw) {
  const update = () => {
    const v = values(root);
    for (const el of $$(root, '[data-show]')) {
      const x = v[el.dataset.show];
      el.textContent = typeof x === 'number' ? fmt(x, el.dataset.digits === undefined ? undefined : +el.dataset.digits)
        : Array.isArray(x) ? x.join(', ') : typeof x === 'boolean' ? (x ? 'on' : 'off') : String(x ?? '');
    }
    draw(v);
  };
  root.addEventListener('input', update);
  update();
  return { values: () => values(root), redraw: update };
}

/**
 * Gives the buttons marked data-action="name" something to do. Each handler gets the button
 * pressed and the click event:
 *   actions(root, { step() {…}, play(button) { button.setAttribute('aria-pressed', anim.toggle()); } })
 */
export function actions(root, handlers) {
  for (const b of $$(root, 'button[data-action]')) {
    if (!b.hasAttribute('type')) b.type = 'button';
    if (!handlers[b.dataset.action]) console.warn(`demo: no handler for data-action="${b.dataset.action}"`);
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (b && root.contains(b) && handlers[b.dataset.action]) handlers[b.dataset.action](b, e);
  });
}

/** Sets a control's value from code (a preset, a reset) and updates the demo as if the reader had. */
export function set(root, name, value) {
  const els = $$(root, `[name="${name}"]`);
  if (!els.length) throw new Error(`no control named "${name}"`);
  for (const el of els) {
    if (el.type === 'checkbox') el.checked = Array.isArray(value) ? value.includes(el.value) : !!value;
    else if (el.type === 'radio') el.checked = el.value === String(value);
    else el.value = value;
  }
  els[0].dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * An animation: calls step(dt) once a frame while running, dt being the seconds since the last
 * frame. It sits still while the demo is off screen. It starts stopped unless { autoplay: true },
 * and never plays by itself for a reader whose system asks for less motion.
 *
 * Returns { start, stop, toggle, running }.
 */
export function loop(root, step, { autoplay = false } = {}) {
  let running = false, visible = true, frame = 0, last = 0;
  const tick = (t) => {
    const dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
    last = t;
    step(dt);
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (running && visible) frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(root);
  const api = {
    start() { running = true; sync(); },
    stop() { running = false; sync(); },
    toggle() { running ? api.stop() : api.start(); return running; },
    get running() { return running; },
  };
  if (autoplay && !reducedMotion()) api.start();
  return api;
}

/**
 * Values that move to where they are told instead of jumping: bars that grow to their new heights,
 * a point that travels to its next step. Calls draw(value) with every value on the way.
 *
 *   const show = tween((p) => bars(out, p.map((v, i) => ({ label: words[i], value: v }))));
 *   bind(root, ({ t }) => show(softmax(scores, t)));
 *
 * A value is a number, or an array or object of them (nested is fine) that keeps its shape. The
 * first call draws at once; a call on the way heads for the new value from wherever it is. For a
 * reader whose system asks for less motion it always jumps. show.now(value) jumps too.
 * secs is how long a move takes, ease how it is paced (math.js).
 */
export function tween(draw, { secs = 0.45, ease = glide } = {}) {
  let at, frame = 0;
  const mix = (a, b, t) => (typeof b === 'number' ? (Number.isFinite(a) ? lerp(a, b, t) : b)
    : Array.isArray(b) ? b.map((x, i) => mix(a?.[i], x, t))
    : b && typeof b === 'object' ? Object.fromEntries(Object.entries(b).map(([k, x]) => [k, mix(a?.[k], x, t)])) : b);
  const show = (to) => {
    if (at === undefined || reducedMotion()) return show.now(to);
    cancelAnimationFrame(frame);
    const from = at;
    let start;
    const step = (time) => {
      start ??= time;
      const t = Math.min(1, (time - start) / (secs * 1000));
      draw((at = t < 1 ? mix(from, to, ease(t)) : to));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  show.now = (to) => { cancelAnimationFrame(frame); draw((at = to)); };
  return show;
}

/** A number for reading: 3 decimals by default, fewer for big numbers, scientific for tiny ones. */
export function fmt(x, digits) {
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '−∞';
  if (!Number.isFinite(x)) return '–';
  if (digits !== undefined) return x.toFixed(digits).replace(/^-(?=0\.0*$)/, '').replace('-', '−');
  const a = Math.abs(x);
  const s = a !== 0 && (a < 1e-3 || a >= 1e6) ? x.toExponential(2) : x.toFixed(a >= 100 ? 1 : 3);
  return s.replace('-', '−');
}

/** Text made safe to put inside innerHTML. */
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
