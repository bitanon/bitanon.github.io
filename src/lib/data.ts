import data from '../data/generated/projects.json';

type RawProject = (typeof data.projects)[number];
/** A package file of a release, as scripts/sync.mjs describes it. */
export interface DownloadFile {
  name: string;
  url: string;
  /** Bytes. */
  size: number;
  /** "Installer", "APK", "Portable ZIP" and so on. */
  kind: string;
  /** "ARM64", "x64" and so on, when the file name says. */
  arch: string | null;
}
/** What a benchmark measures; scripts/sync.mjs parseValue(). */
export type BenchUnit = 'throughput' | 'ops' | 'time' | 'ratio';
/** A benchmark card of the overview page (scripts/sync.mjs featuredBenchmarks()). */
export interface FeaturedBenchmark {
  name: string;
  section: string;
  column: string;
  unit: BenchUnit;
  /** The project's result over the best alternative's; above 1 is a win. */
  speedup: number;
  entries: { library: string; text: string; score: number; ours: boolean; higherIsBetter: boolean; ratio: number }[];
}
/** One table of a project's benchmarks, for the explorer. */
export interface BenchGroup {
  title: string;
  columns: string[];
  sized: boolean;
  unit: BenchUnit;
  /** Throughput in bytes ('B/s'), binary bytes ('iB/s') or bits ('bps') per second. */
  rate: 'B/s' | 'iB/s' | 'bps' | null;
  rows: { name: string; entries: { label: string; ours: boolean; values: (number | null)[] }[] }[];
}
/** The overview's demo or a picture: from the README or a pubspec screenshot. */
export interface Screenshot {
  /** Null for an example run, which is text from the README. */
  src: string | null;
  alt: string;
  caption: string | null;
  label?: string;
  width: number | null;
  height: number | null;
  /** The example program the picture shows the output of (example/x.dart). */
  program?: string | null;
  /** What it printed, from the build or the README's example run; shown as text. */
  output?: string;
  /** The command that runs it, shown at the prompt. */
  command?: string;
}
type RawBenchmarks = NonNullable<RawProject['benchmarks']>;
/** A synced project. `pub` is null for projects that are not on pub.dev. */
export type Project = Omit<RawProject, 'pub' | 'version' | 'published' | 'features' | 'release' | 'downloads' | 'packages' | 'buildAnchor' | 'comingPlatforms' | 'benchmarks' | 'highlights' | 'demo' | 'screenshots'> & {
  pub: RawProject['pub'] | null;
  benchmarks: (Omit<RawBenchmarks, 'featured' | 'groups' | 'competitors'> & { featured: FeaturedBenchmark[]; groups: BenchGroup[]; competitors: { name: string; url: string | null }[] }) | null;
  /** Highlight cards; a feature table gives each an emoji icon. */
  highlights: { icon?: string; title: string; body: string }[];
  demo: Screenshot | null;
  /** Every picture, the demo first, when there is more than one. */
  screenshots: Screenshot[];
  /** Planned platform ids, not supported yet. */
  comingPlatforms: string[];
  version: string | null;
  published: string | null;
  /** Inline HTML, one per bullet of a plain feature list in the README intro. */
  features: string[];
  /** The latest GitHub release, for projects without a registry. */
  release: { url: string; checksums: string | null; attested: boolean } | null;
  /** The release's packages by platform, best first. */
  downloads: { platform: string; files: DownloadFile[] }[];
  /** A line per platform id from the README's Download table. */
  packages: Record<string, string>;
  /** Anchor of the README's section on building from source, on the guide page. */
  buildAnchor: string | null;
};
export type Collection = (typeof data.collections)[number];
export const site = data.site;
export const projects = data.projects as Project[];
export const collections: Collection[] = data.collections ?? [];
export const inCollection = (c: Collection) => projects.filter((p) => p.collection === c.id);
export const generatedAt = new Date(data.generatedAt);
/** A package on pub.dev that depends directly on one of ours (scripts/sync.mjs). */
export type Dependent = { name: string; uses: string[]; downloads30d: number };
/** Every such package, most downloaded first. */
export const dependents: Dependent[] = (data as { dependents?: Dependent[] }).dependents ?? [];

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (p = '') => base + p.replace(/^\//, '');

/**
 * Where a project's API reference lives: the copy hosted at /<slug>/api/ when
 * the build generated one (scripts/apidocs.mjs), else pub.dev.
 */
export const apiReference = (p: Project): { href: string; external: boolean } | null => {
  const links = p.links as Project['links'] & { api?: string | null };
  if (links.api) return { href: url(links.api), external: false };
  return links.docs ? { href: links.docs, external: true } : null;
};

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

/** True when the project publishes comparable benchmark data. */
export const hasBenchmarks = (p: Project) => !!p.benchmarks?.groups.length;
export const benchmarked = projects.filter(hasBenchmarks);

/** Speedup formatted as e.g. 0.85×, 2.9×, 12×, 14,003×. */
export const fmtX = (x: number) => `${x >= 10 ? Math.round(x).toLocaleString('en') : x.toFixed(x >= 2 ? 1 : 2)}×`;

/**
 * What a featured card's speedup compares: a speed with the fastest
 * alternative, a compression ratio with the best one.
 */
export const speedupPhrase = (unit: string | undefined) => (unit === 'ratio' ? 'smaller output than the best alternative' : 'the fastest alternative');

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};

