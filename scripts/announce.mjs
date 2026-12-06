#!/usr/bin/env node
// Announces new blog posts (release notes and articles) from the live RSS
// feed on Bluesky and Mastodon. Run by .github/workflows/announce.yml after
// every deploy; nothing in the project repos is involved.
//
// What has been posted is kept in a JSON state file (`--state`), one record
// per post link and platform, so nothing is posted twice. A platform without
// a record yet (first run, or a platform whose secrets were just added) is
// seeded: every post already in the feed is marked as announced and nothing
// is posted, so turning a platform on never floods it with old posts. Posts
// older than `--max-age-days` are never announced either.
//
// A platform is enabled only when its credentials are set:
//   Bluesky:  BLUESKY_HANDLE, BLUESKY_APP_PASSWORD  (BLUESKY_SERVICE optional)
//   Mastodon: MASTODON_URL (the instance, e.g. https://fosstodon.org), MASTODON_TOKEN
//
// Usage:
//   node scripts/announce.mjs --state state/posted.json [--dry-run]
//     [--feed https://bitanon.dev/blog/rss.xml | --feed ./rss.xml]
//     [--max-age-days 7]
// --dry-run logs in with any credentials that are set (and fails if they are
// rejected), prints what would be posted and writes nothing. It works without
// credentials, treating every platform as enabled, and when there is nothing
// new it previews the newest post so the format can be checked.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { projects, site } from '../projects.config.mjs';

const { values: args } = parseArgs({
  options: {
    feed: { type: 'string', default: 'https://bitanon.dev/blog/rss.xml' },
    state: { type: 'string', default: 'posted.json' },
    'dry-run': { type: 'boolean', default: false },
    'max-age-days': { type: 'string', default: '7' },
  },
});
const dryRun = args['dry-run'];
const maxAgeMs = Number(args['max-age-days']) * 24 * 3600 * 1000;
const env = process.env;

// ---------------------------------------------------------------- the feed

const decode = (s) =>
  s
    .replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&')
    .trim();

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : '';
};

/** The feed's items, newest first: { link, title, description, date, categories }. */
export function parseFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => ({
      link: tag(item, 'link'),
      title: tag(item, 'title'),
      description: tag(item, 'description'),
      date: new Date(tag(item, 'pubDate')),
      categories: [...item.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((m) => decode(m[1])),
    }))
    .filter((i) => i.link)
    .sort((a, b) => b.date - a.date);
}

async function readText(source) {
  if (!/^https?:/.test(source)) return readFileSync(source, 'utf8');
  const res = await fetch(source, { headers: { 'cache-control': 'no-cache' } });
  if (!res.ok) throw new Error(`GET ${source}: ${res.status}`);
  return res.text();
}

// ---------------------------------------------------------------- the text

const graphemes = (s) => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].length;

/** Hashtags (without `#`) for a post, from its project's languages. */
function hashtagsFor(item) {
  const project = projects.find((p) => item.categories.includes(p.name));
  const byLanguage = site.announce?.hashtags ?? {};
  const tags = (project?.languages ?? []).flatMap((l) => byLanguage[l] ?? [l.toLowerCase()]);
  return [...new Set(tags)];
}

/**
 * The announcement: a headline, the post's description (shortened to fit
 * `limit`, as measured by `measure`), the link and hashtags.
 */
export function compose(item, { limit, measure }) {
  const release = item.categories.includes('Release');
  const head = release ? `${item.title} is out.` : item.title;
  const tags = hashtagsFor(item).map((t) => `#${t}`).join(' ');
  const build = (desc) => [head, desc, item.link, tags].filter(Boolean).join('\n\n');
  let desc = item.description;
  if (desc === `What changed in ${item.title}.`) desc = ''; // the feed's placeholder
  while (desc && measure(build(desc)) > limit) {
    const cut = desc.slice(0, -1).replace(/\s+\S*$/, '');
    desc = cut && cut.length < desc.length - 1 ? `${cut.replace(/[\s.,;:]+$/, '')}…` : '';
    if (desc === '…') desc = '';
  }
  return { text: build(desc), tags: hashtagsFor(item) };
}

