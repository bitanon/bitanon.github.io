import data from '../data/generated/projects.json';

export type Project = (typeof data.projects)[number];
export const site = data.site;
export const projects: Project[] = data.projects;
export const generatedAt = new Date(data.generatedAt);

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (p = '') => base + p.replace(/^\//, '');

export const compact = (n: number | null | undefined) =>
  n == null ? '—' : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

export const timeAgo = (d: string | Date) => {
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
