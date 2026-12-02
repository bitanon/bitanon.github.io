// Links every "RFC 1234" / "RFC-1234" / "RFC1234" mention to the RFC on the
// IETF Datatracker. Used three ways so library repos need no changes:
//   - linkRfcsInMarkdown: Markdown pages that scripts/sync.mjs writes,
//   - markedRfc: HTML that scripts/sync.mjs renders with marked,
//   - rfcParts: plain strings in Astro pages (see components/RfcText.astro).
// Text already inside a link, inline code or a code block is left alone.

const RFC = /\bRFC[- ]?(\d{3,5})\b/g;

/** @param {number | string} n */
export const rfcUrl = (n) => `https://datatracker.ietf.org/doc/html/rfc${Number(n)}`;

/**
 * Splits text into plain strings and RFC links.
 * @param {string} text
 * @returns {(string | { text: string, href: string })[]}
 */
export function rfcParts(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(RFC)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ text: m[0], href: rfcUrl(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Pieces of a Markdown line that must not be touched: inline code, links and
// images, reference links, HTML links and tags, bare URLs.
const PROTECTED = /<a\b[^>]*>.*?<\/a>|`+[^`]*`+|!?\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])?|<[^>]+>|https?:\/\/\S+/g;

/**
 * Turns RFC mentions in Markdown source into Markdown links. Skips fenced code
 * blocks, reference definitions and everything PROTECTED matches.
 * @param {string} md
 */
export function linkRfcsInMarkdown(md) {
  let fence = '';
  return md
    .split('\n')
    .map((line) => {
      const f = /^\s*(`{3,}|~{3,})/.exec(line);
      if (f) {
        if (!fence) fence = f[1][0];
        else if (f[1][0] === fence) fence = '';
        return line;
      }
      if (fence || /^\s*\[[^\]]+\]:/.test(line) || /^( {4}|\t)/.test(line)) return line;
      let out = '';
      let last = 0;
      const link = (t) => t.replace(RFC, (m, n) => `[${m}](${rfcUrl(n)})`);
      for (const m of line.matchAll(PROTECTED)) {
        out += link(line.slice(last, m.index)) + m[0];
        last = m.index + m[0].length;
      }
      return out + link(line.slice(last));
    })
    .join('\n');
}

/** marked extension: an inline token for RFC mentions outside links. */
export const markedRfc = {
  extensions: [
    {
      name: 'rfc',
      level: 'inline',
      /** @param {string} src */
      start(src) {
        const m = /RFC[- ]?\d/.exec(src);
        return m ? m.index : undefined;
      },
      /** @this {any} @param {string} src */
      tokenizer(src) {
        if (this.lexer.state.inLink) return undefined;
        const m = /^RFC[- ]?(\d{3,5})\b/.exec(src);
        return m ? { type: 'rfc', raw: m[0], n: m[1] } : undefined;
      },
      /** @param {any} token */
      renderer(token) {
        return `<a href="${rfcUrl(token.n)}">${token.raw}</a>`;
      },
    },
  ],
};
