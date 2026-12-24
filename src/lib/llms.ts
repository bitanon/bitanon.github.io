// The site for AI tools, as plain Markdown: /llms.txt is an index of the docs
// in the llmstxt.org format, and /llms-full.txt is the text of every guide in
// one file. Both are made from what scripts/sync.mjs pulled for this build,
// so they follow the projects like the pages do.
import { getCollection, type CollectionEntry } from 'astro:content';
import { getPosts } from './blog';
import { KIND_LABELS, apiReference, hasBenchmarks, projects, site, url, type Project } from './data';
import { toolUrl, tools } from './toolbox';

type Doc = CollectionEntry<'docs'>;

const link = (title: string, href: string, note?: string | null) => `- [${title}](${href})${note ? `: ${note}` : ''}`;

/** Sections of an index: a heading over a list, left out when it is empty. */
const section = (title: string, items: string[]) => (items.length ? [`## ${title}`, items.join('\n')] : []);

/** "Dart library, version 4.2.5. Install: `dart pub add hashlib`." */
function facts(p: Project) {
  const what = `${p.languages.join(' and ')} ${KIND_LABELS[p.kind].toLowerCase()}`.trim();
  return `${what}${p.version ? `, version ${p.version}` : ''}.${p.install ? ` Install: \`${p.install}\`.` : ''}`;
}

/** Guides for people working on a project rather than with it. */
const forContributors = (g: Project['guides'][number]) => /^contribut/i.test(g.group ?? '');

/** The /llms.txt index. */
export async function llmsIndex(origin: URL | undefined) {
  const abs = (path: string) => new URL(path, origin).href;
  const page = (p: Project, path = '') => abs(url(`${p.slug}/${path}`));
  const guideLink = (p: Project, g: Project['guides'][number], prefix = '') => link(prefix + g.title, page(p, g.href), g.description);
  const articles = (await getPosts()).filter((post) => post.kind === 'article');

  const blocks = [
    `# ${site.title}`,
    `> ${site.description}`,
    `The text of every guide listed here is in one file: [llms-full.txt](${abs(url('llms-full.txt'))}).`,
    ...section('Projects', projects.map((p) => link(p.name, page(p), `${p.tagline ?? p.description} ${facts(p)}`))),
    ...projects.flatMap((p) => {
      const api = apiReference(p);
      return section(p.name, [
        link(`${p.name} guide`, page(p, 'guide/'), p.kind === 'app' ? 'Download, build from source and the license.' : 'Install, quickstart, usage and recipes.'),
        ...p.guides.filter((g) => !forContributors(g)).map((g) => guideLink(p, g)),
        ...(api ? [link('API reference', abs(api.href), 'Every public symbol.')] : []),
        ...(hasBenchmarks(p) ? [link('Benchmarks', page(p, 'benchmarks/'), 'Comparison with the alternatives.')] : []),
        link('Source code', p.links.repo),
      ]);
    }),
    ...section('Toolbox', [
      link('Bitanon Toolbox', abs(url('toolbox/')), 'Hash, encode, encrypt and generate in the browser. Nothing is uploaded.'),
      link('bitanon command and MCP server', abs(url('toolbox/cli/')), 'The same tools in a terminal, and for AI agents over MCP.'),
      ...tools.map((t) => link(t.name, abs(toolUrl(t)), t.summary)),
    ]),
    ...section('Blog', articles.map((post) => link(post.title, abs(url(`blog/${post.slug}/`)), post.description))),
    ...section('Optional', [
      ...projects.flatMap((p) => [
        ...(p.hasChangelog ? [link(`${p.name} changelog`, page(p, 'changelog/'), 'Every release and what changed.')] : []),
        ...p.guides.filter(forContributors).map((g) => guideLink(p, g, `${p.name}: `)),
      ]),
      link('Release notes', abs(url('blog/')), 'A post for every release.'),
      link('Privacy', abs(url('privacy/'))),
    ]),
  ];
  return blocks.join('\n\n') + '\n';
}

const unescapeHtml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/**
 * A synced page's Markdown, made to stand on its own: links get their full
 * address, charts are ```mermaid blocks again (scripts/sync.mjs turns them
 * into HTML), and pictures are left out. Code is not touched.
 */
function standalone(md: string, page: string) {
  const full = (href: string) => (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(href) ? href : new URL(href, page).href);
  return md
    .replace(/<pre class="mermaid">([\s\S]*?)<\/pre>/g, (_, src: string) => `\`\`\`mermaid\n${unescapeHtml(src)}\n\`\`\``)
    .split(/(^[ \t]*(?:```|~~~)[^\n]*\n[\s\S]*?^[ \t]*(?:```|~~~)[ \t]*$|`[^`\n]*`)/m)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*?<img\b[\s\S]*?<\/p>/g, '')
            .replace(/^!\[[^\]]*\]\([^)]*\)[ \t]*$/gm, '')
            .replace(/(\]\(\s*<?)([^)\s>]+)/g, (_, open: string, href: string) => open + full(href))
            .replace(/^(\s*\[[^\]]+\]:\s*)(\S+)/gm, (_, label: string, href: string) => label + full(href))
            .replace(/\bhref="([^"]+)"/g, (_, href: string) => `href="${full(href)}"`)
            .replace(/\n{3,}/g, '\n\n'),
    )
    .join('')
    .trim();
}

/** The /llms-full.txt file: every guide, project by project, in sidebar order. */
export async function llmsFull(origin: URL | undefined) {
  const abs = (path: string) => new URL(path, origin).href;
  const docs = await getCollection('docs');
  // The guide index only lists the other pages, and changelogs describe
  // versions that are no longer current. Both are on the site.
  const skip = (p: Project, d: Doc) => d.id === `${p.slug}/changelog` || d.id === `${p.slug}/${p.guidesIndex?.href.replace(/\/$/, '')}`;
  const pages = projects.flatMap((p) =>
    docs
      .filter((d) => d.id.startsWith(`${p.slug}/`) && !skip(p, d))
      .sort((a, b) => (a.data.sidebar.order ?? Infinity) - (b.data.sidebar.order ?? Infinity) || a.id.localeCompare(b.id))
      .map((d) => {
        const page = abs(url(`${d.id}/`));
        const title = d.data.title.includes(p.name) ? d.data.title : `${p.name}: ${d.data.title}`;
        return `# ${title}\n\nSource: ${page}\n\n${standalone(d.body ?? '', page)}`;
      }),
  );
  const intro = [
    `# ${site.title} documentation`,
    `> ${site.description}`,
    `Every guide on ${abs(url())} in one file. The index, with links to the API references and changelogs, is [llms.txt](${abs(url('llms.txt'))}).`,
    projects.map((p) => link(p.name, abs(url(`${p.slug}/`)), `${p.tagline ?? p.description} ${facts(p)}`)).join('\n'),
  ].join('\n\n');
  return [intro, ...pages].join('\n\n---\n\n') + '\n';
}
