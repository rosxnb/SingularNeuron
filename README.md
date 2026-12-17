# SingularNeuron

A website where I publish explanations of ideas in machine learning, language and computer systems,
written the way I understand them and picture them. I write mainly to learn: putting an idea into my own
words, examples and figures is how I find out whether I really understand it. The pages stay up in case
they help someone else along the way.

The site has three kinds of pages:

- **Books** teach a topic in order, chapter by chapter, grouped into parts.
- **Readings** walk through research papers: one paper on its own, or several papers on the same idea,
  opened by a synthesis of what they share and what each one added.
- **Glossary** entries each explain one small concept. Chapters and readings link to them, and pointing at
  a linked term shows its definition without leaving the page.

The site is built with [Hugo](https://gohugo.io) and hosted on Cloudflare Pages.

## Layout

```
content/books/<book>/_index.md               a book; `parts` names and describes its parts
content/books/<book>/<chapter>/index.md      a chapter, with its images and files beside it
content/readings/<paper>/index.md            a reading of one paper, with a [paper] block
content/readings/<set>/_index.md             a reading of several papers; its text is their synthesis
content/readings/<set>/<paper>/index.md      one paper of that reading
content/glossary/<term>/index.md             one concept; the folder name is the term's key
archive/                                     unpublished drafts kept for reference
themes/rb/                                   layouts, styles and scripts
```

## Writing

### New pages

```sh
hugo new --kind book     books/probability
hugo new --kind chapter  books/nlp/attention
hugo new --kind paper    readings/attention-2017               # one paper on its own
hugo new --kind reading  readings/bleu                         # several papers, with a synthesis
hugo new --kind paper    readings/artificial-neuron/hebb-1949  # one paper of that set
hugo new --kind glossary glossary/softmax
```

Every page is a folder: its images, code files and other files go beside its `index.md`.

### Front matter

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

### Markdown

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
  at build time. A `$$…$$` block is a build error.
- **Code**: a fenced block with its language, e.g. ` ```python `. It gets a language label and a copy
  button. Options go after the language: ` ```cpp {linenos=table, hl_lines=[2, "5-7"], linenostart=10} `.
- **Diagrams**: a fenced block that starts with ` ```mermaid `.
- **Images**: `![What it shows](figure.png)` for a file beside the page. Use `fig` (below) for a
  caption or a smaller size. A missing file stops the build, as a broken link does.
- **Drawings**: keep the SVG beside the page and write `![What it shows](drawing.svg)`, or `fig` for
  a caption. The build pastes the file into the page instead of linking it as an image, so the note
  stays clean while the drawing behaves as if written inline:
  - Colour it with the theme's colours, so it follows the dark theme. Put them in `style`, which
    works in every browser (`var()` inside an attribute such as `fill="…"` does not everywhere):
    `<path style="stroke: var(--red)" …>`. A hex colour stays as it is in both themes. Text and
    shapes with no fill take the text colour (`currentColor`).
    - ink: `--text`, `--text-secondary`, `--text-tertiary` (axes, labels)
    - lines: `--border` (grid), `--border-strong`
    - fills: `--bg-elevated` (the card, nodes), `--bg-secondary`, `--bg-tertiary`
    - hues: `--accent` (blue), `--term` (green), `--paper` (plum), `--amber`, `--red`, `--violet`
    - pale washes of a hue: `--accent-muted`, `--term-muted`, `--callout-danger` (red)
    - `--note`: the yellow of a note stuck on the drawing
  - Animations in it run (`<animate>`, CSS).
  - Its ids get a prefix, and references to them follow (`url(#…)`, `href="#…"`, `begin="grow.end"`),
    so two drawings on a page can both have `id="arrow"`. Write ids without hyphens if an animation
    refers to them (`grow_in`, not `grow-in`): browsers misread `grow-in.end`.
  - A `<style>` in the file reaches the whole page once pasted in: prefix its class names.
  - Keep its `viewBox`; it scales down to fit the column.
- **Also**: tables, footnotes (`text[^1]` … `[^1]: note`), task lists (`- [ ] item`),
  `~~strikethrough~~`, and raw HTML.

### Shortcodes

```text
{{< callout type="tip" title="Optional title" >}}
A highlighted aside in Markdown. type: note (default), tip, warning or danger.
{{< /callout >}}

{{< fold summary="Why does this hold?" >}}
A detail the reader can skip, collapsed under that line. Add open="true" to start it open.
Folds may sit inside list items.
{{< /fold >}}

{{< fig src="figure.png" alt="What it shows" caption="Caption, *Markdown* allowed" class="fig--medium" >}}
class: fig--small (400px), fig--medium (600px) or fig--full. alt, caption and class are optional.
An .svg src is pasted into the page, as for ![…](drawing.svg).

{{< context "/books/nlp/transformer" >}}
In a glossary entry: what the term means in one chapter or paper, as opposed to in general.
It shows under "In context" on the entry, headed by that page, and in the term's hover card
only on that page.
{{< /context >}}
```

In a glossary entry, write the general meaning as the body, and anything that only holds in one
chapter or paper in a `context` note for that page. "In context" also lists, without a note, every
other page that links the term.

### Checks

The build is the check: broken math, a glossary term with no entry on a published page, or a link to
a page that does not exist stops it with the file and line. On a draft, a missing glossary entry or
link target is only a warning, so you can write first and add the entry later.

## Running locally

```sh
hugo server          # live preview, drafts with -D; no search index
./search-server.sh   # production build with search, at http://localhost:3000
```

## Deploying

Every push builds the site. `main` deploys to production, other branches to
`https://<branch>.singularneuron.pages.dev` (drafts included, not indexed). Deploys need the
repository secrets `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID`;
without them the workflow builds and skips the upload.
