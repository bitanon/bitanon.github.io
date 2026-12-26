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
      'Type text or drop in a file of up to 256 MB, and this page shows its digest under every supported algorithm at once: SHA-256, SHA-512, SHA-3, BLAKE3, BLAKE2, Keccak-256, Whirlpool, Streebog (GOST R 34.11-2012), RIPEMD-160, SM3, SHA-1, MD5 and more. Algorithms with known collisions are marked legacy. Input can be UTF-8 text, hex or Base64, and digests are shown in lowercase hex, uppercase hex or Base64. Under “Show all algorithms” you can also set the output length of BLAKE3, SHAKE128 and SHAKE256.',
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
      'This page computes CRC-16 (ARC, MODBUS, XMODEM), CRC-32, CRC-32C, CRC-64 (ISO and XZ), Adler-32, xxHash and rapidhash for text or a file. CRC-32 is the checksum used in ZIP, PNG and Ethernet, CRC-32C the one in iSCSI, ext4 and SSE 4.2, and Adler-32 the one inside zlib.',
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
    title: 'HMAC generator: HMAC-SHA256, SHA-512, SHA-3 and more',
    about: [
      'An HMAC is a hash of a message mixed with a secret key. Anyone holding the key can recompute it to check that the message came from someone else with the key and was not changed. Webhooks, API request signing and session cookies commonly use HMAC-SHA256.',
      'Enter a key and a message as text, hex or Base64, pick any of the hashes hashlib can key, and read the HMAC in hex, Base64 or Base64URL. BLAKE2, BLAKE3 and Poly1305 also have keyed modes of their own, which are on the MAC tool.',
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
      {
        q: 'Is keyed BLAKE2 the same as HMAC-BLAKE2?',
        a: 'No, they give different results. Keyed BLAKE2 feeds the key into the hash’s own parameter block and needs a single pass, while HMAC wraps BLAKE2 in two passes. Use whichever the other side expects: HMAC-BLAKE2 is here, keyed BLAKE2 on the MAC tool.',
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
  url: {
    title: 'URL encode and decode online',
    about: [
      'URLs may only contain a small set of characters. Anything else, such as a space, an ampersand or a non-English letter, is written as a percent sign followed by the byte value in hex. This is percent encoding, defined in RFC 3986, and it is what urlencode and encodeURIComponent do.',
      'Type text on the left to encode it, or paste an encoded string on the right to decode it. There are three styles: strict RFC 3986, the encodeURIComponent style that also keeps ! \' ( ) *, and form data, where a space becomes +.',
    ],
    faq: [
      {
        q: 'Should a space be %20 or +?',
        a: 'In a URL path, always %20. In a query string sent by an HTML form (application/x-www-form-urlencoded), a space is written as +. Most servers accept %20 in a query string too.',
      },
      {
        q: 'Why is é encoded as %C3%A9?',
        a: 'Text is first turned into UTF-8 bytes, and é is two bytes in UTF-8, C3 and A9. Each byte gets its own percent escape.',
      },
      {
        q: 'What is the difference between encodeURI and encodeURIComponent?',
        a: 'encodeURI leaves characters that have a meaning in a full URL, such as / ? & and =, untouched. encodeURIComponent escapes them, which is what you want for a single query value or path segment. This page encodes like encodeURIComponent or stricter.',
      },
      LOCAL,
    ],
  },
  punycode: {
    title: 'Punycode converter for international domain names',
    about: [
      'Domain names can only use ASCII letters, digits and hyphens, so a name like münchen.de is stored as xn--mnchen-3ya.de. The xn-- prefix marks a label written in Punycode, the encoding defined in RFC 3492 that packs Unicode into those characters.',
      'Type a Unicode domain to see its ASCII form, or paste an xn-- name to read it. Untick “Whole domain name” to convert a single label without the xn-- prefix.',
    ],
    faq: [
      {
        q: 'Why does my browser show xn-- in the address bar?',
        a: 'Browsers show the Punycode form when a name mixes scripts or looks like another domain, to protect against look-alike phishing domains.',
      },
      {
        q: 'Does this normalize the name the way browsers do?',
        a: 'No. Browsers also lower-case and normalize the name (IDNA 2008 or UTS #46 processing) before encoding. This page encodes exactly the characters you type, so type the name in its usual lower-case form.',
      },
      LOCAL,
    ],
  },
  converter: {
    title: 'Base85, Z85, Base62 and Base45 converter',
    about: [
      'Different systems store binary data in different text encodings. This page converts between any two of them: text, hex, binary, octal, Base32, Base36, Base45, Base58, Base62, Base64, Base64URL, Base85 in three alphabets, Z85 and quoted-printable. Text can also be read or written as UTF-16, UTF-32, Latin-1 or ASCII, to see the bytes each character set gives.',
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
    title: 'AES-GCM, ChaCha20-Poly1305 and XChaCha20 encryption',
    about: [
      'AES-GCM and ChaCha20-Poly1305 are authenticated ciphers (AEADs): besides encrypting, they produce a 16-byte tag, and decryption fails if the ciphertext, tag or associated data were changed. They are the ciphers TLS 1.3 uses.',
      'XChaCha20-Poly1305 takes a 24-byte nonce, long enough to choose at random for every message. AES-GCM-SIV (RFC 8452) and AES-SIV (RFC 5297) survive a repeated nonce, revealing only that two messages were equal. AES-CCM (RFC 3610) is the one in Wi-Fi and Bluetooth, AES-EAX and AES-OCB (RFC 7253) are two more modes of AES, and XSalsa20-Poly1305 is NaCl’s secretbox.',
      'Encrypt text and get the ciphertext, tag and nonce in hex, and the sealed box: all three in one Base64 string, the way you would store or send them. Paste either back to decrypt.',
    ],
    faq: [
      {
        q: 'What happens if I reuse a nonce?',
        a: 'With AES-GCM and ChaCha20-Poly1305, reusing a nonce with the same key can reveal the XOR of the two plaintexts and let an attacker forge messages. Use a fresh nonce for every message, XChaCha20-Poly1305 with random nonces, or AES-GCM-SIV or AES-SIV where a repeat could happen.',
      },
      {
        q: 'Which one should I use?',
        a: 'XChaCha20-Poly1305 with a random nonce is the hardest to misuse. Use AES-GCM or ChaCha20-Poly1305 when a protocol calls for them, and the others to work with systems that use them.',
      },
      {
        q: 'What is associated data?',
        a: 'Extra data, such as a header or a record ID, that is not encrypted but is covered by the tag. Decryption fails unless the same associated data is supplied.',
      },
      LOCAL,
    ],
  },
  aes: {
    title: 'AES, Twofish and Blowfish encryption: CBC, CTR, ECB, XTS',
    about: [
      'AES is a block cipher: on its own it encrypts exactly 16 bytes. A mode of operation turns it into something that can encrypt a whole message, and the mode decides how blocks are chained, whether padding is needed and what the IV does.',
      'Pick a cipher and mode, enter a key and IV in hex, and encrypt text, hex or Base64. Paste a ciphertext to decrypt it. CBC, ECB, PCBC and IGE pad the message to whole blocks, with PKCS#7 by default; CTR, CFB and OFB need no padding, and XTS is the mode used for disk encryption.',
      'Twofish, an AES finalist, and Blowfish, its 1993 predecessor with 8-byte blocks, run in ECB, CBC and CTR for files and systems that use them.',
    ],
    faq: [
      {
        q: 'Why does my AES-CBC decryption fail or give garbage?',
        a: 'Usually the key, IV or padding differs from what was used to encrypt. Check that the key is the right length in bytes (not characters), that the IV is the one sent with the message, and that both sides use the same padding, most often PKCS#7. Also make sure the ciphertext is decoded from the right format, hex or Base64.',
      },
      {
        q: 'Which AES mode should I use?',
        a: 'For new designs, an authenticated mode: AES-GCM, GCM-SIV or CCM, on the Encrypt and decrypt tool. Use CBC, CTR and the others to work with existing systems. Avoid ECB, which leaks patterns in the data.',
      },
      {
        q: 'What is PKCS#7 padding?',
        a: 'It fills the last block with N bytes of value N, so a message that needs 3 more bytes ends in 03 03 03. A message that is already a whole number of blocks gets a full extra block of sixteen 0x10 bytes, so the padding can always be removed without ambiguity.',
      },
      LOCAL,
    ],
  },
  'ml-kem': {
    title: 'ML-KEM (Kyber) post-quantum key exchange demo',
    about: [
      'ML-KEM is the post-quantum key encapsulation mechanism standardized by NIST in FIPS 203, based on CRYSTALS-Kyber. It lets two parties agree on a shared secret in a way that is believed to resist attacks by quantum computers.',
      'Pick a parameter set and run one exchange: Alice makes a key pair from a seed, Bob encapsulates a 32-byte secret to her encapsulation key, and Alice decapsulates it. Bob then seals a message with XChaCha20-Poly1305 under the secret, and Alice opens it with hers. The page shows every seed, key and ciphertext, so you can see their sizes and check that both secrets match.',
      'Flip one bit of the ciphertext to see implicit rejection: decapsulation does not fail with an error, it returns an unrelated secret, so the message no longer opens. The other tabs run one step at a time on keys you paste, and the size of a key or ciphertext tells the page which algorithm it is. Only for FrodoKEM do you pick the set, as its AES and SHAKE sets have the same sizes.',
      'A hybrid runs ML-KEM and an elliptic curve side by side and mixes both secrets, so it holds as long as either one does. X-Wing is ML-KEM-768 with X25519, and MLKEM1024-P384 is ML-KEM-1024 with ECDH on P-384. Both are IETF drafts, so their details may still change.',
      'FrodoKEM is a more cautious post-quantum KEM. Its lattices have no extra structure that an attack could use, at the price of much larger keys and ciphertexts: 10 to 22 kilobytes each.',
    ],
    faq: [
      {
        q: 'Which parameter set should I use?',
        a: 'ML-KEM-768 is the general-purpose choice and the one most deployments use. ML-KEM-512 is smaller and faster, and ML-KEM-1024 gives the highest security margin.',
      },
      {
        q: 'Should I use ML-KEM alone or a hybrid?',
        a: 'A hybrid is the careful choice while ML-KEM is young: a flaw found in it would still leave the curve standing. TLS and SSH have moved to hybrids for this reason. ML-KEM alone is smaller to implement, and some profiles ask for it.',
      },
      {
        q: 'Does ML-KEM encrypt my data?',
        a: 'No. It only agrees on a 32-byte shared secret. That secret is then used as the key for a symmetric cipher such as XChaCha20-Poly1305 or AES-GCM, as step 4 shows.',
      },
      {
        q: 'Why store the seed instead of the decapsulation key?',
        a: 'The 64-byte seed (d and z in FIPS 203) gives the whole key pair back, while the ML-KEM decapsulation key is 1,632 to 3,168 bytes. A hybrid has only a 32-byte seed. Keep the seed as secret as the key itself.',
      },
      {
        q: 'What happens with a wrong or changed ciphertext?',
        a: 'Decapsulation still returns 32 bytes, but they are unrelated to the sender’s secret. This is implicit rejection: an attacker who sends changed ciphertexts learns nothing from error messages, and the AEAD keyed with the secret refuses the message.',
      },
      LOCAL,
    ],
  },
  uuid: {
    title: 'UUID generator (v4, v7, v1, v5, v8)',
    about: [
      'A UUID is a 128-bit identifier written as 32 hex digits in five groups. RFC 9562 defines several versions: v4 is random, v7 starts with a Unix timestamp so new IDs sort in creation order, v1 and v6 use a timestamp and node ID, v3 and v5 are derived from a namespace and a name, and v8 leaves its bits to the application.',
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
      'For tests, pick a seeded source instead: hashlib’s generators built on xxh64, Keccak or SHA-256 give the same sequence for the same seed, on every platform. Anyone with the seed can repeat them, so never use one for a secret.',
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
    title: 'TOTP and HOTP code generator for 2FA secrets',
    about: [
      'TOTP (RFC 6238) is the algorithm behind authenticator apps. The app and the server share a secret, and every 30 seconds both compute an HMAC of the current time step and turn it into a short code.',
      'Paste a Base32 secret to see the current code and a countdown to the next one. Most services use SHA-1, 6 digits and a 30-second period, and all three can be changed. HOTP (RFC 4226), the counter-based original that hardware tokens use, is here too: enter a counter to see its code and the next four.',
      'Add an account and issuer to get the otpauth:// link that authenticator apps read from a QR code.',
    ],
    faq: [
      {
        q: 'Where do I find the secret?',
        a: 'It is the Base32 text shown when you set up two-factor authentication, often as “enter this key manually”. In an otpauth:// link it is the secret parameter.',
      },
      {
        q: 'Why doesn’t my code match?',
        a: 'Check that the hash, digits and period match what the service uses. Codes depend on the time, so this page reads the current time from bitanon.dev instead of trusting your device clock, and says if your device is off. If your authenticator app’s codes are wrong, its device clock is probably off.',
      },
      LOCAL,
    ],
  },
  mac: {
    title: 'AES-CMAC, keyed BLAKE3, BLAKE2 and Poly1305 MAC generator',
    about: [
      'HMAC turns any hash into a message authentication code by hashing twice. BLAKE2 and BLAKE3 were designed with a key input of their own, so a keyed BLAKE hash is a MAC in one pass, and as strong as HMAC.',
      'AES-CMAC (RFC 4493, NIST SP 800-38B) makes a MAC from the AES cipher instead of a hash, for devices and protocols that have AES already. Its tag is 16 bytes, or fewer when a protocol cuts it short.',
      'Poly1305 is different: a very fast authenticator whose key must be used for one message only. It is the tag inside ChaCha20-Poly1305, where each message gets a fresh key from the cipher.',
    ],
    faq: [
      {
        q: 'Should I use keyed BLAKE3 or HMAC-SHA-256?',
        a: 'Both are secure. HMAC-SHA-256 is what most protocols and APIs specify; keyed BLAKE3 is faster in software and takes a 32-byte key. Use whichever the other side expects.',
      },
      {
        q: 'Can I reuse a Poly1305 key?',
        a: 'No. Two tags under the same Poly1305 key let an attacker forge others. Use it inside an AEAD such as ChaCha20-Poly1305, which derives a new key for every message.',
      },
      LOCAL,
    ],
  },
  unicode: {
    title: 'Unicode inspector: code points, UTF-8, UTF-16 and UTF-32 bytes',
    about: [
      'Text is a sequence of Unicode code points, and an encoding decides how each becomes bytes: UTF-8 uses 1 to 4 bytes, UTF-16 two or four, UTF-32 always four. An emoji outside the Basic Multilingual Plane takes a surrogate pair of two UTF-16 units.',
      'Type any text to see each code point with its bytes in all three encodings, and the length of the whole text in each. That is why a string’s length in JavaScript or Dart, which counts UTF-16 units, can differ from the number of characters you see.',
      'The page also says whether the text is in Normalization Form C (NFC), and shows that form when it is not. An é can be one code point, or an e followed by a combining accent: they look the same, but they are not equal as strings and hash differently.',
    ],
    faq: [
      {
        q: 'Why are two strings that look the same not equal?',
        a: 'They may spell a character with different code points, such as é as U+00E9 or as e and U+0301. File names from macOS and text from different keyboards can differ this way. Normalize both to NFC before you compare, hash or sign them.',
      },
      {
        q: 'Why does an emoji count as 2 in String.length?',
        a: 'Dart and JavaScript strings are UTF-16. Code points above U+FFFF, which include most emoji, are stored as a surrogate pair of two units. Skin tones and flags combine several code points into one symbol, so they count even more.',
      },
      LOCAL,
    ],
  },
  bech32: {
    title: 'Bech32 decoder and encoder (Nostr npub, nsec)',
    about: [
      'Bech32 writes bytes as a human-readable prefix, the separator 1, and data in a 32-character alphabet that avoids look-alikes, ending in a 6-character checksum that catches typos. Bitcoin addresses, Lightning invoices and Nostr keys (npub, nsec, note) use it.',
      'Paste a Bech32 or Bech32m string to see its prefix and bytes, or encode hex, text or Base64 under a prefix of your choice.',
    ],
    faq: [
      {
        q: 'What is the difference between Bech32 and Bech32m?',
        a: 'Only the checksum constant. BIP 350 introduced Bech32m because the original checksum misses some insertions before a final p. SegWit version 0 addresses use Bech32; Taproot and later use Bech32m. Nostr uses Bech32.',
      },
      {
        q: 'Is it safe to paste an nsec here?',
        a: 'It never leaves your browser, but an nsec is a private key: treat any place you paste it with care.',
      },
      LOCAL,
    ],
  },
  'bitcoin-address': {
    title: 'Bitcoin bc1 address decoder (SegWit, Taproot)',
    about: [
      'A native SegWit address is Bech32 with a network prefix (bc for mainnet, tb for testnet), a witness version, and a witness program: a 20-byte key hash (P2WPKH), a 32-byte script hash (P2WSH), or a 32-byte Taproot key (P2TR).',
      'Paste an address to see its network, version, program and type, with the checksum checked; or make an address from a program in hex.',
    ],
    faq: [
      {
        q: 'Why do bc1q and bc1p addresses differ?',
        a: 'The character after bc1 is the witness version: q is 0 (SegWit, Bech32 checksum) and p is 1 (Taproot, Bech32m checksum).',
      },
      LOCAL,
    ],
  },
  multibase: {
    title: 'Multibase encoder and decoder',
    about: [
      'Multibase makes an encoded string say which encoding it is: the first character is a prefix, such as z for Base58 (Bitcoin), f for hex or m for Base64. IPFS content IDs and decentralized identifiers (DIDs) use it.',
      'Encode bytes in every multibase base at once, or paste a multibase string to decode it by its prefix.',
    ],
    faq: [
      {
        q: 'Why do CIDs start with b or Qm?',
        a: 'Version 1 CIDs are usually written in Base32 with the multibase prefix b. Version 0 CIDs predate multibase and are plain Base58, which happens to start with Qm.',
      },
      LOCAL,
    ],
  },
  bigint: {
    title: 'Convert bytes to a big integer and back',
    about: [
      'Keys, hashes and signatures are often numbers written as bytes. Big-endian puts the most significant byte first, as network protocols and most cryptography do; little-endian puts it last, as x86 memory and many file formats do.',
      'Paste bytes in hex to read them as a number of any size, in decimal and hex, or enter a number to see its bytes in either order.',
    ],
    faq: [
      {
        q: 'Why is my number different from another tool’s?',
        a: 'Most likely the byte order. 03 f1 is 1009 big-endian but 61,699 little-endian. Switch the byte order and compare again.',
      },
      LOCAL,
    ],
  },
  'hash-parser': {
    title: 'Password hash inspector: Argon2, bcrypt, scrypt',
    about: [
      'A stored password hash is a string that carries everything needed to check a password later: the algorithm, its version and cost parameters, the salt and the hash, separated by $ signs. The PHC string format standardizes this for Argon2, scrypt and PBKDF2.',
      'Paste a hash to see its parts, with the salt and hash decoded to hex. bcrypt is older than the PHC format and is read its own way: the cost, then 22 characters of salt and 31 of hash.',
    ],
    faq: [
      {
        q: 'What do m, t and p mean in an Argon2 hash?',
        a: 'm is the memory in KiB, t the number of passes over it, and p the parallelism. $argon2id$v=19$m=19456,t=2,p=1 is OWASP’s minimum: 19 MiB, two passes, one lane.',
      },
      {
        q: 'Does this reveal the password?',
        a: 'No. The string holds only the salt and the hash; finding the password still takes guessing it and hashing each guess at the stored cost.',
      },
      LOCAL,
    ],
  },
  'stream-cipher': {
    title: 'ChaCha20, XChaCha20 and Salsa20 encryption',
    about: [
      'A stream cipher turns a key and a nonce into a keystream and XORs it with the data, so the output is exactly as long as the input and needs no padding. ChaCha20 (RFC 8439) and its predecessor Salsa20 are the stream ciphers of modern protocols; the X variants take a 24-byte nonce.',
      'Encrypt and decrypt with your own key, nonce and starting counter, for example to check a test vector. The raw ciphers have no tag: anyone can flip bits of the ciphertext unnoticed. For real data, use an AEAD on the Encrypt and decrypt tool.',
    ],
    faq: [
      {
        q: 'Why are encryption and decryption the same?',
        a: 'Both XOR the data with the same keystream, and XOR undoes itself. It also means a reused key and nonce leak the XOR of two plaintexts.',
      },
      {
        q: 'What is the counter for?',
        a: 'The keystream comes in 64-byte blocks, numbered by the counter. RFC 8439 starts encryption at block 1 because ChaCha20-Poly1305 uses block 0 for the Poly1305 key.',
      },
      LOCAL,
    ],
  },
  hkdf: {
    title: 'HKDF key derivation (RFC 5869)',
    about: [
      'HKDF turns a shared secret, such as the output of a key exchange, into keys. It extracts the secret’s entropy into a pseudorandom key with HMAC and a salt, then expands that into as many bytes as you ask for, bound to a context string, the info.',
      'Different info gives independent keys from one secret: one for encryption, one for authentication, one per direction. HKDF is for secrets that are already random; for passwords use Argon2, scrypt or PBKDF2.',
    ],
    faq: [
      {
        q: 'Do I need a salt?',
        a: 'It is optional. A random or protocol-specific salt makes the extract step stronger when the secret is not uniformly random; without one, HKDF uses a string of zero bytes.',
      },
      LOCAL,
    ],
  },
  signature: {
    title: 'Ed25519, ECDSA, ML-DSA and SLH-DSA signature generator and verifier',
    about: [
      'A digital signature shows that a message comes from the holder of a private key and has not changed since. Anyone with the public key can check it, but only the private key can make it. Software updates, certificates, passkeys and signed tokens all rest on this.',
      'Ed25519 (RFC 8032) has 32-byte keys and 64-byte signatures. ECDSA (FIPS 186-5) is what most certificates and the ES256, ES384 and ES512 tokens use, on P-256, P-384 and P-521. It is here on secp256k1 and the Brainpool curves too, with the signature as r then s or in DER. Schnorr (BIP 340) is the newer signature of Bitcoin.',
      'Two families are post-quantum. ML-DSA (FIPS 204), once called Dilithium, is the general choice: its signatures take 2.4 to 4.6 kilobytes. SLH-DSA (FIPS 205), once called SPHINCS+, rests on a hash function alone, which makes it the more cautious one. Its keys are tiny, but its signatures take 8 to 50 kilobytes, and signing can take half a minute in a browser.',
      'Make a key pair, sign a message, then verify it, and change a letter to see it fail. To check a signature from elsewhere, paste the public key and the signature under Verify.',
    ],
    faq: [
      {
        q: 'What is the difference between a signature and an HMAC?',
        a: 'With an HMAC, both sides hold the same secret, so whoever can check a tag can also make one. A signature is made with a private key and checked with a public one, so it proves to anyone who made it.',
      },
      {
        q: 'Which algorithm should I use?',
        a: 'Ed25519 is the simplest to use well. Use ECDSA where a protocol or a certificate asks for it, on the curve it names, and Schnorr for Bitcoin. Consider ML-DSA for signatures that must still hold in many years, since a large quantum computer could forge the others, and SLH-DSA where they must hold even if the mathematics behind ML-DSA is broken.',
      },
      {
        q: 'What is a context?',
        a: 'A short label that says what the signature is for, such as payments-v1. A signature made with one context does not verify with another, so it cannot be moved from one use to another. ECDSA and Schnorr have no context.',
      },
      {
        q: 'Can I use a key from OpenSSL?',
        a: 'Yes, as raw bytes. The key file converter reads a PEM file and gives the raw key in hex, for Ed25519 and every ECDSA curve here. RSA has a page of its own, which takes PEM files as they are.',
      },
      LOCAL,
    ],
  },
  'key-exchange': {
    title: 'X25519, ECDH and Diffie-Hellman key exchange calculator',
    about: [
      'In a Diffie-Hellman key exchange, two people each make a key pair and send each other the public key. Each combines their own private key with the other public key, and both get the same secret. Someone who saw both public keys cannot compute it. TLS, SSH, Signal and WireGuard begin this way.',
      'X25519 (RFC 7748) is the usual choice, with 32-byte keys. ECDH on P-256, P-384, P-521, secp256k1 or a Brainpool curve is for protocols that ask for one of those. The older kind works with numbers modulo a large prime, in the ffdhe groups of TLS (RFC 7919) or the modp groups of IPsec and SSH (RFC 3526): its public keys are 256 to 1,024 bytes.',
      'Run a whole exchange to see every value, or use your own private key and someone’s public key under Shared secret.',
      'The secret is not used as a key as it is. The page derives one with HKDF-SHA-256 over both public keys, then seals a message with it, which the other side opens.',
    ],
    faq: [
      {
        q: 'Does a key exchange tell me who the other side is?',
        a: 'No. Someone in the middle could run one exchange with each side. The public keys must be known in advance or signed, as TLS does with certificates.',
      },
      {
        q: 'Which algorithm should I use?',
        a: 'X25519, unless a protocol names another. Use P-256 or P-384 where a NIST curve is required. The ffdhe and modp groups are slower with much larger keys, so they are for older systems; take one of 3072 bits or more.',
      },
      {
        q: 'Is X25519 safe against quantum computers?',
        a: 'No, and neither is any other choice here. A large quantum computer could compute the secret from the public keys, and traffic recorded today could be read then. For secrets that must last, use ML-KEM or a hybrid such as X-Wing, on the ML-KEM page.',
      },
      {
        q: 'Why derive a key with HKDF?',
        a: 'The shared secret is a coordinate of a point on a curve, or a number modulo a prime, not evenly random bits. A key derivation function turns it into a proper key and binds it to the public keys and to its use.',
      },
      LOCAL,
    ],
  },
  'key-wrap': {
    title: 'AES key wrap and unwrap (AES-KW, AES-KWP)',
    about: [
      'Key wrapping encrypts one key under another. A master key, also called a key-encryption key, protects many data keys, and each is stored wrapped, next to the data it opens. Key management services, hardware modules and JSON Web Encryption (A256KW) use it.',
      'AES-KW (RFC 3394) takes keys of 16 bytes or more in steps of 8. AES-KWP (RFC 5649) pads, so it takes any length. The wrapped key is 8 bytes longer, or up to 15 with padding, and unwrapping refuses it if a byte changed or the master key is another.',
    ],
    faq: [
      {
        q: 'Why is there no nonce?',
        a: 'The same key wraps to the same bytes each time. That is safe for keys, because they are random and never repeat, and it leaves nothing extra to store. For messages, use an AEAD such as XChaCha20-Poly1305.',
      },
      {
        q: 'How do I change the master key?',
        a: 'Unwrap each data key with the old master key and wrap it with the new one. The data itself stays as it is, which is the point of wrapping.',
      },
      LOCAL,
    ],
  },
  'format-preserving': {
    title: 'Format-preserving encryption (AES-FF1) online',
    about: [
      'Format-preserving encryption turns a value into another of the same shape: 16 digits become 16 other digits. The result still fits a database column or a form that expects a card or account number.',
      'This page runs AES-FF1 from NIST SP 800-38G over the alphabet you pick. The tweak is public data that goes with the value, such as a customer number: the same value under another tweak encrypts differently.',
    ],
    faq: [
      {
        q: 'When should I not use it?',
        a: 'Whenever the format does not matter. FF1 has no tag, so a change goes unnoticed, and equal values under one key and tweak look equal. An AEAD such as AES-GCM avoids both.',
      },
      {
        q: 'Why must the text have at least 6 digits?',
        a: 'With fewer, there are under a million possible values, and someone who can encrypt guesses could try them all. NIST’s 2025 draft revision of SP 800-38G does not allow a smaller set.',
      },
      {
        q: 'What about FF3?',
        a: 'Attacks were found on FF3, and NIST’s 2025 draft revision of SP 800-38G drops it and its fix, FF3-1. That leaves FF1.',
      },
      LOCAL,
    ],
  },
  rsa: {
    title: 'RSA key generator, sign, verify, encrypt and decrypt',
    about: [
      'RSA (RFC 8017) is the oldest public-key system still in wide use: in certificates, JSON Web Tokens, SSH and email. Its strength rests on how hard it is to factor a large number, so its keys are long. 3072 bits match the strength of AES-128.',
      'For signatures, PSS is the newer scheme with a security proof, and PKCS#1 v1.5 the one that older systems expect. For encryption this page has OAEP alone, because the older v1.5 padding has led to one attack after another.',
      'Make a key pair and it goes into the other steps. Sign, then verify; encrypt, then decrypt. Keys are PEM, as OpenSSL writes them, so a key file works as it is.',
    ],
    faq: [
      {
        q: 'Which key size should I use?',
        a: 'At least 2048 bits. NIST advises 3072 or more for keys used after 2030. If nothing asks for RSA, Ed25519 for signatures and X25519 for encryption are smaller and faster.',
      },
      {
        q: 'Why can I encrypt only a short message?',
        a: 'RSA encrypts one number smaller than the key, and OAEP takes part of that: 190 bytes are left with a 2048-bit key and SHA-256. Longer data is encrypted with a random AES or ChaCha20 key, and RSA encrypts that key. HPKE does both steps for you.',
      },
      {
        q: 'How do I verify an RS256 or PS256 token?',
        a: 'Pick PKCS1-v1_5 for RS256 or PSS for PS256, with SHA-256. The message is the token up to its second dot, and the signature is the part after that, turned from Base64URL to hex with the encoding converter.',
      },
      {
        q: 'Is RSA safe against quantum computers?',
        a: 'No. A large quantum computer would break it at any practical size, and elliptic curves too. ML-DSA and SLH-DSA replace its signatures, and ML-KEM its encryption.',
      },
      LOCAL,
    ],
  },
  hpke: {
    title: 'HPKE: encrypt a message to a public key (RFC 9180)',
    about: [
      'HPKE, hybrid public key encryption (RFC 9180), encrypts a message of any length to a public key, so that only the holder of the private key can open it. TLS Encrypted Client Hello and Messaging Layer Security (MLS) are built on it.',
      'For each message the sender makes a new key pair, agrees on a secret with the receiver’s public key, derives a key with HKDF and seals the message with an AEAD. It sends the ciphertext and its own public key, which is called the encapsulated key.',
      'Run the whole exchange, then open the message yourself, and change the info or a digit of the ciphertext to see it refused. The two sides must use the same curve, hash, cipher, info and associated data.',
    ],
    faq: [
      {
        q: 'Does the receiver know who sent the message?',
        a: 'No. Anyone with the public key can seal a message to it. A pre-shared key shows that the sender holds it too; otherwise sign the message as well.',
      },
      {
        q: 'What is the info for?',
        a: 'It ties a message to its use, such as the name and version of an app. A message sealed with one info does not open with another, so it cannot be moved from one use to another. It is not sent, so both sides must know it.',
      },
      {
        q: 'How is it different from ECIES or a sealed box?',
        a: 'The idea is the same. ECIES has many versions that do not work together, and the sealed box of libsodium has one fixed choice of algorithms. HPKE is one standard with named choices and test vectors.',
      },
      {
        q: 'Is it post-quantum?',
        a: 'Not with the curves here. Someone could store a message now and open it once a large quantum computer exists. For secrets that must last, see ML-KEM and its hybrids.',
      },
      LOCAL,
    ],
  },
  vrf: {
    title: 'Verifiable random function (ECVRF): prove and verify',
    about: [
      'A verifiable random function is like a hash that only the holder of a private key can compute, but that anyone can check. The output looks random, there is one output for each input, and the proof shows that it is the right one.',
      'That makes it fit for draws where nobody should be able to cheat: the holder of the key cannot pick another result, and nobody else can know it before. Blockchains choose their next block producer this way, and key transparency logs hide the names in them with one.',
      'Type an input to see its output and proof, then check them under Verify a proof. The page runs ECVRF, the elliptic-curve one of RFC 9381.',
    ],
    faq: [
      {
        q: 'How is it different from a signature?',
        a: 'A signature proves who made it, but many schemes have more than one valid signature of a message, so a hash of it is not a fair draw. A VRF has one output per key and input.',
      },
      {
        q: 'How is it different from an HMAC?',
        a: 'An HMAC is as unpredictable, but only someone with the secret key can check it. A VRF output is checked with the public key.',
      },
      {
        q: 'Which suite should I use?',
        a: 'Edwards25519 with ELL2 unless a protocol asks for another. The TAI suites are simpler, but how long they take depends on the input, so they are for inputs that are public.',
      },
      {
        q: 'What are the output and the proof?',
        a: 'The output is the random value, 64 bytes on Edwards25519 and 32 on P-256. The proof is what you send: verifying it gives the output, so there is no need to send both.',
      },
      LOCAL,
    ],
  },
  'key-file': {
    title: 'PEM to hex key converter: Ed25519, X25519, ECDSA',
    about: [
      'A key file from OpenSSL holds more than the key: it names the algorithm and the curve, in a binary format, written in Base64 between a BEGIN and an END line. Many libraries want only the raw key, 32 bytes for Ed25519. This page goes from one to the other.',
      'Paste a PEM file to see its algorithm, whether it is a private or a public key, and the key in hex. For a private key you get the public one too. Each key is checked as it is read, so a damaged one is refused.',
      'The other way, pick the algorithm and which key it is, and the page writes a file that OpenSSL reads.',
    ],
    faq: [
      {
        q: 'Which files does it read?',
        a: 'Public keys (BEGIN PUBLIC KEY) and private keys (BEGIN PRIVATE KEY, or BEGIN EC PRIVATE KEY) on Ed25519, X25519, P-256, P-384, P-521, secp256k1 and the Brainpool curves. Not certificates, SSH keys or files with a password.',
      },
      {
        q: 'What is the difference between PKCS #8 and SEC 1?',
        a: 'Both hold an elliptic-curve private key. PKCS #8 starts with BEGIN PRIVATE KEY and takes any algorithm; SEC 1 starts with BEGIN EC PRIVATE KEY and is what older tools write. Use PKCS #8 unless something asks for the other.',
      },
      {
        q: 'What about RSA keys?',
        a: 'An RSA key is several numbers, not one string of bytes, so it has no raw form. The RSA page takes the PEM file as it is.',
      },
      {
        q: 'Is it safe to paste a private key here?',
        a: 'The page works in your browser and sends nothing. Still, a private key is best kept out of any web page or clipboard: the bitanon command does the same in a terminal, with bitanon key-pem --file key.pem.',
      },
      LOCAL,
    ],
  },
  pem: {
    title: 'PEM decoder: PEM to hex, DER to PEM',
    about: [
      'PEM (RFC 7468) is the text form of keys and certificates: bytes in Base64, between a BEGIN and an END line that say what they are. The bytes are usually DER, a binary format with the fields inside.',
      'Paste a file to see each block with its label and bytes in hex or Base64, or write bytes as a block. A certificate chain has one block per certificate. This page does not read the fields of a certificate, such as its names and dates.',
    ],
    faq: [
      {
        q: 'What is the difference between PEM and DER?',
        a: 'DER is the bytes, PEM the same bytes as text. Decoding a PEM block gives DER, and encoding DER with the right label gives PEM.',
      },
      {
        q: 'Is it safe to paste a private key here?',
        a: 'The page works in your browser and sends nothing. Still, a private key is best kept out of any web page or clipboard: the bitanon command does the same in a terminal, with bitanon pem --file key.pem.',
      },
      {
        q: 'Where is the raw key in the bytes?',
        a: 'At the end, for the short ones: the last 32 bytes of an Ed25519 or X25519 file are the key itself. RSA keys have several numbers inside, which take a DER reader.',
      },
      LOCAL,
    ],
  },
};
