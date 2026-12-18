# Writing

Everything about writing for the site: making pages, what Markdown does here, drawings, shortcodes
and interactive demos. For running and deploying the site, see [README.md](README.md).

- [New pages](#new-pages)
- [Front matter](#front-matter)
- [Markdown](#markdown)
- [Drawings](#drawings)
- [Shortcodes](#shortcodes)
- [Demos](#demos)
- [Checks](#checks)

## New pages

```sh
hugo new --kind book     books/probability
hugo new --kind chapter  books/nlp/attention
hugo new --kind paper    readings/attention-2017               # one paper on its own
hugo new --kind reading  readings/bleu                         # several papers, with a synthesis
hugo new --kind paper    readings/artificial-neuron/hebb-1949  # one paper of that set
hugo new --kind glossary glossary/softmax
```

Every page is a folder: its images, drawings, demos, code files and other files go beside its
`index.md`. Only `.md` files are pages; any other file in `content/` belongs to the page beside it.

## Front matter

| Field | On | What it does |
|---|---|---|
| `title`, `description` | all | The title, and the line under it (also shown on cards and in link previews). |
| `draft = true` | all | Kept off the live site; shown by `hugo server -D` and on branch previews. |
| `weight` | books, chapters, readings | Order on the shelf or in the book. Leave gaps (10, 20, 30). |
| `parts` | book | Order of its parts: `["Foundations", "Models"]`, or `[{ name = "…", description = "…" }]`. |
| `part` | chapter | The part it belongs to, by name. |
| `[paper]` | paper | `title`, `authors`, `year`, `venue`, `url`, `pdf`, `code`; `role` is the one-line tag on cards and the timeline; `tldr` shows in the paper card. Papers in a set are ordered by year. |
| `summary` | glossary | One or two sentences for the hover card and the glossary index; math allowed. |
| `aka`, `domain`, `related` | glossary | Other names (matched by the glossary's Find box), `math` / `ml` / `nlp` / `systems`, and related entries by folder name. |

A reading's `_index.md` text is its synthesis: the idea its papers share and what each one added.

## Markdown

- **Headings** start at `##`; the title is the only `#`. `##` to `####` make "On this page"; in a book
  without parts, a chapter's `##` headings are also listed on the book's page. Give a heading a fixed
  anchor with `## Title {#my-id}`.
- **Links**:
  - `[softmax](g:softmax)`: a glossary term; readers see its card on hover.
  - `[MLP](../mlp/)`: another page, relative to this one, or from the root, as in `/books/nlp/`.
  - `[the code](BinaryTree.cpp)`: a file in this page's folder.
  - `[above](#my-id)`: a heading on this page.
  - `[paper](https://…)`: external, left as written.
- **Math**: `$…$` inline; display math in a fenced block that starts with ` ```math `. Both are rendered
  at build time. A `$$…$$` block is a build error. Macros such as `\R` and `\argmax` are defined in
  `themes/rb/layouts/_partials/math-macros.html`.
- **Code**: a fenced block with its language, e.g. ` ```python `. It gets a language label and a copy
  button. Options go after the language: ` ```cpp {linenos=table, hl_lines=[2, "5-7"], linenostart=10} `.
- **Diagrams**: a fenced block that starts with ` ```mermaid `.
- **Images**: `![What it shows](figure.png)` for a file beside the page. Use `fig` (below) for a
  caption or a smaller size. A missing file stops the build, as a broken link does.
- **Drawings**: `![What it shows](drawing.svg)`, below.
- **Demos**: `{{< demo "name" >}}`, below.
- **Also**: tables, footnotes (`text[^1]` … `[^1]: note`), task lists (`- [ ] item`),
  `~~strikethrough~~`, and raw HTML.

## Drawings

Keep the SVG beside the page and write `![What it shows](drawing.svg)`, or `fig` for a caption. The
build pastes the file into the page instead of linking it as an image, so the note stays clean while
the drawing behaves as if written inline. The text in brackets is what screen readers say; leave it
empty for a purely decorative drawing.

- **Colour it with the theme's colours**, so it follows the dark theme. Put them in `style`, which
  works in every browser (`var()` inside an attribute such as `fill="…"` does not everywhere):
  `<path style="stroke: var(--red)" …>`. A hex colour stays as it is in both themes. Text and shapes
  with no fill take the text colour (`currentColor`). The colours, defined for both themes in
  `themes/rb/assets/scss/_variables.scss`:
  - ink: `--text`, `--text-secondary`, `--text-tertiary` (axes, labels)
  - lines: `--border` (grid), `--border-light`, `--border-strong`
  - fills: `--bg-elevated` (the card, nodes), `--bg-secondary`, `--bg-tertiary`
  - hues: `--accent` (blue), `--term` (green), `--paper` (plum), `--amber`, `--red`, `--violet`
  - pale washes of a hue: `--accent-muted`, `--term-muted`, `--callout-danger` (red)
  - `--note`: the yellow of a note stuck on the drawing
  - vivid hues, for what a figure is about: `--kn-coral`, `tangerine`, `sun`, `lime`, `mint`, `aqua`,
    `sky`, `indigo`, `grape`, `pink`. Each is for lines, and has a `-fill` for solid areas, a `-text`
    for words, a `-wash` for pale tints and an `-on` for letters on a solid area: `--kn-sky-fill`.
    Which colours they are is the site's [palette](#the-palette).
- **Choosing hues** (in the `vivid` palette): for readers who are colour-blind, `sky` goes well with `coral`, `tangerine` or
  `mint`, and `grape` with `sun`. Avoid `sky` beside `grape` or `indigo`, and label `coral` and
  `mint` directly when they are compared. A gradient along a curve reads as data; keep it for
  emphasis.
- **Animations in it run** (`<animate>`, CSS). One starts when the reader reaches it, rests while it
  is off screen and loops if it was made to. A reader whose system asks for less motion, and a printed
  page, get its last frame instead. `fig` with `controls="true"` puts a play button and a track under
  it, and it then plays through once.
- **Its ids get a prefix**, and references to them follow (`url(#…)`, `href="#…"`, `begin="grow.end"`),
  so two drawings on a page can both have `id="arrow"`. Write ids without hyphens if an animation
  refers to them (`grow_in`, not `grow-in`): browsers misread `grow-in.end`.
- **A `<style>` in the file reaches the whole page** once pasted in: prefix its class names.
- **Keep its `viewBox`**; it scales down to fit the column, which is about 840px wide, and 340px on a
  phone. A 20px label in a drawing 800 wide is then 8px: keep wide drawings' labels large.

### The palette

One setting in `hugo.toml` colours every figure and demo that uses the `--kn-` hues, Kinema's included:

```toml
[params]
    palette = "ember"
```

- `vivid`: bright and cool-leaning, Kinema's own.
- `ember`: warm and vivid. `earth`: warm and quiet, best in the light theme.

Every palette fills the same ten names, so nothing has to be edited when it changes. In the warm ones,
`sky` is an indigo and `mint` a teal (the two cool partners), `coral` a flame red, `sun` honey, `grape`
garnet, `indigo` plum, `pink` rose and `lime` olive; `tangerine` and `aqua` are both apricot, so don't
compare those two in one figure. So refer to a figure's colours in the text with care: "the blue line"
is true in one palette only.

To add one, copy a palette in `themes/rb/assets/scss/_palette.scss` and change its colours; its name
then works in `hugo.toml`. A name that doesn't exist stops the build and lists the ones that do.
A fixed hex colour, and the quieter theme colours, don't follow the palette.

### Drawings from Kinema

Kinema (`~/CodeHub/Projects/GraphEng`) exports its scenes as SVGs that follow all of the above. Its
`kinema-docs/guides/svg-for-notes.md` says how to write one; then:

```sh
./build/debug/bin/scenes my_scene --svg --theme notes --out …/content/books/<book>/<chapter>/my-scene.svg
```

`--theme notes` gives the drawing the site's text colours, cards and fonts; without it, it keeps Kinema's own.

Which to reach for:

| The reader… | Use |
|---|---|
| watches something happen | a Kinema animation: `![…](my-scene.svg)` |
| steps through it, or goes back over a part | the same, with `{{< fig … controls="true" >}}` |
| moves one slider | a [demo](#demos) whose slider plays a Kinema animation (`player.js`) |
| changes several things, types, drags, sees live numbers | a [demo](#demos), drawn over a still from Kinema if that helps |

An animated drawing can say more about itself on its `<svg>`, in seconds. All are optional:

| Attribute | What it does |
|---|---|
| `data-marks='{"tokens": 0, "scores": 2.4}'` | Named moments. `controls` gives each a button that plays from there to the next. |
| `data-poster="5.2"` | The moment that stands for the whole, for print and less motion. Without it: the last frame. |
| `data-duration="6.8"` | How long it is without the pause before it loops. Without it: worked out from the animations. |

## Shortcodes

```text
{{< callout type="tip" title="Optional title, *Markdown* allowed" >}}
A boxed aside in Markdown. type: note (default), tip, warning or danger; its name is printed
above the title, so the title needn't repeat it.
{{< /callout >}}

{{< fold summary="Why does this hold?" >}}
A detail the reader can skip, collapsed under that line. Add open="true" to start it open.
Folds may sit inside list items.
{{< /fold >}}

{{< fig src="figure.png" alt="What it shows" caption="Caption, *Markdown* allowed" class="fig--medium" >}}
class: fig--small (400px), fig--medium (600px) or fig--full. alt, caption and class are optional.
controls="true", for an animated .svg: a bar under it to play, pause and scrub.
An .svg src is pasted into the page, as for ![…](drawing.svg).

{{< demo "activations" >}}
{{< demo name="activations" caption="Caption, *Markdown* allowed" >}}
An interactive demo from activations.html and activations.js beside the page. See Demos.

{{< context "/books/nlp/transformer" >}}
In a glossary entry: what the term means in one chapter or paper, as opposed to in general.
It shows under "In context" on the entry, headed by that page, and in the term's hover card
only on that page.
{{< /context >}}
```

In a glossary entry, write the general meaning as the body, and anything that only holds in one
chapter or paper in a `context` note for that page. "In context" also lists, without a note, every
other page that links the term.

## Demos

A demo is a small interactive piece in a page: sliders, buttons and text boxes that redraw a plot, a
table or a formula as the reader plays with them. It lives in two files beside the page and appears
where the note says `{{< demo "name" >}}`. A complete one to copy from is the activation explorer:
`content/books/deep-learning/modern-perceptron/activations.html` and `activations.js`.

### The two files

```text
content/books/<book>/<chapter>/
  index.md           … {{< demo "softmax" >}} …
  softmax.html       the controls and the places to draw: plain HTML, no <script>
  softmax.js         what it does: a JavaScript module
```

The `.html` is pasted into a box on the page. The `.js` is bundled with esbuild when the site builds
and run in the browser. It must export one function, which is called with that box:

```js
export default function (root) {
  // root is this demo's box on the page; everything the demo touches is inside it
}
```

It is called once per copy of the demo on the page, and may be `async`. A page with no demo loads
none of this.

### A first demo

`softmax.html`:

```html
<p class="demo__title">Softmax with a temperature</p>
<p class="demo__hint">Lower the temperature and the largest score takes over.</p>
<div class="demo__controls">
  <label>T <input type="range" name="t" min="0.1" max="3" step="0.05" value="1"> <output data-show="t" data-digits="2"></output></label>
</div>
<div data-bars></div>
```

`softmax.js`:

```js
import { $, bind } from 'js/demo/ui';
import { bars } from 'js/demo/plot';
import { softmax } from 'js/demo/math';

const words = ['cat', 'dog', 'car'];
const scores = [2.0, 1.0, 0.1];

export default function (root) {
  const out = $(root, '[data-bars]');
  bind(root, ({ t }) => {
    const p = softmax(scores, t);
    bars(out, words.map((w, i) => ({ label: w, value: p[i] })), { max: 1, digits: 3 });
  });
}
```

`bind` reads every named control (`t` here), shows each value in its `data-show` element, and calls
the function now and after every change. Most demos are this shape: controls with names, one draw
function, `bind`.

### Rules

- **Find things inside `root` only**: `$(root, '…')`, never `document.getElementById`. A page can
  hold two copies of a demo, and the reader's page holds the rest of the site.
- **No `id` in the markup.** Name controls with `name="…"` and mark other elements with `data-…`
  (`data-bars`, `data-out="probs"`). Wrap an input in its `<label>` instead of using `for=`.
- **No `<form>` in the markup.** The box already is one: that is what keeps radio buttons with the
  same `name` in two copies apart, and pressing Enter in a text box does nothing.
- **No `<script>` in the markup**; everything runs from the `.js`.
- **Imports**: the shared library by path from the theme's `assets` folder (`'js/demo/ui'`), and the
  demo's own files beside it (`'./train.js'`), for a demo that grows past one file. Nothing from npm
  or the network.

### Markup

The box is styled for you (sans type, controls, tables, buttons, both themes, phones). Plain HTML
inside it looks right as is; these classes and attributes add the rest:

| In the markup | What it does |
|---|---|
| `class="demo__title"`, `class="demo__hint"` | A heading line, and a line of instructions under it. |
| `class="demo__controls"` | A row of controls that wraps on a narrow screen. |
| `class="demo__cols"` | Side-by-side blocks that stack on a phone. |
| `data-show="t"` | Shows control `t`'s value, kept up to date by `bind`. Add `data-digits="2"` for a number's decimals. |
| `class="demo__num"` | Fixed-width digits (on a table cell, also right-aligned). `<output>` and `data-show` have them already. |
| `class="demo__swatch" style="background: var(--accent)"` | A short colour key, as in a legend. |
| `class="demo__formula"` | Where `tex()` writes a formula: keeps its height while KaTeX loads, scrolls sideways on a phone. |
| `<svg viewBox="0 0 560 300">` | A drawing area: fills the width and keeps its shape. Draw in it with `plot()` or by hand. |
| `<div data-svg="stage.svg" data-alt="What it shows"></div>` | Pastes in a drawing that sits beside the page, as `![…](stage.svg)` does in a note. |
| `<button data-action="step">` | A button that runs `step` from `actions()`. |
| `aria-pressed="true"` on a button | Shows it switched on (a play/pause button, say). |

### The library

`themes/rb/assets/js/demo/`, imported as `'js/demo/<file>'`. Each function has a comment in its file
saying what it takes and returns; this is the map.

**`ui.js`**: controls.

| | |
|---|---|
| `$(root, sel)`, `$$(root, sel)` | The first element, or all of them as an array, matching a selector inside root. `$` throws if none matches, so a typo is loud. |
| `bind(root, draw)` | Calls `draw(values)` now and on every change; fills in `data-show`. Returns `{ values, redraw }`. |
| `values(root)` | Every named control's value: a range or number gives a number, a checkbox `true`/`false` (several with one name: an array of the checked values), a radio group its checked value, the rest a string. |
| `actions(root, { step(button, event) {…} })` | Wires `<button data-action="step">`; each handler gets the button pressed. |
| `set(root, name, value)` | Changes a control from code (a preset, a reset) and redraws as if the reader had. |
| `loop(root, step)` | An animation: `step(dt)` once a frame while running, paused off screen. Returns `{ start, stop, toggle, running }`. |
| `tween(draw, { secs })` | Values that move to their new place instead of jumping. `const show = tween(draw)`, then `show(value)`: a number, an array or an object of numbers. |
| `fmt(x, digits)` | A number for reading, with a real minus sign. |
| `esc(text)` | Text made safe for `innerHTML`. |

**`math.js`**: numbers.
- Activations and their derivatives: `sigmoid`, `tanh`, `relu`, `leakyRelu(z, a)`, `gelu`, and
  `dsigmoid`, `dtanh`, `drelu`, `dleakyRelu`, `dgelu`.
- Probability: `softmax(z, temperature)`, `logSumExp`, `entropy(p)`, `erf`, `normalCdf`, `normalPdf`.
- Vectors and matrices (arrays, and arrays of rows): `dot`, `norm`, `cosine`, `add`, `sub`, `scale`,
  `sum`, `mean`, `argmax`, `matvec`, `matmul`, `transpose`.
- Helpers: `linspace`, `range`, `clamp`, `lerp`, and for pacing movement `glide` (Kinema's easing)
  and `bezier(x1, y1, x2, y2)`.
- Random numbers that come out the same on every visit: `random(seed)` returns a generator, with
  `gaussian(rand)` for normal samples and `hash('text')` to seed from a string.

**`plot.js`**: drawing.
- `plot(svg, { x: [min, max], y: [min, max] })`: a plot in data coordinates, with chainable marks:
  `clear()`, `grid()`, `axes({ xLabel, yLabel })`, `fn(f, opts)`, `line(xs, ys, opts)`,
  `point(x, y, opts)`, `vline(x)`, `hline(y)` and `text(x, y, str, opts)`. Mark options: `color`
  (a theme name such as `'accent'`), `width`, `dash` (`'5 4'`), `opacity`. `sx(x)` and `sy(y)` turn
  data coordinates into drawing ones, for anything drawn by hand; `ix` and `iy` go back.
- `drag(svg, { points, move })`: points the reader can drag, with a mouse or a finger.
- `plotOn(svg, { x, y, box })`: the same marks over a drawing that already has axes.
  `put(el, x, y)` moves one of the drawing's own parts. See Drawings inside a demo.
- `bars(el, [{ label, value, color }], { max, digits })`: horizontal bars, in HTML.
- `heatmap(el, rowLabels, colLabels, cells, { digits, color, min, max })`: a table shaded by value
  (attention weights, a confusion matrix). `NaN` leaves a cell empty.
- `shade('kn-grape', 0.7)`: a vivid hue at that strength, as a CSS colour; `css('kn-grape')` the hue
  itself. `draw(parent, tag, attrs, style)` adds an SVG element.

**`kit.js`**: parts that look like Kinema's.
- `chips(el, words, { active, pick })`: words as pills; with `pick`, buttons.
- `cells(svg, values, { x, y, size, color })`: a grid coloured by value; `set(r, c, v)` changes one.
- `network(svg, { layers: [3, 5, 2] })`: a network; `activate(l, i, v)` fills a neuron and
  `weight(l, i, j, w)` draws an edge by size and sign.

**`player.js`**: `player(svg)` drives an animated drawing: `play()`, `pause()`, `toggle()`, `seek(t)`,
`section(name)`, `duration`, `time`, `on(fn)`.

**`tex.js`**: live formulas. `tex(el, source, { display })`; see Formulas.

**`theme.js`**: for colours worked out in JavaScript. `theme()` gives `'light'` or `'dark'`,
`color('accent')` gives a colour's current value, `onTheme(fn)` runs `fn` when the reader switches
theme, and `reducedMotion()` says whether the reader's system asks for less motion.

### Colours and the theme

Colour with the theme's names (the list under [Drawings](#drawings)) and the demo follows the theme
toggle with no work:
- in the markup, `style="fill: var(--accent)"`;
- in `plot()`, bars and heatmaps, `color: 'accent'`;
- in CSS strings you build, `var(--accent)`.

Only a `<canvas>`, or colours computed in JavaScript, need `theme.js`: read them with `color()` and
redraw in `onTheme()`.

For something vivid use the `kn-` hues, as in `color: 'kn-sky'`.

### Dragging

`drag` reports where a point was dragged to; let it move a control, and the demo stays usable from
the keyboard and has one source of truth:

```js
import { $, bind, set, values } from 'js/demo/ui';
import { drag, plot } from 'js/demo/plot';

bind(root, ({ z }) => plot(svg, view).clear().axes().fn(sigmoid).point(z, sigmoid(z)));
drag(svg, {
  points: () => { const { z } = values(root); return [[z, sigmoid(z)]]; },
  move: (i, x) => set(root, 'z', x),
});
```

A `y` of `null` lets the reader take hold anywhere along that `x`, as in the activation explorer. A
finger that isn't on a point scrolls the page as usual.

### Drawings inside a demo

Draw the stage in Kinema (or by hand), paste it in with `data-svg`, and write only what responds.

**A slider that plays an animation.** One parameter swept from one end to the other is an animation
whose time is the slider, so record it in Kinema at an even pace:

```js
import { player } from 'js/demo/player';
const p = player($(root, 'svg'));
bind(root, ({ t }) => p.seek(t * p.duration));     // <input type="range" name="t" min="0" max="1" step="0.005">
```

**Marks over a still.** `plotOn` needs to know the axes' ranges and where they are in the drawing
(left, top, right, bottom, in `viewBox` units). A drawing can carry that itself, as
`data-axes='{"main": {"x": [-4, 4], "y": [-1, 3], "box": [64, 34, 664, 334]}}'`:

```js
const p = plotOn(svg, { x: [-4, 4], y: [-1, 3], box: [64, 34, 664, 334] });
p.clear().vline(x).point(x, relu(x), { color: 'kn-sky' });   // clear() leaves the drawing alone
p.put($(svg, '[data-name=ball]'), x, relu(x));                // a part of the drawing, moved
```

A part can be moved or recoloured only if the drawing doesn't animate it too. A moving drawing that
the demo doesn't take over with `player` plays and loops as it would on the page.

### Formulas

Math that doesn't change belongs in the Markdown around the demo, where it is rendered at build time
and costs nothing. A formula the demo writes as it runs ("σ(1.25) = 0.777") goes through `tex`:

```js
import { tex } from 'js/demo/tex';
tex($(root, '[data-formula]'), String.raw`\sigma(${z.toFixed(2)}) = ${y.toFixed(3)}`, { display: true });
```

- Write TeX in `` String.raw`…` ``, so a backslash is written once. In a normal string `\t` becomes
  a tab.
- The site's macros (`\R`, `\argmax` …) work here too.
- A formula that doesn't parse shows in red instead of stopping the demo.
- The cost: the first demo with a live formula that a reader meets downloads KaTeX's script, 272 KB
  (76 KB compressed). It is fetched once per page however many demos use it, and the browser keeps
  it for later pages. Its styles and fonts are on every page already.
- Re-render only when the formula's text has changed, not on every frame.

### Animation

```js
import { loop, actions } from 'js/demo/ui';
const anim = loop(root, (dt) => { /* advance by dt seconds, then draw */ });
actions(root, { play(button) { button.setAttribute('aria-pressed', anim.toggle()); } });
```

A loop starts stopped, with a Play button for the reader. `loop(root, step, { autoplay: true })`
starts it at once, except for readers whose system asks for less motion. It pauses by itself while
the demo is scrolled out of view. Animation that runs by itself and needs no controls is often
better as an animated [drawing](#drawings).

### On phones

A demo is about 340px wide on a phone. Check it at that width (`hugo server`, and the browser's
device view).
- **Controls**: rows of controls wrap; a slider's label takes a full line; inputs and buttons grow
  for fingers.
- **Plots**: keep the `viewBox` about 560 wide. `plot()` enlarges its text on a narrow screen so
  numbers stay legible; text you draw by hand doesn't grow.
- **Tables**: keep them to four or five columns.

### Search, no JavaScript, failures

- **Search**: the demo's box is left out of the search index, so its labels and numbers don't fill
  the excerpts. Say what the demo shows in the text around it.
- **No JavaScript**: the box says "This demo needs JavaScript". Keep the idea in the prose, so the
  page stands without the demo.
- **At build time**: a missing `.html` or `.js`, a script with no `export default`, or a script
  esbuild can't build stops the build with the page, line and problem, as a broken link does (a
  warning on drafts).
- **In the browser**: a demo that throws shows "This demo could not start." in its box, and the rest
  of the page carries on. On `hugo server` the notice includes the error, and the full error is in
  the browser console.

### Adding to the library

- **A helper more than one demo can use**: put it in the fitting file of
  `themes/rb/assets/js/demo/` (or a new file there), `export` it, and give it a comment saying what
  it takes and returns. Keep it general: it takes elements or numbers as arguments and doesn't
  reach into the page. Then add it to the map above.
- **A helper only one demo uses**: put it in that demo's own file, or in a file beside it, imported
  with `'./…'`.
- **Styles** for the box and the classes above are in `themes/rb/assets/scss/_demo.scss`. Style
  something only one demo has with a `style` attribute, or add a class there.
- **The pieces that run it**, which a demo never needs to touch:
  - `layouts/_shortcodes/demo.html` pastes the markup into the box and builds the script.
  - `assets/js/figures.js` runs the animated drawings outside demos, on pages that have one.
  - `assets/js/demo/run.js` starts each box. `layouts/baseof.html` adds it only to pages with a
    demo, along with KaTeX's address and the macros.

## Checks

The build is the check: broken math, a glossary term with no entry on a published page, a link to a
page that does not exist, a missing image or drawing, or a broken demo stops it with the file and
line. On a draft, all but broken math are only warnings, so you can write first and add the entry
later.
