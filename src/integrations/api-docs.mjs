// @ts-check
// Serves each project's `dart doc` output (generated into .cache/apidocs/ by
// scripts/apidocs.mjs) at /<slug>/api/, dressed as part of the site.
//
// After the build it copies the pages into dist/ and rewrites each one:
// - the site header, theme script, fonts and API theme (rendered once per
//   project by src/pages/api-shell/[slug].astro, then removed) go in;
// - dartdoc's Google Fonts, favicon and zoom-blocking viewport come out;
// - the breadcrumbs start at the project, and an "Also on pub.dev" link
//   points at the same page there;
// - the README's badge rows are dropped from the index page, as in the guide;
// - each table goes in a box of its own that scrolls when the table is wide;
// - the canonical URL is pub.dev's copy, which stays the primary one;
// - links to a guide, example or other file of the repository, which dartdoc
//   leaves as they are in the Markdown, go to the guide's page or to GitHub;
// - library and top-level symbol pages are marked for the site search.
//
// Must be listed before Starlight in astro.config.mjs: integrations run their
// build:done hooks in order, and Starlight's builds the search index.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cacheDir = path.join(root, '.cache', 'apidocs');
const dataFile = path.join(root, 'src', 'data', 'generated', 'projects.json');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const noindex = '<meta name="robots" content="noindex, nofollow">\n';

/** Recursively lists files under `dir`, relative to it, with `/` separators. */
function walk(dir, prefix = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    return e.isDirectory() ? walk(path.join(dir, e.name), rel) : [rel];
  });
}

/** Splits the rendered shell page into what goes in <head> and atop <body>. */
function readShell(file) {
  const html = fs.readFileSync(file, 'utf8');
  const head = /<head>([\s\S]*?)<\/head>/.exec(html)?.[1];
  const body = /<body[^>]*>([\s\S]*?)<\/body>/.exec(html)?.[1];
  if (head == null || body == null) throw new Error(`api-docs: could not parse ${file}`);
  return { head: head.replace(/<meta charset="utf-8"\s*\/?>/i, '').replace(/<title>[\s\S]*?<\/title>/, ''), body };
}

/** Pages worth a search result: the library pages and top-level symbols. Members are found through their class page. */
const searchable = (rel) => /^[^/]+\/[^/]+\.html$/.test(rel) && !/-sidebar\.html$/.test(rel) && !/^[^/]+\/__/.test(rel);

/**
 * A README paragraph that holds only linked badge images (and arrows between
 * them), plus a "…is part of a family:" lead-in right before it. The guide
 * drops the same (cleanPreamble in scripts/sync.mjs).
 */
const badgeRow = /(?:<p>(?:(?!<\/?p\b)[\s\S])*:<\/p>\s*)?<p[^>]*>(?:\s*(?:<a [^>]*>\s*<img [^>]*>\s*<\/a>|→|&rarr;))+\s*<\/p>\s*/g;

/**
 * Points the relative links that dartdoc copied from Markdown as they were
 * ("macs.md", "../example/x.dart", "LICENSE") at pages that exist. Its own
 * links all lead to a file it wrote, so only the others change: a guide goes to
 * its page on the site, any other file to GitHub.
 *
 * The README, on the index page, sits at the top of the repository. A category
 * page (topics/<name>-topic.html) shows a guide, so its links start at the
 * guides' folder.
 */
function fixRepoLinks(html, rel, { project, base, src, dist }) {
  const pageDir = path.posix.dirname(rel);
  const docsDir = project.docsDir ?? 'docs';
  const mdDir = pageDir === 'topics' ? docsDir : '.';
  return html.replace(/(<a\b[^>]*?\shref=")([^"#?]+)((?:[#?][^"]*)?")/g, (link, before, href, after) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(href)) return link;
    let file;
    try {
      file = decodeURIComponent(href);
    } catch {
      return link;
    }
    if (fs.existsSync(path.join(src, pageDir, file))) return link;
    const target = path.posix.join(mdDir, file);
    if (target.startsWith('..')) return link;
    if (target.startsWith(`${docsDir}/`) && /\.mdx?$/i.test(target)) {
      const guide = target.slice(docsDir.length + 1).replace(/\.mdx?$/i, '');
      // Starlight drops the dots: migrating-to-0.10.md is at migrating-to-010/.
      const slug = /^(readme|index)$/i.test(guide) ? 'guides' : guide.toLowerCase().replace(/\./g, '');
      if (fs.existsSync(path.join(dist, project.slug, slug, 'index.html'))) return `${before}${base}${project.slug}/${slug}/${after}`;
    }
    return `${before}https://github.com/${project.repo}/blob/${project.github?.branch ?? 'main'}/${encodeURI(target)}${after}`;
  });
}

