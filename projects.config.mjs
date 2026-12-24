// @ts-check
/**
 * The project registry: the single source of truth for what appears on the site.
 *
 * Adding a project = adding one entry here. Everything else (README, docs,
 * changelog, benchmarks, version, downloads, platforms) is pulled from the
 * project's GitHub repo and, when it has one, its package registry at build
 * time by `scripts/sync.mjs`.
 *
 * Projects are not limited to Dart packages. `kind`, `languages`, `tags` and
 * `registry` describe any kind of project. The homepage shows libraries and
 * pub.dev packages in one group, and everything else under apps and tools.
 *
 * @typedef {'library' | 'app' | 'tool' | 'service' | 'other'} Kind
 * @typedef {'stable' | 'beta' | 'alpha' | 'experimental' | 'archived'} Status
 *
 * @typedef {object} Project
 * @property {string} slug        URL segment, e.g. `hashlib` -> /hashlib/
 * @property {string} name        Display name
 * @property {string} repo        GitHub `owner/name`. Its README.md becomes the guide.
 * @property {Kind} kind          What the project is. Drives the card label and the homepage group.
 * @property {string[]} languages Main languages, e.g. ['Dart'] or ['TypeScript', 'Rust']
 * @property {string[]} [tags]    Domain tags, used as keywords for search engines
 * @property {Status} [status]    Maturity. Defaults to 'stable'.
 * @property {'pub' | 'none'} [registry] Where version and usage stats come from.
 *   'pub' (default) reads pub.dev; 'none' uses the latest GitHub release.
 * @property {string} [pubPackage] pub.dev package name (defaults to `name`)
 * @property {string} [install]   Install command. Defaults to `dart pub add <pkg>` for pub.
 * @property {string} [releasePostsSince] Releases published before this date
 *   get no post on /blog/, and so no announcement. Defaults to
 *   `site.blog.releasesSince`.
 * @property {string} [homepage]  External homepage or store link (apps, services)
 * @property {string[]} [platforms] Platform ids. Read from pub.dev when omitted.
 * @property {string[]} [comingPlatforms] Platform ids not supported yet but
 *   planned, shown muted as "coming" beside the platforms.
 * @property {string} [collection] Id of a collection below this project belongs to
 * @property {string} [tagline]   Short hero line. Defaults to the registry description.
 * @property {string} [category]  One or two words shown on cards
 * @property {string} [seoTitle]  What the project is, in the words people search
 *   for, after its name in the overview page's title and search result
 *   ("hashlib: SHA-2, BLAKE3, Argon2 and HMAC for Dart · Bitanon"). Keep the
 *   whole title under about 60 characters. Without it the title is the name.
 * @property {string} accent      Brand colour for this project (any CSS colour)
 * @property {string} [icon]      Repo path of the project's logo, a square image
 *   shown as its mark. Scaled to 256 px. Without it the mark is
 *   brand/marks/<slug>.svg in this repo (see brand/README.md), else the glyph.
 * @property {string} [glyph]     1-3 characters shown as the mark of a project
 *   that has no logo yet
 * @property {string} [docsDir] Repo folder whose Markdown files become extra
 *   guide pages. Defaults to `docs`.
 * @property {Record<string, string>} [movedPages] Guide pages that were renamed
 *   or removed, as old path -> the page that covers it now, both under the
 *   project's own URL. The old address redirects, so links and search results
 *   that still point there keep working.
 * @property {string} [capabilitiesSection] README heading (any case, emoji
 *   ignored) to show as the capabilities section of the overview page. When
 *   omitted or not found, the first "Supported…", "Features" or "Algorithms"
 *   section is used.
 * @property {string[]} [featuredBenchmarks] Benchmark rows to chart on the
 *   overview page (names as in BENCHMARK.md, with the section after the name
 *   when several sections have the row: "Base-64 decoding"), at their 1 KiB
 *   or middle column, or "row @ column" for another column ("Counters @
 *   Encode"). Picked automatically if omitted.
 */

