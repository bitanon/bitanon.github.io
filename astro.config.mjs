// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import { projects, site } from './projects.config.mjs';

// Projects with benchmark data get a Benchmarks entry. scripts/sync.mjs writes
// this file before every build; without it, no entries are added.
const generated = new URL('./src/data/generated/projects.json', import.meta.url);
const benchmarked = new Set(
  fs.existsSync(generated)
    ? JSON.parse(fs.readFileSync(generated, 'utf8')).projects.filter((p) => p.benchmarks?.groups?.length).map((p) => p.slug)
    : [],
);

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

export default defineConfig({
  site: SITE_URL,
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
    starlight({
      title: site.title,
      description: site.description,
      logo: { src: './src/assets/logo.png', alt: 'Bitanon' },
      favicon: '/favicon.png',
      head: [{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${BASE_PATH.replace(/\/$/, '')}/apple-touch-icon.png` } }],
      social: [
        { icon: 'github', label: 'GitHub', href: site.github },
        { icon: 'external', label: 'pub.dev', href: site.pubPublisher },
      ],
      customCss: ['./src/styles/global.css'],
      components: {
        // Adds the self-hosted font faces and preload links to every docs page.
        Head: './src/components/starlight/Head.astro',
        // Site-wide dark/light toggle instead of Starlight's Auto/Dark/Light select.
        ThemeSelect: './src/components/starlight/ThemeSelect.astro',
      },
      lastUpdated: false,
      pagination: true,
      // One collapsible group per project; the current project's group opens.
      sidebar: projects.map((p) => ({
        label: p.name,
        collapsed: true,
        items: [
          { label: 'Overview', link: `/${p.slug}/` },
          { autogenerate: { directory: p.slug } },
          ...(benchmarked.has(p.slug) ? [{ label: 'Benchmarks', link: `/${p.slug}/benchmarks/` }] : []),
          ...((p.registry ?? 'pub') === 'pub'
            ? [
                {
                  label: 'API reference ↗',
                  link: `https://pub.dev/documentation/${p.pubPackage || p.name}/latest/`,
                  attrs: { target: '_blank', rel: 'noopener' },
                },
              ]
            : []),
        ],
      })),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
