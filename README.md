# Singular Neuron

Source of [singularneuron.pages.dev](https://singularneuron.pages.dev): books, paper series and a
glossary on machine learning, language and computer systems. Built with [Hugo](https://gohugo.io)
(extended, 0.165.0) and deployed to Cloudflare Pages by `.github/workflows/deploy.yml`.

## Layout

```
content/books/<book>/_index.md               a book; `parts` names and describes its parts
content/books/<book>/<chapter>/index.md      a chapter, with its images and files beside it
content/series/<series>/_index.md            a series; its text is the synthesis of the papers
content/series/<series>/<paper>/index.md     one paper walkthrough, with a [paper] block
content/glossary/<term>/index.md             one concept; the folder name is the term's key
archive/                                     unpublished drafts kept for reference
themes/rb/                                   layouts, styles and scripts
```

## Writing

```sh
hugo new --kind chapter  books/nlp/attention
hugo new --kind paper    series/artificial-neuron/hebb-1949
hugo new --kind glossary glossary/softmax
hugo new --kind book     books/probability
hugo new --kind series   series/bleu
```

- Link a glossary term with `[softmax](g:softmax)`; readers see its definition on hover.
- Link another page relatively, e.g. `[MLP](../mlp/)`, and files in the bundle by name.
- Math: `$…$` inline and `$$…$$` display, rendered to HTML at build time.

The build is the check: broken math, a glossary term with no entry on a published page, or a link to
a page that does not exist stops it with the file and line.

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
