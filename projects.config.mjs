// @ts-check
/**
 * The single source of truth for which projects appear on the site.
 *
 * Adding a project = adding one entry here. Everything else (README, docs,
 * changelog, benchmarks, version, likes, pub points, platforms) is pulled from
 * the project's GitHub repo and pub.dev at build time by `scripts/sync.mjs`.
 *
 * @typedef {object} Project
 * @property {string} slug      URL segment, e.g. `hashlib` -> /hashlib/
 * @property {string} name      Display name
 * @property {string} repo      GitHub `owner/name`
 * @property {string} [pubPackage]  pub.dev package name (defaults to `name`)
 * @property {string} [tagline] Short hero line. Defaults to the pub.dev description.
 * @property {string} [category] One or two words shown on cards
 * @property {string} accent    Brand colour for this project (any CSS colour)
 * @property {string} [glyph]   1-3 characters shown in the project mark
 * @property {string[]} [featuredBenchmarks] Benchmark rows to chart on the
 *   overview page (names as in BENCHMARK.md). Picked automatically if omitted.
 */

/** @type {Project[]} */
export const projects = [
  {
    slug: 'convertlib',
    name: 'convertlib',
    repo: 'bitanon/convertlib',
    category: 'Codecs',
    tagline: 'Fast, error-resilient, zero-dependency codecs for Dart.',
    accent: '#f5a524',
    glyph: '01',
  },
  {
    slug: 'hashlib',
    name: 'hashlib',
    repo: 'bitanon/hashlib',
    category: 'Hashing & KDF',
    tagline:
      'Secure hashes, MACs, password KDFs, OTPs and secure random — in pure Dart.',
    accent: '#17c964',
    glyph: '#',
    featuredBenchmarks: ['MD5', 'SHA-1', 'SHA-256', 'SHA-512', 'SHA3-256', 'BLAKE-2b'],
  },
  {
    slug: 'cipherlib',
    name: 'cipherlib',
    repo: 'bitanon/cipherlib',
    category: 'Encryption & PQC',
    tagline:
      'Symmetric ciphers, AEAD and post-quantum ML-KEM, implemented in pure Dart.',
    accent: '#7c6cff',
    glyph: '◈',
    featuredBenchmarks: ['ChaCha20', 'ChaCha20 / Poly1305', 'Salsa20', 'AES-256 / GCM', 'AES-256 / CTR', 'ML-KEM-768'],
  },
];

/** Site-wide settings. */
export const site = {
  org: 'bitanon',
  title: 'bitanon',
  description:
    'Open-source, pure-Dart building blocks for codecs, hashing and encryption. Fast, tested against official vectors, and running everywhere Dart runs.',
  github: 'https://github.com/bitanon',
  pubPublisher: 'https://pub.dev/publishers/bitanon.dev/packages',
};
