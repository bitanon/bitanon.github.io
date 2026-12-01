import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { projects } from './lib/data';

type Entry = StarlightRouteData['sidebar'][number];
type Link = Extract<Entry, { type: 'link' }>;

const links = (entries: Entry[]): Link[] => entries.flatMap((e) => (e.type === 'link' ? [e] : links(e.entries)));

// Each docs page belongs to one project (its first path segment). Show only
// that project's docs in the sidebar, flattened, and keep prev/next inside it
// so pagination never jumps to another project.
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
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
