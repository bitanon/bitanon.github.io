// Search-facing copy for each Toolbox page: the <title>, a short explainer and
// a few questions people search for. Kept apart from the registry in
// toolbox.ts so the tool definitions stay short. Plain and factual: say what
// the thing is and what the page does, no sales talk.

export interface Faq {
  q: string;
  a: string;
}

export interface ToolCopy {
  /** Page <title>, before " · Bitanon". Name what people search for. */
  title: string;
  /** Explainer paragraphs shown under the tool. */
  about: string[];
  faq: Faq[];
}

const LOCAL: Faq = {
  q: 'Is my input sent to a server?',
  a: 'No. The page loads a compiled Dart engine into a Web Worker and does all the work in your browser tab. Nothing you type or drop in is uploaded, and the tools keep working offline once the page has loaded.',
};

export const toolCopy: Record<string, ToolCopy> = {
  hash: {
    title: 'SHA-256, SHA-3 and MD5 hash generator',
    about: [
      'A hash function turns any input into a short, fixed-size digest. The same input always gives the same digest, and changing one byte changes it completely. Hashes are used to check downloads, spot changed files, and build signatures and identifiers.',
      'Type text or drop in a file of up to 256 MB, and this page shows its digest under every supported algorithm at once: SHA-256, SHA-512, SHA-3, BLAKE2, Keccak-256, RIPEMD-160, SM3, SHA-1, MD5 and more. Input can be UTF-8 text, hex or Base64, and digests are shown in lowercase hex, uppercase hex or Base64.',
    ],
    faq: [
      {
        q: 'Which hash should I use?',
        a: 'SHA-256 is the common default and is what most tools mean by a checksum today. SHA-3 and BLAKE2 are good modern alternatives. Keccak-256 is the variant Ethereum uses, which differs from the final SHA3-256 standard in its padding.',
      },
      {
        q: 'Are MD5 and SHA-1 still safe?',
        a: 'Not where an attacker could choose the input. Practical collisions are known for both, so use them only to match existing checksums, never for signatures or integrity against tampering.',
      },
      {
        q: 'Can I hash passwords with SHA-256?',
        a: 'No. General-purpose hashes are fast by design, which makes guessing passwords cheap. Use a password hash such as Argon2 or bcrypt instead.',
      },
      LOCAL,
    ],
  },
  checksum: {
    title: 'CRC-32, Adler-32 and xxHash checksum calculator',
    about: [
      'Checksums are short values that detect accidental changes to data, such as a corrupted download or a bad disk sector. They are much faster than cryptographic hashes, but they are not designed to resist deliberate tampering.',
      'This page computes CRC-16, CRC-32, CRC-64, Adler-32 and xxHash for text or a file. CRC-32 is the checksum used in ZIP, PNG and Ethernet, and Adler-32 is the one inside zlib.',
    ],
    faq: [
      {
        q: 'What is the difference between a checksum and a hash?',
        a: 'Both map data to a short value. A checksum such as CRC-32 only promises to catch accidental errors, while a cryptographic hash such as SHA-256 also makes it infeasible to find two inputs with the same value.',
      },
      {
        q: 'Why are there several CRC-32 values?',
        a: 'A CRC is defined by its polynomial, initial value and bit order, and different standards picked different ones. The CRC catalogue linked on this page lists the parameters of each variant.',
      },
      LOCAL,
    ],
  },
  hmac: {
    title: 'HMAC-SHA256 generator',
    about: [
      'An HMAC is a hash of a message mixed with a secret key. Anyone holding the key can recompute it to check that the message came from someone else with the key and was not changed. Webhooks, API request signing and session cookies commonly use HMAC-SHA256.',
      'Enter a key and a message as text, hex or Base64, pick the hash, and read the HMAC in hex, Base64 or Base64URL.',
    ],
    faq: [
      {
        q: 'How do I verify a webhook signature?',
        a: 'Compute the HMAC of the raw request body with the shared secret and the hash the service documents (usually SHA-256), then compare it with the signature header. Encode the result the same way the service does, typically hex or Base64.',
      },
      {
        q: 'Is an HMAC the same as a hash of key + message?',
        a: 'No. Hashing the key and message together is open to length-extension attacks with SHA-256 and similar hashes. HMAC, defined in RFC 2104, hashes in two nested passes to avoid that.',
      },
      LOCAL,
    ],
  },
  base64: {
    title: 'Base64 encode and decode',
    about: [
      'Base64 writes binary data using 64 printable characters, so it can travel through text-only channels such as JSON, email and data URLs. Every 3 bytes become 4 characters, so the output is about a third larger than the input.',
      'Base64URL replaces + and / with - and _ so the result is safe in URLs and file names, and is often used without the = padding, as in JSON Web Tokens. This page converts both ways as you type, between text or hex and every Base64 variant.',
    ],
    faq: [
      {
        q: 'Is Base64 encryption?',
        a: 'No. Base64 is an encoding that anyone can reverse. It hides nothing.',
      },
      {
        q: 'Why does my Base64 end with = or ==?',
        a: 'The = signs are padding that bring the length up to a multiple of 4 when the input length is not a multiple of 3 bytes. Many formats, including Base64URL in JWTs, leave the padding out.',
      },
      LOCAL,
    ],
  },
  base32: {
    title: 'Base32 encode and decode',
    about: [
      'Base32 writes binary data with 32 characters. The RFC 4648 alphabet uses A to Z and 2 to 7, so it survives case changes and avoids characters that are easy to confuse. Every 5 bytes become 8 characters. Two-factor authentication secrets are usually shown in Base32.',
      'This page converts both ways between text or hex and the RFC 4648, base32hex, Crockford and z-base-32 alphabets, with or without padding.',
    ],
    faq: [
      {
        q: 'What is Crockford Base32?',
        a: 'An alphabet by Douglas Crockford that leaves out I, L, O and U so codes are easier to read aloud and type. It is common in short IDs.',
      },
      {
        q: 'How do I decode a TOTP secret?',
        a: 'Paste it on the Base32 side and read the bytes in hex. To see the codes it produces, use the TOTP tool instead.',
      },
      LOCAL,
    ],
  },
  hex: {
    title: 'Text to hex and binary converter',
    about: [
      'Every piece of text is stored as bytes. This page shows those bytes as hexadecimal, binary, octal or decimal numbers, and turns them back into text. Text is encoded as UTF-8, so characters outside ASCII take two to four bytes each.',
      'Both sides update as you type, which makes it handy for reading byte dumps, debugging encodings and preparing hex input for other tools.',
    ],
    faq: [
      {
        q: 'Why does one character turn into several bytes?',
        a: 'UTF-8 uses one byte for ASCII characters and two to four bytes for everything else, including accented letters, most scripts and emoji.',
      },
      {
        q: 'Does the hex need spaces or a 0x prefix?',
        a: 'No. Hex is two digits per byte, and either case works.',
      },
      LOCAL,
    ],
  },
  base58: {
    title: 'Base58 encode and decode',
    about: [
      'Base58 is like Base64 without the characters that look alike (0, O, I and l) and without + and /, so the result can be read, copied and double-clicked as one word. Bitcoin addresses and IPFS content IDs use it.',
      'This page converts both ways between text or hex and the Bitcoin, Flickr and Ripple Base58 alphabets.',
    ],
    faq: [
      {
        q: 'Is this the same as Base58Check?',
        a: 'No. Base58Check, used for Bitcoin addresses, adds a version byte and a 4-byte checksum before encoding. This page does the plain Base58 step only.',
      },
      LOCAL,
    ],
  },
  converter: {
    title: 'Base85, Z85, Base62 and Base45 converter',
    about: [
      'Different systems store binary data in different text encodings. This page converts between any two of them: text, hex, binary, octal, Base32, Base36, Base45, Base58, Base62, Base64, Base64URL, Base85 and Z85.',
      'Base85 packs 4 bytes into 5 characters, which is denser than Base64. Z85 is the ZeroMQ variant of Base85 that is safe to put in source code. Base45 is the encoding used in QR codes such as the EU digital COVID certificate, and Base62 and Base36 are common in short IDs.',
    ],
    faq: [
      {
        q: 'Which encoding is the most compact?',
        a: 'Of the ones here, Base85 and Z85 have the smallest output, about 25% larger than the raw bytes. Base64 adds about 33% and hex doubles the size.',
      },
      LOCAL,
    ],
  },
  argon2: {
    title: 'Argon2 hash generator and verifier',
    about: [
      'Argon2 won the Password Hashing Competition in 2015 and is specified in RFC 9106. It is slow and memory-hard on purpose, which makes guessing passwords on GPUs and custom hardware expensive. Argon2id is the recommended variant for passwords.',
      'Hash a password with your chosen memory, passes, lanes and salt to get the standard encoded string ($argon2id$v=19$…), or paste an encoded hash to check a password against it. The defaults (19 MiB, 2 passes, 1 lane) match the OWASP recommendation for Argon2id.',
    ],
    faq: [
      {
        q: 'Argon2id, Argon2i or Argon2d?',
        a: 'Use Argon2id unless you have a specific reason not to. Argon2d resists GPU attacks best but its memory access depends on the password, and Argon2i avoids that at the cost of weaker GPU resistance. Argon2id combines the two.',
      },
      {
        q: 'What do the parts of the encoded hash mean?',
        a: 'In $argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>, v is the Argon2 version, m the memory in KiB, t the number of passes and p the lanes, followed by the salt and the hash in Base64 without padding.',
      },
      LOCAL,
    ],
  },
  bcrypt: {
    title: 'bcrypt hash generator and checker',
    about: [
      'bcrypt is a password hash from 1999 based on the Blowfish cipher. Its cost factor sets how many rounds it runs, each step doubling the work, so it can be made slower as hardware gets faster. It is still widely used in web frameworks.',
      'Hash a password at a cost from 4 to 15 to get a standard $2b$ string, or paste an existing bcrypt hash to check whether a password matches it.',
    ],
    faq: [
      {
        q: 'What cost should I use?',
        a: 'At least 10. Pick the highest cost that keeps a login under a few hundred milliseconds on your server. The slider shows how the time grows on your device.',
      },
      {
        q: 'What do $2a$, $2b$ and $2y$ mean?',
        a: 'They are revisions of the format that fixed bugs in some implementations. $2b$ is the current one, and for normal passwords all three produce the same hash.',
      },
      LOCAL,
    ],
  },
  kdf: {
    title: 'scrypt and PBKDF2 key derivation',
    about: [
      'A key derivation function stretches a password into a key of the length you need, and makes each guess slow. PBKDF2 (RFC 8018) repeats an HMAC many times. scrypt (RFC 7914) also uses a large block of memory, which makes it harder to attack with custom hardware.',
      'Choose the password, salt (as text, hex or Base64), cost parameters and key length, and get the derived key. PBKDF2 defaults to 600,000 iterations of HMAC-SHA256, the OWASP recommendation.',
    ],
    faq: [
      {
        q: 'What do scrypt’s N, r and p do?',
        a: 'N is the cost and must be a power of two, r sets the block size and p the parallelism. Memory use is about 128 × N × r bytes, so N = 2^14 with r = 8 uses 16 MiB.',
      },
      {
        q: 'Do I need a salt?',
        a: 'Yes. A unique random salt per password stops attackers from cracking many passwords at once with precomputed tables. It does not need to be secret.',
      },
      LOCAL,
    ],
  },
  encrypt: {
    title: 'AES-GCM and ChaCha20-Poly1305 encryption',
    about: [
      'AES-GCM and ChaCha20-Poly1305 are authenticated ciphers: besides encrypting, they produce a 16-byte tag, and decryption fails if the ciphertext, tag or associated data were changed. They are the ciphers TLS 1.3 uses.',
      'Encrypt text with a 256-bit key and get the ciphertext and tag in hex, or paste them back to decrypt. XChaCha20-Poly1305 takes a 24-byte nonce, long enough to choose at random for every message.',
    ],
    faq: [
      {
        q: 'What happens if I reuse a nonce?',
        a: 'With AES-GCM and ChaCha20-Poly1305, reusing a nonce with the same key can reveal the XOR of the two plaintexts and let an attacker forge messages. Use a fresh nonce for every message, or XChaCha20-Poly1305 with random nonces.',
      },
      {
        q: 'What is associated data?',
        a: 'Extra data, such as a header or a record ID, that is not encrypted but is covered by the tag. Decryption fails unless the same associated data is supplied.',
      },
      LOCAL,
    ],
  },
  'ml-kem': {
    title: 'ML-KEM (Kyber) post-quantum key exchange demo',
    about: [
      'ML-KEM is the post-quantum key encapsulation mechanism standardized by NIST in FIPS 203, based on CRYSTALS-Kyber. It lets two parties agree on a shared secret in a way that is believed to resist attacks by quantum computers.',
      'Pick ML-KEM-512, 768 or 1024 and run one exchange: Alice makes a key pair, Bob encapsulates a 32-byte secret to her public key, and Alice decapsulates it. The page shows every key and ciphertext, so you can see their sizes and check that both secrets match.',
    ],
    faq: [
      {
        q: 'Which parameter set should I use?',
        a: 'ML-KEM-768 is the general-purpose choice and the one most deployments use. ML-KEM-512 is smaller and faster, and ML-KEM-1024 gives the highest security margin.',
      },
      {
        q: 'Does ML-KEM encrypt my data?',
        a: 'No. It only agrees on a 32-byte shared secret. That secret is then used as the key for a symmetric cipher such as AES-GCM.',
      },
      LOCAL,
    ],
  },
  uuid: {
    title: 'UUID generator (v4, v7, v1, v5)',
    about: [
      'A UUID is a 128-bit identifier written as 32 hex digits in five groups. RFC 9562 defines several versions: v4 is random, v7 starts with a Unix timestamp so new IDs sort in creation order, v1 and v6 use a timestamp and node ID, and v3 and v5 are derived from a namespace and a name.',
      'Generate up to 100 UUIDs of any version at once, or get the fixed v3 or v5 UUID for a name in the DNS, URL, OID or X.500 namespace.',
    ],
    faq: [
      {
        q: 'Should I use UUID v4 or v7?',
        a: 'v7 for database keys, because IDs created close together sort together, which keeps indexes compact. v4 when the ID should reveal nothing, including when it was made.',
      },
      {
        q: 'Can two UUIDs collide?',
        a: 'A v4 UUID has 122 random bits, so the chance of a collision is negligible for any realistic number of IDs, as long as the random source is good.',
      },
      LOCAL,
    ],
  },
  random: {
    title: 'Secure random password and key generator',
    about: [
      'Passwords, encryption keys, salts and nonces need randomness an attacker cannot predict. This page draws it from the cryptographically secure random generator built into your browser.',
      'Generate a password of up to 4,096 characters from lowercase, uppercase, digits and symbols, or random bytes in hex, Base64, Base64URL, Base32 or Base58 for keys and tokens.',
    ],
    faq: [
      {
        q: 'How long should a random password be?',
        a: 'Each character from letters and digits adds about 6 bits. 16 characters give about 95 bits and 20 give about 119, both far beyond what can be guessed.',
      },
      {
        q: 'How many bytes does an encryption key need?',
        a: '32 bytes for AES-256 or ChaCha20, and 16 bytes for AES-128.',
      },
      LOCAL,
    ],
  },
  totp: {
    title: 'TOTP code generator for 2FA secrets',
    about: [
      'TOTP (RFC 6238) is the algorithm behind authenticator apps. The app and the server share a secret, and every 30 seconds both compute an HMAC of the current time step and turn it into a short code.',
      'Paste a Base32 secret to see the current code and a countdown to the next one. Most services use SHA-1, 6 digits and a 30-second period, and all three can be changed.',
    ],
    faq: [
      {
        q: 'Where do I find the secret?',
        a: 'It is the Base32 text shown when you set up two-factor authentication, often as “enter this key manually”. In an otpauth:// link it is the secret parameter.',
      },
      {
        q: 'Why doesn’t my code match?',
        a: 'Check that your device clock is correct, since codes depend on the time, and that the hash, digits and period match what the service uses.',
      },
      LOCAL,
    ],
  },
};
