# bitanon.dev

Portfolio and documentation hub for the [bitanon](https://github.com/bitanon)
open-source Dart packages: **convertlib**, **hashlib** and **cipherlib**.

Built with [Astro](https://astro.build), [Starlight](https://starlight.astro.build)
and [Tailwind CSS](https://tailwindcss.com). Deployed to GitHub Pages.

## How it works

Nothing about the libraries is written by hand here. At build time,
`scripts/sync.mjs` clones every repo in [`projects.config.mjs`](projects.config.mjs)
and pulls live stats from pub.dev, then generates:

- `/` — the landing page (`src/pages/index.astro`)
- `/<project>/` — an overview with highlights, quickstart, benchmark charts,
  capabilities and the latest release (`src/pages/[slug]/index.astro`)
- `/<project>/guide/`, `/benchmarks/`, `/changelog/` and one page per file in
  the library's `docs/` folder (Starlight, generated into `src/content/docs/`)

The site rebuilds when a library is released, nightly, and on pushes here. See
[docs/library-integration.md](docs/library-integration.md) for the token and the
workflow snippet each library needs.

## Adding a project

Add one entry to `projects.config.mjs`:

```js
{
  slug: 'newlib',
  name: 'newlib',
  repo: 'bitanon/newlib',
  category: 'Something',
  accent: '#ff5c8a',
  glyph: 'N',
},
```

It must be published on pub.dev under the same name (or set `pubPackage`).

## Development

```sh
npm install
npm run dev        # sync + dev server on http://localhost:4321/portfolio/
npm run build      # sync + static build into dist/
```

Set `LOCAL_REPOS_DIR=..` to read sibling checkouts instead of cloning, for
previewing unreleased README or docs changes. Set `BASE_PATH=` (empty) to serve
from `/`.