// ---------------------------------------------------------------- platforms

/** The og:image of a page, for Bluesky's link card. */
async function ogImage(link) {
  try {
    const html = await readText(link);
    const m = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/);
    return m ? decode(m[1]) : null;
  } catch {
    return null;
  }
}

const blueskyXrpc = async (method, body, { token, type = 'application/json' } = {}) => {
  const service = env.BLUESKY_SERVICE || 'https://bsky.social';
  const res = await fetch(`${service}/xrpc/${method}`, {
    method: 'POST',
    headers: { 'content-type': type, ...(token && { authorization: `Bearer ${token}` }) },
    body: type === 'application/json' ? JSON.stringify(body) : body,
  });
  if (!res.ok) throw new Error(`Bluesky ${method}: ${res.status} ${await res.text()}`);
  return res.json();
};

const blueskyLogin = () =>
  blueskyXrpc('com.atproto.server.createSession', {
    identifier: env.BLUESKY_HANDLE,
    password: env.BLUESKY_APP_PASSWORD,
  });

const bluesky = {
  name: 'Bluesky',
  enabled: () => Boolean(env.BLUESKY_HANDLE && env.BLUESKY_APP_PASSWORD),
  // 300 graphemes; links are counted in full.
  compose: (item) => compose(item, { limit: 300, measure: graphemes }),
  /** Logs in; returns the account handle. */
  check: async () => (await blueskyLogin()).handle,
  async post(item, { text, tags }) {
    const session = await blueskyLogin();
    const token = session.accessJwt;

    // Links and hashtags are plain text on Bluesky until marked as facets,
    // which address UTF-8 byte ranges.
    const bytes = (s) => Buffer.byteLength(s, 'utf8');
    const facet = (needle, feature) => {
      const at = text.indexOf(needle);
      if (at < 0) return [];
      const byteStart = bytes(text.slice(0, at));
      return [{ index: { byteStart, byteEnd: byteStart + bytes(needle) }, features: [feature] }];
    };
    const facets = [
      ...facet(item.link, { $type: 'app.bsky.richtext.facet#link', uri: item.link }),
      ...tags.flatMap((t) => facet(`#${t}`, { $type: 'app.bsky.richtext.facet#tag', tag: t })),
    ];

    // Bluesky doesn't fetch link previews itself: build the card here.
    const external = { uri: item.link, title: item.title, description: item.description };
    const image = await ogImage(item.link);
    if (image) {
      const res = await fetch(image);
      if (res.ok) {
        const blob = await blueskyXrpc('com.atproto.repo.uploadBlob', await res.arrayBuffer(), {
          token,
          type: res.headers.get('content-type') || 'image/png',
        });
        external.thumb = blob.blob;
      }
    }

    const record = await blueskyXrpc(
      'com.atproto.repo.createRecord',
      {
        repo: session.did,
        collection: 'app.bsky.feed.post',
        record: {
          $type: 'app.bsky.feed.post',
          text,
          facets,
          langs: ['en'],
          createdAt: new Date().toISOString(),
          embed: { $type: 'app.bsky.embed.external', external },
        },
      },
      { token },
    );
    const rkey = record.uri.split('/').pop();
    return `https://bsky.app/profile/${session.handle}/post/${rkey}`;
  },
};

