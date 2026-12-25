#!/usr/bin/env node
// Pulls every project's content into the site at build time.
//
// For each entry in projects.config.mjs it:
//   1. Shallow-clones the repo (README, CHANGELOG, BENCHMARK, docs/), or reads
//      a local checkout when LOCAL_REPOS_DIR is set (handy for previews).
//   2. Fetches version / likes / pub points / downloads / platforms from pub.dev
//      (registry 'pub'), or the latest GitHub release (registry 'none').
//   3. Fetches stars from the GitHub API. Usage stats (likes, pub points,
//      downloads, stars) soft-fail: the build goes on and the site hides them.
//   4. Writes Starlight pages to src/content/docs/<slug>/ and the overview data
//      to src/data/generated/projects.json.
//   5. Turns each released CHANGELOG entry (dated by its pub.dev or GitHub
//      release) into a blog post in src/data/generated/releases.json.
//
// Hard failures (missing README, pub.dev package API down) abort the build on purpose, so a
// broken sync never replaces the last good deployment.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import sharp from 'sharp';
import { collections, projects, site } from '../projects.config.mjs';
import { linkRfcsInMarkdown, markedRfc } from '../src/lib/rfc.mjs';

// Every RFC mention links to the Datatracker, in all HTML built here.
marked.use(markedRfc);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache', 'repos');
const docsOut = path.join(root, 'src', 'content', 'docs');
const dataOut = path.join(root, 'src', 'data', 'generated');
const localReposDir = process.env.LOCAL_REPOS_DIR
  ? path.resolve(process.env.LOCAL_REPOS_DIR)
  : null;
const githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const log = (...a) => console.log('[sync]', ...a);
const warn = (...a) => console.warn('[sync] warning:', ...a);

// ---------------------------------------------------------------- fetching --

async function fetchJson(url, { optional = false, headers = {} } = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'bitanon-portfolio-build', ...headers },
      });
      if (res.ok) return await res.json();
      if (res.status === 404 && optional) return null;
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      if (attempt === 3) {
        if (optional) {
          warn(`${url}: ${err.message}`);
          return null;
        }
        throw new Error(`Failed to fetch ${url}: ${err.message}`);
      }
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    .toString()
    .trim();
}

/**
 * Returns { dir, branch, sha, clone } for a project's repo checkout. A clone
 * is sparse: `fetchFiles` adds files beyond the pages to it.
 */
function checkout(project) {
  if (localReposDir) {
    const dir = path.join(localReposDir, project.repo.split('/')[1]);
    if (fs.existsSync(path.join(dir, 'README.md'))) {
      let branch = 'HEAD';
      let sha = '';
      try {
        sha = git(['rev-parse', 'HEAD'], dir);
        const remoteHead = git(
          ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'],
          dir,
        );
        branch = remoteHead.replace(/^origin\//, '');
      } catch {
        // Not fatal: links fall back to HEAD.
      }
      log(`${project.slug}: using local checkout ${dir}`);
      return { dir, branch, sha, clone: false };
    }
    warn(`${project.slug}: no local checkout in ${localReposDir}, cloning`);
  }

  const dir = path.join(cacheDir, project.slug);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(cacheDir, { recursive: true });
  const url = `https://github.com/${project.repo}.git`;
  git(['clone', '--depth=1', '--filter=blob:none', '--sparse', url, dir], root);
  const sparse = ['/*.md', '/pubspec.yaml', `/${docsDirOf(project)}/`];
  if (project.icon) sparse.push(`/${project.icon}`);
  git(['sparse-checkout', 'set', '--no-cone', ...sparse], dir);
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], dir);
  const sha = git(['rev-parse', 'HEAD'], dir);
  log(`${project.slug}: cloned ${project.repo}@${branch} (${sha.slice(0, 7)})`);
  return { dir, branch, sha, clone: true };
}

/** Adds repo files (such as screenshots, to read their size) to a sparse clone. */
function fetchFiles({ dir, clone }, files) {
  const paths = files.filter(Boolean).map((f) => `/${f.replace(/^\/+/, '')}`);
  if (!clone || !paths.length) return;
  try {
    git(['sparse-checkout', 'add', ...paths], dir);
  } catch (err) {
    warn(`could not fetch ${paths.join(', ')}: ${err.message}`);
  }
}

/**
 * The `screenshots` list of a pubspec.yaml, as [{ path, description }]: the
 * pictures pub.dev shows, each with its caption.
 */
