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
const encode = (on: string[]): [string, string[]] => ['direction', on];

export const forms: Record<string, FormProps> = {
  unicode: {
    op: 'unicode',
    fields: [{ name: 'input', label: 'Text', type: 'textarea', value: 'Café ☕ 👋🏽' }],
    rows: [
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
  mac: {
    op: 'mac',
    fields: [
      {
        name: 'algorithm',
        label: 'MAC',
        type: 'select',
        options: [
          ['blake3', 'Keyed BLAKE3'],
          ['blake2b', 'Keyed BLAKE2b'],
          ['blake2s', 'Keyed BLAKE2s'],
          ['poly1305', 'Poly1305 (one-time key)'],
        ],
      },
      { name: 'key', label: 'Key (hex)', mono: true, random: 32, value: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f', hint: '32 bytes for BLAKE3 and Poly1305; up to 64 for BLAKE2b, 32 for BLAKE2s.' },
      { name: 'message', label: 'Message', type: 'textarea', value: 'The quick brown fox jumps over the lazy dog' },
      { name: 'bits', label: 'Output bits', type: 'number', placeholder: 'Default for the MAC', when: ['algorithm', ['blake3', 'blake2b', 'blake2s']] },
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
