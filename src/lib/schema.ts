// schema.org structured data (JSON-LD) for search engines. Site.astro renders
// whatever a page passes as `jsonLd` in a <script type="application/ld+json">.
// Nodes refer to the organization and website by @id; the home page carries
// the full definitions.
import type { Faq } from './toolbox-copy';
import type { Tool } from './toolbox';
import { projects, site, url, type Project } from './data';
import type { Post } from './blog';

export type JsonLd = Record<string, unknown>;

const abs = (path: string, origin: URL | undefined) => new URL(url(path), origin).href;

export const orgId = (origin: URL | undefined) => `${abs('', origin)}#organization`;
const websiteId = (origin: URL | undefined) => `${abs('', origin)}#website`;
const publisher = (origin: URL | undefined) => ({ '@type': 'Organization', '@id': orgId(origin), name: site.title, url: abs('', origin) });

/** Organization and WebSite, for the home page. */
export function homeGraph(origin: URL | undefined): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId(origin),
        name: site.title,
        url: abs('', origin),
        logo: abs('apple-touch-icon.png', origin),
        description: site.description,
        sameAs: [site.github, site.pubPublisher],
        founder: { '@type': 'Person', name: site.founder.name, url: site.founder.url },
      },
      {
        '@type': 'WebSite',
        '@id': websiteId(origin),
        name: site.title,
        url: abs('', origin),
        description: site.description,
        publisher: { '@id': orgId(origin) },
        inLanguage: 'en',
      },
    ],
  };
}

const breadcrumbs = (origin: URL | undefined, items: [name: string, path: string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path, origin) })),
});

/** A project's overview page: its source code, and where it sits on the site. */
export function projectGraph(p: Project, origin: URL | undefined): JsonLd {
  const page = abs(`${p.slug}/`, origin);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareSourceCode',
        '@id': `${page}#code`,
        name: p.name,
        description: p.tagline || p.description,
        url: page,
        codeRepository: p.links.repo,
        programmingLanguage: p.languages,
        ...(p.version ? { version: p.version } : {}),
        ...(p.published ? { dateModified: p.published } : {}),
        ...(p.tags?.length ? { keywords: p.tags.join(', ') } : {}),
        ...(p.links.registry ? { sameAs: [p.links.registry] } : {}),
        author: publisher(origin),
        publisher: publisher(origin),
      },
      breadcrumbs(origin, [
        [site.title, ''],
        [p.name, `${p.slug}/`],
      ]),
    ],
  };
}

/** A Toolbox page: the tool as a free web app, its questions and breadcrumbs. */
export function toolGraph(tool: Tool, faq: Faq[], origin: URL | undefined): JsonLd {
  const page = abs(`toolbox/${tool.id}/`, origin);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${page}#app`,
        name: tool.name,
        description: tool.description,
        url: page,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        ...(tool.keywords?.length ? { keywords: tool.keywords.join(', ') } : {}),
        publisher: publisher(origin),
      },
      {
        '@type': 'FAQPage',
        '@id': `${page}#faq`,
        mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
      breadcrumbs(origin, [
        [site.title, ''],
        ['Toolbox', 'toolbox/'],
        [tool.name, `toolbox/${tool.id}/`],
      ]),
    ],
  };
}

/** The Toolbox index: a collection of the tool pages. */
export function toolboxGraph(tools: Tool[], description: string, origin: URL | undefined): JsonLd {
  const page = abs('toolbox/', origin);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': page,
    name: 'Bitanon Toolbox',
    description,
    url: page,
    publisher: publisher(origin),
    hasPart: tools.map((t) => ({ '@type': 'WebApplication', '@id': `${abs(`toolbox/${t.id}/`, origin)}#app`, name: t.name, url: abs(`toolbox/${t.id}/`, origin) })),
  };
}

const blogId = (origin: URL | undefined) => `${abs('blog/', origin)}#blog`;

/** The blog index: the Blog and its latest posts. */
export function blogGraph(posts: Post[], description: string, origin: URL | undefined): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': blogId(origin),
    name: `${site.title} blog`,
    description,
    url: abs('blog/', origin),
    publisher: publisher(origin),
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: abs(`blog/${p.slug}/`, origin),
      datePublished: p.date.toISOString(),
    })),
  };
}

/** One blog post (an article or a release's notes) and its breadcrumbs. */
export function postGraph(post: Post, origin: URL | undefined): JsonLd {
  const page = abs(`blog/${post.slug}/`, origin);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${page}#post`,
        headline: post.title,
        description: post.description,
        url: page,
        mainEntityOfPage: page,
        datePublished: post.date.toISOString(),
        image: abs(`og/blog/${post.slug}.png`, origin),
        isPartOf: { '@id': blogId(origin) },
        ...(post.project ? { about: { '@type': 'SoftwareSourceCode', name: post.project.name, url: abs(`${post.project.slug}/`, origin) } } : {}),
        author: publisher(origin),
        publisher: publisher(origin),
      },
      breadcrumbs(origin, [
        [site.title, ''],
        ['Blog', 'blog/'],
        [post.title, `blog/${post.slug}/`],
      ]),
    ],
  };
}

/**
 * A docs page (a project's guide, changelog or one of its guides): the page
 * as a TechArticle about the project, and its breadcrumbs.
 */
export function docGraph(doc: { id: string; title: string; description?: string }, origin: URL | undefined): JsonLd {
  const [slug] = doc.id.split('/');
  const p = projects.find((x) => x.slug === slug);
  const path = `${doc.id.replace(/\/?index$/, '')}/`;
  const page = abs(path, origin);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${page}#article`,
        headline: doc.title,
        ...(doc.description ? { description: doc.description } : {}),
        url: page,
        mainEntityOfPage: page,
        inLanguage: 'en',
        ...(p ? { about: { '@type': 'SoftwareSourceCode', '@id': `${abs(`${p.slug}/`, origin)}#code`, name: p.name } } : {}),
        author: publisher(origin),
        publisher: publisher(origin),
      },
      breadcrumbs(origin, [
        [site.title, ''],
        ...(p ? ([[p.name, `${p.slug}/`]] as [string, string][]) : []),
        [doc.title, path],
      ]),
    ],
  };
}
