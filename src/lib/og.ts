// Open Graph / Twitter card images, rendered at build time.
//
// Every page gets a 1200×630 PNG at /og/<page path>.png (the home page is
// /og/index.png). Satori lays the card out and turns all text into paths, so
// the output does not depend on fonts installed on the build machine; sharp
// rasterises the SVG. Fonts are the static Fontsource builds of the site's
// Inter and JetBrains Mono (Satori cannot read the variable woff2 files).

import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { STATUS_LABELS, benchSummary, fmtX, projects, site, type Project } from './data';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/** Path of a page's card, relative to the site base: `og/hashlib/guide.png`. */
export const ogImagePath = (key: string) => `og/${key || 'index'}.png`;

/** The card key for a page path: `/hashlib/guide/` → `hashlib/guide`, `/` → `index`. */
export const ogKey = (pathname: string, base = '/') =>
  pathname.slice(pathname.startsWith(base) ? base.length : 0).replace(/^\/+|\/+$/g, '') || 'index';

export type OgCard =
  | { kind: 'home' }
  | { kind: 'project'; project: Project }
  | { kind: 'page'; project?: Project; eyebrow: string; title: string; description?: string; stat?: { value: string; label: string }; note?: string };

// ------------------------------------------------------------------ assets --

const root = process.cwd();
const fontFile = (pkg: string, file: string) => fs.readFileSync(path.join(root, 'node_modules', '@fontsource', pkg, 'files', file));

let assets: { fonts: Parameters<typeof satori>[1]['fonts']; logo: string } | undefined;
async function loadAssets() {
  if (assets) return assets;
  const inter = (weight: 400 | 500 | 700 | 800) => ({
    name: 'Inter',
    data: fontFile('inter', `inter-latin-${weight}-normal.woff`),
    weight,
    style: 'normal' as const,
  });
  const logo = await sharp(path.join(root, 'src', 'assets', 'logo.png')).resize(192, 192).png().toBuffer();
  assets = {
    fonts: [
      inter(400),
      inter(500),
      inter(700),
      inter(800),
      { name: 'JetBrains Mono', data: fontFile('jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff'), weight: 500, style: 'normal' },
    ],
    logo: `data:image/png;base64,${logo.toString('base64')}`,
  };
  return assets;
}

// ----------------------------------------------------------------- markup --

type Style = Record<string, string | number>;
type Node = { type: string; props: Record<string, unknown> } | string | null | false | undefined;
type El = { type: string; props: Record<string, unknown> };

// Satori takes React-like element objects; this keeps the layout readable
// without pulling in JSX for one file. Every div is a flex container.
const h = (type: string, props: Record<string, unknown> & { style?: Style }, ...children: Node[]): El => {
  const kids = children.filter((c) => c != null && c !== false);
  const style = type === 'div' ? { display: 'flex', ...props.style } : props.style;
  return { type, props: { ...props, style, children: kids.length <= 1 ? kids[0] : kids } };
};

const C = {
  canvas: '#07080c',
  fg: '#ffffff',
  body: '#d4d4d8',
  muted: '#a1a1aa',
  subtle: '#71717a',
  line: 'rgba(255,255,255,0.08)',
  brand: '#7c6cff',
  cyan: '#22d3ee',
};
const MONO = 'JetBrains Mono';

/** `#rrggbb` + alpha → `rgba()`, for tints of a project accent. */
const tint = (hex: string, a: number) => {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const clamp = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).replace(/[\s,.;:—-]+\S*$/, '')}…` : s);

// Geometric glyphs used as project marks that the latin font subsets lack,
// drawn as SVG so they don't render as blank boxes.
const SHAPES: Record<string, (c: string) => string> = {
  '◈': (c) => `<path d="M50 6 94 50 50 94 6 50Z" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round"/><path d="M50 30 70 50 50 70 30 50Z" fill="${c}"/>`,
  '◆': (c) => `<path d="M50 6 94 50 50 94 6 50Z" fill="${c}"/>`,
  '◇': (c) => `<path d="M50 6 94 50 50 94 6 50Z" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round"/>`,
  '●': (c) => `<circle cx="50" cy="50" r="42" fill="${c}"/>`,
  '■': (c) => `<rect x="10" y="10" width="80" height="80" rx="6" fill="${c}"/>`,
  '▲': (c) => `<path d="M50 8 94 88H6Z" fill="${c}"/>`,
};

/** A project's icon from public/, as a data URI Satori can draw. */
function iconData(p: Project) {
  if (!p.icon) return null;
  const file = path.join(root, 'public', p.icon);
  return fs.existsSync(file) ? `data:image/png;base64,${fs.readFileSync(file).toString('base64')}` : null;
}

