import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { projects, url } from './lib/data';
import { OG_HEIGHT, OG_WIDTH, ogImagePath } from './lib/og';

type Entry = StarlightRouteData['sidebar'][number];
type Link = Extract<Entry, { type: 'link' }>;

const links = (entries: Entry[]): Link[] => entries.flatMap((e) => (e.type === 'link' ? [e] : links(e.entries)));

// Each docs page belongs to one project (its first path segment). Show only
// that project's docs in the sidebar, flattened, and keep prev/next inside it
// so pagination never jumps to another project.
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  addSocialCard(route, context.site);
  // The 404 page is served for every missing URL; keep it out of search results.
  if (route.entry.id.startsWith('404')) route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } });
  const project = projects.find((p) => route.id === p.slug || route.id.startsWith(`${p.slug}/`));
  if (!project) return;
  const group = route.sidebar.find((e) => e.type === 'group' && e.label === project.name);
  if (!group || group.type !== 'group') return;
  route.sidebar = group.entries;
  if (route.pagination.prev || route.pagination.next) {
    const all = links(group.entries);
    const i = all.findIndex((l) => l.isCurrent);
    route.pagination = { prev: i > 0 ? all[i - 1] : undefined, next: i >= 0 ? all[i + 1] : undefined };
  }
});

// Social preview card for docs pages (rendered by src/pages/og/[...key].png.ts).
// Starlight already emits og:title/description and a summary_large_image
// twitter:card; this adds the image. Pages without a docs entry (404) get
// the home page's card.
function addSocialCard(route: StarlightRouteData, site: URL | undefined) {
  const key = route.entry.id && !route.entry.id.startsWith('404') ? route.id : 'index';
  const image = new URL(url(ogImagePath(key)), site).href;
  const alt = route.entry.data.title;
  const meta = (attrs: Record<string, string>) => route.head.push({ tag: 'meta', attrs });
  meta({ property: 'og:image', content: image });
  meta({ property: 'og:image:type', content: 'image/png' });
  meta({ property: 'og:image:width', content: String(OG_WIDTH) });
  meta({ property: 'og:image:height', content: String(OG_HEIGHT) });
  meta({ property: 'og:image:alt', content: alt });
  meta({ name: 'twitter:image', content: image });
  meta({ name: 'twitter:image:alt', content: alt });
}
