// The tools built from Form.astro: their fields, engine operation and the
// result rows. One entry per tool id in toolbox.ts.
import type { Props as FormProps } from '../components/toolbox/Form.astro';
import { engineOptions } from './toolbox';

const bytesAs: [string, string][] = [
  ['hex', 'Hex'],
  ['text', 'UTF-8 text'],
  ['base64', 'Base64'],
];
// Every hash the engine can key (HMAC, HKDF), legacy ones marked.
const options = engineOptions();
const hashes: [string, string][] = options
  ? options.hashes.filter((h) => h.hmac).map((h) => [h.id, h.kind === 'legacy' ? `${h.name} (legacy)` : h.name])
  : [
      ['sha256', 'SHA-256'],
      ['sha512', 'SHA-512'],
      ['sha3-256', 'SHA3-256'],
    ];
// The MACs of the engine's `mac` op, with a word where the name needs one.
const macNames: Record<string, string> = { blake3: 'Keyed BLAKE3', blake2b: 'Keyed BLAKE2b', blake2s: 'Keyed BLAKE2s', poly1305: 'Poly1305 (one-time key)' };
const macs = (options?.macs ?? [{ id: 'blake3', name: 'BLAKE3' }]).map((m): [string, string] => [m.id, macNames[m.id] ?? m.name]);
const pick = (list: { id: string; name: string }[] | undefined, fallback: [string, string]): [string, string][] => list?.map((x) => [x.id, x.name]) ?? [fallback];
const encode = (on: string[]): [string, string[]] => ['direction', on];

