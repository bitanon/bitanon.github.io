import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { projects, site, url } from './lib/data';
import { OG_HEIGHT, OG_WIDTH, ogImagePath } from './lib/og';
import { docGraph } from './lib/schema';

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
  nameProject(route, project.name);
  addStructuredData(route, context.site);
  const group = route.sidebar.find((e) => e.type === 'group' && e.label === project.name);
  if (!group || group.type !== 'group') return;
  route.sidebar = groupGuides(group.entries, project);
  if (route.pagination.prev || route.pagination.next) {
    const all = links(route.sidebar);
    const i = all.findIndex((l) => l.isCurrent);
    route.pagination = { prev: i > 0 ? all[i - 1] : undefined, next: i >= 0 ? all[i + 1] : undefined };
  }
});

// Guides that the project's guide index puts in a group (e.g. "Beginner") are
// shown under that group's label, in the index's order, where the first of them
// sits. Pages without a group stay where they are.
function groupGuides(entries: Entry[], project: (typeof projects)[number]): Entry[] {
  const groupOf = new Map<string, string>();
  for (const g of project.guides) if (g.group) groupOf.set(url(`${project.slug}/${g.href}`), g.group);
  if (!groupOf.size) return entries;
  const out: Entry[] = [];
  const groups = new Map<string, Extract<Entry, { type: 'group' }>>();
  for (const e of entries) {
    const label = e.type === 'link' ? groupOf.get(e.href) : undefined;
    if (!label) {
      out.push(e);
      continue;
    }
    let g = groups.get(label);
    if (!g) {
      g = { type: 'group', label, entries: [], collapsed: false, badge: undefined };
      groups.set(label, g);
      out.push(g);
    }
    g.entries.push(e);
  }
  return out;
}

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

// A guide's own title ("Your first benchmark") doesn't say which project it
// is about, in the tab or in search results: add the project's name.
function nameProject(route: StarlightRouteData, name: string) {
  const title = route.head.find((h) => h.tag === 'title');
  if (!title || route.entry.data.title.toLowerCase().includes(name.toLowerCase())) return;
  title.content = `${route.entry.data.title} · ${name} · ${site.title}`;
}

// schema.org data for search engines: the page as a TechArticle about its
// project, and its breadcrumbs (see src/lib/schema.ts).
function addStructuredData(route: StarlightRouteData, site: URL | undefined) {
  const graph = docGraph({ id: route.id, title: route.entry.data.title, description: route.entry.data.description }, site);
  route.head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(graph).replace(/</g, '\\u003c') });
}