// Projects appear on the site in this order (cards, menus, footer).
/** @type {Project[]} */
export const projects = [
  {
    slug: 'convertlib',
    name: 'convertlib',
    repo: 'bitanon/convertlib',
    docsDir: 'guides',
    movedPages: {
      'guide/getting-started': 'getting-started',
      'guide/choosing-a-codec': 'choosing-a-codec',
      'guide/errors-and-untrusted-input': 'errors-and-untrusted-input',
      'develop/architecture': 'architecture',
      'develop/contributing': 'contributing',
    },
    kind: 'library',
    languages: ['Dart'],
    tags: ['Encoding'],
    collection: 'dart-security',
    category: 'Codecs',
    seoTitle: 'Base64, Base58 and hex codecs for Dart',
    tagline: 'Fast, lenient, zero-dependency codecs for Dart.',
    accent: '#f5a524',
    glyph: '01',
    featuredBenchmarks: [
      'Base-64 encoding',
      'Base-64 decoding',
      'UTF-8 encoding',
      'Base-16 decoding',
      'Base-32 decoding',
      'Base-58 decoding',
    ],
  },
  {
    slug: 'hashlib',
    name: 'hashlib',
    repo: 'bitanon/hashlib',
    docsDir: 'guides',
    kind: 'library',
    languages: ['Dart'],
    tags: ['Cryptography', 'Hashing', 'Passwords'],
    collection: 'dart-security',
    category: 'Hashing & KDF',
    seoTitle: 'SHA-2, BLAKE3, Argon2 and HMAC for Dart',
    tagline: 'Fast, pure-Dart hash functions, MACs, KDFs, and secure random.',
    accent: '#17c964',
    glyph: '#',
    featuredBenchmarks: [
      'MD5',
      'SHA-1',
      'SHA-256',
      'SHA-512',
      'SHA3-256',
      'BLAKE-2b',
    ],
  },
  {
    slug: 'cipherlib',
    name: 'cipherlib',
    repo: 'bitanon/cipherlib',
    docsDir: 'guides',
    kind: 'library',
    languages: ['Dart'],
    tags: ['Cryptography', 'Encryption', 'Post-quantum'],
    collection: 'dart-security',
    status: 'beta',
    category: 'Encryption & PQC',
    seoTitle: 'AES, ChaCha20 and ML-KEM for Dart',
    tagline:
      'Fast, pure-Dart ciphers, authenticated encryption, key exchange and signatures, post-quantum included.',
    accent: '#7c6cff',
    glyph: '◈',
    featuredBenchmarks: [
      'ChaCha20',
      'ChaCha20 / Poly1305',
      'Salsa20',
      'AES-256 / GCM',
      'AES-256 / CTR',
      'ML-KEM-768',
    ],
  },
  {
    slug: 'openzl',
    name: 'openzl',
    repo: 'bitanon/openzl',
    docsDir: 'guides',
    kind: 'library',
    languages: ['Dart'],
    tags: ['Compression'],
    status: 'beta',
    category: 'Compression',
    seoTitle: 'OpenZL compression for Dart',
    tagline:
      'Pure Dart OpenZL compression for bytes and structured binary data.',
    accent: '#ff5c8a',
    glyph: 'Z',
    featuredBenchmarks: [
      'Records @ Compression ratio',
      'Timestamps @ Compression ratio',
      'Counters @ Encode speed',
      'Logs @ Decode speed',
    ],
  },
  {
    slug: 'microbench',
    name: 'microbench',
    repo: 'bitanon/microbench',
    kind: 'tool',
    languages: ['Dart'],
    tags: ['Benchmarking', 'Performance'],
    status: 'beta',
    category: 'Benchmarking',
    seoTitle: 'benchmark harness for Dart',
    tagline: 'A zero-dependency microbenchmark harness for Dart.',
    install: 'dart pub add dev:microbench',
    docsDir: 'guides',
    movedPages: {
      'comparison-tables': 'comparison',
      recipes: 'writing-benchmarks',
      'reports-and-ci': 'regressions-and-ci',
      'trustworthy-numbers': 'reading-results',
    },
    capabilitiesSection: 'Choosing a benchmark API',
    accent: '#22d3ee',
    glyph: 'μ',
  },
  {
    slug: 'cipherglass',
    name: 'Cipherglass',
    repo: 'bitanon/cipherglass',
    kind: 'tool',
    languages: ['Go'],
    tags: ['Cryptography', 'Security', 'Post-quantum'],
    registry: 'none',
    platforms: ['linux', 'macos', 'windows'],
    status: 'beta',
    category: 'Post-quantum',
    seoTitle: 'post-quantum readiness scanner',
    tagline:
      'Find the cryptography in your code, and what a quantum computer could break.',
    install: 'go install github.com/bitanon/cipherglass/cmd/cipherglass@latest',
    capabilitiesSection: 'What it finds',
    // The releases up to the launch have no posts of their own.
    releasePostsSince: '2027-01-06',
    accent: '#3b82f6',
    glyph: '◎',
    icon: 'brand/icon.png',
  },
  {
    slug: 'authenticator',
    name: 'Authenticator',
    repo: 'bitanon/authenticator',
    kind: 'app',
    languages: ['Dart'],
    tags: ['Security', 'Two-step sign-in', 'Privacy'],
    registry: 'none',
    platforms: ['android', 'macos', 'windows', 'linux', 'web'],
    comingPlatforms: ['ios'],
    category: 'Security app',
    seoTitle: 'encrypted, offline 2FA app',
    tagline: 'Two-step sign-in codes, sealed on your device.',
    docsDir: 'docs/guide',
    accent: '#f59e0b',
    glyph: 'b',
    icon: 'brand/logo/icon.png',
  },
];