/** The rounded-square project mark from the site (ProjectMark.astro). */
function mark(p: Project, size: number) {
  const glyph = p.glyph ?? p.name.charAt(0);
  const shape = SHAPES[glyph];
  const icon = iconData(p);
  const inner = icon
    ? h('img', { src: icon, width: size, height: size, style: { borderRadius: size * 0.26 } })
    : shape
    ? h('img', {
        src: `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${shape(p.accent)}</svg>`).toString('base64')}`,
        width: size * 0.42,
        height: size * 0.42,
      })
    : glyph;
  return h(
    'div',
    {
      style: {
        width: size,
        height: size,
        borderRadius: size * 0.26,
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: MONO,
        fontSize: size * (glyph.length > 1 ? 0.36 : 0.44),
        color: p.accent,
        background: `linear-gradient(160deg, ${tint(p.accent, 0.22)}, ${tint(p.accent, 0.08)})`,
        border: `2px solid ${tint(p.accent, 0.45)}`,
        boxShadow: `0 16px 60px -12px ${tint(p.accent, 0.55)}`,
      },
    },
    inner,
  );
}

function chip(text: string, color: string, opts: { mono?: boolean; solid?: boolean } = {}) {
  return h(
    'div',
    {
      style: {
        alignItems: 'center',
        padding: '10px 20px',
        borderRadius: 999,
        fontSize: 24,
        fontWeight: 500,
        fontFamily: opts.mono ? MONO : 'Inter',
        color: opts.solid ? color : C.body,
        background: opts.solid ? tint(color, 0.14) : 'rgba(255,255,255,0.04)',
        border: `1.5px solid ${opts.solid ? tint(color, 0.4) : C.line}`,
      },
    },
    text,
  );
}

/** Shared frame: grid, accent glow, brand row on top, domain + path at the bottom. */
function frame(accent: string, body: El, footer: { left?: El; path: string }, logo: string) {
  return h(
    'div',
    {
      style: {
        // Satori defaults to content-box sizing; without this the padding
        // would push the card past the canvas.
        boxSizing: 'border-box',
        width: OG_WIDTH,
        height: OG_HEIGHT,
        flexDirection: 'column',
        padding: '48px 72px',
        backgroundColor: C.canvas,
        backgroundImage: [
          `radial-gradient(circle at 12% 0%, ${tint(accent, 0.3)}, transparent 55%)`,
          `radial-gradient(circle at 100% 100%, ${tint(C.cyan, 0.08)}, transparent 45%)`,
        ].join(', '),
        fontFamily: 'Inter',
        color: C.fg,
        position: 'relative',
      },
    },
    // Faint grid, as behind the site's hero.
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: OG_WIDTH,
        height: OG_HEIGHT,
        backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
        backgroundSize: '64px 64px',
        opacity: 0.5,
      },
    }),
    h(
      'div',
      { style: { alignItems: 'center', gap: 16 } },
      h('img', { src: logo, width: 52, height: 52, style: { borderRadius: 999, border: '1.5px solid rgba(255,255,255,0.15)' } }),
      h('div', { style: { fontSize: 32, fontWeight: 700, letterSpacing: -0.5 } }, site.title),
    ),
    h('div', { style: { flexGrow: 1, flexShrink: 1, minHeight: 0, padding: '24px 0', flexDirection: 'column', justifyContent: 'center' } }, body),
    h(
      'div',
      { style: { flexShrink: 0, alignItems: 'center', justifyContent: 'space-between', borderTop: `1.5px solid ${C.line}`, paddingTop: 26 } },
      footer.left ?? h('div', {}),
      h(
        'div',
        { style: { flexShrink: 0, whiteSpace: 'nowrap', fontFamily: MONO, fontSize: 24, color: C.muted } },
        h('span', { style: { color: C.fg } }, 'bitanon.dev'),
        h('span', {}, footer.path),
      ),
    ),
  );
}

function homeCard(logo: string) {
  const body = h(
    'div',
    { style: { flexDirection: 'column' } },
    h('div', { style: { fontSize: 76, fontWeight: 800, letterSpacing: -2.5, lineHeight: 1.05, maxWidth: 980 } }, site.tagline),
    h('div', { style: { marginTop: 26, fontSize: 27, lineHeight: 1.45, color: C.muted, maxWidth: 1020 } }, clamp(site.description, 200)),
  );
  const left = h(
    'div',
    { style: { alignItems: 'center', gap: 26 } },
    ...projects.map((p) =>
      h(
        'div',
        { style: { alignItems: 'center', gap: 12, fontSize: 26, fontWeight: 500, color: C.body } },
        h('div', { style: { width: 12, height: 12, borderRadius: 999, background: p.accent, boxShadow: `0 0 14px ${p.accent}` } }),
        p.name,
      ),
    ),
  );
  return frame(C.brand, body, { left, path: '' }, logo);
}

function projectCard(p: Project, logo: string) {
  const tagline = p.tagline ?? p.description;
  const body = h(
    'div',
    { style: { flexDirection: 'column' } },
    h(
      'div',
      { style: { alignItems: 'center', gap: 32 } },
      mark(p, 128),
      h(
        'div',
        { style: { flexDirection: 'column' } },
        p.category && h('div', { style: { fontSize: 24, fontWeight: 600, letterSpacing: 3, color: p.accent, textTransform: 'uppercase' } }, p.category),
        h('div', { style: { fontSize: 112, fontWeight: 800, letterSpacing: -4, lineHeight: 1 } }, p.name),
      ),
    ),
    h('div', { style: { marginTop: 36, fontSize: 38, lineHeight: 1.35, color: C.body, maxWidth: 1000 } }, clamp(tagline, 110)),
  );
  const status = p.status && p.status !== 'stable' ? STATUS_LABELS[p.status] : null;
  const left = h(
    'div',
    { style: { alignItems: 'center', gap: 14 } },
    p.version && chip(`v${p.version}`, p.accent, { mono: true, solid: true }),
    status && chip(status, '#f5a524', { solid: true }),
    p.install && chip(p.install, C.fg, { mono: true }),
  );
  return frame(p.accent, body, { left, path: `/${p.slug}/` }, logo);
}

function pageCard(card: Extract<OgCard, { kind: 'page' }>, key: string, logo: string) {
  const p = card.project;
  const accent = p?.accent ?? C.brand;
  const body = h(
    'div',
    { style: { flexDirection: 'column' } },
    h(
      'div',
      { style: { alignItems: 'center', gap: 20 } },
      p && mark(p, 64),
      h('div', { style: { fontSize: 30, fontWeight: 600, color: accent } }, card.eyebrow),
    ),
    h(
      'div',
      { style: { marginTop: 24, fontSize: card.title.length > 18 ? 76 : 96, fontWeight: 800, letterSpacing: -3, lineHeight: 1.05, maxWidth: 1050 } },
      clamp(card.title, 60),
    ),
    card.description && h('div', { style: { marginTop: 24, fontSize: 30, lineHeight: 1.4, color: C.muted, maxWidth: 1000 } }, clamp(card.description, 115)),
  );
  const left = card.stat
    ? h(
        'div',
        { style: { alignItems: 'baseline', gap: 14 } },
        h('div', { style: { fontSize: 44, fontWeight: 800, color: accent, letterSpacing: -1 } }, card.stat.value),
        h('div', { style: { fontSize: 24, color: C.muted, whiteSpace: 'nowrap' } }, card.stat.label),
      )
    : card.note
      ? chip(card.note, accent, { solid: true })
      : p?.version
        ? chip(`${p.name} v${p.version}`, accent, { mono: true, solid: true })
        : undefined;
  return frame(accent, body, { left, path: key === 'index' ? '' : `/${key}/` }, logo);
}

/** Renders one card to PNG bytes. */
export async function renderOgImage(card: OgCard, key: string): Promise<Buffer> {
  const { fonts, logo } = await loadAssets();
  const tree = card.kind === 'home' ? homeCard(logo) : card.kind === 'project' ? projectCard(card.project, logo) : pageCard(card, key, logo);
  // Satori's types expect a ReactNode; our element objects have the same shape.
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width: OG_WIDTH, height: OG_HEIGHT, fonts });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: false }).toBuffer();
}

/** Cards for the hand-written (non-docs) pages, keyed like `ogKey()`. */
export function siteCards(): Record<string, OgCard> {
  const cards: Record<string, OgCard> = {
    index: { kind: 'home' },
    blog: {
      kind: 'page',
      eyebrow: 'Blog',
      title: 'News and release notes',
      description: 'What is new across Bitanon, with a post for every release.',
      note: 'RSS feed: bitanon.dev/blog/rss.xml',
    },
    benchmarks: {
      kind: 'page',
      eyebrow: 'Benchmarks',
      title: 'Measured against the alternatives',
      description: 'Every Bitanon project, benchmarked head-to-head with the packages you would otherwise pick.',
    },
  };
  for (const p of projects) {
    cards[p.slug] = { kind: 'project', project: p };
    const s = benchSummary(p);
    if (s) {
      cards[`${p.slug}/benchmarks`] = {
        kind: 'page',
        project: p,
        eyebrow: `${p.name} benchmarks`,
        title: 'Head-to-head performance',
        description: `${p.name} against the alternatives across ${s.compared} benchmarks.`,
        stat: s.median > 1 ? { value: fmtX(s.median), label: 'median speedup vs. the fastest alternative' } : undefined,
      };
    }
  }
  return cards;
}

/** Card for a Starlight docs page (`hashlib/guide`, `cipherlib/changelog`, ...). */
export function docsCard(id: string, title: string, description?: string): OgCard {
  const p = projects.find((x) => id === x.slug || id.startsWith(`${x.slug}/`));
  // Synced titles repeat the project ("hashlib guide"); the eyebrow already names it.
  const short = p && title.toLowerCase().startsWith(`${p.name.toLowerCase()} `) ? title.slice(p.name.length + 1) : title;
  return {
    kind: 'page',
    project: p,
    eyebrow: p ? `${p.name} docs` : `${site.title} docs`,
    title: short.charAt(0).toUpperCase() + short.slice(1),
    description: description ?? p?.tagline ?? p?.description,
  };
}