function rewrite(html, rel, { project, base, shell }) {
  const up = '../'.repeat(rel.split('/').length - 1);
  const isRoot = rel === 'index.html';
  const pubUrl = `https://pub.dev/documentation/${project.pubPackage}/latest/${rel.replace(/(^|\/)index\.html$/, '$1')}`;
  const projectUrl = `${base}${project.slug}/`;
  const crumbs = isRoot
    ? `<li><a href="${projectUrl}">${esc(project.name)}</a></li><li class="self-crumb">API reference</li>`
    : `<li><a href="${projectUrl}">${esc(project.name)}</a></li><li><a href="${up}index.html">API</a></li>`;

  return (
    html
      // Our fonts and favicon replace dartdoc's. Material Symbols stays: dartdoc draws its icons with it.
      .replace(/\s*<link href="https:\/\/fonts\.googleapis\.com\/css2\?family=Roboto[^>]*>/g, '')
      .replace(/\s*<link rel="icon"[^>]*>/g, '')
      .replace(/\s*<meta name="viewport"[^>]*>/g, '')
      .replace(/<title>([\s\S]*?)<\/title>/, (m, t) => {
        const name = t.replace(/\s+-\s+Dart API( docs)?$/, '').trim();
        return `<title>${isRoot ? `API reference · ${esc(project.name)}` : `${name} · ${esc(project.name)} API`} · Bitanon</title>`;
      })
      .replace('</head>', `<link rel="canonical" href="${pubUrl}">\n${shell.head}\n</head>`)
      .replace(/<body([^>]*)>/, (m, attrs) => `<body${attrs}>\n${shell.body}`)
      // The first crumb is dartdoc's package link (GitHub on the index page).
      .replace(/(<ol class="breadcrumbs[^"]*"[^>]*>\s*)<li>[\s\S]*?<\/li>/g, `$1${crumbs}`)
      .replace(
        /(<button class="toggle" id="theme-button")/,
        `<a class="api-pub" href="${pubUrl}" rel="noopener">Also on pub.dev<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3M11 4h5v5M16 4l-7 7"/></svg></a>\n  $1`,
      )
      // The index page is the README; its badge rows are noise here.
      .replace(badgeRow, (m) => (isRoot ? '' : m))
      // Wide tables scroll in their own box, as on the project pages.
      .replace(/<table>/g, '<div class="table-scroll"><table>')
      .replace(/<\/table>/g, '</table></div>')
      .replace(/<div\s+id="dartdoc-main-content"/, (m) => (searchable(rel) ? `${m} data-pagefind-body` : m))
  );
}

/** @returns {import('astro').AstroIntegration} */
export default function apiDocs() {
  let base = '/';
  return {
    name: 'bitanon:api-docs',
    hooks: {
      'astro:config:done': ({ config }) => {
        base = config.base.replace(/\/?$/, '/');
      },
      'astro:build:done': ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const shellDir = path.join(dist, 'api-shell');
        const { projects } = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        for (const project of projects.filter((p) => p.links.api)) {
          const src = path.join(cacheDir, project.slug);
          const shell = readShell(path.join(shellDir, project.slug, 'index.html'));
          const dest = path.join(dist, project.slug, 'api');
          let pages = 0;
          for (const rel of walk(src)) {
            if (rel === '.stamp') continue;
            const to = path.join(dest, rel);
            fs.mkdirSync(path.dirname(to), { recursive: true });
            if (rel.endsWith('-sidebar.html')) {
              // Sidebar fragments are injected into pages by dartdoc's script,
              // which also corrects their links. Opened on its own, a fragment
              // is a page with no canonical URL whose links are all broken, so
              // search engines are told to leave it and them alone.
              fs.writeFileSync(to, noindex + fs.readFileSync(path.join(src, rel), 'utf8'));
            } else if (rel.endsWith('.html')) {
              const html = fixRepoLinks(fs.readFileSync(path.join(src, rel), 'utf8'), rel, { project, base, src, dist });
              fs.writeFileSync(to, rewrite(html, rel, { project, base, shell }));
              pages++;
            } else fs.copyFileSync(path.join(src, rel), to);
          }
          logger.info(`${project.slug}: ${pages} API pages at ${base}${project.slug}/api/`);
        }
        fs.rmSync(shellDir, { recursive: true, force: true });
      },
    },
  };
}
