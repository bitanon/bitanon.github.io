import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { docsCard, renderOgImage, siteCards, type OgCard } from '../../lib/og';

// One social preview card per page: /og/index.png for the home page,
// /og/<slug>.png for each project, /og/<docs id>.png for each docs page.
export const getStaticPaths = (async () => {
  const cards: Record<string, OgCard> = siteCards();
  for (const doc of await getCollection('docs')) cards[doc.id] ??= docsCard(doc.id, doc.data.title, doc.data.description);
  return Object.entries(cards).map(([key, card]) => ({ params: { key }, props: { card } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, props }) => {
  const png = await renderOgImage(props.card as OgCard, params.key as string);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