/**
 * Groups of related packages. The homepage gives each group a row of its own,
 * above the other packages. Members are the projects whose `collection`
 * matches the id.
 */
export const collections = [
  {
    id: 'dart-security',
    title: 'The Dart security stack',
    description:
      'The building blocks for apps that protect data on the device: three pure-Dart packages that layer cleanly, with codecs at the base, hashing on top of them, and encryption on top of hashing. Each is published and versioned on its own, so you only pull in the layer you need.',
  },
];

/** Site-wide settings. */
export const site = {
  org: 'bitanon',
  title: 'Bitanon',
  tagline: 'Software that’s correct, fast, and built to last.',
  description:
    'Bitanon builds open-source apps, tools and libraries that do their work on your device. What you put in them isn’t collected, sold, shared or used to train AI models.',
  github: 'https://github.com/bitanon',
  pubPublisher: 'https://pub.dev/publishers/bitanon.dev/packages',
  // Every CHANGELOG release published on or after this date gets a post on
  // /blog/ (see scripts/sync.mjs). Hand-written posts live in src/content/blog/.
  blog: { releasesSince: '2026-01-01' },
  // Hashtags (without `#`) that new posts get on Bluesky and Mastodon
  // (scripts/announce.mjs), by the post's project language. A language not
  // listed gets its own name in lowercase.
  announce: { hashtags: { Dart: ['dart', 'flutterdev'], Go: ['golang'] } },
  founder: { name: 'Sudipto Chandra', url: 'https://dipu.bitanon.dev' },
  // GitHub Sponsors profile that funds Bitanon's work (the org has no
  // Sponsors profile of its own). Linked from the header, footer and project
  // pages; leave empty to hide every sponsor link.
  sponsor: 'https://github.com/sponsors/dipu-bd',
  // Bitanon's Mastodon profile. Linked from the footer with rel="me", which
  // gives the profile its verified bitanon.dev link. Leave empty to hide it.
  mastodon: 'https://mastodon.social/@bitan0n',
  // Bitanon's Bluesky profile URL (https://bsky.app/profile/<handle>). Linked
  // from the footer and the home page's follow row; leave empty to hide it.
  bluesky: 'https://bsky.app/profile/bitan0n.bsky.social',
  // Cloudflare Web Analytics site token (dashboard > Analytics & Logs > Web
  // Analytics, site bitanon.dev, manual JS snippet). Cookie-free, so no
  // consent banner. Rendered by src/components/Analytics.astro on every page
  // of production builds; leave empty to turn analytics off.
  cloudflareAnalyticsToken: '005fe4332f8646668b4d27dd5f76fe5a',
};
