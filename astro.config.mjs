// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import { projects, site } from './projects.config.mjs';

// GitHub Pages: the deploy workflow passes the Pages origin and base path, so
// the same build works at https://bitanon.github.io/portfolio/ today and at
// https://bitanon.dev/ once the custom domain is configured.
const SITE_URL = process.env.SITE_URL || 'https://bitanon.github.io';
const BASE_PATH = process.env.BASE_PATH ?? '/portfolio';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH || '/',
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: site.title,
      description: site.description,
      logo: { src: './src/assets/logo.png', alt: 'bitanon' },
      favicon: '/favicon.png',
      head: [{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${(BASE_PATH || '').replace(/\/$/, '')}/apple-touch-icon.png` } }],
      social: [
        { icon: 'github', label: 'GitHub', href: site.github },
        { icon: 'external', label: 'pub.dev', href: site.pubPublisher },
      ],
      customCss: [
        '@fontsource-variable/inter',
        '@fontsource-variable/jetbrains-mono',
        './src/styles/global.css',
      ],
      lastUpdated: false,
      pagination: true,
      // One collapsible group per project; the current project's group opens.
      sidebar: projects.map((p) => ({
        label: p.name,
        collapsed: true,
        items: [
          { label: 'Overview', link: `/${p.slug}/` },
          { autogenerate: { directory: p.slug } },
          { label: 'Benchmarks', link: `/benchmarks/?project=${p.slug}` },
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
