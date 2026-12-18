/**
 * Animated drawings on a page. Loaded by layouts/baseof.html only on pages that have one.
 *
 * A drawing starts when the reader reaches it and rests while it is off screen (demo/player.js).
 * On its own it loops; with a bar of controls ({{< fig … controls="true" >}}) it plays through once
 * and the reader takes over. Drawings inside a demo are left to the demo (demo/run.js).
 */
import { animated, player } from './demo/player.js';

for (const svg of document.querySelectorAll('svg[data-inline]')) {
  if (svg.closest('.demo') || !animated(svg)) continue;
  const bar = svg.parentElement.querySelector(':scope > .fig-player');
  const p = player(svg, { autoplay: true, loop: !bar });
  if (bar) controls(p, bar);
}

function controls(p, bar) {
  const button = bar.querySelector('button');
  const range = bar.querySelector('input');
  const marks = [...bar.querySelectorAll('[data-mark]')];
  range.max = p.duration;
  range.step = p.duration / 200;
  button.addEventListener('click', () => p.toggle());
  range.addEventListener('input', () => { const t = range.valueAsNumber; p.pause(); p.seek(t); });
  marks.forEach((b, i) => b.addEventListener('click', () => p.section(i)));
  p.on(() => {
    const t = p.time, over = t >= p.duration - 0.01;
    range.value = t;
    range.style.setProperty('--done', `${(100 * t) / p.duration}%`);
    range.setAttribute('aria-valuetext', `${t.toFixed(1)} of ${p.duration.toFixed(1)} seconds`);
    const label = p.playing ? 'Pause' : over ? 'Play again' : 'Play';
    if (button.getAttribute('aria-label') !== label) {
      button.setAttribute('aria-label', label);
      button.dataset.state = p.playing ? 'playing' : over ? 'over' : 'paused';
    }
    // The section being shown. Its last moment is also the next one's first: stopped there, it is
    // still the one just played.
    let at = p.marks.findLastIndex((m) => m.time <= t + (p.playing ? 0.005 : -0.02));
    if (at < 0 && marks.length && t >= p.marks[0].time) at = 0;
    marks.forEach((b, i) => b.setAttribute('aria-pressed', i === at));
  });
}
