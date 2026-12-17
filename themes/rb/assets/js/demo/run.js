/**
 * Starts the demos on a page. Loaded by layouts/baseof.html only on pages that have one.
 *
 * {{< demo "name" >}} (layouts/_shortcodes/demo.html) puts the demo's markup in a box and builds its
 * script into a module. For every box on the page, this imports that module and calls its default
 * export with the box: once per copy, so two copies of a demo each get their own.
 *
 * A demo that throws shows a short notice in its box, and the rest of the page carries on.
 */
for (const root of document.querySelectorAll('.demo[data-demo-src]')) {
  import(root.dataset.demoSrc)
    .then((module) => {
      if (typeof module.default !== 'function') throw new Error('its script has no `export default function (root) {…}`');
      return module.default(root);
    })
    .then(() => root.classList.add('is-ready'))
    .catch((err) => {
      console.error(`demo "${root.dataset.demo}":`, err);
      const p = document.createElement('p');
      p.className = 'demo__error';
      p.textContent = 'This demo could not start.' + (/^(localhost|127\.|\[::1\])/.test(location.hostname) ? ' ' + err.message : '');
      root.append(p);
    });
}
