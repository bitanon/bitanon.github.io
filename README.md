# bitanon.dev

Home of [Bitanon](https://github.com/bitanon) open-source projects, with docs
synced from each project. Today that is five Dart packages (**convertlib**,
**hashlib**, **cipherlib**, **openzl** and **microbench**), the
**Cipherglass** command line tool and the **Authenticator** app; the registry
is built for any kind of project.

- A page for every project, with its screenshots, guides, changelog and
  benchmarks
- Docs synced from each project's repository, never copied by hand
- API reference for every Dart package, in the site's own theme
- A blog with a post for every release, and an RSS feed
- Bitanon Toolbox: hash, encode and encrypt in the browser
- Light and dark themes, site-wide search and social cards

Built with [Astro](https://astro.build), [Starlight](https://starlight.astro.build)
and [Tailwind CSS](https://tailwindcss.com). Deployed to GitHub Pages.

## How it works

Nothing about the libraries is written by hand here. At build time,
`scripts/sync.mjs` clones every repo in [`projects.config.mjs`](projects.config.mjs)
and pulls live stats from pub.dev, then generates:

- `/` — the brand homepage: the Toolbox, then apps and tools, then packages
  (`src/pages/index.astro`), with the project logos from
  [`brand/`](brand/README.md)
- `/<project>/` — an overview with highlights, quickstart, benchmark charts,
  guides, capabilities and the latest release (`src/pages/[slug]/index.astro`).
  Of the README's pictures it shows only an animated demo GIF. When the
  README's demo picture is the output of a program (its caption links an
  `example/*.dart` file), `scripts/apidocs.mjs` runs that program from the
  published package and the page shows what it prints, as text in a terminal
- `/<project>/guide/`, `/benchmarks/`, `/changelog/` and one page per file in
  the library's guides folder, `docs/` unless the project sets `docsDir`
  (Starlight, generated into `src/content/docs/`)
- `/<project>/api/` — the API reference, generated with `dart doc` from the
  version published on pub.dev (`scripts/apidocs.mjs`) and given the site
  header and theme after the build (`src/integrations/api-docs.mjs`). Its
  canonical URLs point at pub.dev, and library and top-level symbol pages are
  in the site search. Needs a Dart SDK on `PATH`; without one, local builds
  link to pub.dev instead (CI fails)
- `/blog/` — news and release notes, with an RSS feed at `/blog/rss.xml`.
  Every CHANGELOG release published on or after `site.blog.releasesSince` gets
  a post, dated by its pub.dev (or GitHub) release. Hand-written posts are
  markdown files in `src/content/blog/` with `title`, `description`, `date`
  and optional `project` front matter; `draft: true` posts show only in
  `npm run dev` or a build with `SHOW_DRAFTS=1` (`src/lib/blog.ts`)
- `/llms.txt` and `/llms-full.txt` — the docs for AI tools: an index in the
  [llmstxt.org](https://llmstxt.org) format, and the text of every guide in one
  file (`src/lib/llms.ts`)
- `/og/<page>.png` — a 1200×630 social preview card for every page above,
  rendered with Satori and sharp (`src/lib/og.ts`, `src/pages/og/[...key].png.ts`)
  and wired into the `og:image` / `twitter:image` tags

The site rebuilds when a project is released, when a project's docs change,
nightly, and on pushes here. See
[docs/library-integration.md](docs/library-integration.md) for the token and the
release job each project needs.

## Adding a project

Add one entry to `projects.config.mjs`. A pub.dev package:

```js
{
  slug: 'newlib',
  name: 'newlib',
  repo: 'bitanon/newlib',
  kind: 'library',
  languages: ['Dart'],
  tags: ['Networking'],
  category: 'Something',
  accent: '#ff5c8a',
  glyph: 'N',
},
```

Anything else (an app, a CLI, a package in another language) sets
`registry: 'none'`; its version then comes from the latest GitHub release:

```js
{
  slug: 'newapp',
  name: 'New App',
  repo: 'bitanon/newapp',
  kind: 'app',
  languages: ['Kotlin'],
  tags: ['Productivity'],
  registry: 'none',
  platforms: ['android'],
  homepage: 'https://play.google.com/store/apps/details?id=…',
  install: 'brew install newapp', // optional
  status: 'beta',
  accent: '#38bdf8',
  glyph: 'A',
},
```

The homepage puts libraries and pub.dev packages under "Packages for
developers" and everything else under "Apps and tools". Related packages can
share a `collection` to get a row of their own. A project shows its `icon`, an
image in its own repository, or else the mark drawn in
[`brand/`](brand/README.md); with neither it shows its `glyph`.

## Announcing new posts

`.github/workflows/announce.yml` posts every new blog entry (release notes and
articles) from the live feed to Bluesky and Mastodon, after each deploy and
every 6 hours (`scripts/announce.mjs`). A platform runs only when its repo
secrets are set:

| Platform | Secrets |
| --- | --- |
| Bluesky | `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` (an app password, not the account password) |
| Mastodon | `MASTODON_URL` (the instance, e.g. `https://fosstodon.org`), `MASTODON_TOKEN` (an access token with `write:statuses`) |

What has been posted is recorded in `posted.json` on the `announce-state`
branch, so nothing goes out twice. The first run on a platform posts nothing:
it marks every post already in the feed as announced. Posts older than 7 days
are never announced. Run the workflow by hand (Actions > Announce new posts >
Run workflow) with **dry run** ticked to see what would be posted; locally:
`node scripts/announce.mjs --dry-run --state /tmp/posted.json`. Hashtags come
from `site.announce.hashtags` in `projects.config.mjs`.

## Development

```sh
npm install
npm run dev        # sync + dev server on http://localhost:4321/
npm run build      # sync + static build into dist/
```

Set `LOCAL_REPOS_DIR=..` to read sibling checkouts instead of cloning, for
previewing unreleased README or docs changes. Set `BASE_PATH=/some/path/` to serve
from a sub-path instead of `/`.