export const forms: Record<string, FormProps> = {
  unicode: {
    op: 'unicode',
    fields: [{ name: 'input', label: 'Text', type: 'textarea', value: 'Café ☕ 👋🏽' }],
    rows: [
      { key: 'isNfc', label: 'Normalized (NFC)' },
      { key: 'nfc', label: 'NFC form' },
      { key: 'nfcCodePoints', label: 'NFC code points' },
      { key: 'codePoints', label: 'Code points' },
      { key: 'utf16Units', label: 'UTF-16 units (String.length)' },
      { key: 'utf8Bytes', label: 'UTF-8 bytes' },
      { key: 'utf16Bytes', label: 'UTF-16 bytes' },
      { key: 'utf32Bytes', label: 'UTF-32 bytes' },
    ],
    table: {
      key: 'characters',
      columns: [
        ['char', 'Character'],
        ['codePoint', 'Code point'],
        ['utf8', 'UTF-8'],
        ['utf16', 'UTF-16'],
        ['utf32', 'UTF-32'],
      ],
    },
  },
  bech32: {
    op: 'bech32',
    fields: [
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        value: 'decode',
        options: [
          ['decode', 'Decode'],
          ['encode', 'Encode'],
        ],
      },
      {
        name: 'input',
        label: 'Bech32 string, or data to encode',
        type: 'textarea',
        mono: true,
        value: 'npub10elfcs4fr0l0r8af98jlmgdh9c8tcxjvz9qkw038js35mp4dma8qzvjptg',
        hint: 'Change one character of a string to see the checksum catch it.',
      },
      { name: 'hrp', label: 'Prefix (human-readable part)', value: 'npub', when: encode(['encode']), hint: 'npub, nsec and note for Nostr; lnbc for Lightning.' },
      { name: 'inputFormat', label: 'Data as', type: 'select', options: bytesAs, when: encode(['encode']) },
      {
        name: 'variant',
        label: 'Checksum',
        type: 'select',
        options: [
          ['bech32', 'Bech32 (BIP 173)'],
          ['bech32m', 'Bech32m (BIP 350)'],
        ],
        when: encode(['encode']),
      },
    ],
    rows: [
      { key: 'value', label: 'Bech32' },
      { key: 'hrp', label: 'Prefix' },
      { key: 'variant', label: 'Checksum' },
      { key: 'hex', label: 'Data (hex)' },
      { key: 'text', label: 'Data (text)' },
      { key: 'bytes', label: 'Bytes' },
      { key: 'words', label: '5-bit words' },
    ],
  },
  'bitcoin-address': {
    op: 'segwit',
    fields: [
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        options: [
          ['decode', 'Decode an address'],
          ['encode', 'Make an address'],
        ],
      },
      {
        name: 'input',
        label: 'Address, or witness program in hex',
        mono: true,
        value: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
      },
      {
        name: 'hrp',
        label: 'Network',
        type: 'select',
        options: [
          ['bc', 'Bitcoin mainnet (bc)'],
          ['tb', 'Bitcoin testnet (tb)'],
          ['bcrt', 'Regtest (bcrt)'],
        ],
        when: encode(['encode']),
      },
      { name: 'version', label: 'Witness version', type: 'number', value: '0', hint: '0 for P2WPKH and P2WSH, 1 for Taproot.', when: encode(['encode']) },
    ],
    rows: [
      { key: 'value', label: 'Address' },
      { key: 'type', label: 'Type' },
      { key: 'network', label: 'Network' },
      { key: 'version', label: 'Witness version' },
      { key: 'encoding', label: 'Checksum' },
      { key: 'program', label: 'Witness program' },
    ],
  },
  multibase: {
    op: 'multibase',
    fields: [
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        options: [
          ['encode', 'Encode'],
          ['decode', 'Decode'],
        ],
      },
      { name: 'input', label: 'Data, or a multibase string', type: 'textarea', value: 'yes mani !' },
      { name: 'inputFormat', label: 'Data as', type: 'select', value: 'text', options: [['text', 'UTF-8 text'], ...bytesAs.filter(([v]) => v !== 'text')], when: encode(['encode']) },
    ],
    rows: [
      { key: 'base', label: 'Base' },
      { key: 'prefix', label: 'Prefix' },
      { key: 'value', label: 'Bytes (hex)' },
      { key: 'text', label: 'Text' },
    ],
    table: {
      key: 'results',
      columns: [
        ['prefix', 'Prefix'],
        ['code', 'Name'],
        ['value', 'Encoded'],
      ],
    },
  },
  bigint: {
    op: 'bigint',
    fields: [
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        options: [
          ['toNumber', 'Bytes to number'],
          ['toBytes', 'Number to bytes'],
        ],
      },
      { name: 'input', label: 'Bytes in hex, or a number (decimal or 0x hex)', mono: true, value: '0102030405060708090a0b0c0d0e0f10' },
      {
        name: 'byteOrder',
        label: 'Byte order',
        type: 'select',
        options: [
          ['big', 'Big-endian (most significant first)'],
          ['little', 'Little-endian'],
        ],
      },
    ],
    rows: [
      { key: 'decimal', label: 'Decimal' },
      { key: 'hex', label: 'Hex' },
      { key: 'bits', label: 'Bits' },
      { key: 'bytes', label: 'Bytes' },
    ],
  },
  'hash-parser': {
    op: 'crypt',
    fields: [
      {
        name: 'input',
        label: 'Password hash',
        type: 'textarea',
        mono: true,
        value: '$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzb21lc2FsdA$J1V9gMoeoCJ6r+FE8VxjvVvR7WkZv1Q4F4N3Fm0+Ocw',
        hint: 'Argon2, scrypt, PBKDF2 and bcrypt strings, or any $id$…$ string.',
      },
    ],
    rows: [
      { key: 'id', label: 'Algorithm' },
      { key: 'version', label: 'Version' },
      { key: 'params.*', label: 'Parameter' },
      { key: 'salt', label: 'Salt' },
      { key: 'saltHex', label: 'Salt (hex)' },
      { key: 'hash', label: 'Hash' },
      { key: 'hashHex', label: 'Hash (hex)' },
    ],
  },
  pem: {
    op: 'pem',
    flip: true,
    fields: [
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        options: [
          ['decode', 'Decode'],
          ['encode', 'Encode'],
        ],
      },
      {
        name: 'input',
        label: 'PEM text, or bytes to write',
        type: 'textarea',
        mono: true,
        value: `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAGb9ECWmEzf6FQbrBZ9w7lshQhqowtrbLDFw4rXAxZuE=
-----END PUBLIC KEY-----`,
        hint: 'A file may hold several blocks, such as a certificate chain. Text around them is left out.',
      },
      { name: 'inputFormat', label: 'Bytes as', type: 'select', options: bytesAs, when: encode(['encode']) },
      { name: 'label', label: 'Label', value: 'PUBLIC KEY', when: encode(['encode']), hint: 'What the bytes are, such as CERTIFICATE or PRIVATE KEY.' },
      { name: 'outputFormat', label: 'Show bytes as', type: 'select', options: bytesAs.filter(([v]) => v !== 'text'), when: encode(['decode']) },
    ],
    rows: [
      { key: 'label', label: 'Label', when: ['direction', ['decode']] },
      { key: 'bytes', label: 'Bytes' },
      { key: 'value', label: 'PEM', when: ['direction', ['encode']] },
      { key: 'value', label: 'Contents, usually DER', when: ['direction', ['decode']] },
    ],
    table: {
      key: 'blocks',
      min: 2,
      columns: [
        ['label', 'Block'],
        ['bytes', 'Bytes'],
        ['value', 'Contents'],
      ],
    },
  },
  'key-wrap': {
    op: 'keyWrap',
    flip: true,
    fields: [
      {
        name: 'algorithm',
        label: 'Algorithm',
        type: 'select',
        options: pick(options?.keyWraps, ['aes-kw', 'AES-KW']),
      },
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        options: [
          ['wrap', 'Wrap'],
          ['unwrap', 'Unwrap'],
        ],
      },
      { name: 'key', label: 'Master key (hex)', mono: true, random: 32, value: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f', hint: '16, 24 or 32 bytes: the key that encrypts keys.' },
      { name: 'input', label: 'Key to wrap, or wrapped key (hex)', mono: true, random: 32, value: '00112233445566778899aabbccddeeff000102030405060708090a0b0c0d0e0f', hint: 'AES-KW takes 16 bytes or more in steps of 8, AES-KWP any length.' },
    ],
    rows: [
      { key: 'value', label: 'Wrapped key (hex)', when: ['direction', ['wrap']] },
      { key: 'value', label: 'Key (hex)', when: ['direction', ['unwrap']] },
      { key: 'bytes', label: 'Bytes' },
    ],
  },
  'format-preserving': {
    op: 'ff1',
    flip: true,
    fields: [
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        options: [
          ['encrypt', 'Encrypt'],
          ['decrypt', 'Decrypt'],
        ],
      },
      { name: 'input', label: 'Text', mono: true, value: '4111111111111111', hint: 'Only characters of the alphabet: take out spaces and dashes.' },
      {
        name: 'alphabet',
        label: 'Alphabet',
        type: 'select',
        options: [
          ['0123456789', 'Digits'],
          ['0123456789abcdefghijklmnopqrstuvwxyz', 'Digits and lowercase letters'],
          ['0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'Digits and uppercase letters'],
          ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'Uppercase letters'],
          ['0123456789abcdef', 'Hex digits'],
        ],
      },
      { name: 'key', label: 'Key (hex)', mono: true, random: 32, value: '2b7e151628aed2a6abf7158809cf4f3cef4359d8d580aa4f7f036d6f04fc6a94' },
      { name: 'tweak', label: 'Tweak (optional)', value: 'customer 42', hint: 'Public data that goes with the value. Decrypt with the same one.' },
    ],
    rows: [
      { key: 'value', label: 'Encrypted', when: ['direction', ['encrypt']] },
      { key: 'value', label: 'Decrypted', when: ['direction', ['decrypt']] },
    ],
  },
  'key-exchange': {
    op: 'keyAgreement',
    fields: [
      {
        name: 'mode',
        label: 'What to run',
        type: 'segment',
        options: [
          ['exchange', 'Key exchange'],
          ['keygen', 'Key pair'],
          ['shared', 'Shared secret'],
        ],
      },
      { name: 'algorithm', label: 'Algorithm', type: 'select', options: pick(options?.agreements, ['x25519', 'X25519']) },
      { name: 'message', label: 'Alice’s message to Bob', value: 'Meet me at the usual place at ten.', when: ['mode', ['exchange']], hint: 'Sealed with the derived key, using XChaCha20-Poly1305.' },
      { name: 'seed', label: 'Seed (optional, hex)', mono: true, placeholder: 'Empty: a new random seed', when: ['mode', ['keygen']], hint: '32 bytes for X25519, where it is the private key. The error names the size for another.' },
      { name: 'privateKey', label: 'Your private key (hex)', mono: true, value: '77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a', when: ['mode', ['shared']], hint: 'The keys shown are the example of RFC 7748.' },
      { name: 'publicKey', label: 'Their public key (hex)', mono: true, value: 'de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f', when: ['mode', ['shared']] },
    ],
    submit: 'Run',
    start: true,
    rows: [
      { key: 'alicePrivateKey', label: 'Alice’s private key', short: true },
      { key: 'alicePublicKey', label: 'Alice’s public key, sent to Bob', short: true },
      { key: 'bobPrivateKey', label: 'Bob’s private key', short: true },
      { key: 'bobPublicKey', label: 'Bob’s public key, sent to Alice', short: true },
      { key: 'aliceSecret', label: 'Secret Alice computes' },
      { key: 'bobSecret', label: 'Secret Bob computes' },
      { key: 'match', label: 'Same secret' },
      { key: 'key', label: 'Key from HKDF-SHA-256' },
      { key: 'message.sealed', label: 'Sealed by Alice (Base64)' },
      { key: 'message.opened', label: 'Opened by Bob' },
      { key: 'seed', label: 'Seed' },
      { key: 'privateKey', label: 'Private key' },
      { key: 'publicKey', label: 'Public key' },
      { key: 'sharedSecret', label: 'Shared secret' },
    ],
  },
  mac: {
    op: 'mac',
    fields: [
      {
        name: 'algorithm',
        label: 'MAC',
        type: 'select',
        options: macs,
      },
      { name: 'key', label: 'Key (hex)', mono: true, random: 32, value: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f', hint: '32 bytes for BLAKE3 and Poly1305; 16, 24 or 32 for AES-CMAC; up to 64 for BLAKE2b, 32 for BLAKE2s.' },
      { name: 'message', label: 'Message', type: 'textarea', value: 'The quick brown fox jumps over the lazy dog' },
      { name: 'bits', label: 'Output bits', type: 'number', placeholder: 'Default for the MAC', when: ['algorithm', ['blake3', 'blake2b', 'blake2s', 'aes-cmac']] },
    ],
    fixed: { keyFormat: 'hex' },
    rows: [
      { key: 'name', label: 'MAC' },
      { key: 'value', label: 'Tag (hex)' },
    ],
  },
  hkdf: {
    op: 'hkdf',
    fields: [
      { name: 'ikm', label: 'Input key material (hex)', mono: true, random: 32, value: '0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b', hint: 'A shared secret, such as the output of a key exchange.' },
      { name: 'salt', label: 'Salt (hex, optional)', mono: true, value: '000102030405060708090a0b0c' },
      { name: 'info', label: 'Info (context)', value: 'my-app v1 encryption key', hint: 'Different info gives an independent key from the same secret.' },
      { name: 'algorithm', label: 'Hash', type: 'select', options: hashes },
      { name: 'length', label: 'Key length (bytes)', type: 'number', value: '32' },
    ],
    rows: [
      { key: 'hex', label: 'Key (hex)' },
      { key: 'base64', label: 'Key (Base64)' },
    ],
  },
  'stream-cipher': {
    op: 'streamCipher',
    fields: [
      {
        name: 'cipher',
        label: 'Cipher',
        type: 'select',
        options: [
          ['xchacha20', 'XChaCha20 (24-byte nonce)'],
          ['chacha20', 'ChaCha20 (RFC 8439)'],
          ['xsalsa20', 'XSalsa20'],
          ['salsa20', 'Salsa20'],
          ['xor', 'XOR (repeating key, not secure)'],
        ],
      },
      {
        name: 'direction',
        label: 'Direction',
        type: 'segment',
        options: [
          ['encrypt', 'Encrypt'],
          ['decrypt', 'Decrypt'],
        ],
      },
      { name: 'key', label: 'Key (hex)', mono: true, random: 32, value: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f' },
      { name: 'nonce', label: 'Nonce (hex)', mono: true, placeholder: 'Empty: a random one when encrypting', when: ['cipher', ['xchacha20', 'chacha20', 'xsalsa20', 'salsa20']] },
      { name: 'input', label: 'Input', type: 'textarea', value: 'Stream ciphers have no padding: the output is as long as the input.' },
      { name: 'inputFormat', label: 'Input as', type: 'select', options: [['text', 'UTF-8 text'], ...bytesAs.filter(([v]) => v !== 'text')] },
    ],
    submit: 'Run',
    rows: [
      { key: 'value', label: 'Output (hex)' },
      { key: 'text', label: 'Output (text)' },
      { key: 'nonce', label: 'Nonce' },
    ],
  },
};
