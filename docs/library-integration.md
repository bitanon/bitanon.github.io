# Keeping the site in sync with library releases

The site never stores library content. Every build clones each repo listed in
`projects.config.mjs` and reads `README.md`, `CHANGELOG.md`, `BENCHMARK.md`,
`pubspec.yaml` (for its `screenshots`) and the guides folder (`docs/**/*.md`,
or the project's `docsDir`), then pulls version, likes, pub points, downloads
and platforms from the pub.dev API.

Syncing needs nothing in the project repos: adding a project to
`projects.config.mjs` is enough for it to stay in sync. A release reaches the
site within minutes when the project's release workflow also starts a build
([Rebuild on release](#rebuild-on-release)).

A build runs when:

| Trigger | When |
| --- | --- |
| `workflow_dispatch` | A project publishes a release ([Rebuild on release](#rebuild-on-release)), or by hand from the Actions tab |
| `schedule`, every 30 min | Only if a project changed (see below) |
| `schedule`, nightly 03:17 UTC | Always, to refresh pub.dev likes, points and downloads |
| `push` to `main` | Changes to this repo |

## Rebuild on release

Each project's release workflow ends by starting this repo's `deploy.yml`:

| Project | Where | Runs |
| --- | --- | --- |
| convertlib, hashlib, cipherlib, openzl, microbench | `site` job in `.github/workflows/release.yml` | After the pub.dev publish, once the pub.dev API lists the new version (at most 10 minutes) |
| Authenticator | `.github/workflows/site.yml` | When a release draft is published |

It sends one `workflow_dispatch` with the `SITE_DISPATCH_TOKEN` organization
secret ([Create the dispatch token](#create-the-dispatch-token)). It never
fails a release: without the secret it only warns, and a failed dispatch
fails only its own job. The scheduled check then picks the release up.

A new pub.dev package copies the `site` job from any library's `release.yml`
and changes the package name in the pub.dev URL. A project versioned by GitHub
releases copies Authenticator's `site.yml`. Every project needs the secret
shared with it.

## How change detection works

`scripts/fingerprint.mjs` records, for each project, the latest version (pub.dev,
or the latest GitHub release for `registry: 'none'`) and the git ids of
`README.md`, `CHANGELOG.md`, `BENCHMARK.md` and the `docs/` folder on the
default branch. That is two small API calls per project, with no cloning.

Every build publishes that fingerprint as `https://bitanon.dev/sync-state.json`.
The 30-minute `check` job in `.github/workflows/deploy.yml` computes a fresh one
and starts a build only when the two differ. Code-only commits to a project
don't trigger a build.

GitHub starts scheduled runs late, or skips them, when it is busy, sometimes
for hours. So the check is how docs edits on a default branch reach the site,
and a fallback for releases whose own dispatch failed.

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

### Create the dispatch token

The projects' release workflows need a token that may start this repo's
workflows.

1. Go to **GitHub → Settings → Developer settings → Fine-grained personal
   access tokens → Generate new token**.
2. Resource owner: **bitanon**. Repository access: **Only select
   repositories → bitanon/bitanon.github.io**.
3. Repository permissions: **Actions: Read and write**. Nothing else.
4. Pick an expiry and note it down. Once it expires, the dispatch fails (the
   release itself still succeeds) and releases wait for the scheduled check.
   If bitanon requires approval for fine-grained tokens, approve it under
   **bitanon → Settings → Personal access tokens → Pending requests**.
5. Save it as an organization secret shared with the tracked projects:

   ```sh
   gh auth refresh -h github.com -s admin:org
   gh secret set SITE_DISPATCH_TOKEN --org bitanon \
     --repos convertlib,hashlib,cipherlib,openzl,microbench,authenticator
   ```

   `gh secret set` reads the token from a prompt, so it stays out of the
   shell history.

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
