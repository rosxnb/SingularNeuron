/**
 * TeX in the browser, for formulas a demo writes as it runs: "σ(1.25) = 0.777".
 *
 * KaTeX's script (272 KB, 76 KB compressed) loads the first time a demo on the page asks for it,
 * once for every demo on the page, and the browser then keeps it for later pages. Its styles and
 * fonts are on every page already, for the math rendered at build time. The macros (\R, \E …) are
 * the site's own, from layouts/_partials/math-macros.html, passed on by the runner's script tag.
 */

const runner = () => document.querySelector('script[data-katex]');

/** KaTeX itself, loaded if need be: const k = await katex(); k.renderToString(…). */
export function katex() {
  window.__demoKatex ||= new Promise((resolve, reject) => {
    if (window.katex) return resolve(window.katex);
    const s = document.createElement('script');
    s.src = runner().dataset.katex;
    s.onload = () => resolve(window.katex);
    s.onerror = () => reject(new Error('KaTeX did not load'));
    document.head.append(s);
  });
  return window.__demoKatex;
}

let macros;

/**
 * Renders TeX into el, replacing what was there: await tex(el, '\\sigma(z) = 0.731').
 * In a JavaScript string a backslash is written twice; String.raw`\sigma(z)` avoids that.
 * A formula that does not parse shows in red instead of stopping the demo.
 */
export async function tex(el, source, { display = false } = {}) {
  const k = await katex();
  macros ||= JSON.parse(runner()?.dataset.texMacros || '{}');
  k.render(source, el, { displayMode: display, throwOnError: false, output: 'htmlAndMathml', macros: { ...macros } });
}
