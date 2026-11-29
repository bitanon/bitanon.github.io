// @ts-check
import { defineConfig } from 'astro/config';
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

export default defineConfig({
  site: SITE_URL,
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
      customCss: [
        '@fontsource-variable/inter',
        '@fontsource-variable/jetbrains-mono',
        './src/styles/global.css',
      ],
      components: {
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
