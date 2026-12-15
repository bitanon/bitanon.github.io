// The Toolbox registry: one entry per tool at /toolbox/<id>/. The engine that
// runs them is built by scripts/toolbox.mjs from toolbox/ (Dart).
import generated from '../data/generated/toolbox.json';
import { projects, url } from './data';
import { rfcUrl } from './rfc.mjs';

export type ToolCategory = 'Hash' | 'Encode' | 'Passwords' | 'Encrypt' | 'Generate';
export type Library = 'convertlib' | 'hashlib' | 'cipherlib';

export interface Spec {
  label: string;
  href: string;
}

export interface Tool {
  id: string;
  name: string;
  category: ToolCategory;
  /** One line for cards. */
  summary: string;
  /** Meta description and page intro. */
  description: string;
  library: Library;
  /** Specifications whose test vectors the library is checked against. */
  specs: Spec[];
  /** The same thing in Dart. */
  dart: string;
  keywords?: string[];
}

export const CATEGORIES: ToolCategory[] = ['Hash', 'Encode', 'Passwords', 'Encrypt', 'Generate'];

const RFC = (n: number) => ({ label: `RFC ${n}`, href: rfcUrl(n) });
const FIPS = (n: string, href: string) => ({ label: `FIPS ${n}`, href });

export const tools: Tool[] = [
  // Hash
  {
    id: 'hash',
    name: 'Hash text or file',
    category: 'Hash',
    summary: 'SHA-2, SHA-3, SHAKE, BLAKE2, Keccak, RIPEMD, SM3 and MD5, all at once.',
    description: 'Compute SHA-256, SHA-512, SHA-3, SHAKE at any length, BLAKE2, Keccak-256, RIPEMD, SM3, SHA-1, MD5 and more for any text or file, in your browser.',
    library: 'hashlib',
    specs: [
      FIPS('180-4', 'https://csrc.nist.gov/pubs/fips/180-4/upd1/final'),
      FIPS('202', 'https://csrc.nist.gov/pubs/fips/202/final'),
      RFC(7693),
      RFC(1321),
      RFC(1319),
    ],
    dart: `import 'package:hashlib/hashlib.dart';

final digest = sha256.string('hello world');
print(digest.hex());

print(sha3_256.convert(bytes).hex());`,
    keywords: ['sha256', 'sha512', 'sha3', 'sha1', 'md5', 'blake2', 'keccak', 'ripemd', 'sm3', 'digest', 'checksum', 'file'],
  },
  {
    id: 'checksum',
    name: 'Checksums',
    category: 'Hash',
    summary: 'CRC-16, CRC-32, CRC-64, Adler-32 and xxHash.',
    description: 'Compute CRC-16, CRC-32, CRC-64, Adler-32 and xxHash checksums of text or bytes, in your browser.',
    library: 'hashlib',
    specs: [{ label: 'CRC catalogue', href: 'https://reveng.sourceforge.io/crc-catalogue/' }, { label: 'xxHash spec', href: 'https://github.com/Cyan4973/xxHash/blob/dev/doc/xxhash_spec.md' }],
    dart: `import 'package:hashlib/hashlib.dart';

print(crc32code('hello world'));
print(xxh32code('hello world'));`,
    keywords: ['crc', 'crc32', 'adler', 'xxhash', 'xxh3'],
  },
  {
    id: 'hmac',
    name: 'HMAC and keyed BLAKE2',
    category: 'Hash',
    summary: 'Sign a message with a secret key: HMAC with any hash, or keyed BLAKE2.',
    description: 'Compute an HMAC with SHA-256, SHA-512, SHA-3 and more, or a keyed BLAKE2b or BLAKE2s MAC, in your browser. The key never leaves your device.',
    library: 'hashlib',
    specs: [RFC(2104), RFC(4231), RFC(7693)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

final mac = sha256.hmac.byString('secret key');
print(mac.string('message').hex());

final key = toUtf8('secret key');
print(blake2b256.mac.by(key).string('message').hex());`,
    keywords: ['mac', 'signature', 'hmac-sha256', 'keyed hash', 'blake2 mac', 'keyed blake2b'],
  },
  // Encode
  {
    id: 'base64',
    name: 'Base64',
    category: 'Encode',
    summary: 'Standard and URL-safe, with or without padding.',
    description: 'Encode and decode Base64 and Base64URL, with or without padding. Both directions update as you type.',
    library: 'convertlib',
    specs: [RFC(4648)],
    dart: `import 'package:convertlib/convertlib.dart';

final encoded = toBase64(toUtf8('hello world'));
final decoded = fromUtf8(fromBase64(encoded));
print(toBase64(bytes, url: true, padding: false));`,
    keywords: ['b64', 'base64url', 'encode', 'decode'],
  },
  {
    id: 'base32',
    name: 'Base32',
    category: 'Encode',
    summary: 'RFC 4648, base32hex, Crockford and z-base-32.',
    description: 'Encode and decode Base32 in the RFC 4648, base32hex, Crockford and z-base-32 alphabets.',
    library: 'convertlib',
    specs: [RFC(4648), { label: 'Crockford Base32', href: 'https://www.crockford.com/base32.html' }],
    dart: `import 'package:convertlib/convertlib.dart';

print(toBase32(toUtf8('hello world')));
print(toBase32(bytes, codec: Base32Codec.crockford));`,
    keywords: ['b32', 'crockford', 'zbase32', 'totp secret'],
  },
  {
    id: 'hex',
    name: 'Hex, binary and octal',
    category: 'Encode',
    summary: 'See the bytes behind any text in base 16, 2, 8 or 10.',
    description: 'Convert text to hex, binary, octal and decimal bytes, and back. Both directions update as you type.',
    library: 'convertlib',
    specs: [RFC(4648)],
    dart: `import 'package:convertlib/convertlib.dart';

final bytes = toUtf8('hello');
print(toHex(bytes));     // 68656c6c6f
print(toBinary(bytes));`,
    keywords: ['base16', 'hexadecimal', 'binary', 'octal', 'bytes', 'utf-8'],
  },
  {
    id: 'base58',
    name: 'Base58',
    category: 'Encode',
    summary: 'Bitcoin, Flickr and Ripple alphabets.',
    description: 'Encode and decode Base58 in the Bitcoin, Flickr and Ripple alphabets.',
    library: 'convertlib',
    specs: [{ label: 'draft-msporny-base58', href: 'https://datatracker.ietf.org/doc/html/draft-msporny-base58-03' }],
    dart: `import 'package:convertlib/convertlib.dart';

print(toBase58(toUtf8('Hello World!'))); // 2NEpo7TZRRrLZSi2U`,
    keywords: ['bitcoin', 'b58', 'address'],
  },
  {
    id: 'url',
    name: 'URL encode and decode',
    category: 'Encode',
    summary: 'Percent-encode text for URLs and query strings, and decode it.',
    description: 'Percent-encode and decode text for URLs, path segments and form data, following RFC 3986. Both directions update as you type.',
    library: 'convertlib',
    specs: [RFC(3986)],
    dart: `import 'package:convertlib/convertlib.dart';

print(toPercent(toUtf8('a b&c'))); // a%20b%26c
print(toPercent(toUtf8('a b'), form: true)); // a+b
print(fromUtf8(fromPercent('caf%C3%A9'))); // café`,
    keywords: ['percent encoding', 'urlencode', 'urldecode', 'query string', 'uri', 'escape'],
  },
  {
    id: 'punycode',
    name: 'Punycode converter',
    category: 'Encode',
    summary: 'Turn international domain names into xn-- form and back.',
    description: 'Convert internationalized domain names and labels between Unicode and Punycode (xn--), following RFC 3492.',
    library: 'convertlib',
    specs: [RFC(3492), RFC(3490)],
    dart: `import 'package:convertlib/convertlib.dart';

print(toPunycode('münchen.de', domain: true)); // xn--mnchen-3ya.de
print(fromPunycode('xn--mnchen-3ya.de', domain: true));`,
    keywords: ['idn', 'idna', 'xn--', 'international domain', 'unicode domain', 'emoji domain'],
  },
  {
    id: 'converter',
    name: 'Encoding converter',
    category: 'Encode',
    summary: 'Any format to any other: Base85, Z85, Base62, Base45 and more.',
    description: 'Convert data between text, hex, binary, Base32, Base36, Base45, Base58, Base62, Base64, Base85 and Z85.',
    library: 'convertlib',
    specs: [RFC(4648), RFC(9285), { label: 'ZeroMQ Z85', href: 'https://rfc.zeromq.org/spec/32/' }],
    dart: `import 'package:convertlib/convertlib.dart';

final bytes = fromHex('864fd26fb559f75b');
print(toBase85(bytes, codec: Base85Codec.z85)); // HelloWorld`,
    keywords: ['base85', 'z85', 'ascii85', 'base62', 'base36', 'base45'],
  },
  // Passwords
  {
    id: 'argon2',
    name: 'Argon2',
    category: 'Passwords',
    summary: 'Hash and verify passwords with Argon2id, Argon2i or Argon2d.',
    description: 'Hash a password with Argon2id, Argon2i or Argon2d and verify it against an encoded hash, entirely in your browser.',
    library: 'hashlib',
    specs: [RFC(9106)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';
import 'package:hashlib/random.dart';

final hash = argon2id(
  toUtf8(password),
  randomBytes(16),
  security: Argon2Security.owasp2,
).encoded();
final ok = argon2Verify(hash, toUtf8(password));`,
    keywords: ['password hash', 'argon2id', 'kdf', 'phc'],
  },
  {
    id: 'bcrypt',
    name: 'bcrypt',
    category: 'Passwords',
    summary: 'Hash passwords, verify them and tune the cost.',
    description: 'Hash a password with bcrypt at the cost you choose, and verify a password against an existing bcrypt hash, in your browser.',
    library: 'hashlib',
    specs: [{ label: 'Provos and Mazières, 1999', href: 'https://www.usenix.org/legacy/events/usenix99/provos/provos.pdf' }],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

final hash = bcrypt(toUtf8(password), bcryptSalt(nb: 10));
final ok = bcryptVerify(hash, toUtf8(password));`,
    keywords: ['password hash', '$2b$', 'blowfish'],
  },
  {
    id: 'kdf',
    name: 'scrypt and PBKDF2',
    category: 'Passwords',
    summary: 'Derive keys from passwords with your own parameters.',
    description: 'Derive a key from a password with scrypt or PBKDF2-HMAC, choosing the salt, cost and length.',
    library: 'hashlib',
    specs: [RFC(7914), RFC(8018)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

final key = scrypt(toUtf8(password), salt, N: 16384, r: 8, p: 1, dklen: 32);
final key2 = sha256
    .pbkdf2(salt, iterations: 600000, keyLength: 32)
    .convert(toUtf8(password));`,
    keywords: ['key derivation', 'pbkdf2', 'scrypt'],
  },
  // Encrypt
  {
    id: 'encrypt',
    name: 'Encrypt and decrypt',
    category: 'Encrypt',
    summary: 'AES-GCM, ChaCha20-Poly1305 and XChaCha20-Poly1305.',
    description: 'Encrypt and decrypt with AES-GCM, ChaCha20-Poly1305 and XChaCha20-Poly1305 in your browser. Tampering is detected.',
    library: 'cipherlib',
    specs: [{ label: 'NIST SP 800-38D', href: 'https://csrc.nist.gov/pubs/sp/800/38/d/final' }, RFC(8439), { label: 'XChaCha draft', href: 'https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha' }],
    dart: `import 'package:cipherlib/cipherlib.dart';

final aes = AES(key).gcm(nonce, aad: aad);
final sealed = aes.encrypt(plaintext); // ciphertext + tag
final opened = aes.decrypt(sealed);    // throws if tampered`,
    keywords: ['aes', 'gcm', 'chacha20', 'poly1305', 'aead', 'cipher'],
  },
  {
    id: 'aes',
    name: 'AES modes',
    category: 'Encrypt',
    summary: 'AES in CBC, CTR, ECB, CFB, OFB, CCM, XTS and more, with padding options.',
    description: 'Encrypt and decrypt with AES in CBC, CTR, ECB, CFB, OFB, CCM, PCBC, IGE and XTS modes, with PKCS#7 or other padding, in your browser.',
    library: 'cipherlib',
    specs: [
      { label: 'NIST SP 800-38A', href: 'https://csrc.nist.gov/pubs/sp/800/38/a/final' },
      RFC(3610),
      { label: 'IEEE 1619', href: 'https://standards.ieee.org/ieee/1619/4205/' },
      { label: 'FIPS 197', href: 'https://csrc.nist.gov/pubs/fips/197/final' },
    ],
    dart: `import 'package:cipherlib/cipherlib.dart';

final cbc = AES(key).cbc(iv); // PKCS#7 by default
final ciphertext = cbc.encrypt(plaintext);
final plain = cbc.decrypt(ciphertext);

final ctr = AES(key).ctr(iv);`,
    keywords: ['aes-cbc', 'aes-ctr', 'aes-ecb', 'aes-ccm', 'aes-xts', 'pkcs7', 'padding', 'iv', 'decrypt aes', 'cfb', 'ofb'],
  },
  {
    id: 'ml-kem',
    name: 'ML-KEM key exchange',
    category: 'Encrypt',
    summary: 'Try the FIPS 203 post-quantum KEM step by step.',
    description: 'Run an ML-KEM-512, 768 or 1024 key exchange in your browser and see both sides arrive at the same shared secret.',
    library: 'cipherlib',
    specs: [FIPS('203', 'https://csrc.nist.gov/pubs/fips/203/final')],
    dart: `import 'package:cipherlib/cipherlib.dart';

final kem = MLKEM.kem768();
final alice = kem.keygen();
final bob = kem.encaps(alice.encapsulationKey);
final secret = kem.decaps(alice.decapsulationKey, bob.cipherText);`,
    keywords: ['kyber', 'post-quantum', 'pqc', 'kem'],
  },
  // Generate
  {
    id: 'uuid',
    name: 'UUID generator',
    category: 'Generate',
    summary: 'Versions 1, 3, 4, 5, 6 and 7.',
    description: 'Generate UUIDs of version 1, 3, 4, 5, 6 or 7, one at a time or in bulk.',
    library: 'hashlib',
    specs: [RFC(9562)],
    dart: `import 'package:hashlib/random.dart';

print(uuid.v4());
print(uuid.v7());`,
    keywords: ['guid', 'uuidv4', 'uuidv7', 'unique id'],
  },
  {
    id: 'random',
    name: 'Secure random',
    category: 'Generate',
    summary: 'Random bytes, keys and passwords from the system source.',
    description: 'Generate random bytes, keys and passwords from your device’s secure random source.',
    library: 'hashlib',
    specs: [],
    dart: `import 'package:hashlib/random.dart';

final key = randomBytes(32);
final password = randomString(20, lower: true, upper: true, numeric: true);`,
    keywords: ['password generator', 'key', 'nonce', 'salt', 'entropy'],
  },
  {
    id: 'totp',
    name: 'TOTP and HOTP codes',
    category: 'Generate',
    summary: 'Two-factor codes from a shared secret: live TOTP, or HOTP by counter.',
    description: 'Show live TOTP two-factor codes, or HOTP codes for a counter, from a Base32 secret, with SHA-1, SHA-256 or SHA-512 and 6 to 8 digits.',
    library: 'hashlib',
    specs: [RFC(6238), RFC(4226)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

final totp = TOTP(fromBase32(secret));
print(totp.valueString());

final hotp = HOTP(fromBase32(secret), counter: fromHex('0000000000000001'));
print(hotp.valueString());`,
    keywords: ['2fa', 'otp', 'authenticator', 'one-time password', 'mfa', 'hotp', 'counter'],
  },
];

export const toolById = (id: string) => tools.find((t) => t.id === id);
export const toolsIn = (c: ToolCategory) => tools.filter((t) => t.category === c);
export const toolUrl = (t: Tool) => url(`toolbox/${t.id}/`);

/** The library's project entry (for its accent colour and page link). */
export const libraryProject = (l: Library) => projects.find((p) => p.slug === l);

/** A tool of the `bitanon` command, as its MCP server lists it. */
export interface CliTool {
  name: string;
  title?: string;
  description: string;
  inputSchema: {
    properties: Record<string, { type: string; description: string; enum?: string[]; default?: unknown; items?: { enum?: string[] } }>;
    required?: string[];
  };
}

export const engine = generated as {
  engine: string | null;
  versions: Partial<Record<Library, string | null>>;
  sdk?: string;
  error?: string;
  cli?: { version: string; tools: CliTool[] } | null;
};
export const workerUrl = engine.engine ? url(`toolbox/worker.js?engine=${engine.engine}`) : null;