function pubspecScreenshots(yaml) {
  const lines = (yaml ?? '').split(/\r?\n/);
  const start = lines.findIndex((l) => /^screenshots:\s*$/.test(l));
  if (start < 0) return [];
  const items = [];
  let item = null;
  let field = null;
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break; // the next top-level key
    if (!line.trim() || /^\s*#/.test(line)) continue;
    // An item has a path and a description; any other line continues one.
    const m = /^\s*(- )?\s*(description|path):\s*(.*)$/.exec(line);
    if (m) {
      if (m[1] || !item) items.push((item = {}));
      field = m[2];
      item[field] = /^[>|][-+]?$/.test(m[3]) ? '' : m[3];
    } else if (item && field) {
      item[field] = `${item[field]} ${line.trim()}`;
    }
  }
  const unquote = (s) => (s ?? '').trim().replace(/^(["'])([\s\S]*)\1$/, '$2');
  return items
    .map((i) => ({
      path: unquote(i.path).replace(/^\.?\//, ''),
      description: unquote(i.description) || null,
    }))
    .filter((i) => i.path);
}

/** "screenshots/showcase.png" -> "Showcase". */
const shotLabel = (file) =>
  capitalize(
    path.posix
      .basename(file)
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[-_]+/g, ' '),
  );

/**
 * Writes a project's logo as a 256 px PNG in public/marks/, where the site
 * serves it as the project mark: the `icon` in its checkout, or else the mark
 * this repo draws for it (brand/marks/<slug>.svg). Returns its site path, or
 * null without either.
 */
async function copyIcon(project, dir) {
  const own = project.icon && path.join(dir, project.icon);
  if (own && !fs.existsSync(own))
    warn(`${project.slug}: no icon at ${project.icon}`);
  const drawn = path.join(root, 'brand', 'marks', `${project.slug}.svg`);
  const from = [own, drawn].find((file) => file && fs.existsSync(file));
  if (!from) return null;
  const marks = path.join(root, 'public', 'marks');
  fs.mkdirSync(marks, { recursive: true });
  await sharp(from)
    .resize(256, 256, { fit: 'cover' })
    .png({ palette: true, quality: 90 })
    .toFile(path.join(marks, `${project.slug}.png`));
  return `marks/${project.slug}.png`;
}

/** The repo folder whose Markdown files become extra guide pages. */
const docsDirOf = (project) => project.docsDir || 'docs';

/** A README.md or index.md at the top of the docs folder indexes the guides. */
const isGuideIndex = (rel) => /^(readme|index)\.mdx?$/i.test(rel);

/**
 * Markdown inline text as plain text: links, code ticks and emphasis removed.
 * An underscore inside a word, as in `benchmark_harness`, stays.
 */
const plainText = (s) =>
  s
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '')
    .replace(/(^|[^\p{L}\p{N}])_+|_+(?=[^\p{L}\p{N}]|$)/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** The first prose paragraph of a page, as plain text (for descriptions). */
function firstParagraph(md) {
  for (const block of md.split(/\n\s*\n/)) {
    const b = block.trim();
    if (b && !/^(#|```|~~~|\||<|>|[-*+] |\d+\. |!\[)/.test(b))
      return plainText(b);
  }
  return null;
}

/** The first sentence of plain text, for a short blurb; the whole text if it has one sentence. */
const firstSentence = (s) =>
  s ? (/^.+?[.!?](?=\s+\p{Lu})/u.exec(s)?.[0] ?? s) : s;

/**
 * Reads a guide index (docs/README.md) written for GitHub: every link to a
 * Markdown page in it, in order, with
 * - group: the first column of its table row (e.g. "Beginner"), else the
 *   nearest heading above it, else null;
 * - description: the last column of its table row, or the text after the link
 *   in a list item, else null.
 */
function parseGuideIndex(md) {
  const entries = [];
  const seen = new Set();
  const linkRe =
    /\[([^\]]+)\]\(\s*<?(?:\.\/)?([^)\s>#]+\.mdx?)(?:#[^)\s>]*)?>?\s*\)/gi;
  let heading = null;
  let fence = false;
  for (const line of md.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence) continue;
    const h = /^#{2,4} (.+?)\s*#*\s*$/.exec(line);
    if (h) {
      heading = plainText(h[1]).replace(/^[^\p{L}\p{N}]+/u, '');
      continue;
    }
    const add = (file, group, description) => {
      if (
        /^(\.\.\/|\/)/.test(file) ||
        isGuideIndex(file) ||
        seen.has(file.toLowerCase())
      )
        return;
      seen.add(file.toLowerCase());
      entries.push({
        file,
        group: group || null,
        description: description || null,
      });
    };
    if (/^\s*\|/.test(line)) {
      const cells = line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim());
      const at = cells.findIndex((c) => new RegExp(linkRe.source, 'i').test(c));
      if (at < 0) continue;
      for (const m of cells[at].matchAll(linkRe)) {
        add(
          m[2],
          at > 0 ? plainText(cells[0]) : heading,
          at < cells.length - 1 ? plainText(cells[cells.length - 1]) : null,
        );
      }
      continue;
    }
    const item = /^\s*(?:[-*+]|\d+\.)\s+(.*)$/.exec(line);
    for (const m of line.matchAll(linkRe)) {
      const after = item
        ? plainText(line.slice(m.index + m[0].length)).replace(/^[\s:—–-]+/, '')
        : '';
      add(m[2], item ? heading : null, after || null);
    }
  }
  return entries;
}

/**
 * Without a guide index, the links into the docs folder in the README's
 * Documentation section set the guides' order, and the text after each link
 * becomes its blurb: "- [Accounts](docs/guide/accounts.md): codes and search".
 * Each entry's `file` is relative to the docs folder.
 */
function readmeGuideLinks(body, docsRel) {
  const prefix = `${docsRel.replace(/\/$/, '')}/`.toLowerCase();
  return parseGuideIndex(body ?? '')
    .filter((e) => e.file.toLowerCase().startsWith(prefix))
    .map((e) => ({
      file: e.file.slice(prefix.length),
      group: null,
      description: null,
      blurb: e.description && capitalize(e.description),
    }));
}

/**
 * Drops a closing navigation line such as
 * "[All guides](README.md) · Next: [Running benchmarks](running-benchmarks.md)".
 * On GitHub it is the only way between guides; on the site the sidebar and the
 * previous/next links at the foot of every page already do that job.
 */
function stripGuideNav(md) {
  const blocks = md.trimEnd().split(/\n\s*\n/);
  const last = blocks.at(-1) ?? '';
  const links = [
    ...last.matchAll(
      /\[[^\]]+\]\(\s*<?(?!https?:|#)[^)\s>]+\.mdx?(?:#[^)\s>]*)?>?\s*\)/gi,
    ),
  ];
  const rest = last
    .replace(/\[[^\]]+\]\([^)]*\)/g, '')
    .replace(/\b(next|previous|prev|back|up)\b\s*:?/gi, '');
  if (links.length && /^[\s·•|,–—-]*$/.test(rest))
    md = blocks.slice(0, -1).join('\n\n') + '\n';
  // A closing "Where to go next" section that only lists other guides.
  const next =
    /\n## [^\n]*\b(next|read next|see also)\b[^\n]*\n([\s\S]*)$/i.exec(md);
  if (next) {
    const items = next[2].trim().split(/\n(?=[-*+] )/);
    const onlyGuides = items.every((it) =>
      /^[-*+] \[[^\]]+\]\(\s*<?(?!https?:|#)[^)\s>]+\.mdx?(?:#[^)\s>]*)?>?\s*\)/i.test(
        it,
      ),
    );
    if (onlyGuides) md = md.slice(0, next.index) + '\n';
  }
  return md;
}

const readIf = (file) =>
  fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;

// --------------------------------------------------------------- markdown --

/**
 * A heading's anchor, as GitHub and Starlight make it: "## 🚀 Benchmarks" is
 * "-benchmarks", keeping the hyphen left by the space after the emoji.
 */
const slugify = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .trim()
    .toLowerCase()
    // \p{M} keeps the invisible selector of an emoji like 🏷️, as GitHub does.
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');

/** Heading text normalised for matching: no emoji/punctuation, lowercase. */
const norm = (s) =>
  s
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** Splits markdown into { preamble, sections: [{ title, level, body }] } on H2. */
function splitSections(md) {
  const lines = md.split('\n');
  const sections = [];
  const pre = [];
  let current = null;
  let fence = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && /^## (.+?)\s*#*\s*$/.exec(line);
    if (m) {
      current = { title: m[1], body: [] };
      sections.push(current);
    } else if (current) current.body.push(line);
    else pre.push(line);
  }
  return {
    preamble: pre.join('\n'),
    sections: sections.map((s) => ({
      ...s,
      key: norm(s.title),
      body: s.body.join('\n').trim(),
    })),
  };
}

const findSection = (sections, ...keys) =>
  sections.find((s) => keys.some((k) => s.key === k || s.key.startsWith(k)));

const BADGE_SRC =
  /shields\.io|badge|codecov\.io|pub\.dev\/packages\/[^/]+\/(score|popularity)/i;

/** Image sources in a markdown or HTML block. */
const imageSources = (b) => [
  ...[...b.matchAll(/<img\b[^>]*\bsrc=(["'])([^"']+)\1/gi)].map((m) => m[2]),
  ...[...b.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]),
];

/**
 * A README block that shows a picture rather than text: a screenshot or demo
 * GIF, alone or centred with a caption. Badge rows are not media.
 */
const isMediaBlock = (b) =>
  /^(<p\b|<div\b|<picture\b|<img\b|<a\b[^>]*>\s*<img\b|!\[)/i.test(b) &&
  imageSources(b).some((src) => !BADGE_SRC.test(src));

/** Width and height of a local PNG or GIF, read from its header, else null. */
function imageSize(file) {
  try {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(24);
    fs.readSync(fd, buf, 0, 24, 0);
    fs.closeSync(fd);
    if (buf.toString('ascii', 0, 3) === 'GIF')
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    if (buf.toString('ascii', 1, 4) === 'PNG')
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  } catch {
    // missing or unreadable
  }
  return null;
}

/**
 * The first demo picture in a README preamble, for the overview page:
 * { src, alt, caption, width, height } with `src` still relative to the repo.
 */
function preambleMedia(intro, dir) {
  const block = intro.split(/\n\s*\n/).find(isMediaBlock);
  if (!block) return null;
  const src = imageSources(block).find((s) => !BADGE_SRC.test(s));
  const tag =
    new RegExp(
      `<img\\b[^>]*src=(["'])${src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\1[^>]*>`,
      'i',
    ).exec(block)?.[0] ?? '';
  const alt =
    /\balt=(["'])([^"']*)\1/i.exec(tag)?.[2] ??
    /!\[([^\]]*)\]/.exec(block)?.[1] ??
    '';
  const caption = block.includes('<br')
    ? strip(block.slice(block.lastIndexOf('<br')).replace(/^<br\s*\/?>/i, ''))
    : '';
  const local = /^(https?:|data:|\/\/)/i.test(src)
    ? null
    : imageSize(path.join(dir, src));
  return {
    src,
    alt: strip(alt),
    caption: caption || null,
    program: demoProgram(block),
    width: local?.width ?? null,
    height: local?.height ?? null,
  };
}

/**
 * The Dart program a demo picture shows the output of, when its caption links
 * one ("The output of example/showcase_example.dart, as printed."), as a path
 * in the repository. scripts/apidocs.mjs runs it, so the overview page can
 * show the output as text instead of a picture of it.
 */
function demoProgram(block) {
  for (const m of block.matchAll(/\bhref=(["'])([^"']+)\1|\]\(\s*<?([^)\s>]+)/g)) {
    const href = m[2] ?? m[3];
    const file = /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[^/]+\/(.+)$/.exec(href)?.[1] ??
      (/^(https?:|mailto:|data:|\/\/|#)/i.test(href) ? null : href);
    const rel = file && path.posix.normalize(file.split('#')[0]).replace(/^\.\//, '');
    if (rel && /^example\/[\w./-]+\.dart$/.test(rel) && !rel.includes('..')) return rel;
  }
  return null;
}

/**
 * The first example run in a README, for the overview page's terminal: a
 * ```console block that starts with "$ command", then what it printed.
 */
function consoleExample(md) {
  const m = /^```console[^\n]*\n\$ ([^\n]+)\n([\s\S]*?)\n```[ \t]*$/m.exec(md);
  // A second "$" would be another command, not output.
  if (!m || /^\$ /m.test(m[2])) return null;
  return {
    src: null,
    alt: '',
    caption: null,
    program: null,
    width: null,
    height: null,
    command: m[1].trim(),
    output: m[2].trimEnd(),
  };
}

/**
 * The items of a README header's centred list line, such as
 * `<p align="center">AES &middot; ChaCha20 &middot; ML-KEM</p>`, as HTML-escaped
 * text. Empty when the header has none. A line that also holds the bold
 * tagline (microbench) keeps only the part after it.
 */
function headerList(md) {
  const block = md
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .find(
      (b) =>
        /^<p[^>]*align=/i.test(b) && /&middot;|·/.test(b) && !/<img\b/i.test(b),
    );
  if (!block) return [];
  const text = block.replace(/^[\s\S]*<\/b>/i, '');
  const esc = (t) =>
    t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return strip(text.replace(/&middot;|·/g, '\u0000'))
    .split('\u0000')
    .map((t) => t.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map(esc);
}

/** Removes title, badges and the header block from a README preamble. */
function cleanPreamble(md) {
  const blocks = md
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const dropped = blocks.map((b) => {
    if (isMediaBlock(b)) return false;
    if (/^# /.test(b)) return true;
    if (/^<h1/i.test(b)) return true;
    // A badge row: every line starts with a badge. Checked line by line, as
    // one regex over the block takes exponential time on a long row.
    const row = b.replace(/&rarr;/g, '');
    if (
      row.startsWith('[![') &&
      row.split('\n').every((line) => /^\s*(\[!\[|$)/.test(line))
    )
      return true;
    if (/^<p[^>]*align=/i.test(b) && /<(img|b|h1)|&middot;/i.test(b))
      return true;
    return false;
  });
  return blocks
    .filter((b, i) => {
      if (dropped[i]) return false;
      // "…is part of a family:" followed by a dropped badge row.
      if (/:\s*$/.test(b) && dropped[i + 1]) return false;
      return true;
    })
    .join('\n\n');
}

/** Normalizes a reference-link label as CommonMark does. */
const refLabel = (label) => label.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * The link reference definitions of a Markdown file ("[rfc8439]: https://..."),
 * as a Map from label to URL. A README keeps them at its end, which the guide
 * and the overview page leave out with the License section.
 */
function linkRefs(md) {
  const refs = new Map();
  for (const m of md.matchAll(/^ {0,3}\[([^\]\n]+)\]:[ \t]*<?([^\s>]+)>?/gm))
    if (!refs.has(refLabel(m[1]))) refs.set(refLabel(m[1]), m[2]);
  return refs;
}

/**
 * Turns "[text][label]" and "[label][]" into inline links with the URLs of
 * `refs`, so a part of a README renders its links without the definitions at
 * the end. Fenced code and code spans are left alone.
 */
function inlineRefs(md, refs) {
  if (!refs?.size) return md;
  return md
    .split(/(^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[ \t]*$|`[^`\n]*`)/m)
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(
            /(!?)\[((?:[^\[\]\n]|\[[^\]\n]*\])+)\]\[([^\]\n]*)\]/g,
            (m, bang, text, label) => {
              const url = refs.get(refLabel(label || text));
              return url ? `${bang}[${text}](${url})` : m;
            },
          ),
    )
    .join('');
}

/**
 * Rewrites links so content written for GitHub works on the site:
 * - relative files -> GitHub blob/raw URLs
 * - docs/*.md      -> sibling pages on the site (or the project's `docsDir`)
 * - #anchors that moved to another page (e.g. #benchmarks) -> that page
 * - "[text][label]" -> an inline link, when `ctx.refs` defines the label
 */
function rewriteLinks(md, ctx) {
  const {
    repo,
    branch,
    movedAnchors = {},
    fromDir = '',
    docsDir = 'docs',
    base = '../',
    refs,
  } = ctx;
  md = inlineRefs(md, refs);
  // A guide in the docs folder -> its page on the site, else null.
  const guidePage = (file, hash) => {
    if (!file.startsWith(`${docsDir}/`) || !/\.mdx?$/i.test(file)) return null;
    const rel = file.slice(docsDir.length + 1);
    // Starlight slugs each folder and file name: migrating-to-0.10.md is at
    // migrating-to-010/.
    const slug = isGuideIndex(rel)
      ? 'guides'
      : rel.replace(/\.mdx?$/i, '').split('/').map(slugify).join('/');
    return `${base}${slug}/${hash ? `#${hash}` : ''}`;
  };
  // A README links its guides on GitHub, so the links work on pub.dev too.
  const ownBlob = `https://github.com/${repo}/blob/`.toLowerCase();
  const fix = (url, isImage) => {
    if (url && !isImage && url.toLowerCase().startsWith(ownBlob)) {
      const [file, hash = ''] = url
        .slice(ownBlob.length)
        .replace(/^[^/]+\//, '')
        .split('#');
      return guidePage(file, hash) ?? url;
    }
    if (!url || /^(https?:|mailto:|data:|\/\/)/i.test(url)) return url;
    if (url.startsWith('#')) {
      const target = movedAnchors[url.slice(1)];
      return target ? (target.includes('?') ? target : `${target}${url}`) : url;
    }
    const [p, hash = ''] = url.split('#');
    const resolved = path.posix
      .normalize(path.posix.join(fromDir, p))
      .replace(/^\.\//, '');
    const page = guidePage(resolved, hash);
    if (page) return page;
    if (isImage)
      return `https://raw.githubusercontent.com/${repo}/${branch}/${resolved}`;
    return `https://github.com/${repo}/blob/${branch}/${resolved}${hash ? `#${hash}` : ''}`;
  };
  return linkRfcsInMarkdown(md)
    .replace(
      /(!?)\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(\s+"[^"]*")?\s*\)/g,
      (m, bang, text, url, title = '') =>
        `${bang}[${text}](${fix(url, !!bang)}${title})`,
    )
    .replace(
      /^(\s*\[[^\]]+\]:\s*)(\S+)/gm,
      (m, pre, url) => `${pre}${fix(url, false)}`,
    )
    .replace(
      /\b(href|src)=(["'])([^"']+)\2/g,
      (m, attr, q, url) => `${attr}=${q}${fix(url, attr === 'src')}${q}`,
    );
}

/**
 * Turns ```mermaid blocks into <pre class="mermaid"> elements, which
 * MermaidCharts.astro draws in the browser. Until then the source shows as
 * plain text.
 */
const mermaidToHtml = (md) =>
  md.replace(
    /^```mermaid[^\n]*\n([\s\S]*?)^```[ \t]*$/gm,
    (m, src) =>
      `<pre class="mermaid">${src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n$/, '')}</pre>`,
  );

const yamlString = (s) => JSON.stringify(String(s));

function frontmatter(fields) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') {
      lines.push(`${k}:`);
      for (const [k2, v2] of Object.entries(v))
        lines.push(`  ${k2}: ${typeof v2 === 'string' ? yamlString(v2) : v2}`);
    } else lines.push(`${k}: ${typeof v === 'string' ? yamlString(v) : v}`);
  }
  lines.push('---', '');
  return lines.join('\n');
}

// Tables go in a wrapper that scrolls sideways on narrow screens. The project page
// makes a wrapper keyboard-focusable only while it actually overflows.
const renderHtml = (md) =>
  md
    ? marked
        .parse(md, { gfm: true })
        .replace(/<table>/g, '<div class="table-scroll"><table>')
        .replace(/<\/table>/g, '</table></div>')
    : '';

// --------------------------------------------------------------- features --

/** Highlights as cards, from either a bullet list or a feature table. */
function parseHighlights(body) {
  if (!body) return [];
  const items = [];
  // "- **Title**: text" (may wrap over several indented lines)
  const bullets = body.split(/\n(?=- )/).filter((b) => b.startsWith('- '));
  for (const b of bullets) {
    const m = /^- \*\*(.+?)\*\*\s*[:—–-]?\s*([\s\S]*)$/.exec(
      b.replace(/\n\s+/g, ' ').trim(),
    );
    if (m) items.push({ title: m[1].replace(/[:.]$/, ''), body: m[2].trim() });
  }
  if (items.length) return items.map(cardHtml);
  // | icon | **Title** | text |
  for (const row of body.split('\n')) {
    const cells = row
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 2 || /^:?-+:?$/.test(cells[0]) || /^-+/.test(cells[1]))
      continue;
    const titleIdx = cells.findIndex((c) => /^\*\*.+\*\*$/.test(c));
    if (titleIdx < 0) continue;
    items.push({
      icon: titleIdx > 0 ? cells[0] : undefined,
      title: cells[titleIdx].replace(/\*\*/g, ''),
      body: cells.slice(titleIdx + 1).join(' '),
    });
  }
  return items.map(cardHtml);
}

/**
 * A README "Memory footprint" section, summed up for the overview page: the
 * text before the first point, the points' titles, and the first table. A
 * point is a paragraph that opens with a bold sentence ("**Importing costs
 * nothing.** The compiler..."). The guide keeps the whole section.
 * A table is { head, align, rows: [{ total, cells }] }. Each cell is a list
 * of lines (split at <br>), and a line that only lists code, such as
 * "`md5`, `sha1`", is { chips } instead of { html }.
 */
function parseMemory(body, ctx) {
  const intro = [];
  const points = [];
  let table = null;
  for (const block of rewriteLinks(body, ctx)
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)) {
    const lead = /^\*\*([^*]+?[.!?:])\*\*/.exec(block);
    if (lead) points.push(lead[1].replace(/[.:]$/, ''));
    else if (!points.length) intro.push(block);
    else if (/^\|/.test(block)) table ??= parseTable(block);
  }
  return { introHtml: renderHtml(intro.join('\n\n')), points, table };
}

/** A Markdown table as { head, align, rows }; see parseMemory. */
function parseTable(block) {
  const lines = block.split('\n').map((l) =>
    l
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((c) => c.trim()),
  );
  const align = lines[1].map((c) => (/-:$/.test(c) ? 'right' : 'left'));
  const cell = (c) =>
    c
      .split(/<br\s*\/?>/i)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) =>
        /^`[^`]+`(\s*,\s*`[^`]+`)*$/.test(t)
          ? { chips: [...t.matchAll(/`([^`]+)`/g)].map((m) => m[1]) }
          : { html: marked.parseInline(t) },
      );
  return {
    head: lines[0].map(plainText),
    align,
    rows: lines.slice(2).map((cells) => ({
      total: /^(every|all|total)\b/i.test(plainText(cells[0])),
      cells: cells.map(cell),
    })),
  };
}

const capitalize = (s) => s.replace(/^[a-z]/, (c) => c.toUpperCase());
const cardHtml = (h) => ({
  ...h,
  body: marked.parseInline(capitalize(h.body)),
});

// ------------------------------------------------------------- downloads --

/**
 * What a release file is, read from its name: the platform it runs on, the
 * kind of package, its architecture, and a rank (the lowest per platform is
 * the one to offer first). Null for files that aren't packages, such as
 * checksums and signatures.
 */
function describeAsset(name) {
  const n = name.toLowerCase();
  const ext = /\.(tar\.[gx]z|tgz|[a-z0-9]+)$/.exec(n)?.[1] ?? '';
  if (/^(sha\d*sums|checksums)|\.(sha\d+|sig|asc|pem|sbom|json|txt)$/.test(n))
    return null;
  const has = (re) => re.test(n);
  const platform =
    ext === 'apk' || ext === 'aab' || has(/android/)
      ? 'android'
      : ext === 'ipa' || has(/(^|[-_.])ios([-_.]|$)/)
        ? 'ios'
        : ext === 'dmg' || ext === 'pkg' || has(/macos|darwin|osx/)
          ? 'macos'
          : ['exe', 'msi', 'msix', 'appx'].includes(ext) ||
              has(/windows|(^|[-_.])win(32|64)?([-_.]|$)/)
            ? 'windows'
            : ['deb', 'rpm', 'appimage', 'flatpak', 'snap'].includes(ext) ||
                has(/linux/)
              ? 'linux'
              : has(/(^|[-_.])(web|wasm)([-_.]|$)/)
                ? 'web'
                : null;
  if (!platform) return null;
  const archive = ['zip', 'tar.gz', 'tar.xz', 'tgz'].includes(ext);
  const KINDS = {
    apk: 'APK',
    aab: 'App Bundle',
    ipa: 'IPA',
    dmg: 'Disk image',
    pkg: 'Installer',
    exe: 'Installer',
    msi: 'Installer',
    msix: 'Installer',
    appx: 'Installer',
    deb: 'Debian package',
    rpm: 'RPM package',
    appimage: 'AppImage',
    flatpak: 'Flatpak',
    snap: 'Snap',
    zip: 'ZIP',
  };
  let kind = KINDS[ext] ?? 'Archive';
  // A command line tool ships as the program itself: "tool-linux-amd64" has no
  // extension, and "tool-windows-amd64.exe" doesn't call itself an installer.
  if (!ext || (ext === 'exe' && !has(/setup|install/) && has(/windows[-_.](amd64|x64|x86[-_]64|arm64)\.exe$/)))
    kind = 'Program';
  // A desktop archive next to an installer runs without installing.
  if (archive && (platform === 'windows' || platform === 'linux'))
    kind = `Portable ${kind === 'ZIP' ? 'ZIP' : 'archive'}`;
  const arch = has(/arm64|aarch64/)
    ? 'ARM64'
    : has(/armv7|armeabi|armhf/)
      ? 'ARMv7'
      : has(/x86[-_]64/)
        ? 'x86-64'
        : has(/(^|[-_.])x64([-_.]|$)/)
          ? 'x64'
          : has(/amd64/)
            ? 'amd64'
            : has(/universal/)
              ? 'Universal'
              : null;
  const rank =
    (archive ? 2 : ['appimage', 'rpm', 'aab'].includes(ext) ? 1 : 0) +
    (platform === 'android' && arch !== 'ARM64' ? 0.5 : 0) +
    // Macs sold since 2020 have Apple silicon.
    (platform === 'macos' && kind === 'Program' && arch !== 'ARM64' ? 0.5 : 0);
  // A program's file name says "darwin-arm64"; people know what Mac they have.
  const ARCHS =
    platform === 'macos'
      ? { ARM64: 'Apple silicon', amd64: 'Intel' }
      : { amd64: 'x86-64' };
  return {
    platform,
    kind,
    arch: kind === 'Program' ? (ARCHS[arch] ?? arch) : arch,
    rank,
  };
}

/**
 * The packages of a GitHub release, grouped by platform in the order the
 * project lists its platforms, best first within each.
 */
function releaseDownloads(release, platforms) {
  const files = (release?.assets ?? [])
    .map((a) => ({
      name: a.name,
      url: a.browser_download_url,
      size: a.size,
      digest: a.digest ?? null,
      ...describeAsset(a.name),
    }))
    .filter((a) => a.platform);
  const order = (pl) => {
    const i = platforms.indexOf(pl);
    return i < 0 ? platforms.length : i;
  };
  const byPlatform = new Map();
  for (const f of files.sort(
    (a, b) =>
      order(a.platform) - order(b.platform) ||
      a.rank - b.rank ||
      a.name.localeCompare(b.name),
  )) {
    if (!byPlatform.has(f.platform)) byPlatform.set(f.platform, []);
    const { digest, rank, platform, ...file } = f;
    byPlatform.get(f.platform).push(file);
  }
  return [...byPlatform].map(([platform, files]) => ({ platform, files }));
}

/** Platform ids as a README names them in a table: "macOS", "Windows". */
const PLATFORM_IDS = {
  android: 'android',
  ios: 'ios',
  ipados: 'ios',
  macos: 'macos',
  mac: 'macos',
  windows: 'windows',
  linux: 'linux',
  web: 'web',
  browser: 'web',
};

/**
 * A README "Download" section: a table of platforms and their packages
 * ("| macOS | Universal ZIP and DMG |") becomes a line per platform, and the
 * text after the table becomes notes.
 */
function parseDownloadSection(body, ctx) {
  const packages = {};
  if (!body) return { packages, notesHtml: '' };
  const blocks = body.split(/\n\s*\n/).map((b) => b.trim());
  const at = blocks.findIndex((b) => /^\|/.test(b));
  for (const row of at < 0 ? [] : blocks[at].split('\n')) {
    const cells = row
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    const id =
      cells.length >= 2 &&
      PLATFORM_IDS[norm(plainText(cells[0])).replace(/\s/g, '')];
    if (id) packages[id] = plainText(cells[cells.length - 1]);
  }
  const notes =
    at < 0
      ? ''
      : blocks
          .slice(at + 1)
          .filter(Boolean)
          .join('\n\n');
  return { packages, notesHtml: renderHtml(rewriteLinks(notes, ctx)) };
}

// ------------------------------------------------------------- changelog --

/**
 * The changelog page's meta description: which versions it covers, for
 * search results ("Release notes for every hashlib version, 1.0.0 to 4.1.0:
 * new features, fixes and breaking changes.").
 */
function changelogDescription(name, entries) {
  const versions = entries.map((e) => e.version).filter((v) => /^\d/.test(v));
  const range =
    versions.length > 1
      ? `, ${versions[versions.length - 1]} to ${versions[0]}`
      : versions.length
        ? `, ${versions[0]}`
        : '';
  return `Release notes for every ${name} version${range}: new features, fixes and breaking changes.`;
}

function parseChangelog(md) {
  if (!md) return [];
  const entries = [];
  let cur = null;
  for (const line of md.split('\n')) {
    const m = /^#{1,2}\s+\[?v?([^\]\s]+)\]?.*$/.exec(line);
    if (m && /^(\d|_?next_?$|unreleased)/i.test(m[1])) {
      cur = { version: m[1].replace(/_/g, '') || 'next', body: [] };
      entries.push(cur);
    } else if (cur) cur.body.push(line);
  }
  return entries.map((e) => ({
    version: e.version,
    body: e.body.join('\n').trim(),
  }));
}

function changelogPage(md) {
  // Library changelogs use H1 per version; demote everything one level so the
  // page title stays the only H1.
  let fence = false;
  return md
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      if (fence) return line;
      if (/^#\s+_?next_?\s*$/i.test(line)) return '## Unreleased';
      return /^#{1,5}\s/.test(line) ? `#${line}` : line;
    })
    .join('\n');
}

/** One plain-text line describing a release: its first bullet or paragraph. */
function releaseSummary(md) {
  // Changelogs hard-wrap bullets, so join each item's continuation lines first.
  const items = md
    .split(/\n(?=\s*[-*]\s|\s*\n)/)
    .map((b) => b.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
  const first = items.find(
    (l) => !/^\[?\*\*.*\*\*\]?:?$/.test(l.replace(/^[-*]\s*/, '')),
  );
  if (!first) return '';
  const text = first
    .replace(/^[-*]\s+/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')
    .replace(/\s*:$/, '')
    .trim();
  return text.length > 180
    ? `${text.slice(0, 179).replace(/\s+\S*$/, '')}…`
    : text;
}

// ------------------------------------------------------------ benchmarks --

const strip = (s) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[#\w]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const SI = { '': 1, k: 1e3, K: 1e3, M: 1e6, G: 1e9, T: 1e12 };
const BINARY = { '': 1, K: 1024, M: 1024 ** 2, G: 1024 ** 3, T: 1024 ** 4 };
const number = (s) => parseFloat(s.replace(/,/g, ''));

/**
 * One table cell as { text, score, unit, higherIsBetter }, or null when it
 * holds no measurement (an empty cell or "-"). Units:
 * - throughput: bytes ("183 MB/s", "694.1 MiB/s") or bits ("3.8 Gbps") per
 *   second, with `rate` saying which ('B/s', 'iB/s' or 'bps');
 * - ops: operations per second ("12.3 kops/s", "1.21K ops/s", "591.71K/s");
 * - time: time per operation ("243 ns", "1.2 ms"), scored in milliseconds;
 * - ratio: a compression ratio ("249.54×").
 */
function parseValue(cell) {
  const text = strip(cell).replace(/\*\*/g, '');
  let m = /([\d.,]+)\s*×/.exec(text);
  if (m)
    return {
      text: `${m[1]}×`,
      score: number(m[1]),
      unit: 'ratio',
      higherIsBetter: true,
    };
  m = /([\d.,]+)\s*([kKMGT]?)(i?)B\/s/.exec(text);
  if (m)
    return {
      text: `${m[1]} ${m[2]}${m[3]}B/s`,
      score: number(m[1]) * (m[3] ? BINARY[m[2].toUpperCase()] : SI[m[2]]),
      unit: 'throughput',
      rate: m[3] ? 'iB/s' : 'B/s',
      higherIsBetter: true,
    };
  m = /([\d.,]+)\s*([kKMGT]?)bps/.exec(text);
  if (m)
    return {
      text: `${m[1]} ${m[2]}bps`,
      score: number(m[1]) * SI[m[2]],
      unit: 'throughput',
      rate: 'bps',
      higherIsBetter: true,
    };
  m = /([\d.,]+)\s*([kKMGT]?)\s*(?:ops?\s*)?\/s\b/.exec(text);
  if (m)
    return {
      text: `${m[1]} ${m[2]}ops/s`,
      score: number(m[1]) * SI[m[2]],
      unit: 'ops',
      higherIsBetter: true,
    };
  m = /([\d.,]+)\s*(ns|ms|µs|μs|us|s)(?![\w/])/.exec(text);
  // Normalise every duration to milliseconds so mixed units compare correctly.
  const MS = { s: 1e3, ms: 1, µs: 1e-3, μs: 1e-3, us: 1e-3, ns: 1e-6 };
  if (m)
    return {
      text: `${m[1]} ${m[2]}`,
      score: number(m[1]) * MS[m[2]],
      unit: 'time',
      higherIsBetter: false,
    };
  return null;
}

/**
 * Bytes in a column header such as "1 MiB message", "7.97 KiB key" or "32B
 * message", else null.
 */
function columnBytes(header) {
  const m = /([\d.]+)\s*([KMG]?)i?B\b/.exec(header);
  return m ? parseFloat(m[1]) * BINARY[m[2]] : null;
}

/**
 * Comparison tables from the HTML tables microbench writes: under a "###"
 * heading, a first column naming the algorithm (spanning its rows) and a
 * "Library" column, then one column per input size or setting.
 * Returns [{ title, columns, rows: [{ name, entries: [{ library, values }] }] }].
 */
function htmlTables(md) {
  const tables = [];
  for (const chunk of md.split(/^### /m).slice(1)) {
    const title = chunk.split('\n')[0].trim();
    const table = /<table>([\s\S]*?)<\/table>/.exec(chunk);
    if (!table) continue;
    const headers = [...table[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map(
      (m) => strip(m[1]),
    );
    if (headers.findIndex((h) => /^library$/i.test(h)) !== 1) continue;
    const rows = new Map();
    let name = '';
    for (const tr of table[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
      const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(
        (m) => m[1],
      );
      if (!tds.length) continue;
      let lib;
      let vals;
      if (tds.length === headers.length) {
        name = strip(tds[0]);
        lib = strip(tds[1]);
        vals = tds.slice(2);
      } else {
        lib = strip(tds[0]);
        vals = tds.slice(1);
      }
      if (!rows.has(name)) rows.set(name, { name, entries: [] });
      rows
        .get(name)
        .entries.push({ library: lib, values: vals.map(parseValue) });
    }
    tables.push({ title, columns: headers.slice(2), rows: [...rows.values()] });
  }
  return tables;
}

/** A header naming who was measured: "Library", "Codec", "Package"... */
const LIBRARY_HEADER = /^(library|libraries|codec|package|implementation)$/i;

/**
 * Comparison tables written in Markdown, under any heading ("#### 3 · Codec
 * throughput" is "Codec throughput"), in one of two shapes:
 * - | Input | Codec | Encode (MiB/s) | Decode (MiB/s) |, one row per input
 *   and codec, a blank first cell repeating the input above. A unit in a
 *   header applies to the bare numbers below it.
 * - | Codec | Text | Counters |, one row per codec and a column per input;
 *   the table becomes one column named after its heading. A unit in the
 *   heading ("Encode speed (MiB/s)") applies to the bare numbers.
 * Other tables, such as one with no codec column or no value read (frame
 * sizes in bytes), are left out.
 */
function markdownTables(md) {
  const tables = [];
  let heading = '';
  let headingUnit = '';
  const UNIT = /\s*\(([^)]*\/s|×)\)\s*$/;
  // A cell's value, or with a unit from its header, of a bare number.
  const value = (cell, unit) => {
    const text = cell.replace(/`[^`]*`/g, '');
    return (
      parseValue(text) ??
      (unit && /[\d.]/.test(text)
        ? parseValue(`${/[\d.,]+/.exec(text)[0]} ${unit}`)
        : null)
    );
  };
  const measured = (rows) =>
    rows.some((r) => r.entries.some((e) => e.values.some(Boolean)));
  const lines = md.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const h = /^#{2,6}\s+(.+?)\s*#*\s*$/.exec(lines[i]);
    if (h) {
      heading = plainText(h[1])
        .replace(/^[^\p{L}\p{N}]+/u, '')
        .replace(/^\d+\s*[·.:)-]\s*/, '');
      headingUnit = UNIT.exec(heading)?.[1] ?? '';
      heading = heading.replace(UNIT, '');
      continue;
    }
    if (!/^\s*\|/.test(lines[i]) || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? ''))
      continue;
    const cells = (line) =>
      line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim());
    const head = cells(lines[i]).map(plainText);
    const body = [];
    for (i += 2; i < lines.length && /^\s*\|/.test(lines[i]); i++)
      body.push(cells(lines[i]));
    i--;
    const libIdx = head.findIndex((c) => LIBRARY_HEADER.test(c));
    if (libIdx === 1) {
      // A unit in parentheses ("Encode (MiB/s)") applies to bare numbers.
      const units = head.map((c) => /\(([^)]*\/s|×)\)\s*$/.exec(c)?.[1] ?? '');
      const columns = head
        .slice(2)
        .map((c) => c.replace(/\s*\([^)]*\)\s*$/, ''));
      const rows = new Map();
      let name = '';
      for (const r of body) {
        if (plainText(r[0])) name = plainText(r[0]);
        if (!name || !plainText(r[1] ?? '')) continue;
        if (!rows.has(name)) rows.set(name, { name, entries: [] });
        rows.get(name).entries.push({
          library: plainText(r[1]),
          values: r.slice(2).map((c, j) => value(c, units[j + 2])),
        });
      }
      if (measured([...rows.values()]))
        tables.push({ title: heading, columns, rows: [...rows.values()] });
    } else if (libIdx === 0 && head.length > 1) {
      const rows = head.slice(1).map((name) => ({ name, entries: [] }));
      for (const r of body) {
        const library = plainText(r[0]);
        if (!library) continue;
        rows.forEach((row, j) =>
          row.entries.push({
            library,
            values: [value(r[j + 1] ?? '', headingUnit)],
          }),
        );
      }
      if (measured(rows))
        tables.push({ title: heading, columns: [heading], rows });
    }
  }
  return tables;
}

/**
 * The "> Measured on …" line microbench writes under BENCHMARK.md:
 * "Measured on <cpu>, 16 logical processors; windows "Windows 10 Pro" 10.0
 * (Build 19045); Dart 3.14.3 (stable) (…) on "windows_x64", AOT; peak memory
 * 240 MiB". Older files say "All benchmarks done on <machine> using <runtime>"
 * and "Dart SDK version: …" instead.
 */
function benchMachine(md) {
  const measured = /^> Measured on (.+)$/m.exec(md)?.[1];
  if (measured) {
    const parts = measured.split(/;\s*/);
    const dart = parts.find((p) => /^Dart \d/.test(p)) ?? '';
    const os = parts
      .slice(1)
      .map((p) => /^\w+ "([^"]+)"/.exec(p)?.[1])
      .find(Boolean);
    const machine = [parts[0], os].filter(Boolean).join(', ');
    const runtime = /,\s*([^,"]+)$/.exec(dart)?.[1]?.trim() ?? null;
    const sdk = /^Dart (\S+)/.exec(dart)?.[1] ?? null;
    return {
      note: `Measured on ${machine}${runtime ? `, ${runtime}` : ''}`,
      machine,
      runtime,
      sdk,
      sdkLine: dart.replace(/^Dart /, '').replace(/,\s*[^,"]+$/, '') || null,
    };
  }
  const note = (md.match(/^> All benchmarks.*$/m) || [''])[0]
    .replace(/^>\s*/, '')
    .replace(/_/g, '');
  const sdkLine = (md.match(/^> Dart SDK version: (.+)$/m) || [])[1];
  return {
    note,
    machine: (/done on (.+?) using/.exec(note) || [])[1],
    runtime: (/using (.+)$/.exec(note) || [])[1],
    sdk: sdkLine?.split(' ')[0],
    sdkLine,
  };
}

/**
 * Notes for the methodology: quoted lines ("> UTF-8 throughput is measured
 * per code point") other than the machine line and per-table summaries, a
 * paragraph before the first heading, and "**Inputs** · …" paragraphs.
 */
function benchNotes(md) {
  const notes = [
    ...md.matchAll(/^> (?!All benchmarks|Dart SDK|Measured on|\*\*Geomean)(.+)$/gm),
  ].map((m) => m[1]);
  const intro = md.split(/\n\s*\n/)[0].trim();
  if (intro && !/^(#|>|\||<|[-*] )/.test(intro)) notes.unshift(intro);
  for (const m of md.matchAll(/^\*\*([^*]+)\*\*\s*[·:—–-]\s*(.+)$/gm))
    notes.push(`${m[1]}: ${m[2]}`);
  return notes.map((n) => plainText(n.replace(/\*\*/g, ''))).filter(Boolean);
}

function parseBenchmarks(md, pkg) {
  if (!md) return null;
  const own = pkg.toLowerCase();
  const groups = [];
  let headToHead = 0;
  let wins = 0;
  for (const { title, columns, rows } of [
    ...htmlTables(md),
    ...markdownTables(md),
  ]) {
    for (const row of rows) {
      row.section = title;
      // A table may list several settings of this package ("OpenZL auto",
      // "OpenZL store"): the first is the one compared, the rest are not
      // alternatives to it, so they are left out.
      if (!row.entries.some((e) => e.library.toLowerCase() === own)) {
        const mine = row.entries.filter((e) =>
          e.library.toLowerCase().startsWith(`${own} `),
        );
        if (mine.length) {
          mine[0].library = pkg;
          row.entries = row.entries.filter((e) => !mine.slice(1).includes(e));
        }
      }
      const ours = row.entries.find((e) => e.library.toLowerCase() === own);
      if (!ours || row.entries.length < 2) continue;
      columns.forEach((_, ci) => {
        const scores = row.entries.map((e) => e.values[ci]).filter(Boolean);
        if (scores.length < 2 || !ours.values[ci]) return;
        headToHead++;
        const best = scores[0].higherIsBetter
          ? Math.max(...scores.map((s) => s.score))
          : Math.min(...scores.map((s) => s.score));
        if (ours.values[ci].score === best) wins++;
      });
    }
    // Input-size columns run largest first, whatever order the table uses
    // (hashlib's key sizes ascend). Other columns, such as KDF cost levels or
    // KEM operations, keep their order and are all shown at once.
    const bytes = columns.map(columnBytes);
    const sized = bytes.every((b) => b != null);
    const order = columns.map((_, i) => i);
    if (sized) order.sort((a, b) => bytes[b] - bytes[a]);
    for (const row of rows)
      for (const e of row.entries)
        e.values = order.map((i) => e.values[i] ?? null);
    groups.push({ title, sized, columns: order.map((i) => columns[i]), rows });
  }

  // Compared packages, with their pub.dev / docs links from the "Libraries"
  // list. One the list leaves out (a dart:io codec, say) gets no link.
  const key = (n) => n.toLowerCase().replace(/[^a-z0-9]/g, '');
  const listed = new Map(
    [...md.matchAll(/^- \*\*(.+?)\*\* : (\S+)/gm)].map((m) => [
      key(m[1]),
      m[2],
    ]),
  );
  const competitors = new Map();
  for (const g of groups)
    for (const r of g.rows)
      for (const e of r.entries) {
        e.ours = e.library.toLowerCase() === own;
        e.label = e.ours ? pkg : e.library;
        if (!e.ours && !competitors.has(e.library))
          competitors.set(e.library, {
            name: e.library,
            url: listed.get(key(e.library)) ?? null,
          });
        delete e.library;
      }
  return {
    groups,
    headToHead,
    wins,
    ...benchMachine(md),
    notes: benchNotes(md),
    competitors: [...competitors.values()],
  };
}

/**
 * The benchmark cards of the overview page. Each candidate is a row at one
 * column: for input sizes the 1 KiB (or middle) column, otherwise any column,
 * the middle one first. `featuredBenchmarks` in the registry picks rows by
 * name ("SHA-256", or "Base-64 decoding" for the Decoding section's row), or
 * by "name @ column" for another column ("Counters @ Encode"); left out, rows
 * are picked in turn from each section.
 */
function featuredBenchmarks(bench, project) {
  if (!bench) return [];
  const all = bench.groups.flatMap((g) =>
    g.rows.flatMap((r) => {
      // Prefer the mid-size message column; it reflects typical usage best.
      let mid = g.columns.findIndex((c) => /\b1\s*Ki?B\b/i.test(c));
      if (mid < 0) mid = Math.floor((g.columns.length - 1) / 2);
      const cols = g.sized
        ? [mid]
        : [mid, ...g.columns.map((_, i) => i).filter((i) => i !== mid)];
      return cols.map((ci, i) => ({
        ...r,
        column: g.columns[ci],
        ci,
        preferred: i === 0,
      }));
    }),
  );
  const comparable = all.filter(
    (r) =>
      r.entries.length > 1 &&
      r.entries.some((e) => e.ours) &&
      r.entries.every((e) => e.values[r.ci]),
  );
  let picked;
  if (project.featuredBenchmarks?.length) {
    // A row by its name, or by name and section ("Base-64 decoding") when
    // several sections have it.
    const named = (r, name) =>
      r.name === name ||
      `${r.name} ${r.section}`.toLowerCase() === name.toLowerCase();
    picked = project.featuredBenchmarks
      .map((spec) => {
        const [name, column] = spec.split(/\s+@\s+/);
        return comparable.find((r) =>
          column
            ? named(r, name) &&
              r.column.toLowerCase() === column.toLowerCase()
            : named(r, name) && r.preferred,
        );
      })
      .filter(Boolean);
  } else {
    // Round-robin across sections so every group is represented.
    const bySection = new Map();
    for (const r of comparable.filter((r) => r.preferred)) {
      if (!bySection.has(r.section)) bySection.set(r.section, []);
      bySection.get(r.section).push(r);
    }
    picked = [];
    const lists = [...bySection.values()];
    for (let i = 0; picked.length < 6 && lists.some((l) => l[i]); i++)
      for (const l of lists) if (l[i] && picked.length < 6) picked.push(l[i]);
  }
  // The same algorithm can appear in several sections (e.g. Base-64 under
  // both Encoding and Decoding); name the section so the cards differ.
  const card = (r) => `${r.name}\u0000${r.column}`;
  const dupes = new Set(
    picked.map(card).filter((n, i, a) => a.indexOf(n) !== i),
  );
  return picked.map((r) => {
    const entries = r.entries.map((e) => ({
      library: e.label,
      ...e.values[r.ci],
      ours: e.ours,
    }));
    const max = Math.max(
      ...entries.map((e) => (e.higherIsBetter ? e.score : 1 / e.score)),
    );
    const ours = entries.find((e) => e.ours);
    const others = entries.filter((e) => !e.ours);
    const bestOther = Math.max(
      ...others.map((e) => (e.higherIsBetter ? e.score : 1 / e.score)),
    );
    const oursScore = ours.higherIsBetter ? ours.score : 1 / ours.score;
    return {
      name: dupes.has(card(r))
        ? `${r.name} ${r.section.toLowerCase()}`
        : r.name,
      section: r.section,
      column: r.column,
      unit: ours.unit,
      speedup: oursScore / bestOther,
      entries: entries.map((e) => ({
        ...e,
        ratio: (e.higherIsBetter ? e.score : 1 / e.score) / max,
      })),
    };
  });
}

// ------------------------------------------------------------------- main --

async function syncProject(project) {
  const pkg = project.pubPackage || project.name;
  const repoCheckout = checkout(project);
  const { dir, branch, sha } = repoCheckout;
  const readme = readIf(path.join(dir, 'README.md'));
  if (!readme) throw new Error(`${project.repo} has no README.md`);
  const changelog = readIf(path.join(dir, 'CHANGELOG.md'));
  const benchmark = readIf(path.join(dir, 'BENCHMARK.md'));

  const registry = project.registry || 'pub';
  const onPub = registry === 'pub';
  const ghHeaders = githubToken
    ? { authorization: `Bearer ${githubToken}` }
    : {};
  const [pub, score, gh, ghReleases] = await Promise.all([
    onPub ? fetchJson(`https://pub.dev/api/packages/${pkg}`) : null,
    // Score only feeds stats and platform tags, so it may fail without harm.
    onPub
      ? fetchJson(`https://pub.dev/api/packages/${pkg}/score`, {
          optional: true,
        })
      : null,
    fetchJson(`https://api.github.com/repos/${project.repo}`, {
      optional: true,
      headers: ghHeaders,
    }),
    onPub
      ? null
      : fetchJson(
          `https://api.github.com/repos/${project.repo}/releases?per_page=100`,
          { optional: true, headers: ghHeaders },
        ),
  ]);
  const release = ghReleases?.find((r) => !r.draft && !r.prerelease) ?? null;
  const downloads = releaseDownloads(release, project.platforms || []);
  // GitHub keeps a build provenance attestation per file when the release
  // workflow makes them. One file's answer stands for the release.
  const firstDigest = release?.assets?.find(
    (a) => a.digest && describeAsset(a.name),
  )?.digest;
  const attested = firstDigest
    ? !!(
        await fetchJson(
          `https://api.github.com/repos/${project.repo}/attestations/${firstDigest}`,
          { optional: true, headers: ghHeaders },
        )
      )?.attestations?.length
    : false;

  // Registry-neutral release info. Non-pub projects fall back to GitHub.
  const latest = pub?.latest ?? {
    version: release?.tag_name?.replace(/^v/, '') ?? null,
    published: release?.published_at ?? gh?.pushed_at ?? null,
    pubspec: { description: project.tagline || gh?.description || '' },
  };
  const tags = score?.tags || [];
  const stat = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const platforms =
    project.platforms ||
    tags.filter((t) => t.startsWith('platform:')).map((t) => t.slice(9));
  const outDir = path.join(docsOut, project.slug);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const { preamble, sections } = splitSections(readme);
  const bench = parseBenchmarks(benchmark, pkg);
  let benchUpdated = null;
  if (benchmark) {
    const commits = await fetchJson(
      `https://api.github.com/repos/${project.repo}/commits?path=BENCHMARK.md&per_page=1`,
      {
        optional: true,
        headers: githubToken ? { authorization: `Bearer ${githubToken}` } : {},
      },
    );
    benchUpdated = commits?.[0]?.commit?.committer?.date ?? null;
    if (!benchUpdated && localReposDir) {
      try {
        benchUpdated =
          git(['log', '-1', '--format=%cI', '--', 'BENCHMARK.md'], dir) || null;
      } catch {
        // unknown
      }
    }
  }
  const benchAnchors = {};
  if (benchmark) {
    const target = '../benchmarks/';
    benchAnchors.benchmarks = target;
    for (const m of benchmark.matchAll(/^#{2,4} (.+)$/gm))
      benchAnchors[slugify(m[1])] = target;
    // The README's own Benchmarks heading, which the guide leaves out.
    for (const s of sections)
      if (/^benchmarks?\b/.test(s.key)) benchAnchors[slugify(s.title)] = target;
  }
  const docsRel = docsDirOf(project);
  const ctx = {
    repo: project.repo,
    branch,
    movedAnchors: benchAnchors,
    docsDir: docsRel,
  };
  // README parts, rendered on their own, with the README's link definitions.
  const readmeCtx = { ...ctx, refs: linkRefs(readme) };
  const editBase = `https://github.com/${project.repo}/edit/${branch}`;

  // Guide = README without the header, benchmarks and license.
  const intro = cleanPreamble(preamble);
  // The guide index is in the sidebar (and at /<slug>/guides/), so a README
  // section that only lists the guides is left out when they are synced.
  const hasGuidePages = fs.existsSync(path.join(dir, docsRel));
  const guideSections = sections.filter(
    (s) =>
      !/^(benchmarks?|license)\b/.test(s.key) &&
      !(hasGuidePages && /^(guides|documentation|docs)$/.test(s.key)),
  );
  const guideMd = [
    intro,
    ...guideSections.map((s) => `## ${s.title}\n\n${s.body}`),
  ].join('\n\n');
  fs.writeFileSync(
    path.join(outDir, 'guide.md'),
    frontmatter({
      title: `${project.name} guide`,
      description: `Install, use and understand ${project.name}: ${latest.pubspec.description}`,
      editUrl: `${editBase}/README.md`,
      sidebar: { label: 'Guide', order: 1 },
    }) + rewriteLinks(mermaidToHtml(guideMd), readmeCtx),
  );

  if (changelog) {
    fs.writeFileSync(
      path.join(outDir, 'changelog.md'),
      frontmatter({
        title: `${project.name} changelog`,
        description: changelogDescription(
          project.name,
          parseChangelog(changelog),
        ),
        editUrl: `${editBase}/CHANGELOG.md`,
        sidebar: { label: 'Changelog', order: 95 },
      }) + rewriteLinks(changelogPage(changelog), ctx),
    );
  }

  // Extra guides from the project's docs folder (docs/ unless it sets docsDir).
  // A README.md or index.md there is the guide index: it becomes /<slug>/guides/
  // and sets the order, sidebar groups and blurbs of the other pages.
  const docsDir = path.join(dir, docsRel);
  const guides = [];
  let guidesIndex = null;
  if (fs.existsSync(docsDir)) {
    const walk = (d) =>
      fs
        .readdirSync(d, { withFileTypes: true })
        .flatMap((e) =>
          e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)],
        );
    const files = walk(docsDir)
      .map((file) => path.relative(docsDir, file).split(path.sep).join('/'))
      .filter((rel) => /\.mdx?$/i.test(rel))
      .sort();
    const indexRel = files.find((rel) => isGuideIndex(rel));
    const listed = indexRel
      ? parseGuideIndex(fs.readFileSync(path.join(docsDir, indexRel), 'utf8'))
      : readmeGuideLinks(
          findSection(sections, 'documentation', 'docs', 'guides')?.body,
          docsRel,
        );
    const entryOf = (rel) =>
      listed.find((e) => e.file.toLowerCase() === rel.toLowerCase());
    const position = (rel) => {
      const i = listed.findIndex(
        (e) => e.file.toLowerCase() === rel.toLowerCase(),
      );
      return i < 0 ? listed.length : i;
    };
    // Index first, then the order the index lists them in, then the rest by name.
    const ordered = files
      .filter((rel) => rel !== indexRel)
      .sort((a, b) => position(a) - position(b) || a.localeCompare(b));
    if (indexRel) ordered.unshift(indexRel);
    let order = 10;
    for (const rel of ordered) {
      let src = fs.readFileSync(path.join(docsDir, rel), 'utf8');
      let fm = {};
      const fmMatch = /^---\n([\s\S]*?)\n---\n?/.exec(src);
      if (fmMatch) {
        for (const line of fmMatch[1].split('\n')) {
          const m = /^(\w+):\s*(.*)$/.exec(line);
          if (m) fm[m[1]] = m[2].replace(/^["']|["']$/g, '');
        }
        src = src.slice(fmMatch[0].length);
      }
      const h1 = /^# (.+)$/m.exec(src);
      const title =
        fm.title ||
        (h1 ? h1[1] : rel.replace(/\.mdx?$/i, '').replace(/[-_]/g, ' '));
      if (h1 && !fm.title) src = src.replace(h1[0], '');
      src = stripGuideNav(src);
      const isIndex = rel === indexRel;
      const entry = entryOf(rel);
      const description =
        fm.description || entry?.description || firstParagraph(src);
      const outRel = isIndex
        ? 'guides.md'
        : rel.toLowerCase().replace(/\.mdx$/i, '.md');
      const outFile = path.join(outDir, outRel);
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      fs.writeFileSync(
        outFile,
        frontmatter({
          title,
          description,
          editUrl: `${editBase}/${docsRel}/${rel}`,
          sidebar: isIndex
            ? { label: 'All guides', order: 2 }
            : { order: Number(fm.order || fm.sidebar_position) || order++ },
        }) +
          rewriteLinks(mermaidToHtml(src), {
            ...ctx,
            fromDir: path.posix.dirname(`${docsRel}/${rel}`),
          }),
      );
      // As Starlight slugs it: migrating-to-0.10.md is at migrating-to-010/.
      const href = `${outRel
        .replace(/\.md$/, '')
        .split('/')
        .map(slugify)
        .join('/')}/`;
      // A blurb that only restates the title ("the privacy policy") gives way
      // to the first sentence of the page's own description.
      const blurb =
        entry?.blurb &&
        norm(entry.blurb).replace(/^(the|a|an) /, '') !== norm(title)
          ? entry.blurb
          : null;
      if (isIndex) guidesIndex = { title, href };
      else
        guides.push({
          title,
          href,
          group: entry?.group ?? null,
          description: blurb || firstSentence(description) || null,
        });
    }
  }

  // The overview lives at /<slug>/, one level above the docs pages, so anchors
  // into the README point at guide/ and benchmark anchors at benchmarks/.
  const overviewAnchors = {};
  for (const m of readme.matchAll(/^#{2,4} (.+)$/gm))
    overviewAnchors[slugify(m[1])] = 'guide/';
  for (const k of Object.keys(benchAnchors)) overviewAnchors[k] = 'benchmarks/';
  // The overview shows this section itself, so links to it stay on the page.
  const memory = findSection(sections, 'memory footprint');
  if (memory) delete overviewAnchors[slugify(memory.title)];
  const overviewCtx = {
    ...readmeCtx,
    movedAnchors: overviewAnchors,
    base: './',
  };

  const changes = parseChangelog(changelog);
  // Without the unreleased changes (a "_next_" section), which nobody can
  // install yet. The changelog page still lists them.
  const released = changes.filter((c) => /^\d/.test(c.version));

  // Release dates: pub.dev's publish time per version, else the GitHub release.
  const published = new Map();
  for (const v of pub?.versions ?? []) published.set(v.version, v.published);
  for (const r of ghReleases ?? []) {
    const v = r.tag_name?.replace(/^v/, '');
    if (v && !r.draft && !published.has(v)) published.set(v, r.published_at);
  }
  for (const c of changes) {
    const date = published.get(c.version);
    if (
      !/^\d/.test(c.version) ||
      !date ||
      date < (project.releasePostsSince ?? site.blog?.releasesSince ?? '')
    )
      continue;
    const body = rewriteLinks(c.body, { ...ctx, base: `/${project.slug}/` });
    releases.push({
      slug: `${project.slug}-${c.version.replace(/[^\w]+/g, '-')}`,
      project: project.slug,
      version: c.version,
      date,
      summary: releaseSummary(body),
      html: renderHtml(body),
      registry: onPub
        ? `https://pub.dev/packages/${pkg}/versions/${c.version}`
        : null,
      changelog: `https://github.com/${project.repo}/blob/${branch}/CHANGELOG.md`,
    });
  }
  const introBlocks = intro
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  // The README's demo picture, then the other screenshots its pubspec lists
  // for pub.dev. A picture the README links on raw.githubusercontent.com is
  // read from the checkout, for its size.
  const rawBase = `https://raw.githubusercontent.com/${project.repo}/${branch}/`;
  const repoPath = (src) =>
    src.startsWith(rawBase)
      ? src.slice(rawBase.length)
      : /^(https?:|data:|\/\/)/i.test(src)
        ? null
        : path.posix.normalize(src).replace(/^\.\//, '');
  const shots = pubspecScreenshots(readIf(path.join(dir, 'pubspec.yaml')));
  const readmeMedia = preambleMedia(intro, dir);
  const demoPath = readmeMedia && repoPath(readmeMedia.src);
  fetchFiles(repoCheckout, [demoPath, ...shots.map((s) => s.path)]);
  const shotOf = (file) => shots.find((s) => s.path === file);
  const gallery = [
    ...(readmeMedia
      ? [
          {
            ...readmeMedia,
            ...(demoPath ? imageSize(path.join(dir, demoPath)) : null),
            src: demoPath ? rawBase + demoPath : readmeMedia.src,
            caption: shotOf(demoPath)?.description ?? readmeMedia.caption,
            label: shotLabel(demoPath ?? readmeMedia.src),
          },
        ]
      : []),
    ...shots
      .filter((s) => s.path !== demoPath)
      .map((s) => {
        const size = imageSize(path.join(dir, s.path));
        return {
          src: rawBase + s.path,
          alt: s.description ?? shotLabel(s.path),
          caption: s.description,
          label: shotLabel(s.path),
          width: size?.width ?? null,
          height: size?.height ?? null,
        };
      }),
  ];
  // A README with an example run shows that instead of a picture.
  const demo = consoleExample(readme) ?? gallery[0] ?? null;
  // A plain bullet list in the intro ("- Works offline") lists features,
  // else the centred "A · B · C" line of a README header.
  const featureList = introBlocks.find((b) => /^[-*+] (?!\*\*)/.test(b));
  const features = featureList
    ? featureList
        .split('\n')
        .map((l) => /^[-*+] (.+)$/.exec(l.trim())?.[1])
        .filter(Boolean)
        .map((t) => marked.parseInline(rewriteLinks(t, overviewCtx)))
    : headerList(preamble);
  // An intro paragraph that opens with the tagline: the hero shows it already.
  const introText = (
    introBlocks.find((b) => !isMediaBlock(b) && !/^[-*+] /.test(b)) || ''
  ).replace(/^([^\n]*)\n/, (line, first) =>
    project.tagline && plainText(first) === project.tagline ? '' : line,
  );
  const download = parseDownloadSection(
    findSection(sections, 'download', 'downloads')?.body,
    overviewCtx,
  );
  // A Highlights/Features section, else a "- **Title.** text" list in the intro.
  const hlBody =
    findSection(sections, 'highlights', 'features')?.body ??
    introBlocks.find((b) => /^- \*\*/.test(b));
  const highlights = parseHighlights(
    hlBody && rewriteLinks(hlBody, overviewCtx),
  );
  // Prefer a code block in the project's main language, else the first one with any language.
  const qsBody = findSection(
    sections,
    'quickstart',
    'quick start',
    'usage',
    'getting started',
  )?.body;
  const qsLangs = [
    ...(project.languages || ['Dart']).map((l) =>
      l.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    ),
    '[\\w+#-]+',
  ];
  let quickstart = null;
  let quickstartLang = null;
  let quickstartFile = null;
  for (const lang of qsLangs) {
    const m =
      qsBody &&
      new RegExp('```(' + lang + ')\\s*\\n([\\s\\S]*?)\\n```').exec(qsBody);
    if (m) {
      quickstart = m[2];
      quickstartLang = m[1];
      // "Save this as `benchmark/foo.dart`": the last file name in the text
      // just before the block names the file.
      const before =
        qsBody
          .slice(0, m.index)
          .trim()
          .split(/\n\s*\n/)
          .pop() ?? '';
      quickstartFile =
        [...before.matchAll(/`([\w./-]+\.[a-z]+)`/gi)].pop()?.[1] ?? null;
      break;
    }
  }
  const supported =
    (project.capabilitiesSection &&
      findSection(sections, norm(project.capabilitiesSection))) ||
    findSection(sections, 'supported', 'features', 'algorithms');

  return {
    ...project,
    icon: await copyIcon(project, dir),
    registry,
    status: project.status || 'stable',
    tags: project.tags || [],
    languages: project.languages || [],
    platforms,
    comingPlatforms: (project.comingPlatforms || []).filter(
      (pl) => !platforms.includes(pl),
    ),
    install: project.install ?? (onPub ? `dart pub add ${pkg}` : null),
    links: {
      repo: `https://github.com/${project.repo}`,
      homepage: project.homepage ?? null,
      registry: onPub ? `https://pub.dev/packages/${pkg}` : null,
      docs: onPub ? `https://pub.dev/documentation/${pkg}/latest/` : null,
      // Hosted copy at /<slug>/api/, set by scripts/apidocs.mjs once generated.
      api: null,
    },
    releaseCount: released.length,
    pubPackage: pkg,
    description: latest.pubspec.description,
    version: latest.version,
    published: latest.published,
    sdk: latest.pubspec.environment?.sdk ?? null,
    topics: latest.pubspec.topics || gh?.topics || [],
    dependencies: Object.keys(latest.pubspec.dependencies || {}),
    pub: onPub
      ? {
          url: `https://pub.dev/packages/${pkg}`,
          docs: `https://pub.dev/documentation/${pkg}/latest/`,
          likes: stat(score?.likeCount),
          points: stat(score?.grantedPoints),
          maxPoints: stat(score?.maxPoints),
          downloads30d: stat(score?.downloadCount30Days),
          platforms,
          wasm: tags.includes('is:wasm-ready'),
          flutter: tags.includes('sdk:flutter'),
          license: (
            tags.find((t) => t.startsWith('license:') && !/fsf|osi/.test(t)) ||
            ''
          ).slice(8),
        }
      : null,
    github: {
      url: `https://github.com/${project.repo}`,
      branch,
      sha,
      stars: stat(gh?.stargazers_count),
      forks: stat(gh?.forks_count),
      openIssues: gh?.open_issues_count ?? null,
    },
    // The intro is the first paragraph of text; a demo picture is shown on
    // its own and a feature list becomes the highlights.
    introHtml: renderHtml(rewriteLinks(introText, overviewCtx)),
    features,
    demo,
    // Every picture, the demo first, when there is more than one to show.
    screenshots: gallery.length > 1 ? gallery : [],
    highlights,
    quickstart,
    quickstartLang,
    quickstartFile,
    capabilitiesHtml: supported
      ? renderHtml(rewriteLinks(supported.body, overviewCtx))
      : '',
    capabilitiesTitle:
      supported?.title.replace(/^[^\p{L}]+/u, '') || 'Capabilities',
    memory: memory
      ? {
          anchor: slugify(memory.title),
          ...parseMemory(memory.body, overviewCtx),
        }
      : null,
    latestChanges: released[0]
      ? {
          version: released[0].version,
          html: renderHtml(rewriteLinks(released[0].body, ctx)),
        }
      : null,
    recentVersions: released.slice(0, 6).map((c) => c.version),
    benchmarks: bench
      ? {
          headToHead: bench.headToHead,
          wins: bench.wins,
          note: bench.note,
          machine: bench.machine,
          runtime: bench.runtime,
          sdk: bench.sdk,
          sdkLine: bench.sdkLine,
          notes: bench.notes,
          competitors: bench.competitors,
          updated: benchUpdated,
          source: `https://github.com/${project.repo}/blob/${branch}/BENCHMARK.md`,
          featured: featuredBenchmarks(bench, project),
          groups: bench.groups.map((g) => {
            const first = g.rows
              .flatMap((r) => r.entries.flatMap((e) => e.values))
              .find(Boolean);
            return {
              title: g.title,
              columns: g.columns,
              sized: g.sized,
              unit: first?.unit ?? 'throughput',
              // Throughput in bytes ('B/s'), binary bytes ('iB/s') or bits ('bps').
              rate: first?.rate ?? null,
              rows: g.rows.map((r) => ({
                name: r.name,
                entries: r.entries.map((e) => ({
                  label: e.label,
                  ours: e.ours,
                  values: e.values.map((v) => (v ? v.score : null)),
                })),
              })),
            };
          }),
        }
      : null,
    guides,
    guidesIndex,
    release: release
      ? {
          url: release.html_url,
          checksums:
            release.assets?.find((a) => /^(sha\d*sums|checksums)/i.test(a.name))
              ?.browser_download_url ?? null,
          attested,
        }
      : null,
    downloads,
    packages: download.packages,
    downloadNotesHtml: download.notesHtml,
    // The README section on building it, as an anchor on the guide page.
    buildAnchor: (({ title } = {}) => (title ? slugify(title) : null))(
      findSection(
        sections,
        'build from source',
        'building from source',
        'building',
      ),
    ),
    hasBenchmarks: !!benchmark,
    hasChangelog: !!changelog,
  };
}

const results = [];
const releases = [];
for (const project of projects) {
  results.push(await syncProject(project));
}

// Packages on pub.dev that depend directly on one of ours (pub.dev's search,
// "dependency:<name>"), most downloaded first. Optional: when pub.dev search
// is down the home page leaves the section out.
async function syncDependents(ours) {
  const own = new Set(ours);
  const found = new Map();
  for (const pkg of ours) {
    for (let page = 1; page <= 20; page++) {
      const res = await fetchJson(
        `https://pub.dev/api/search?q=${encodeURIComponent(`dependency:${pkg}`)}&page=${page}`,
        { optional: true },
      );
      if (!res) break;
      for (const { package: name } of res.packages || []) {
        if (own.has(name)) continue;
        const entry = found.get(name) ?? { name, uses: [], downloads30d: 0 };
        if (!entry.uses.includes(pkg)) entry.uses.push(pkg);
        found.set(name, entry);
      }
      if (!res.next) break;
    }
  }
  const list = [...found.values()];
  for (let i = 0; i < list.length; i += 8) {
    await Promise.all(
      list.slice(i, i + 8).map(async (d) => {
        const score = await fetchJson(
          `https://pub.dev/api/packages/${d.name}/score`,
          { optional: true },
        );
        d.downloads30d = score?.downloadCount30Days ?? 0;
      }),
    );
  }
  list.sort(
    (a, b) => b.downloads30d - a.downloads30d || a.name.localeCompare(b.name),
  );
  log(`${list.length} packages on pub.dev depend on ours`);
  return list;
}
const dependents = await syncDependents(
  results.filter((p) => p.pub).map((p) => p.pubPackage),
);

fs.mkdirSync(dataOut, { recursive: true });
fs.writeFileSync(
  path.join(dataOut, 'projects.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      site,
      collections,
      projects: results,
      dependents,
    },
    null,
    2,
  ),
);
releases.sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(
  path.join(dataOut, 'releases.json'),
  JSON.stringify(releases, null, 2),
);
log(`wrote ${results.length} projects, ${releases.length} release posts`);