const mastodon = {
  name: 'Mastodon',
  enabled: () => Boolean(env.MASTODON_URL && env.MASTODON_TOKEN),
  // 500 characters; every link counts as 23.
  compose: (item) => compose(item, { limit: 500, measure: (s) => [...s.replace(/https?:\/\/\S+/g, 'x'.repeat(23))].length }),
  /** Checks the token; returns the app's name. */
  async check() {
    const res = await fetch(new URL('/api/v1/apps/verify_credentials', env.MASTODON_URL), {
      headers: { authorization: `Bearer ${env.MASTODON_TOKEN}` },
    });
    if (!res.ok) throw new Error(`Mastodon: ${res.status} ${await res.text()}`);
    return `app "${(await res.json()).name}" on ${new URL(env.MASTODON_URL).host}`;
  },
  async post(item, { text }) {
    const res = await fetch(new URL('/api/v1/statuses', env.MASTODON_URL), {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.MASTODON_TOKEN}`,
        'content-type': 'application/json',
        // Mastodon drops a repeat of the same key for an hour: a second guard
        // against double posting if saving the state fails after a post.
        'idempotency-key': `bitanon:${item.link}`,
      },
      body: JSON.stringify({ status: text, visibility: 'public', language: 'en' }),
    });
    if (!res.ok) throw new Error(`Mastodon: ${res.status} ${await res.text()}`);
    return (await res.json()).url;
  },
};

const PLATFORMS = { bluesky, mastodon };

// ---------------------------------------------------------------- main

const state = existsSync(args.state) ? JSON.parse(readFileSync(args.state, 'utf8')) : {};
state.platforms ??= {};
state.posts ??= {};
const save = () => {
  if (dryRun) return;
  mkdirSync(dirname(args.state), { recursive: true });
  writeFileSync(args.state, `${JSON.stringify(state, null, 2)}\n`);
};

const items = parseFeed(await readText(args.feed));
console.log(`${items.length} posts in ${args.feed}`);
const now = Date.now();
let failed = false;

for (const [id, platform] of Object.entries(PLATFORMS)) {
  if (!platform.enabled() && !dryRun) {
    console.log(`\n${platform.name}: skipped (credentials not set)`);
    continue;
  }
  // A dry run still logs in, to prove the credentials work.
  if (dryRun) {
    if (!platform.enabled()) console.log(`\n${platform.name}: credentials not set (a real run skips it)`);
    else {
      try {
        console.log(`\n${platform.name}: credentials OK (${await platform.check()})`);
      } catch (e) {
        failed = true;
        console.error(`\n${platform.name}: credentials REJECTED: ${e.message}`);
      }
    }
  }
  const done = (item) => Boolean(state.posts[item.link]?.[id]);
  const mark = (item, value) => ((state.posts[item.link] ??= {})[id] = value);

  if (!state.platforms[id]) {
    console.log(`\n${platform.name}: first run, marking ${items.length} existing posts as announced`);
    const at = new Date().toISOString();
    for (const item of items) if (!done(item)) mark(item, { seeded: at });
    state.platforms[id] = { since: at };
    save();
    if (dryRun && items[0]) {
      console.log(`Preview of the newest post:\n${indent(platform.compose(items[0]).text)}`);
    }
    continue;
  }

  const fresh = items.filter((i) => !done(i) && now - i.date.getTime() <= maxAgeMs).reverse();
  console.log(`\n${platform.name}: ${fresh.length} to announce`);
  for (const item of items) {
    if (done(item) || fresh.includes(item)) continue;
    console.log(`  too old, never announced: ${item.link}`);
    mark(item, { skipped: new Date().toISOString() });
  }
  save();
  if (dryRun && !fresh.length && items[0]) {
    console.log(`Preview of the newest post:\n${indent(platform.compose(items[0]).text)}`);
  }

  for (const item of fresh) {
    const message = platform.compose(item);
    if (dryRun) {
      console.log(`Would post:\n${indent(message.text)}`);
      continue;
    }
    try {
      const url = await platform.post(item, message);
      mark(item, { url, at: new Date().toISOString() });
      save();
      console.log(`  posted ${item.link} -> ${url}`);
    } catch (e) {
      failed = true;
      console.error(`  FAILED ${item.link}: ${e.message}`);
    }
  }
}

function indent(text) {
  return text.replace(/^/gm, '  | ');
}

if (failed) process.exit(1);
