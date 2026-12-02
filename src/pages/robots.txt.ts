import type { APIRoute } from 'astro';

// Lets every crawler in and points it at the sitemap that @astrojs/sitemap
// writes. The API reference pages are left out of the sitemap and canonicalize
// to pub.dev (src/integrations/api-docs.mjs), so they need no rule here.
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL(`${import.meta.env.BASE_URL.replace(/\/?$/, '/')}sitemap-index.xml`, site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
