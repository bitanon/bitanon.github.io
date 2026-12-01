# Keeping the site in sync with library releases

The site never stores library content. Every build clones each repo listed in
`projects.config.mjs` and reads `README.md`, `CHANGELOG.md`, `BENCHMARK.md` and
`docs/**/*.md`, then pulls version, likes, pub points, downloads and platforms
from the pub.dev API.

Syncing needs nothing in the project repos: no workflow step, no token. Adding
a project to `projects.config.mjs` is enough for it to stay in sync.

A build runs when:

| Trigger | When |
| --- | --- |
| `schedule`, every 30 min | Only if a project changed (see below) |
| `schedule`, nightly 03:17 UTC | Always, to refresh pub.dev likes, points and downloads |
| `push` to `main` | Changes to this repo |
| `workflow_dispatch` | Manually, from the Actions tab |

## How change detection works

`scripts/fingerprint.mjs` records, for each project, the latest version (pub.dev,
or the latest GitHub release for `registry: 'none'`) and the git ids of
`README.md`, `CHANGELOG.md`, `BENCHMARK.md` and the `docs/` folder on the
default branch. That is two small API calls per project, with no cloning.

Every build publishes that fingerprint as `https://bitanon.dev/sync-state.json`.
The 30-minute `check` job in `.github/workflows/deploy.yml` computes a fresh one
and starts a build only when the two differ. So a release shows up on the site
within about 30 minutes plus build time, and a docs edit on a default branch
does too. Code-only commits to a project don't trigger a build.

The fingerprint is taken before the sync, so a change that lands while a build
is running is caught by the next check rather than missed.

If `scripts/sync.mjs` starts reading another file from the project repos, add it
to `pageFiles` in `scripts/fingerprint.mjs`.

GitHub turns off scheduled workflows in a public repo after 60 days without
commits. If that happens, re-enable the workflow from the Actions tab.

## One-time setup

### Enable GitHub Pages

In **bitanon/bitanon.github.io → Settings → Pages**, set **Source** to **GitHub Actions**.
Then set **Custom domain** to `bitanon.dev` (see [Custom domain](#custom-domain)).
The site is served at `https://bitanon.dev/`.

## Writing docs for the site

- `README.md` becomes the project's **Guide** page. Its `## Highlights` section
  becomes the highlight cards (bullets as `- **Title**: text`, or a table with a
  bold title column), the first ` ```dart ` block under `## Quickstart` is the
  featured example, and the `## Supported …` section is shown on the overview.
- Any `docs/*.md` file becomes an extra page in the sidebar. Optional
  frontmatter: `title`, `description`, `order`. Without a title, the first `# H1` is used.
- Relative links to repo files are rewritten to GitHub; links between `docs/`
  files stay on the site.
- `BENCHMARK.md` comparison tables feed the performance charts. Rows to
  feature can be pinned with `featuredBenchmarks` in `projects.config.mjs`.

## Custom domain

The site is served from GitHub Pages at `https://bitanon.dev/`, with no proxy in front.

1. In **Settings → Pages → Custom domain**, enter `bitanon.dev` and enable **Enforce HTTPS** once the certificate is issued.
2. At the DNS provider, add `A` records for `@` pointing to `185.199.108.153`,
   `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (and optionally a
   `CNAME` for `www` → `bitanon.github.io`).
3. The site URL (`https://bitanon.dev`) and base path (`/`) are fixed in
   `astro.config.mjs`, and `public/CNAME` holds `bitanon.dev`. GitHub redirects
   `bitanon.github.io` to the domain.
