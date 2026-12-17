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
themes/rb/assets/js/demo/                    the shared library for demos (WRITING.md, "Demos")
```

## Writing

How to write for the site is in **[WRITING.md](WRITING.md)**: new pages, front matter, Markdown
(links, math, code, images), SVG drawings, shortcodes, interactive demos and their shared library,
and the checks the build runs.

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
