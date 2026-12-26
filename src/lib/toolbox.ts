// The Toolbox registry: one entry per tool at /toolbox/<id>/. The engine that
// runs them is built by scripts/toolbox.mjs from toolbox/ (Dart).
import generated from '../data/generated/toolbox.json';
import { projects, url } from './data';
import { rfcUrl } from './rfc.mjs';

export type ToolCategory = 'Hash' | 'Encode' | 'Addresses and keys' | 'Passwords' | 'Encrypt' | 'Public key' | 'Generate';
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

/** The sections of /toolbox/, in order, with a line on what each is for. */
export const CATEGORIES: { name: ToolCategory; about: string }[] = [
  { name: 'Hash', about: 'Fingerprints of text and files, with or without a key.' },
  { name: 'Encode', about: 'The same bytes, written another way.' },
  { name: 'Addresses and keys', about: 'Read and write the strings that wallets, Nostr and certificates use.' },
  { name: 'Passwords', about: 'Store a password safely, or make a key from one.' },
  { name: 'Encrypt', about: 'Ciphers for two sides that share a key, and the keys for them.' },
  { name: 'Public key', about: 'Sign, and agree on a secret with someone you share no key with.' },
  { name: 'Generate', about: 'Identifiers, random values and one-time codes.' },
];

const RFC = (n: number) => ({ label: `RFC ${n}`, href: rfcUrl(n) });
const FIPS = (n: string, href: string) => ({ label: `FIPS ${n}`, href });

