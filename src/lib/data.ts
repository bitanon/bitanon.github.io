import data from '../data/generated/projects.json';

type RawProject = (typeof data.projects)[number];
/** A synced project. `pub` is null for projects that are not on pub.dev. */
export type Project = Omit<RawProject, 'pub' | 'version' | 'published'> & {
  pub: RawProject['pub'] | null;
  version: string | null;
  published: string | null;
};
export type Collection = (typeof data.collections)[number];
export const site = data.site;
export const projects = data.projects as Project[];
export const collections: Collection[] = data.collections ?? [];
export const inCollection = (c: Collection) => projects.filter((p) => p.collection === c.id);
export const generatedAt = new Date(data.generatedAt);

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (p = '') => base + p.replace(/^\//, '');

export const compact = (n: number | null | undefined) =>
  n == null ? '—' : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

export const timeAgo = (d: string | Date | null) => {
  if (!d) return '—';
  const days = Math.round((generatedAt.getTime() - new Date(d).getTime()) / 864e5);
  if (days < 1) return 'today';
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.round(days / 30.4);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
  const years = Math.round(days / 365);
  return `${years} year${years === 1 ? '' : 's'} ago`;
};

/** Projects this one depends on / that depend on it, within the org. */
export const dependsOn = (p: Project) => projects.filter((o) => p.dependencies.includes(o.pubPackage));
export const usedBy = (p: Project) => projects.filter((o) => o.dependencies.includes(p.pubPackage));

export const PLATFORM_LABELS: Record<string, string> = {
  android: 'Android',
  ios: 'iOS',
  web: 'Web',
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

export const KIND_LABELS: Record<string, string> = {
  library: 'Library',
  app: 'App',
  tool: 'Tool',
  service: 'Service',
  other: 'Project',
};

export const KIND_PLURALS: Record<string, string> = {
  library: 'Libraries',
  app: 'Apps',
  tool: 'Tools',
  service: 'Services',
  other: 'Other',
};

export const STATUS_LABELS: Record<string, string> = {
  stable: 'Stable',
  beta: 'Beta',
  alpha: 'Alpha',
  experimental: 'Experimental',
  archived: 'Archived',
};

/** Language dot colours (GitHub linguist palette); unknown languages get grey. */
export const LANGUAGE_COLORS: Record<string, string> = {
  Dart: '#00b4ab',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Rust: '#dea584',
  Go: '#00add8',
  Python: '#3572a5',
  Kotlin: '#a97bff',
  Swift: '#f05138',
  'C++': '#f34b7d',
  C: '#555555',
};
export const languageColor = (l: string) => LANGUAGE_COLORS[l] ?? '#8b8b9a';
