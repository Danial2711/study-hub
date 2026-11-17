/** Short written-answer questions (the "write-up" part of a midterm submission). */
import type { Exercise } from '../../../platform/types';
import { md } from '../md';

const R_EXPLAIN = ['Correct core statement', 'Mechanism explained (why it happens)', 'Concrete consequence / example', 'Correct fix or recommendation'];

export const explain: Exercise[] = [
  {
    id: 'X1',
    title: 'Is a successful CBC decryption an integrity check?',
    examGroup: 'ENC',
    topicId: 'c2',
    category: 'explain',
    ref: 'cf. Seminar 10, example 6',
    tier: 'core',
    prompt: md`Your colleague says: "If \`EVP_DecryptFinal_ex\` succeeds, the data was encrypted with our key and nobody changed it." Explain why this is wrong and what should be used instead.`,
    solution: md`Final only checks that the **last block has valid PKCS#7 padding**. Wrong keys pass with probability ≈ 1/256 (garbage ending in \`0x01\`). An attacker can flip bits in the IV (changes block 1 exactly) or in \`Cᵢ₋₁\` (changes \`Pᵢ\`, garbles \`Pᵢ₋₁\`) without touching the last block, and decryption succeeds. Worse, reporting padding errors distinctly creates a **padding oracle** that decrypts everything. Use an **AEAD** (AES-GCM, ChaCha20-Poly1305: tag checked in Final) or encrypt-then-MAC (HMAC over IV‖ciphertext with a separate key, verified in constant time *before* decrypting).`,
    rubric: R_EXPLAIN,
  },
  {
    id: 'X2',
    title: 'Argon2id vs PBKDF2, and the role of the salt',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'explain',
    ref: 'cf. Seminar 9, example 3',
    tier: 'core',
    prompt: md`Why does libsodium offer only Argon2 for password hashing and no PBKDF2? What is the salt for, must it be secret, and how long should it be?`,
    solution: md`PBKDF2 is only **CPU-hard**: each guess costs \`iterations\` HMAC calls, which GPUs/ASICs compute massively in parallel with little memory. **Argon2id** is **memory-hard** (and tunable in time, memory and parallelism): every guess needs e.g. 64 MiB of RAM, which makes parallel hardware attacks expensive; the "id" variant mixes data-independent and data-dependent memory access (side-channel vs GPU trade-off). libsodium deliberately exposes only the modern, safe default.

**Salt:** random, unique per password (≥ 16 bytes; \`crypto_pwhash_SALTBYTES\` = 16). It makes equal passwords produce different keys and defeats precomputed tables; attackers must attack each hash separately. It is **not secret** — it is stored next to the hash/ciphertext (\`crypto_pwhash_str\` embeds it in the string).`,
    rubric: R_EXPLAIN,
  },
  {
    id: 'X3',
    title: 'memset and memcmp in crypto code',
    examGroup: 'SC',
    topicId: 'c0',
    category: 'explain',
    ref: 'cf. Seminar 9, intro',
    tier: 'core',
    prompt: md`Explain why \`memset(key, 0, sizeof key)\` at the end of a function and \`memcmp(tag, expected, 32)\` are problematic in cryptographic code, and what to use instead.`,
    solution: md`**memset:** the buffer is not read after the store, so the compiler may eliminate it as a dead store (allowed by the "as-if" rule); the key stays on the stack where a later bug (Heartbleed-style over-read), a core dump or swap can expose it. Use \`OPENSSL_cleanse\`, \`sodium_memzero\` or \`explicit_bzero\`, which are guaranteed not to be removed.

**memcmp:** returns as soon as a byte differs, so its running time reveals the length of the matching prefix. An attacker submitting forged tags can learn the correct tag byte by byte (≈ 256·32 tries instead of 2²⁵⁶). Use constant-time comparison: \`CRYPTO_memcmp\` / \`sodium_memcmp\` (0 = equal), or the library's verify function.`,
    rubric: R_EXPLAIN,
  },
  {
    id: 'X4',
    title: 'Nonces in GCM',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'explain',
    ref: 'cf. Seminar 10, example 5',
    tier: 'core',
    prompt: md`What exactly happens if two messages are encrypted with AES-GCM under the same key and the same 96-bit nonce? How should nonces be chosen, and why can XChaCha20-Poly1305 nonces simply be random?`,
    solution: md`GCM = CTR mode + GHASH. Same (key, nonce) ⇒ **same keystream**: \`C1 ⊕ C2 = P1 ⊕ P2\`, so a known/guessable plaintext reveals the other. Moreover, the two tags give polynomial equations in the GHASH key \`H\`; solving them recovers \`H\` (and the tag mask), after which the attacker can **forge valid tags** for arbitrary ciphertexts — integrity is lost completely.

Choice: a counter (never repeating, persisted across restarts) or random 96-bit nonces while the number of messages per key stays far below 2³² (birthday bound); rekey before that. XChaCha20-Poly1305 has a **192-bit nonce**, so random collisions are negligible even for astronomically many messages.`,
    rubric: R_EXPLAIN,
  },
  {
    id: 'X5',
    title: 'OpenSSL 3 vs 1.1 API',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'explain',
    ref: 'cf. Seminar 9, examples (openssl1_old vs OpenSSL 3)',
    tier: 'extra',
    prompt: md`Old code computes an HMAC with \`HMAC_CTX_new/HMAC_Init_ex/HMAC_Update/HMAC_Final\` and a key with \`PKCS5_PBKDF2_HMAC\`. What changed in OpenSSL 3, what do the new APIs look like, and why the \`*_fetch\` step?`,
    solution: md`OpenSSL 3 introduced **providers** (default, legacy, fips, base): algorithm implementations are loaded modules, selected by name + property query. \`EVP_MD_fetch\`/\`EVP_CIPHER_fetch\`/\`EVP_MAC_fetch\`/\`EVP_KDF_fetch\` look up an implementation (may fail if no provider offers it, e.g. MD5 under FIPS), and the fetched object can be reused efficiently. Algorithm-specific settings are passed as generic **\`OSSL_PARAM\`** arrays (e.g. the HMAC digest, PBKDF2 salt/iterations).

HMAC: \`EVP_MAC_fetch(NULL, "HMAC", NULL)\` → \`EVP_MAC_CTX_new\` → \`EVP_MAC_init(ctx, key, len, params{digest})\` → \`EVP_MAC_update\` → \`EVP_MAC_final\`. KDF: \`EVP_KDF_fetch("PBKDF2")\` → \`EVP_KDF_derive(ctx, key, len, params{password, salt, iter, digest})\` (\`PKCS5_PBKDF2_HMAC\` still exists). Low-level APIs (\`HMAC_CTX\`, \`SHA256_Init\`, \`AES_*\`, \`RSA_*\`) are **deprecated** (compile with warnings), getters gained \`get\` in their names, and \`*_Init_ex2\` functions accept params.`,
    rubric: R_EXPLAIN,
  },
  {
    id: 'X6',
    title: 'Why does XTS leak and still get used?',
    examGroup: 'ENC',
    topicId: 'c2',
    category: 'explain',
    ref: 'cf. Seminar 10, example 6 (case 4)',
    tier: 'extra',
    prompt: md`The demo encrypts the same 32 random bytes twice with AES-XTS and the same IV and gets identical ciphertexts. Explain why, why disk encryption still uses XTS, and what it does not protect against.`,
    solution: md`XTS is a **deterministic tweakable** mode: the tweak (IV) is the sector number and each 16-byte block inside the sector gets a derived tweak. Same key + same tweak + same plaintext ⇒ same ciphertext. Disks need length-preserving encryption with random access and no space for per-write IVs or tags, which XTS provides; equal blocks at different positions/sectors still look different.

Not protected: an attacker who sees the disk at several points in time learns **which sectors changed** and when old content returns; there is **no integrity** (ciphertext blocks can be replaced or rolled back, producing randomised plaintext blocks); with a constant tweak for all data units it degrades to ECB-like patterns per unit.`,
    rubric: R_EXPLAIN,
  },
];
