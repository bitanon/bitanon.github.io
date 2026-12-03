import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getPosts, postHtml } from '../../lib/blog';
import { site, url } from '../../lib/data';

// RSS 2.0 feed of every blog post, release notes included, with full content.
export const GET: APIRoute = async (context) => {
  const posts = await getPosts();
  return rss({
    title: `${site.title} blog`,
    description: 'News from Bitanon and release notes for every project.',
    site: new URL(url('blog/'), context.site),
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: [
      '<language>en</language>',
      `<atom:link href="${new URL(url('blog/rss.xml'), context.site)}" rel="self" type="application/rss+xml"/>`,
    ].join(''),
    items: posts.map((post) => ({
      title: post.title,
      link: url(`blog/${post.slug}/`),
      pubDate: post.date,
      description: post.description,
      content: postHtml(post),
      categories: [post.kind === 'release' ? 'Release' : 'Article', ...(post.project ? [post.project.name] : [])],
    })),
  });
};
