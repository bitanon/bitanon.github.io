# Keeping the site in sync with library releases

The site never stores library content. Every build clones each repo listed in
`projects.config.mjs` and reads `README.md`, `CHANGELOG.md`, `BENCHMARK.md` and
`docs/**/*.md`, then pulls version, likes, pub points, downloads and platforms
from the pub.dev API.

A build runs when:

| Trigger | When |
| --- | --- |
| `repository_dispatch` (`library-released`) | A library's release workflow finishes publishing |
| `schedule` | Nightly at 03:17 UTC, picks up pub.dev stats and doc edits on default branches |
| `push` to `main` | Changes to this repo |
| `workflow_dispatch` | Manually, from the Actions tab |

## One-time setup

### 1. Enable GitHub Pages

In **bitanon/bitanon.github.io → Settings → Pages**, set **Source** to **GitHub Actions**.
Then set **Custom domain** to `bitanon.dev` (see [Custom domain](#custom-domain)).
The site is served at `https://bitanon.dev/`.

### 2. Create the dispatch token

Library repos need a token that may send events to this repo.

1. Go to **GitHub → Settings → Developer settings → Fine-grained personal access tokens → Generate new token**.
2. Resource owner: **bitanon**. Repository access: **Only select repositories → bitanon/bitanon.github.io**.
3. Repository permissions: **Contents: Read and write** (required by the `dispatches` endpoint). Nothing else.
4. Pick an expiry and note it down; the notify step fails loudly once it expires.
5. Save it as a secret named `PORTFOLIO_DISPATCH_TOKEN`, either once as an
   **organization secret** (bitanon → Settings → Secrets and variables → Actions)
   shared with `hashlib`, `convertlib` and `cipherlib`, or in each library repo.

### 3. Add the notify step to each library's release workflow

Append this step to the job that runs `dart pub publish` in
`.github/workflows/release.yml` (after the publish step):

```yaml
      - name: Notify bitanon.dev portfolio
        if: success()
        continue-on-error: true # never fail a release because the site did not rebuild
        env:
          TOKEN: ${{ secrets.PORTFOLIO_DISPATCH_TOKEN }}
        run: |
          curl -fsS -X POST \
            -H "Accept: application/vnd.github+json" \
            -H "Authorization: Bearer $TOKEN" \
            https://api.github.com/repos/bitanon/bitanon.github.io/dispatches \
            -d '{"event_type":"library-released","client_payload":{"repo":"${{ github.repository }}","version":"${{ github.ref_name }}"}}'
```

pub.dev can take a minute to show a new version. If the site still shows the
old version, the nightly build catches up; to be safe you can add `sleep 60`
before the `curl`.

### Optional: rebuild on docs changes

To update the site as soon as README or `docs/` change on the default branch
(without waiting for a release or the nightly build), add a small workflow to
the library:

```yaml
name: Notify portfolio
on:
  push:
    branches: [master] # `main` for cipherlib
    paths: ['README.md', 'CHANGELOG.md', 'BENCHMARK.md', 'docs/**']
jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - env:
          TOKEN: ${{ secrets.PORTFOLIO_DISPATCH_TOKEN }}
        run: |
          curl -fsS -X POST -H "Accept: application/vnd.github+json" \
            -H "Authorization: Bearer $TOKEN" \
            https://api.github.com/repos/bitanon/bitanon.github.io/dispatches \
            -d '{"event_type":"library-released","client_payload":{"repo":"${{ github.repository }}","version":"docs"}}'
```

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
