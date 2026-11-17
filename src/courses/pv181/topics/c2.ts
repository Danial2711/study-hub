import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const c2: Topic = {
  id: 'c2',
  lecture: 2,
  tag: 'S10a',
  examGroup: 'ENC',
  title: 'Symmetric encryption with EVP and how modes fail',
  summary: md`The OpenSSL EVP cipher API (init → update → final), exact output-length accounting, PKCS#7 padding, key and IV sizes per mode, and the classic misuse demonstrations: ECB patterns, CBC bit flipping through the IV and the previous block, XTS with a constant tweak, and CTR keystream reuse. cf. Seminar 10, examples 4 and 6.`,
  sections: [
    {
      id: 'evp-cipher',
      title: 'The EVP cipher call sequence',
      kind: 'concept',
      importance: 'must',
      body: md`\`\`\`c
EVP_CIPHER *c = EVP_CIPHER_fetch(NULL, "AES-256-CBC", NULL);   /* or EVP_aes_256_cbc() */
EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();
int len, ct_len;

if (!c || !ctx) goto err;
if (EVP_EncryptInit_ex2(ctx, c, key, iv, NULL) != 1) goto err;     /* NULL = no params */
if (EVP_EncryptUpdate(ctx, ct, &len, pt, pt_len) != 1) goto err;   /* may be called repeatedly */
ct_len = len;
if (EVP_EncryptFinal_ex(ctx, ct + ct_len, &len) != 1) goto err;   /* writes the padded last block */
ct_len += len;
/* cleanup: EVP_CIPHER_CTX_free(ctx); EVP_CIPHER_free(c); */
\`\`\`
- Decryption is the same with \`EVP_DecryptInit_ex2/Update/Final_ex\`; \`EVP_CipherInit_ex2(ctx, c, key, iv, enc, params)\` with \`enc = 1/0\` lets one function do both (then \`EVP_CipherUpdate/Final_ex\`).
- Cipher names: \`"AES-128-ECB"\`, \`"AES-256-CBC"\`, \`"AES-256-CTR"\`, \`"AES-128-XTS"\`, \`"AES-256-GCM"\`, \`"ChaCha20-Poly1305"\` (\`openssl list -cipher-algorithms\`).
- Older code uses \`EVP_EncryptInit_ex(ctx, EVP_aes_256_cbc(), NULL, key, iv)\` (the third argument is an ENGINE). Both work in OpenSSL 3.
- **Key and IV are raw bytes of a fixed length** given by the cipher, *not* C strings: \`EVP_CIPHER_get_key_length(c)\`, \`EVP_CIPHER_get_iv_length(c)\`, \`EVP_CIPHER_get_block_size(c)\`. Passing a 5-character password as a "key" makes OpenSSL read 32 bytes past it.
- Lengths are \`int\` in the classic API: check for overflow if the input can exceed \`INT_MAX\`; stream large data through Update in chunks.`,
    },
    {
      id: 'lengths',
      title: 'Output length accounting and padding',
      kind: 'concept',
      importance: 'must',
      body: md`Update does **not** necessarily output as many bytes as it gets: a block-mode context buffers an incomplete block until more data or Final arrives.

- \`EVP_EncryptUpdate\` can write up to \`inl + block_size − 1\` bytes; \`EVP_EncryptFinal_ex\` at most one block. So size the ciphertext buffer as **plaintext length + block size**.
- Always advance the output pointer: \`Final(ctx, ct + ct_len, &len)\`, then \`ct_len += len\`. Writing Final to \`ct\` overwrites the beginning.
- \`EVP_DecryptUpdate\` may also hold back the **last full block** (it must check its padding in Final) — size the plaintext buffer as ciphertext length + block size too.

**PKCS#7 padding** (default for ECB/CBC): append \`n\` bytes of value \`n\`, with \`1 ≤ n ≤ 16\`. A message whose length is already a multiple of 16 gets a **whole extra block** of \`0x10\`s. Hence the ciphertext length for a plaintext of \`L\` bytes is \`16·(⌊L/16⌋ + 1)\`:

| plaintext | Update outputs | Final outputs | total |
|---|---|---|---|
| 0 B | 0 | 16 | 16 |
| 20 B | 16 | 16 | 32 |
| 59 B | 48 | 16 | 64 |
| 64 B | 64 | 16 | 80 |

- \`EVP_CIPHER_CTX_set_padding(ctx, 0)\` (after init) disables padding: then the total input **must** be a multiple of the block size or Final fails.
- **Stream-like modes** (CTR, GCM, ChaCha20) have block size 1 in EVP: no padding, ciphertext length = plaintext length, Final outputs 0 bytes.
- **Decrypt Final fails** when the padding is invalid — the typical symptom of a wrong key, wrong IV in the last block, or corrupted/truncated ciphertext. It is *not* an integrity check: with a wrong key there is still roughly a 1/256 chance that the garbage ends in a valid \`0x01\`. Distinguishable padding errors are also exactly what a **padding-oracle attack** needs, so never report "bad padding" differently from other failures to a remote party — use an AEAD instead.`,
      examples: [
        {
          title: 'Buffer sizes',
          problem: md`You encrypt a 1000-byte buffer with AES-256-CBC. How big must the output buffer be, and how long will the ciphertext be?`,
          solution: md`Buffer ≥ 1000 + 16 = 1016 bytes. Ciphertext: 1000 = 62·16 + 8, so padding adds 8 bytes → 1008 bytes (Update writes 992, Final writes 16).`,
        },
      ],
    },
    {
      id: 'iv',
      title: 'IV / nonce rules per mode',
      kind: 'concept',
      importance: 'must',
      body: md`| mode | IV length | requirement | what goes wrong otherwise |
|---|---|---|---|
| ECB | none | — | identical blocks visible; never use for data |
| CBC | 16 B | **unpredictable** (random) for every message | fixed/predictable IV → equal message prefixes give equal ciphertext prefixes; chosen-plaintext attacks (BEAST) |
| CTR | 16 B (nonce‖counter) | **unique** per key; counter blocks must never overlap | reuse → same keystream → \`c₁ ⊕ c₂ = p₁ ⊕ p₂\` |
| GCM | 12 B recommended | **unique** per key | reuse → plaintext XOR leaks *and* the authentication key can be recovered → forgeries |
| XTS | 16 B tweak | sector number — deterministic by design | equal data in the same sector → equal ciphertext |

The IV is not secret: generate it with \`RAND_bytes\` and store/send it **in front of the ciphertext**. The key must never be hard-coded in the source (the seminar examples do it only for demonstration).`,
    },
    {
      id: 'ecb',
      title: 'Failure 1: ECB patterns',
      kind: 'example',
      importance: 'must',
      body: md`ECB encrypts every 16-byte block independently with the same key: equal plaintext blocks ⇒ equal ciphertext blocks, at any position. Encrypting a zero buffer gives the same ciphertext block repeated; an image keeps its outline ("ECB penguin"); blocks can be cut, reordered or replayed and still decrypt.

Detecting ECB is easy: look for two identical aligned 16-byte blocks in a ciphertext. (Even the seminar example's plaintext \`"The quick brown The quick brown …"\` repeats its first 16 bytes on purpose.)`,
      viz: [{ id: 'blockModes', props: { mode: 'ECB' }, caption: 'Repeated plaintext blocks stay repeated in ECB; switch to CBC/CTR to see them disappear.' }],
    },
    {
      id: 'cbc-flip',
      title: 'Failure 2 and 3: CBC bit flipping',
      kind: 'example',
      importance: 'must',
      body: md`CBC decryption: \`P₁ = D(C₁) ⊕ IV\`, \`Pᵢ = D(Cᵢ) ⊕ Cᵢ₋₁\`.

- **Flipping a bit of the IV flips the same bit of P₁** — and nothing else. An attacker who knows (or guesses) P₁ can turn it into any chosen block: \`IV' = IV ⊕ P₁ ⊕ P₁'\`. Example: the plaintext \`"Budget: 1000 EUR"\` becomes \`"Budget: 8000 EUR"\` with \`IV[8] ^= '1' ^ '8'\`.
- **Flipping a bit of Cᵢ₋₁** flips the same bit of Pᵢ (targeted change in the next block) but turns Pᵢ₋₁ into 16 bytes of garbage. The attacker controls one block at the price of destroying the previous one — often invisible if that block is ignored.
- Decryption still "succeeds" as long as the last block's padding is valid. **CBC (like CTR and XTS) provides no integrity** — add a MAC (encrypt-then-MAC) or use an AEAD mode.`,
      viz: [{ id: 'blockModes', props: { mode: 'CBC' } }],
    },
    {
      id: 'xts',
      title: 'Failure 4: XTS with a constant tweak',
      kind: 'example',
      importance: 'understand',
      body: md`XTS is the standard mode for **disk/sector encryption**: no ciphertext expansion, no stored IV — the tweak is the sector number. It is deliberately deterministic: the same plaintext written to the same sector with the same tweak gives the same ciphertext, so an observer of the disk over time sees *which* sectors changed and when equal content returns. Within one sector, each 16-byte block gets a different tweak value, so repeated blocks inside one sector are hidden — but reuse the same tweak for different data units (e.g. a constant IV for all files) and equal units become visible again, ECB-like at the unit level.

Practical notes: XTS needs a **double-length key** (AES-128-XTS takes 32 bytes = two AES-128 keys) and OpenSSL rejects keys whose two halves are equal; data units shorter than one block are rejected; there is no integrity.`,
    },
    {
      id: 'ctr-reuse',
      title: 'Failure 5: CTR keystream reuse',
      kind: 'example',
      importance: 'must',
      body: md`CTR turns AES into a stream cipher: \`C = P ⊕ KS(key, nonce)\`. If the same key and nonce/IV are used twice:
\`\`\`
C1 ⊕ C2 = P1 ⊕ P2                 (key stream cancels)
KS      = C1 ⊕ P1                 (known plaintext reveals the key stream)
P2      = C2 ⊕ KS = C2 ⊕ C1 ⊕ P1   (decrypt a second message without the key)
\`\`\`
The attacker can also **encrypt** any message of their choice under that key/nonce (\`C' = P' ⊕ KS\`), which the seminar demo shows: a ciphertext made without the key decrypts correctly with the real key. Same lesson as the two-time pad. Bit flips in CTR ciphertext flip exactly the same plaintext bits (malleable).`,
    },
    {
      id: 'checklist',
      title: 'Checklist for any encrypt/decrypt function',
      kind: 'summary',
      importance: 'must',
      body: md`1. Fetch/choose cipher; check key and IV lengths match the cipher.
2. Random IV/nonce from \`RAND_bytes\` (checked), stored with the ciphertext.
3. Every EVP call checked with \`!= 1\`; errors printed with \`ERR_print_errors_fp\`.
4. Output buffer ≥ input + block size; output pointer advanced before Final; lengths summed.
5. Decrypt: handle Final failure (wrong key/corruption); do not use the partial plaintext.
6. Free context + fetched cipher on every path (single cleanup label).
7. Wipe keys with \`OPENSSL_cleanse\`.
8. Need integrity? → AEAD (next lesson), never plain CBC/CTR.`,
    },
  ],
  flashcards: [
    { id: 'c2-f1', front: md`EVP encryption call sequence (OpenSSL 3)?`, back: md`\`EVP_CIPHER_fetch\` → \`EVP_CIPHER_CTX_new\` → \`EVP_EncryptInit_ex2(ctx,c,key,iv,NULL)\` → \`EVP_EncryptUpdate\`… → \`EVP_EncryptFinal_ex(ctx, out+len, &len2)\` → \`EVP_CIPHER_CTX_free\` + \`EVP_CIPHER_free\`.` },
    { id: 'c2-f2', front: md`How big must the output buffer for \`EVP_EncryptUpdate\` + Final be?`, back: md`Input length + block size (16 for AES). Update can write up to \`inl + bs − 1\`.` },
    { id: 'c2-f3', front: md`CBC ciphertext length for an L-byte plaintext with PKCS#7?`, back: md`\`16·(⌊L/16⌋+1)\`: always 1–16 bytes of padding; a full extra block when L is a multiple of 16.` },
    { id: 'c2-f4', front: md`What does it mean when \`EVP_DecryptFinal_ex\` fails in CBC?`, back: md`Invalid padding: wrong key/IV, corrupted or truncated ciphertext. Not a real integrity check (wrong key passes ~1/256 of the time).` },
    { id: 'c2-f5', front: md`How do you disable padding and what is then required?`, back: md`\`EVP_CIPHER_CTX_set_padding(ctx, 0)\` after init; total input must be a multiple of the block size or Final fails.` },
    { id: 'c2-f6', front: md`Get key / IV / block length of a cipher?`, back: md`\`EVP_CIPHER_get_key_length\`, \`EVP_CIPHER_get_iv_length\`, \`EVP_CIPHER_get_block_size\` (also \`EVP_CIPHER_CTX_get_*\`).` },
    { id: 'c2-f7', front: md`CBC: effect of flipping bit j of the IV?`, back: md`Flips bit j of the first plaintext block only. \`IV' = IV ⊕ P₁ ⊕ P₁'\` sets P₁ to any value.` },
    { id: 'c2-f8', front: md`CBC: effect of flipping bit j of ciphertext block Cᵢ₋₁?`, back: md`Flips bit j of Pᵢ; Pᵢ₋₁ decrypts to garbage.` },
    { id: 'c2-f9', front: md`CTR: nonce reused with plaintext P1 known — recover P2?`, back: md`\`P2 = C2 ⊕ C1 ⊕ P1\`; the key stream \`C1 ⊕ P1\` can also encrypt arbitrary messages.` },
    { id: 'c2-f10', front: md`Why is XTS used for disks and what is its weakness?`, back: md`Length-preserving, tweak = sector number, no stored IV. Deterministic per sector (equal data → equal ciphertext, change tracking), no integrity.` },
    { id: 'c2-f11', front: md`IV requirement for CBC vs CTR/GCM?`, back: md`CBC: unpredictable (random). CTR/GCM: unique per key (never repeated); random 96-bit for GCM is fine for a moderate number of messages.` },
    { id: 'c2-f12', front: md`Block size reported by EVP for AES-CTR / AES-GCM?`, back: md`1 — they act as stream ciphers: no padding, ciphertext length = plaintext length.` },
  ],
  quiz: [
    {
      id: 'c2-q1',
      type: 'numeric',
      difficulty: 1,
      prompt: md`AES-256-CBC with default padding encrypts a **59-byte** plaintext. How many bytes of ciphertext are produced in total?`,
      answer: 64,
      tolerance: 0,
      explanation: md`59 = 3·16 + 11 → 5 padding bytes → 64. (Update writes 48, Final 16.)`,
    },
    {
      id: 'c2-q2',
      type: 'numeric',
      difficulty: 2,
      prompt: md`AES-128-CBC with default padding encrypts a **64-byte** plaintext. Total ciphertext length?`,
      answer: 80,
      tolerance: 0,
      explanation: md`A multiple of the block size still gets a full padding block of sixteen 0x10 bytes: 64 + 16 = 80.`,
    },
    {
      id: 'c2-q3',
      type: 'numeric',
      difficulty: 2,
      prompt: md`For the 59-byte plaintext of the first question, how many bytes does the single \`EVP_EncryptUpdate\` call output (before Final)?`,
      answer: 48,
      tolerance: 0,
      explanation: md`Only complete blocks are output; the last 11 bytes stay buffered until Final pads and encrypts them.`,
    },
    {
      id: 'c2-q4',
      type: 'numeric',
      difficulty: 1,
      prompt: md`AES-256-CTR encrypts 59 bytes. Ciphertext length?`,
      answer: 59,
      tolerance: 0,
      explanation: md`CTR is a stream mode (EVP block size 1): no padding.`,
    },
    {
      id: 'c2-q5',
      type: 'mcq',
      difficulty: 2,
      prompt: md`What is wrong here?
\`\`\`c
EVP_EncryptUpdate(ctx, out, &len, in, in_len);
EVP_EncryptFinal_ex(ctx, out, &len);
total = len;
\`\`\``,
      options: [md`Final overwrites the start of \`out\` and the total ignores the Update output (and no return values are checked)`, md`Final must be called before Update`, md`\`len\` must be a \`size_t\``, 'Nothing — Final only flushes internal state'],
      answer: 0,
      explanation: md`Correct: \`Update(ctx,out,&len,…); total=len; Final(ctx,out+total,&len); total+=len;\` with both checked \`!= 1\`.`,
    },
    {
      id: 'c2-q6',
      type: 'mcq',
      difficulty: 1,
      prompt: md`\`EVP_DecryptFinal_ex\` returns 0 for AES-CBC. The most likely cause is…`,
      options: ['wrong key (or IV/ciphertext corruption) so the padding is invalid', 'the plaintext is longer than 16 bytes', 'the ciphertext is too short to need padding', 'OpenSSL was not initialised'],
      answer: 0,
      explanation: md`Final checks and strips PKCS#7 padding; garbage from a wrong key almost never has valid padding.`,
    },
    {
      id: 'c2-q7',
      type: 'truefalse',
      difficulty: 2,
      prompt: md`If \`EVP_DecryptFinal_ex\` succeeds, the ciphertext was not modified.`,
      answer: false,
      explanation: md`Only the padding of the last block is checked. CBC bit-flips in earlier blocks decrypt "successfully". Use an AEAD or a MAC for integrity.`,
    },
    {
      id: 'c2-q8',
      type: 'mcq',
      difficulty: 2,
      prompt: md`A CBC message's first plaintext block is \`"Budget: 1000 EUR"\`. To make it decrypt to \`"Budget: 9000 EUR"\` without the key, the attacker…`,
      options: [md`XORs IV byte 8 with \`'1' ^ '9'\``, md`XORs ciphertext byte 8 of block 1 with \`'1' ^ '9'\``, 'replaces the IV with zeros', 'cannot do it without the key'],
      answer: 0,
      explanation: md`\`P₁ = D(C₁) ⊕ IV\`, so IV changes map 1:1 onto P₁. Changing C₁ would garble P₁ and flip bits in P₂.`,
    },
    {
      id: 'c2-q9',
      type: 'mcq',
      difficulty: 2,
      prompt: md`Two messages were encrypted with AES-CTR under the same key **and the same IV**. You know message 1. What can you do?`,
      options: ['Recover message 2 (as far as message 1 is long) and encrypt new messages under that key/IV', 'Recover the AES key', 'Nothing: AES is secure', 'Only learn the length of message 2'],
      answer: 0,
      explanation: md`\`KS = C1 ⊕ P1\`, \`P2 = C2 ⊕ KS\`. The AES key itself stays safe.`,
    },
    {
      id: 'c2-q10',
      type: 'mcq',
      difficulty: 1,
      prompt: md`Which mode leaks equal plaintext blocks as equal ciphertext blocks within one message?`,
      options: ['ECB', 'CBC with random IV', 'CTR with unique nonce', 'GCM'],
      answer: 0,
      explanation: md`ECB encrypts each block independently with the same key.`,
    },
    {
      id: 'c2-q11',
      type: 'multi',
      difficulty: 2,
      prompt: md`Which of these modes provide **no integrity** at all? (select all)`,
      options: ['ECB', 'CBC', 'CTR', 'XTS', 'GCM'],
      answer: [0, 1, 2, 3],
      explanation: md`Only GCM (an AEAD) authenticates. The others are malleable; CBC padding checks are not integrity.`,
    },
    {
      id: 'c2-q12',
      type: 'numeric',
      difficulty: 2,
      prompt: md`How many key bytes does OpenSSL's \`AES-128-XTS\` expect?`,
      answer: 32,
      tolerance: 0,
      explanation: md`XTS uses two AES keys (data key + tweak key): 2 × 16 = 32 bytes (and the halves must differ).`,
    },
    {
      id: 'c2-q13',
      type: 'mcq',
      difficulty: 2,
      prompt: md`\`EVP_EncryptInit_ex2(ctx, cipher, (unsigned char *)"secret", iv, NULL)\` with AES-256-CBC. What happens?`,
      options: ['OpenSSL reads 32 bytes starting at the 7-byte string literal — out-of-bounds read, unpredictable key', 'OpenSSL pads the password to 32 bytes with zeros', 'OpenSSL derives a key from the password with PBKDF2', 'Init fails with "key too short"'],
      answer: 0,
      explanation: md`The key argument is raw bytes of exactly the cipher's key length. Derive keys from passwords with a PBKDF.`,
    },
    {
      id: 'c2-q14',
      type: 'mcq',
      difficulty: 3,
      prompt: md`A server decrypts CBC data and replies "bad padding" vs "bad MAC/format" with different error codes. Which attack does this enable?`,
      options: ['Padding-oracle attack: decrypt any ciphertext byte by byte', 'Length-extension attack', 'Birthday attack on the IV', 'Nonce-reuse forgery'],
      answer: 0,
      explanation: md`Distinguishable padding failures act as an oracle (Vaudenay). Use AEAD, or MAC-then-check before decrypting (encrypt-then-MAC), and uniform errors.`,
    },
  ],
};
