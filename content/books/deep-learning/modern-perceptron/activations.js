// The activation explorer in this chapter (activations.html). How demos work: WRITING.md, "Demos".
import { $, bind, fmt, set, values } from 'js/demo/ui';
import { drag, plot } from 'js/demo/plot';
import { tex } from 'js/demo/tex';
import * as m from 'js/demo/math';

// A number for a formula: two decimals, and never "-0.00".
const n = (x, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d);

// Each function: its colour (as in the chapter's drawings), f and f′ (a is Leaky ReLU's α), and
// the TeX that works it out at z.
const fns = {
  sigmoid: {
    color: 'accent', f: m.sigmoid, df: m.dsigmoid,
    tex: (z) => String.raw`\sigma(${n(z)}) &= \frac{1}{1 + e^{${n(-z)}}} = ${n(m.sigmoid(z), 3)} \\
      \sigma'(${n(z)}) &= \sigma(${n(z)})\,\bigl(1 - \sigma(${n(z)})\bigr) = ${n(m.dsigmoid(z), 3)}`,
  },
  tanh: {
    color: 'violet', f: m.tanh, df: m.dtanh,
    tex: (z) => String.raw`\tanh(${n(z)}) &= \frac{e^{${n(z)}} - e^{${n(-z)}}}{e^{${n(z)}} + e^{${n(-z)}}} = ${n(m.tanh(z), 3)} \\
      \tanh'(${n(z)}) &= 1 - \tanh^2(${n(z)}) = ${n(m.dtanh(z), 3)}`,
  },
  relu: {
    color: 'term', f: m.relu, df: m.drelu,
    tex: (z) => String.raw`\operatorname{ReLU}(${n(z)}) &= \max(0,\ ${n(z)}) = ${n(m.relu(z))} \\
      \operatorname{ReLU}'(${n(z)}) &= ${m.drelu(z)} \quad (z ${z > 0 ? '>' : '\\le'} 0)`,
  },
  leaky: {
    color: 'amber', f: m.leakyRelu, df: m.dleakyRelu,
    tex: (z, a) => String.raw`\operatorname{LeakyReLU}(${n(z)}) &= ${z > 0 ? n(z) : String.raw`${n(a)} \times (${n(z)})`} = ${n(m.leakyRelu(z, a), 3)} \\
      \operatorname{LeakyReLU}'(${n(z)}) &= ${z > 0 ? '1' : String.raw`\alpha = ${n(a)}`}`,
  },
  gelu: {
    color: 'paper', f: m.gelu, df: m.dgelu,
    tex: (z) => String.raw`\operatorname{GELU}(${n(z)}) &= ${n(z)}\;\Phi(${n(z)}) = ${n(z)} \times ${n(m.normalCdf(z), 3)} = ${n(m.gelu(z), 3)} \\
      \operatorname{GELU}'(${n(z)}) &= \Phi(${n(z)}) + ${n(z)}\;\varphi(${n(z)}) = ${n(m.dgelu(z), 3)}`,
  },
};

export default function (root) {
  const svg = $(root, 'svg');
  const formula = $(root, '[data-formula]');
  let shown = '';

  bind(root, ({ z, alpha, derivative, show, focus }) => {
    const p = plot(svg, { x: [-4, 4], y: [-1.25, 2.5] }).clear().grid().axes({ xLabel: 'z' });
    p.vline(z);
    for (const name of show) {
      const { color, f, df } = fns[name];
      p.fn((t) => f(t, alpha), { color, width: name === focus ? 3 : 2 });
      if (derivative) p.fn((t) => df(t, alpha), { color, width: 1.5, dash: '5 4' });
    }
    for (const name of show) p.point(z, fns[name].f(z, alpha), { color: fns[name].color });

    for (const [name, { f, df }] of Object.entries(fns)) {
      $(root, `[data-f="${name}"]`).textContent = fmt(f(z, alpha), 3);
      $(root, `[data-df="${name}"]`).textContent = fmt(df(z, alpha), 3);
    }

    const source = String.raw`\begin{aligned}${fns[focus].tex(z, alpha)}\end{aligned}`;
    if (source !== shown) tex(formula, (shown = source), { display: true });
  });

  // The line at z can be dragged too, from anywhere along it.
  drag(svg, { points: () => [[values(root).z, null]], move: (_, z) => set(root, 'z', z) });
}