/** Input sizes the benchmark explorer offers, largest first. */
export const BENCH_SIZES = ['Large', 'Medium', 'Small'] as const;
/** The explorer's default size, also used for headline numbers: Medium. */
export const DEFAULT_BENCH_SIZE = 1;

/**
 * The column of a group with `count` input-size columns (largest first) that
 * a size picks: the first, the middle or the last. Keep in step with the
 * explorer script in src/pages/[slug]/benchmarks.astro.
 */
export const sizeColumn = (count: number, size: number) =>
  size <= 0 ? 0 : size >= BENCH_SIZES.length - 1 ? count - 1 : Math.floor((count - 1) / 2);

/**
 * Headline numbers for a project's benchmarks at one input size (an index
 * into BENCH_SIZES). Groups whose columns are not input sizes (cost levels,
 * operations) count every column, as the explorer shows them all. Speedup
 * compares the project with the fastest alternative; above 1 means the
 * project is faster. Compression ratios are not speeds, so they count only
 * towards wins.
 */
export function benchSummary(p: Project, size = DEFAULT_BENCH_SIZE) {
  if (!p.benchmarks?.groups.length) return null;
  const speedups: number[] = [];
  for (const g of p.benchmarks.groups) {
    if (g.unit === 'ratio') continue;
    const cols = g.sized ? [sizeColumn(g.columns.length, size)] : g.columns.map((_, i) => i);
    for (const r of g.rows) {
      for (const ci of cols) {
        const ours = r.entries.find((e) => e.ours)?.values[ci];
        const alts = r.entries.filter((e) => !e.ours).map((e) => e.values[ci]).filter((v): v is number => v != null);
        if (ours == null || !alts.length) continue;
        speedups.push(g.unit === 'time' ? Math.min(...alts) / ours : ours / Math.max(...alts));
      }
    }
  }
  if (!speedups.length) return null;
  return {
    median: median(speedups),
    max: Math.max(...speedups),
    compared: speedups.length,
    wins: p.benchmarks.wins,
    headToHead: p.benchmarks.headToHead,
  };
}

export type StatId = 'downloads' | 'likes' | 'points' | 'stars';
export interface Stat {
  id: StatId;
  /** Full label, e.g. "Downloads (30 days)". */
  label: string;
  /** Formatted number, e.g. "12.3K". */
  value: string;
  /** Optional suffix shown in a lighter weight, e.g. "/160". */
  suffix?: string;
  /** One sentence for tooltips and screen readers. */
  title: string;
  /** Where the number comes from. */
  href: string;
}

/**
 * Usage stats synced from pub.dev and GitHub at build time. A stat whose API
 * failed during the sync is null in the data and left out here, so pages
 * simply hide it.
 */
export function projectStats(p: Project): Stat[] {
  const stats: Stat[] = [];
  const pub = p.pub;
  if (pub?.downloads30d != null)
    stats.push({ id: 'downloads', label: 'Downloads (30 days)', value: compact(pub.downloads30d), title: `${pub.downloads30d.toLocaleString('en')} downloads on pub.dev in the last 30 days`, href: pub.url });
  if (pub?.likes != null)
    stats.push({ id: 'likes', label: 'Likes', value: compact(pub.likes), title: `${pub.likes.toLocaleString('en')} likes on pub.dev`, href: pub.url });
  if (pub?.points != null)
    stats.push({
      id: 'points',
      label: 'pub points',
      value: String(pub.points),
      suffix: pub.maxPoints != null ? `/${pub.maxPoints}` : undefined,
      title: `${pub.points}${pub.maxPoints != null ? ` of ${pub.maxPoints}` : ''} pub points`,
      href: `${pub.url}/score`,
    });
  if (p.github.stars != null)
    stats.push({ id: 'stars', label: 'GitHub stars', value: compact(p.github.stars), title: `${p.github.stars.toLocaleString('en')} stars on GitHub`, href: `${p.github.url}/stargazers` });
  return stats;
}