export const tools: Tool[] = [
  // Hash
  {
    id: 'hash',
    name: 'Hash text or file',
    category: 'Hash',
    summary: 'SHA-2, SHA-3, BLAKE3, BLAKE2, Keccak, Whirlpool, Streebog, RIPEMD, SM3 and MD5, all at once.',
    description: 'Compute SHA-256, SHA-512, SHA-3, SHAKE and BLAKE3 at any length, BLAKE2, Keccak-256, Whirlpool, Streebog, RIPEMD, SM3, SHA-1, MD5 and more for any text or file, in your browser.',
    library: 'hashlib',
    specs: [
      FIPS('180-4', 'https://csrc.nist.gov/pubs/fips/180-4/upd1/final'),
      FIPS('202', 'https://csrc.nist.gov/pubs/fips/202/final'),
      RFC(7693),
      RFC(1321),
      RFC(1319),
    ],
    dart: `import 'package:hashlib/hashlib.dart';

void main() {
  print(sha256.string('hello world').hex());
  print(sha3_256.string('hello world').hex());
  print(blake3.string('hello world').hex());
  // SHAKE and BLAKE3 give any length
  print(blake3.of(64).string('hello world').hex());
}`,
    keywords: ['sha256', 'sha512', 'sha3', 'sha1', 'md5', 'blake2', 'blake3', 'keccak', 'whirlpool', 'streebog', 'gost', 'ripemd', 'sm3', 'digest', 'checksum', 'file'],
  },
  {
    id: 'checksum',
    name: 'Checksums',
    category: 'Hash',
    summary: 'CRC-16, CRC-32, CRC-32C, CRC-64, Adler-32, xxHash and rapidhash.',
    description: 'Compute CRC-16 (ARC, MODBUS, XMODEM), CRC-32, CRC-32C, CRC-64 (ISO, XZ), Adler-32, xxHash and rapidhash checksums of text or bytes, in your browser.',
    library: 'hashlib',
    specs: [{ label: 'CRC catalogue', href: 'https://reveng.sourceforge.io/crc-catalogue/' }, { label: 'xxHash spec', href: 'https://github.com/Cyan4973/xxHash/blob/dev/doc/xxhash_spec.md' }],
    dart: `import 'package:hashlib/hashlib.dart';

void main() {
  print(crc32code('123456789').toRadixString(16)); // cbf43926
  print(xxh3.string('hello world').hex());
  print(rapidhash.string('hello world').hex());
}`,
    keywords: ['crc', 'crc32', 'crc32c', 'castagnoli', 'modbus', 'xmodem', 'crc64', 'adler', 'xxhash', 'xxh3', 'rapidhash'],
  },
  {
    id: 'hmac',
    name: 'HMAC',
    category: 'Hash',
    summary: 'Sign a message with a secret key: HMAC with SHA-2, SHA-3, BLAKE2, BLAKE3 and more.',
    description: 'Compute an HMAC with SHA-256, SHA-512, SHA-3, BLAKE2, BLAKE3, Keccak, RIPEMD, SM3, Streebog, Whirlpool or a legacy hash, in your browser. The key never leaves your device.',
    library: 'hashlib',
    specs: [RFC(2104), RFC(4231)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

void main() {
  final key = toUtf8('secret key');
  final mac = sha256.hmac.by(key);
  print(mac.string('message').hex());

  print(sha3_256.hmac.by(key).string('message').hex());
}`,
    keywords: ['mac', 'signature', 'hmac-sha256', 'hmac-sha512', 'hmac-sha3', 'webhook signature', 'keyed hash'],
  },
  {
    id: 'mac',
    name: 'BLAKE3, BLAKE2, AES-CMAC and Poly1305',
    category: 'Hash',
    summary: 'MACs without HMAC: keyed BLAKE3 and BLAKE2, AES-CMAC and Poly1305.',
    description: 'Compute a keyed BLAKE3, BLAKE2b or BLAKE2s MAC, an AES-CMAC, or a Poly1305 one-time authenticator, in your browser. The key never leaves your device.',
    library: 'hashlib',
    specs: [{ label: 'BLAKE3 spec', href: 'https://github.com/BLAKE3-team/BLAKE3-specs/blob/master/blake3.pdf' }, RFC(7693), RFC(4493), RFC(8439)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

void main() {
  final key = fromHex(
      '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f');
  print(blake3.mac.by(key).string('message').hex());
  print(blake2b256.mac.by(key).string('message').hex());
  // Poly1305: a new key for every message
  print(poly1305.by(key).string('message').hex());
}`,
    keywords: ['blake3 mac', 'keyed blake3', 'keyed blake2', 'aes-cmac', 'cmac', 'omac', 'poly1305', 'mac', 'authenticator'],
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

void main() {
  final encoded = toBase64(toUtf8('hello world'));
  print(encoded); // aGVsbG8gd29ybGQ=
  print(fromUtf8(fromBase64(encoded)));
  print(Codecs.base64UrlSafeNoPadding.encode(toUtf8('hello world')));
}`,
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

void main() {
  print(toBase32(toUtf8('hello world')));
  print(Codecs.base32Crockford.encode(toUtf8('hello world')));
  print(Codecs.base32Z.encode(toUtf8('hello world')));
}`,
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

void main() {
  final bytes = toUtf8('hello');
  print(toHex(bytes)); // 68656c6c6f
  print(toBinary(bytes));
  print(Codecs.octal.encode(bytes));
}`,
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

void main() {
  print(toBase58(toUtf8('Hello World!'))); // 2NEpo7TZRRrLZSi2U
  print(Codecs.base58Flickr.encode(toUtf8('Hello World!')));
}`,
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

void main() {
  print(Codecs.percent.encode(toUtf8('a b&c'))); // a%20b%26c
  print(Codecs.percentForm.encode(toUtf8('a b'))); // a+b
  print(fromUtf8(Codecs.percent.decode('caf%C3%A9'))); // café
}`,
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

void main() {
  print(toPunycode('münchen.de', domain: true)); // xn--mnchen-3ya.de
  print(fromPunycode('xn--mnchen-3ya.de', domain: true));
}`,
    keywords: ['idn', 'idna', 'xn--', 'international domain', 'unicode domain', 'emoji domain'],
  },
  {
    id: 'converter',
    name: 'Encoding converter',
    category: 'Encode',
    summary: 'Any format to any other: every Base-N encoding and character set.',
    description: 'Convert data between text, hex, binary, every Base32, Base36, Base45, Base58, Base62, Base64 and Base85 variant, Z85, quoted-printable, UTF-16, UTF-32, Latin-1 and ASCII.',
    library: 'convertlib',
    specs: [RFC(4648), RFC(9285), { label: 'ZeroMQ Z85', href: 'https://rfc.zeromq.org/spec/32/' }],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  final bytes = fromHex('864fd26fb559f75b');
  print(Codecs.z85.encode(bytes)); // HelloWorld

  // Character sets are formats too
  print(toHex(Codecs.utf16le.encode('A€'))); // 4100ac20
}`,
    keywords: ['base85', 'z85', 'ascii85', 'base62', 'base36', 'base45', 'geohash', 'quoted-printable', 'utf-16', 'utf-32', 'latin-1', 'charset'],
  },
  {
    id: 'unicode',
    name: 'Unicode inspector',
    category: 'Encode',
    summary: 'See each code point, its UTF-8, UTF-16 and UTF-32 bytes, and the NFC form.',
    description: 'Split text into Unicode code points and see the UTF-8, UTF-16 and UTF-32 bytes of each, with the length of the text in every encoding and its normalized form (NFC).',
    library: 'convertlib',
    specs: [RFC(3629), RFC(2781), { label: 'Unicode', href: 'https://www.unicode.org/versions/latest/' }, { label: 'UAX #15', href: 'https://www.unicode.org/reports/tr15/' }],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  const text = 'Café 👋';
  print(text.length); // 7: UTF-16 code units
  print(text.runes.length); // 6: code points
  print(toHex(toUtf8(text))); // 10 bytes
  print(toHex(toUtf16(text)));
  print(toHex(toUtf32(text)));
  // One é, or an e and an accent? NFC makes them the same
  print(toNfc('e\\u0301') == 'é'); // true
}`,
    keywords: ['utf-8', 'utf-16', 'utf-32', 'code point', 'emoji', 'surrogate pair', 'string length', 'character', 'normalization', 'nfc', 'combining accent'],
  },
  {
    id: 'bech32',
    name: 'Bech32 and Nostr keys',
    category: 'Addresses and keys',
    summary: 'Decode and make Bech32 and Bech32m strings: npub, nsec, note, lnbc.',
    description: 'Decode a Bech32 or Bech32m string, such as a Nostr npub or nsec key, to its prefix and bytes, or encode bytes under a prefix. A typo fails the checksum.',
    library: 'convertlib',
    specs: [
      { label: 'BIP 173', href: 'https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki' },
      { label: 'BIP 350', href: 'https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki' },
      { label: 'NIP-19', href: 'https://github.com/nostr-protocol/nips/blob/master/19.md' },
    ],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  final key = fromHex(
      '7e7e9c42a91bfef19fa929e5fda1b72e0ebc1a4c1141673e2794234d86addf4e');
  final npub = toBech32('npub', key);
  print(npub); // npub10elfcs4fr0l...

  final data = fromBech32(npub);
  print(data.hrp); // npub
  print(toHex(data.bytes));
}`,
    keywords: ['npub', 'nsec', 'nostr', 'bech32m', 'nip-19', 'lightning', 'checksum'],
  },
  {
    id: 'bitcoin-address',
    name: 'Bitcoin SegWit addresses',
    category: 'Addresses and keys',
    summary: 'Decode bc1 addresses to their witness program, or make one.',
    description: 'Decode a native SegWit Bitcoin address (bc1q, bc1p, tb1) into its network, witness version and program, and tell P2WPKH, P2WSH and Taproot apart; or make an address from a program.',
    library: 'convertlib',
    specs: [
      { label: 'BIP 173', href: 'https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki' },
      { label: 'BIP 350', href: 'https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki' },
      { label: 'BIP 141', href: 'https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki' },
    ],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  final address = fromSegwitAddress(
      'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');
  print(address.hrp); // bc
  print(address.version); // 0
  print(toHex(address.program)); // 751e76e8...

  print(toSegwitAddress('bc', 0, address.program));
}`,
    keywords: ['bc1', 'segwit', 'taproot', 'p2wpkh', 'p2wsh', 'p2tr', 'bitcoin address', 'bech32'],
  },
  {
    id: 'multibase',
    name: 'Multibase',
    category: 'Encode',
    summary: 'Self-describing encodings: the first character names the base.',
    description: 'Encode bytes in every multibase base at once, or decode a multibase string by its prefix, as IPFS CIDs and DIDs use.',
    library: 'convertlib',
    specs: [{ label: 'Multibase', href: 'https://github.com/multiformats/multibase' }],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  final data = toUtf8('yes mani !');
  print(toMultibase(data, Multibase.base58Btc)); // z7paNL19xttacUY
  print(fromUtf8(fromMultibase('z7paNL19xttacUY')));
}`,
    keywords: ['ipfs', 'cid', 'did', 'multiformats', 'base58btc', 'prefix'],
  },
  {
    id: 'bigint',
    name: 'Big numbers and bytes',
    category: 'Encode',
    summary: 'Read bytes as a big integer, or write one as bytes, either byte order.',
    description: 'Turn bytes into an arbitrarily large integer in decimal and hex, or a number into its bytes, big-endian or little-endian.',
    library: 'convertlib',
    specs: [],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  final n = toBigInt(fromHex('03f1'), msbFirst: true);
  print(n); // 1009
  print(toHex(fromBigInt(BigInt.from(1009), msbFirst: true))); // 03f1
  // The default is least significant byte first
  print(toHex(fromBigInt(BigInt.from(1009)))); // f103
}`,
    keywords: ['bigint', 'big integer', 'endian', 'byte order', 'decimal', 'number to bytes'],
  },
  {
    id: 'key-file',
    name: 'Key file converter',
    category: 'Addresses and keys',
    summary: 'Read the raw key in an Ed25519, X25519 or ECDSA PEM file, or write one.',
    description: 'Turn an elliptic-curve key file, as OpenSSL writes them, into the raw key in hex, and a raw key into a PEM file, in your browser. Ed25519, X25519, P-256, P-384, P-521, secp256k1 and Brainpool, private and public.',
    library: 'cipherlib',
    specs: [RFC(5208), RFC(5915), RFC(8410)],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';

void main() {
  const keys = Ed25519(); // or ECDSA.p256(), X25519(), ...
  final pair = keys.keygen();
  final pem = keys.privateKeyToPem(pair.privateKey);
  print(pem); // a file that OpenSSL reads

  final key = keys.privateKeyFromPem(pem);
  print(toHex(key));
  print(toHex(keys.publicKey(key)));
}`,
    keywords: ['pem to hex', 'hex to pem', 'openssl', 'pkcs8', 'pkcs#8', 'spki', 'sec1', 'ec private key', 'ed25519', 'x25519', 'p-256', 'prime256v1', 'secp256k1', 'brainpool', 'raw key', 'key format'],
  },
  {
    id: 'pem',
    name: 'PEM decoder and encoder',
    category: 'Addresses and keys',
    summary: 'The bytes inside a key or certificate file, or bytes as a PEM block.',
    description: 'Read every block of a PEM file, such as a key or a certificate chain, to its label and bytes in hex or Base64, or write bytes as a PEM block, in your browser.',
    library: 'convertlib',
    specs: [RFC(7468)],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  final pem = toPem(PemData('PUBLIC KEY', fromHex(
      '302a300506032b6570032100'
      '19bf44096984cdfe8541bac167dc3b96c85086aa30b6b6cb0c5c38ad703166e1')));
  print(pem);

  final data = fromPem(pem);
  print(data.label); // PUBLIC KEY
  print(data.bytes.length); // 44
}`,
    keywords: ['pem', 'der', 'certificate', 'x509', 'public key', 'private key', 'crt', 'begin certificate', 'openssl', 'pem to hex'],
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

void main() {
  final password = toUtf8('correct horse battery staple');
  final hash = Argon2.fromSecurity(Argon2Security.owasp2)
      .convert(password)
      .encoded();
  print(hash);
  print(argon2Verify(hash, password)); // true
}`,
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

void main() {
  final password = toUtf8('correct horse battery staple');
  final hash = bcrypt(password, bcryptSalt(nb: 10));
  print(hash);
  print(bcryptVerify(hash, password)); // true
}`,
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
import 'package:hashlib/random.dart';

void main() {
  final password = toUtf8('correct horse battery staple');
  final salt = randomBytes(16);
  final key = scrypt(password, salt, N: 16384, r: 8, p: 1, dklen: 32);
  print(key.hex());

  final key2 = sha256
      .pbkdf2(salt, iterations: 600000, keyLength: 32)
      .convert(password);
  print(key2.hex());
}`,
    keywords: ['key derivation', 'pbkdf2', 'scrypt'],
  },
  {
    id: 'hash-parser',
    name: 'Password hash inspector',
    category: 'Passwords',
    summary: 'Read the algorithm, cost, salt and hash out of an Argon2, bcrypt or scrypt string.',
    description: 'Split a PHC or crypt password hash string ($argon2id$…, $2b$…, $scrypt$…) into its algorithm, version, parameters, salt and hash.',
    library: 'convertlib',
    specs: [{ label: 'PHC string format', href: 'https://github.com/P-H-C/phc-string-format/blob/master/phc-sf-spec.md' }, RFC(9106)],
    dart: `import 'package:convertlib/convertlib.dart';

void main() {
  final data = fromCrypt(
      r'$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHQ$AAECAwQFBgcICQoLDA0ODw');
  print(data.id); // argon2id
  print(data.getParam('m')); // 19456
  print(toHex(data.saltBytes()!));
}`,
    keywords: ['phc', 'crypt', 'argon2 parameters', 'bcrypt cost', 'parse password hash', 'salt'],
  },
  // Encrypt
  {
    id: 'encrypt',
    name: 'Encrypt and decrypt',
    category: 'Encrypt',
    summary: 'XChaCha20-Poly1305, ChaCha20-Poly1305, AES-GCM, SIV, CCM, EAX and OCB, and secretbox.',
    description: 'Encrypt and decrypt with XChaCha20-Poly1305, ChaCha20-Poly1305, AES-GCM, AES-GCM-SIV, AES-CCM, AES-SIV, AES-EAX, AES-OCB and XSalsa20-Poly1305 (NaCl secretbox) in your browser. Tampering is detected.',
    library: 'cipherlib',
    specs: [{ label: 'NIST SP 800-38D', href: 'https://csrc.nist.gov/pubs/sp/800/38/d/final' }, RFC(8439), { label: 'XChaCha draft', href: 'https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha' }, RFC(8452), RFC(3610), RFC(5297), RFC(7253)],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';
import 'package:cipherlib/random.dart';

void main() {
  final aead = XChaCha20Poly1305(randomBytes(32));
  // seal picks a random nonce and puts it in front
  final sealed = aead.seal(toUtf8('Meet me at ten.'));
  print(toBase64(sealed));
  print(fromUtf8(aead.open(sealed))); // throws if changed
  aead.dispose();

  final aes = AES(randomBytes(32));
  final out = aes.gcm().encryptDetached(
        toUtf8('hello'),
        nonce: randomBytes(12),
      );
  print(toHex(out.tag));
  aes.dispose();
}`,
    keywords: ['aes', 'gcm', 'gcm-siv', 'ccm', 'aes-siv', 'eax', 'ocb', 'chacha20', 'xchacha20', 'poly1305', 'secretbox', 'nacl', 'aead', 'cipher'],
  },
  {
    id: 'aes',
    name: 'AES, Blowfish and Twofish',
    category: 'Encrypt',
    summary: 'Block ciphers in CBC, CTR, ECB, CFB, OFB, XTS and more, with padding options.',
    description: 'Encrypt and decrypt with AES in CBC, CTR, ECB, CFB, OFB, PCBC, IGE and XTS modes, or Blowfish and Twofish in ECB, CBC and CTR, with PKCS#7 or other padding, in your browser.',
    library: 'cipherlib',
    specs: [
      { label: 'NIST SP 800-38A', href: 'https://csrc.nist.gov/pubs/sp/800/38/a/final' },
      { label: 'IEEE 1619', href: 'https://standards.ieee.org/ieee/1619/4205/' },
      { label: 'FIPS 197', href: 'https://csrc.nist.gov/pubs/fips/197/final' },
      { label: 'Blowfish', href: 'https://www.schneier.com/academic/blowfish/' },
      { label: 'Twofish', href: 'https://www.schneier.com/academic/twofish/' },
    ],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';
import 'package:cipherlib/random.dart';

void main() {
  final aes = AES(randomBytes(32));
  final cbc = aes.cbc(); // PKCS#7 by default
  final iv = randomBytes(16); // new for every message
  final ciphertext = cbc.encrypt(toUtf8('Attack at dawn.'), iv: iv);
  print(toHex(ciphertext));
  print(fromUtf8(cbc.decrypt(ciphertext, iv: iv)));
  aes.dispose();

  final tf = Twofish(randomBytes(32));
  print(toHex(tf.ctr().encrypt(toUtf8('hi'), iv: randomBytes(16))));
  tf.dispose();
}`,
    keywords: ['aes-cbc', 'aes-ctr', 'aes-ecb', 'aes-xts', 'blowfish', 'twofish', 'pkcs7', 'padding', 'iv', 'decrypt aes', 'cfb', 'ofb', 'block cipher'],
  },
  {
    id: 'stream-cipher',
    name: 'ChaCha20 and Salsa20',
    category: 'Encrypt',
    summary: 'The raw stream ciphers: ChaCha20, XChaCha20, Salsa20, XSalsa20 and XOR.',
    description: 'Encrypt and decrypt with the ChaCha20, XChaCha20, Salsa20 and XSalsa20 stream ciphers, choosing the nonce and counter, in your browser.',
    library: 'cipherlib',
    specs: [RFC(8439), { label: 'XChaCha draft', href: 'https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha' }, { label: 'Salsa20 spec', href: 'https://cr.yp.to/snuffle/spec.pdf' }],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';
import 'package:cipherlib/random.dart';

void main() {
  final cipher = XChaCha20(randomBytes(32));
  final nonce = randomBytes(24); // never reuse with the same key
  final out = cipher.encrypt(toUtf8('no tag: use an AEAD'), nonce: nonce);
  print(toHex(out));
  print(fromUtf8(cipher.decrypt(out, nonce: nonce)));
  cipher.dispose();
}`,
    keywords: ['chacha20', 'xchacha20', 'salsa20', 'xsalsa20', 'stream cipher', 'keystream', 'nonce', 'xor'],
  },
  {
    id: 'hkdf',
    name: 'HKDF key derivation',
    category: 'Encrypt',
    summary: 'Turn a shared secret into as many independent keys as you need.',
    description: 'Derive keys from a shared secret with HKDF (RFC 5869) over SHA-256, SHA-512, SHA-3 and more, with a salt and a context string.',
    library: 'hashlib',
    specs: [RFC(5869)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

void main() {
  final secret = fromHex('0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b');
  final kdf = sha256.hkdf(
    salt: fromHex('000102030405060708090a0b0c'),
    info: toUtf8('my-app v1 encryption key'),
    keyLength: 32,
  );
  print(kdf.convert(secret).hex());
}`,
    keywords: ['hkdf', 'key derivation', 'extract and expand', 'shared secret', 'subkey'],
  },
  {
    id: 'key-wrap',
    name: 'AES key wrap',
    category: 'Encrypt',
    summary: 'Encrypt one key under another with AES-KW or AES-KWP, and unwrap it.',
    description: 'Wrap a key under a master key with AES-KW (RFC 3394) or AES-KWP (RFC 5649), or unwrap one, in your browser. A changed byte or the wrong master key is refused.',
    library: 'cipherlib',
    specs: [RFC(3394), RFC(5649), { label: 'NIST SP 800-38F', href: 'https://csrc.nist.gov/pubs/sp/800/38/f/final' }],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';
import 'package:cipherlib/random.dart';

void main() {
  final master = AES(randomBytes(32));
  final dataKey = randomBytes(32);
  final wrapped = master.kw().wrap(dataKey);
  print(toHex(wrapped)); // 40 bytes: store it next to the data
  final back = master.kw().unwrap(wrapped); // throws if changed
  print(toHex(back) == toHex(dataKey)); // true
  master.dispose();
}`,
    keywords: ['key wrap', 'aes-kw', 'aes-kwp', 'kek', 'key encryption key', 'envelope encryption', 'unwrap', 'a256kw'],
  },
  {
    id: 'format-preserving',
    name: 'Format-preserving encryption',
    category: 'Encrypt',
    summary: 'Encrypt digits into digits with AES-FF1, at the same length.',
    description: 'Encrypt a number or a code into another of the same length and alphabet with AES-FF1 (NIST SP 800-38G), and decrypt it, in your browser.',
    library: 'cipherlib',
    specs: [{ label: 'NIST SP 800-38G', href: 'https://csrc.nist.gov/pubs/sp/800/38/g/upd1/final' }],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';
import 'package:cipherlib/random.dart';

void main() {
  final aes = AES(randomBytes(32));
  final ff1 = aes.ff1(); // digits, unless you pass an alphabet
  // The tweak is public: here, the digits left in the clear
  final tweak = toUtf8('411111');
  final hidden = ff1.encryptString('1111111111', tweak: tweak);
  print(hidden); // ten other digits
  print(ff1.decryptString(hidden, tweak: tweak)); // 1111111111
  aes.dispose();
}`,
    keywords: ['ff1', 'fpe', 'format preserving encryption', 'tokenization', 'card number', 'pan', 'pseudonymization', 'mask digits'],
  },
  // Public key
  {
    id: 'signature',
    name: 'Digital signatures',
    category: 'Public key',
    summary: 'Sign and verify with Ed25519, ECDSA, Schnorr or the post-quantum ML-DSA and SLH-DSA.',
    description: 'Make a key pair, sign a message and verify a signature with Ed25519, ECDSA on P-256, P-384, P-521, secp256k1 and Brainpool, Bitcoin’s Schnorr, or the post-quantum ML-DSA and SLH-DSA, in your browser. The private key never leaves your device.',
    library: 'cipherlib',
    specs: [RFC(8032), FIPS('186-5', 'https://csrc.nist.gov/pubs/fips/186-5/final'), FIPS('204', 'https://csrc.nist.gov/pubs/fips/204/final'), FIPS('205', 'https://csrc.nist.gov/pubs/fips/205/final'), { label: 'BIP 340', href: 'https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki' }, RFC(6979)],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';

void main() {
  const scheme = Ed25519(); // or ECDSA.p384(), MLDSA.dsa65()
  final keys = scheme.keygen();
  final message = toUtf8('Pay Bob 10 euros.');
  final signature = scheme.sign(keys.privateKey, message);
  print(toHex(signature));

  print(scheme.verify(keys.publicKey, message, signature)); // true
  final other = toUtf8('Pay Bob 99 euros.');
  print(scheme.verify(keys.publicKey, other, signature)); // false
}`,
    keywords: ['ed25519', 'eddsa', 'ecdsa', 'p-256', 'secp256r1', 'es256', 'p-384', 'secp384r1', 'es384', 'p-521', 'es512', 'secp256k1', 'brainpool', 'schnorr', 'bip 340', 'taproot', 'ml-dsa', 'dilithium', 'slh-dsa', 'sphincs+', 'post-quantum signature', 'sign message', 'verify signature', 'public key', 'private key', 'key pair'],
  },
  {
    id: 'key-exchange',
    name: 'X25519 and ECDH key exchange',
    category: 'Public key',
    summary: 'Diffie-Hellman on a curve or in a classic group: two key pairs, one shared secret.',
    description: 'Run a Diffie-Hellman key exchange in your browser, with X25519, ECDH on P-256, P-384, P-521, secp256k1 or Brainpool, or a classic ffdhe or modp group: make both key pairs, see both sides reach one secret, derive a key with HKDF and seal a message with it. Or run one side on your own keys.',
    library: 'cipherlib',
    specs: [RFC(7748), { label: 'NIST SP 800-56A', href: 'https://csrc.nist.gov/pubs/sp/800/56/a/r3/final' }, RFC(7919), RFC(3526), RFC(5869)],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/hashlib.dart';

void main() {
  const curve = X25519(); // or ECDH.p384()
  final alice = curve.keygen();
  final bob = curve.keygen();

  // Each side: my private key, your public key
  final atAlice = curve.sharedSecret(alice.privateKey, bob.publicKey);
  final atBob = curve.sharedSecret(bob.privateKey, alice.publicKey);
  print(atAlice.isEqual(atBob)); // true

  // Never use the secret as a key directly: derive one
  final info = [...alice.publicKey, ...bob.publicKey];
  final key = hkdf(atAlice.bytes, info: info);
  print(key.bytes.length); // 32
}`,
    keywords: ['x25519', 'ecdh', 'curve25519', 'diffie-hellman', 'p-256', 'secp256r1', 'p-384', 'secp384r1', 'p-521', 'secp256k1', 'brainpool', 'dhe', 'ffdhe2048', 'modp', 'shared secret', 'key agreement', 'public key'],
  },
  {
    id: 'ml-kem',
    name: 'ML-KEM key exchange',
    category: 'Public key',
    summary: 'The post-quantum KEM step by step, on its own or in a hybrid with a curve.',
    description: 'Run an ML-KEM-512, 768 or 1024 key exchange, a hybrid with X25519 or P-384, or FrodoKEM, in your browser. Use the shared secret to seal a message, see a changed ciphertext rejected, or generate, encapsulate and decapsulate with your own keys.',
    library: 'cipherlib',
    specs: [FIPS('203', 'https://csrc.nist.gov/pubs/fips/203/final'), { label: 'X-Wing draft', href: 'https://datatracker.ietf.org/doc/html/draft-connolly-cfrg-xwing-kem' }, { label: 'Hybrid KEM draft', href: 'https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-concrete-hybrid-kems' }],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';

void main() {
  final kem = MLKEM.kem768(); // or const XWing(), a hybrid
  final alice = kem.keygen(); // or keygen(seed: 64 bytes)
  final bob = kem.encaps(alice.encapsulationKey);
  final secret = kem.decaps(alice.decapsulationKey, bob.cipherText);
  print(secret.isEqual(bob.sharedSecret)); // true, in constant time

  // The secret keys an AEAD
  final sealed = XChaCha20Poly1305(bob.sharedSecret.bytes).seal(toUtf8('hi'));
  print(fromUtf8(XChaCha20Poly1305(secret.bytes).open(sealed)));
}`,
    keywords: ['kyber', 'post-quantum', 'pqc', 'kem', 'encapsulate', 'decapsulate', 'implicit rejection', 'hybrid encryption', 'x-wing', 'x25519mlkem768', 'mlkem1024-p384', 'frodokem', 'lattice'],
  },
  {
    id: 'rsa',
    name: 'RSA',
    category: 'Public key',
    summary: 'Make an RSA key pair, sign and verify, encrypt and decrypt.',
    description: 'Generate an RSA key pair of 2048, 3072 or 4096 bits in PEM, sign and verify with PSS or PKCS#1 v1.5, and encrypt and decrypt with OAEP, all in your browser. Keys from OpenSSL work as they are.',
    library: 'cipherlib',
    specs: [RFC(8017)],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';
import 'package:cipherlib/hashlib.dart';

void main() {
  final keys = RSA.keygen(bits: 2048);
  print(keys.publicKey.toPem());

  const pss = RSAPSS(sha256);
  final message = toUtf8('Pay Bob 10 euros.');
  final signature = pss.sign(keys.privateKey, message);
  print(pss.verify(keys.publicKey, message, signature)); // true

  const oaep = RSAOAEP(sha256);
  final sealed = oaep.encrypt(keys.publicKey, toUtf8('hi'));
  print(fromUtf8(oaep.decrypt(keys.privateKey, sealed))); // hi
}`,
    keywords: ['rsa key generator', 'rsa-pss', 'pkcs1', 'pkcs#1', 'oaep', 'rs256', 'ps256', 'rsa encrypt', 'rsa decrypt', 'rsa sign', 'rsa verify', 'public key', 'private key', 'pem', 'openssl', 'key pair'],
  },
  {
    id: 'hpke',
    name: 'HPKE',
    category: 'Public key',
    summary: 'Encrypt a message of any length to a public key.',
    description: 'Hybrid public key encryption (RFC 9180) in your browser: make a key pair, seal a message to its public key and open it with the private one, with your choice of curve, hash and cipher.',
    library: 'cipherlib',
    specs: [RFC(9180)],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';

void main() {
  const hpke = HPKE(
    kem: HPKEKEM.x25519,
    kdf: HPKEKDF.sha256,
    aead: HPKEAEAD.chacha20poly1305,
  );
  final bob = hpke.keygen();

  final info = toUtf8('my-app v1');
  final sealed = hpke.seal(bob.publicKey, toUtf8('hello Bob'), info: info);
  // Alice sends sealed.enc and sealed.cipherText
  final opened =
      hpke.open(sealed.enc, bob.privateKey, sealed.cipherText, info: info);
  print(fromUtf8(opened)); // hello Bob
}`,
    keywords: ['hybrid public key encryption', 'rfc 9180', 'public key encryption', 'sealed box', 'x25519', 'ecies', 'encapsulated key', 'dhkem', 'mls', 'encrypted client hello', 'ech'],
  },
  {
    id: 'vrf',
    name: 'Verifiable random function',
    category: 'Public key',
    summary: 'A random output that anyone can check, with ECVRF.',
    description: 'Compute an ECVRF output and its proof with a private key (RFC 9381), and check a proof with the public key, in your browser. On Edwards25519 and P-256.',
    library: 'cipherlib',
    specs: [RFC(9381)],
    dart: `import 'package:cipherlib/cipherlib.dart';
import 'package:cipherlib/codecs.dart';

void main() {
  const vrf = ECVRF.edwards25519Ell2(); // or ECVRF.p256Sswu()
  final keys = vrf.keygen();
  final input = toUtf8('round 42');

  final proof = vrf.prove(keys.privateKey, input);
  print(toHex(vrf.proofToHash(proof))); // the output

  // The output when the proof is right, or null
  final output = vrf.verify(keys.publicKey, input, proof);
  print(toHex(output!)); // the same
}`,
    keywords: ['vrf', 'ecvrf', 'rfc 9381', 'verifiable randomness', 'lottery', 'leader election', 'proof', 'public randomness', 'key transparency', 'nsec5'],
  },
  // Generate
  {
    id: 'uuid',
    name: 'UUID generator',
    category: 'Generate',
    summary: 'Versions 1, 3, 4, 5, 6, 7 and 8.',
    description: 'Generate UUIDs of version 1, 3, 4, 5, 6, 7 or 8, one at a time or in bulk.',
    library: 'hashlib',
    specs: [RFC(9562)],
    dart: `import 'package:hashlib/random.dart';

void main() {
  print(uuid.v4());
  print(uuid.v7()); // sorts by time
  print(uuid.v5(namespace: Namespace.dns.value, name: 'example.com'));
}`,
    keywords: ['guid', 'uuidv4', 'uuidv7', 'unique id'],
  },
  {
    id: 'random',
    name: 'Secure random',
    category: 'Generate',
    summary: 'Random bytes, keys and passwords, or a seeded sequence for tests.',
    description: 'Generate random bytes, keys and passwords from your device’s secure random source, or a repeatable sequence from a seeded generator for tests.',
    library: 'hashlib',
    specs: [],
    dart: `import 'package:hashlib/random.dart';

void main() {
  print(randomBytes(32));
  print(randomString(20, lower: true, upper: true, numeric: true));

  // A seeded generator repeats: for tests, never for secrets
  final rng = HashlibRandom(RNG.xxh64, seed: 42);
  print(rng.nextInt());
}`,
    keywords: ['password generator', 'key', 'nonce', 'salt', 'entropy'],
  },
  {
    id: 'totp',
    name: 'TOTP and HOTP codes',
    category: 'Generate',
    summary: 'Two-factor codes from a shared secret: live TOTP, or HOTP by counter.',
    description: 'Show live TOTP two-factor codes, or HOTP codes for a counter, from a Base32 secret, with SHA-1, SHA-256 or SHA-512 and 6 to 8 digits, and the otpauth:// link for an authenticator app.',
    library: 'hashlib',
    specs: [RFC(6238), RFC(4226)],
    dart: `import 'package:hashlib/codecs.dart';
import 'package:hashlib/hashlib.dart';

void main() {
  final totp = TOTP(
    fromBase32('JBSWY3DPEHPK3PXP'),
    label: 'alice@example.com',
    issuer: 'Example',
  );
  print(totp.valueString());
  print(totp.uri); // for a QR code
  totp.dispose();
}`,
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
  _meta?: Record<string, unknown>;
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
  options?: EngineOptions | null;
};

export interface AeadOption {
  id: string;
  name: string;
  keySizes: number[];
  aad: boolean;
  nonceSize: number;
  /** Whether it takes nonces of other sizes too. */
  anyNonce: boolean;
}

export interface SignatureOption {
  id: string;
  name: string;
  /** What the menu groups it under, such as ECDSA. */
  family?: string;
  postQuantum: boolean;
  /** Whether signing takes seconds, or longer. */
  slow?: boolean;
  /** Whether it takes a context. */
  context: boolean;
  /** Whether it always gives the same signature of a message. */
  repeats: boolean;
  seed: number;
  privateKey: number;
  publicKey: number;
  signature: number;
}

/** Every choice the engine's operations take (its `options` op), with display names. */
export interface EngineOptions {
  formats: { id: string; label: string; kind: string }[];
  hashes: { id: string; name: string; kind: 'secure' | 'legacy' | 'fast' | 'checksum'; hmac: boolean }[];
  hashKinds: Record<string, string>;
  macs: { id: string; name: string; keySizes?: number[]; maxBits: number }[];
  aeads: AeadOption[];
  blockCiphers: { id: string; name: string; blockSize: number; modes: { id: string; name: string }[] }[];
  paddings: { id: string; name: string }[];
  streamCiphers: { id: string; name: string; nonceSize: number }[];
  transcoders: Record<string, string>;
  argon2Presets: { id: string; memory: number; iterations: number; parallelism: number }[];
  generators: string[];
  uuidVersions: number[];
  keyWraps: { id: string; name: string }[];
  signatures: SignatureOption[];
  hpke?: Record<'kems' | 'kdfs' | 'aeads', { id: string; name: string }[]>;
  rsa?: { bits: number[]; signatures: { id: string; name: string }[]; hashes: { id: string; name: string; signs: boolean }[] };
  vrfs?: { id: string; name: string }[];
  keyFiles?: { id: string; name: string }[];
  agreements: { id: string; name: string; family?: string; seed: number; privateKeys: number[]; publicKey: number; sharedSecret: number }[];
  kems: { id: string; name: string; family?: string; hybrid: boolean; seed: number; encapsulationKey: number; decapsulationKey: number; ciphertext: number }[];
}

/**
 * The engine's choices, or null when this build has no engine. Pages
 * list what the engine offers, so the two never drift apart.
 */
export function engineOptions(): EngineOptions | null {
  return engine.options ?? null;
}

/** Menu choices in the groups that `family` names, in the order they come. */
export function byFamily<T extends { family?: string }>(list: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const x of list) groups.set(x.family ?? '', [...(groups.get(x.family ?? '') ?? []), x]);
  return [...groups];
}

export const workerUrl = engine.engine ? url(`toolbox/worker.js?engine=${engine.engine}`) : null;
