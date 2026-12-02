// @ts-check
// Makes every link to another site open in a new tab, on every built page:
// custom pages, Starlight docs and the API reference alike. Runs after the
// build and rewrites the HTML in dist/, so content synced from the library
// repos needs no changes.
//
// A link is external when its href is an absolute http(s) URL on a host other
// than the site's own. It gets target="_blank" and rel="noopener"
// unless it already has a target.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** @param {string} dir */
function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith('.html') ? [p] : [];
  });
}

/**
 * @param {string} html
 * @param {Set<string>} ownHosts
 */
export function externalLinksInNewTab(html, ownHosts) {
  return html.replace(/<a\b[^>]*>/gi, (tag) => {
    const href = /\shref\s*=\s*(["'])(https?:\/\/.*?)\1/i.exec(tag)?.[2];
    if (!href || /\starget\s*=/i.test(tag)) return tag;
    let host;
    try {
      host = new URL(href).hostname.toLowerCase();
    } catch {
      return tag;
    }
    if (ownHosts.has(host)) return tag;
    const rel = /\srel\s*=\s*(["'])(.*?)\1/i.exec(tag);
    if (rel) {
      const words = new Set(rel[2].split(/\s+/).filter(Boolean));
      words.add('noopener');
      tag = tag.replace(rel[0], ` rel="${[...words].join(' ')}"`);
    } else {
      tag = tag.replace(/\s*\/?>$/, (end) => ` rel="noopener"${end}`);
    }
    return tag.replace(/\s*\/?>$/, (end) => ` target="_blank"${end}`);
  });
}

/** @returns {import('astro').AstroIntegration} */
export default function externalLinks() {
  /** @type {Set<string>} */
  let ownHosts = new Set();
  return {
    name: 'external-links',
    hooks: {
      'astro:config:done': ({ config }) => {
        const host = new URL(config.site || 'https://bitanon.dev').hostname.toLowerCase();
        ownHosts = new Set([host, `www.${host.replace(/^www\./, '')}`, host.replace(/^www\./, '')]);
      },
      'astro:build:done': ({ dir, logger }) => {
        let changed = 0;
        for (const file of htmlFiles(fileURLToPath(dir))) {
          const html = fs.readFileSync(file, 'utf8');
          const out = externalLinksInNewTab(html, ownHosts);
          if (out !== html) {
            fs.writeFileSync(file, out);
            changed++;
          }
        }
        logger.info(`External links open in a new tab on ${changed} pages.`);
      },
    },
  };
}
