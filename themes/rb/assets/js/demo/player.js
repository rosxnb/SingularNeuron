/**
 * Plays an animated drawing: an SVG with <animate> in it, such as one exported by Kinema.
 *
 * Every animated drawing on the site goes through here (assets/js/figures.js, run.js), because a
 * browser left to itself starts all of them at page load, keeps them running off screen, and
 * ignores the reader's wish for less motion. A demo can take one over and drive it:
 *
 *   const p = player($(root, 'svg'));
 *   bind(root, ({ t }) => p.seek(t * p.duration));     // a slider that scrubs it
 *   actions(root, { play() { p.toggle(); } });
 *
 * A drawing may say more about itself with attributes on its <svg>, all optional, times in seconds:
 *   data-duration="6.8"                      how long the story is, without the pause before a loop
 *   data-poster="5.2"                        the moment that stands for the whole (default: the end)
 *   data-marks='{"tokens":0,"scores":2.4}'   named moments
 */

import { reducedMotion } from './theme.js';

const MOVES = 'animate, animateTransform, animateMotion, set';
const css = (svg) => svg.getAnimations?.({ subtree: true }).filter((a) => a.effect) ?? [];

/** True if the drawing moves at all. */
export const animated = (svg) => !!svg.querySelector(MOVES) || css(svg).length > 0;

const seconds = (s) => {
  const m = /^\s*([\d.]+)(ms|s|min)?\s*$/.exec(s ?? '');
  return m ? m[1] * ({ ms: 0.001, min: 60 }[m[2]] ?? 1) : NaN;
};
const list = (s) => (s ?? '').split(';').map((x) => x.trim()).filter(Boolean);

// cycle: when a loop starts over. end: when the last thing has stopped moving, which is earlier if
// the loop holds its last frame a while.
function timing(svg) {
  let cycle = 0, end = 0, total = 0, chained = false;
  for (const a of svg.querySelectorAll(MOVES)) {
    const n = parseFloat(a.getAttribute('repeatCount'));
    const dur = (seconds(a.getAttribute('dur')) || 0) * (n || 1);
    const begin = a.hasAttribute('begin') ? seconds(a.getAttribute('begin')) : 0;
    if (Number.isNaN(begin)) chained = true;   // "other.end": starts when another one stops
    const vals = list(a.getAttribute('values')), keys = list(a.getAttribute('keyTimes')).map(Number);
    let k = vals.length - 1;
    while (k > 0 && vals[k - 1] === vals[vals.length - 1]) k--;
    const moving = !n && vals.length > 1 && keys.length === vals.length ? keys[k] : 1;
    cycle = Math.max(cycle, (begin || 0) + dur);
    end = Math.max(end, (begin || 0) + dur * moving);
    total += (begin || 0) + dur;
  }
  for (const a of css(svg)) {
    const { delay = 0, duration = 0, iterations = 1 } = a.effect.getTiming();
    const e = (delay + (Number(duration) || 0) * (Number.isFinite(iterations) ? iterations : 1)) / 1000;
    cycle = Math.max(cycle, e); end = Math.max(end, e); total += e;
  }
  return chained ? { cycle: total, end: total } : { cycle, end: end || cycle };
}

/**
 * The player of an animated <svg>; the same one if it is asked for again. It waits at the first
 * frame, stops at the end, and stands still while off screen.
 *   autoplay  start from the beginning when the reader first reaches it. For a reader whose system
 *             asks for less motion, show the poster instead.
 *   loop      go round again at the end.
 *
 * Returns
 *   play(), pause(), toggle()   play() at the end starts over; toggle() returns whether it now plays
 *   seek(t)                     go to t seconds, clamped to 0…duration
 *   section(i)                  play from mark i (its number or name) to the next one
 *   poster()                    stop at the moment that stands for the whole
 *   on(fn)                      call fn(player) whenever the time changes or it starts or stops
 *   time, duration, playing, marks   marks is [{ name, time }], in order
 */
export function player(svg, { autoplay = false, loop = false } = {}) {
  if (svg.snPlayer) return svg.snPlayer;
  const { cycle, end } = timing(svg);
  const duration = seconds(svg.dataset.duration) || end;
  const marks = Object.entries(JSON.parse(svg.dataset.marks || '{}')).map(([name, time]) => ({ name, time })).sort((a, b) => a.time - b.time);
  const still = seconds(svg.dataset.poster);
  const listeners = new Set();
  let playing = false, visible = false, waiting = autoplay && !reducedMotion(), frame = 0, stop = duration;

  const now = () => { const t = svg.getCurrentTime(); return Math.min(loop && cycle ? t % cycle : t, duration); };
  const tell = () => listeners.forEach((fn) => fn(api));
  const go = (t) => {
    // A loop's very end is its beginning again: stop just short of it.
    const at = Math.max(0, Math.min(t, duration, cycle - 0.001));
    svg.setCurrentTime(at);
    for (const a of css(svg)) a.currentTime = at * 1000;
  };
  const tick = () => {
    if (!loop && svg.getCurrentTime() >= stop - 0.002) { go(stop); playing = false; sync(); return; }
    if (listeners.size) tell();
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    const run = playing && visible;
    run ? svg.unpauseAnimations() : svg.pauseAnimations();
    for (const a of css(svg)) run ? a.play() : a.pause();
    if (run && (!loop || listeners.size)) frame = requestAnimationFrame(tick);
    tell();
  };

  const api = {
    svg, duration, marks,
    get time() { return now(); },
    get playing() { return playing; },
    play() {
      waiting = false;
      if (!loop && now() >= duration - 0.01) go(0);
      stop = duration;
      playing = true;
      sync();
    },
    pause() { waiting = playing = false; sync(); },
    toggle() { playing ? api.pause() : api.play(); return playing; },
    seek(t) { waiting = false; stop = duration; go(t); tell(); },
    section(which) {
      const i = typeof which === 'number' ? which : marks.findIndex((m) => m.name === which);
      if (!marks[i]) throw new Error(`the drawing has no mark "${which}"`);
      waiting = false;
      stop = marks[i + 1]?.time ?? duration;
      playing = !reducedMotion();
      go(playing ? marks[i].time : stop);
      sync();
    },
    poster() { api.pause(); go(still >= 0 ? still : duration); tell(); },
    on(fn) { listeners.add(fn); fn(api); sync(); return () => listeners.delete(fn); },
  };
  svg.snPlayer = api;

  if (autoplay && !waiting) api.poster();
  else { sync(); go(0); }
  // Start once a quarter of it shows; after that, run whenever any of it does.
  new IntersectionObserver((entries) => {
    const e = entries[entries.length - 1];
    const was = visible;
    visible = e.isIntersecting;
    if (waiting && e.intersectionRatio >= 0.25) api.play();
    else if (visible !== was) sync();
  }, { threshold: [0, 0.25] }).observe(svg);
  // On paper: the moment that stands for the whole, then back to where it was.
  let t = 0;
  addEventListener('beforeprint', () => { t = now(); svg.pauseAnimations(); go(still >= 0 ? still : duration); });
  addEventListener('afterprint', () => { go(t); sync(); });
  return api;
}
