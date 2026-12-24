// @ts-check
import fs from 'node:fs';
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import apiDocs from './src/integrations/api-docs.mjs';
import externalLinks from './src/integrations/external-links.mjs';
import { projects, site } from './projects.config.mjs';

// Served from GitHub Pages on the custom domain https://bitanon.dev/ (see
// public/CNAME). SITE_URL and BASE_PATH can still be overridden for previews.
const SITE_URL = process.env.SITE_URL || 'https://bitanon.dev';
const BASE_PATH = process.env.BASE_PATH || '/';

// Self-hosted variable fonts from Fontsource, latin subset only (all the site
// text needs). Astro's fonts API emits the @font-face rules, preload links and
// metric-matched fallback faces (size-adjust / ascent-override on a local
// Arial or Courier New) so text keeps its line breaks when the web font swaps
// in. Rendered by <Font /> in Site.astro and the Starlight Head override.
const fontsource = (pkg, file) => `@fontsource-variable/${pkg}/files/${file}-latin-wght-normal.woff2`;
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

// The sitemap's lastmod for pages whose content changes with a release: a
// project's overview and changelog (its latest release) and release posts
// (their own date). Read from the files scripts/sync.mjs writes before the
// build; other pages carry no date rather than a guessed one.
const lastmod = (() => {
  const read = (file) => {
    try {
      return JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf8'));
    } catch {
      return null;
    }
  };
  const dates = new Map();
  for (const p of read('./src/data/generated/projects.json')?.projects ?? []) {
    if (!p.published) continue;
    dates.set(`${BASE_PATH}${p.slug}/`, p.published);
    dates.set(`${BASE_PATH}${p.slug}/changelog/`, p.published);
  }
  for (const r of read('./src/data/generated/releases.json') ?? []) if (r.date) dates.set(`${BASE_PATH}blog/${r.slug}/`, r.date);
  return dates;
})();

/** @param {import('@astrojs/sitemap').SitemapItem} item */
function withLastmod(item) {
  const date = lastmod.get(new URL(item.url).pathname);
  return date ? { ...item, lastmod: new Date(date).toISOString() } : item;
}

// Guide pages that moved (`movedPages` in projects.config.mjs). GitHub Pages
// has no server redirects, so Astro writes a page at each old address that
// sends visitors and search engines on. The sitemap leaves these out.
const redirects = Object.fromEntries(
  projects.flatMap((p) =>
    Object.entries(p.movedPages ?? {}).map(([from, to]) => [`/${p.slug}/${from}/`, `${BASE_PATH}${p.slug}/${to}/`]),
  ),
);

export default defineConfig({
  site: SITE_URL,
  redirects,
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-inter',
      // Hand-tuned in src/styles/fonts.css: Astro's generated fallback is one
      // regular Arial face, so bold text would render thin until Inter loads.
      fallbacks: ['Inter Fallback', 'sans-serif'],
      optimizedFallbacks: false,
      options: {
        variants: [{ src: [fontsource('inter', 'inter')], weight: '100 900', style: 'normal', unicodeRange: [LATIN] }],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains-mono',
      fallbacks: ['monospace'],
      options: {
        variants: [
          { src: [fontsource('jetbrains-mono', 'jetbrains-mono')], weight: '100 800', style: 'normal', unicodeRange: [LATIN] },
        ],
      },
    },
  ],
  base: BASE_PATH,
  trailingSlash: 'always',
  integrations: [
    // Before Starlight, so the API pages exist when Starlight builds the search index.
    apiDocs(),
    starlight({
      title: site.title,
      description: site.description,
      // Same separator as the custom pages ("hashlib guide · Bitanon").
      titleDelimiter: '·',
      logo: { src: './src/assets/logo-small.png', alt: 'Bitanon' },
      favicon: '/favicon.ico',
      head: [{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${BASE_PATH.replace(/\/$/, '')}/apple-touch-icon.png` } }],
      customCss: ['./src/styles/global.css'],
      components: {
        // Adds the self-hosted font faces and preload links to every docs page.
        Head: './src/components/starlight/Head.astro',
        // The site header (Projects menu, site-wide search, theme toggle) on
        // docs pages too, a matching menu button, and the projects list at the
        // foot of the mobile menu.
        Header: './src/components/starlight/Header.astro',
        MobileMenuToggle: './src/components/starlight/MobileMenuToggle.astro',
        MobileMenuFooter: './src/components/starlight/MobileMenuFooter.astro',
        // Project card (overview, benchmarks, API) above the docs list.
        Sidebar: './src/components/starlight/Sidebar.astro',
        // Projects / <name> / <page> breadcrumb, as on the benchmarks page.
        PageTitle: './src/components/starlight/PageTitle.astro',
      },
      lastUpdated: false,
      pagination: true,
      // One group per project holding only its docs pages (guide, extra guides,
      // changelog). src/route-data.ts trims the sidebar to the current project;
      // the project page, benchmarks and API reference are linked from the
      // project card in src/components/starlight/Sidebar.astro instead.
      sidebar: projects.map((p) => ({ label: p.name, items: [{ autogenerate: { directory: p.slug } }] })),
      routeMiddleware: './src/route-data.ts',
    }),
    // Starlight adds this itself unless it is listed; listed here to leave out
    // the API shell pages, which only exist during the build.
    sitemap({ filter: (page) => !page.includes('/api-shell/'), serialize: withLastmod }),
    // Last, so it also sees the API pages copied in by apiDocs.
    externalLinks(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
