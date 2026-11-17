import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const c1: Topic = {
  id: 'c1',
  lecture: 1,
  tag: 'S9a',
  examGroup: 'PRIM',
  title: 'RNG, hashes, HMAC and PBKDF in three libraries',
  summary: md`The same four primitives — random bytes, hash, keyed hash (HMAC) and password-based key derivation — in **libgcrypt**, **OpenSSL 3** (EVP, \`EVP_MAC\`, \`EVP_KDF\`, \`OSSL_PARAM\`) and **libsodium**. Learn the call sequences, the return-value conventions and the test vectors you can use to check yourself. cf. Seminar 9, examples 1–3.`,
  sections: [
    {
      id: 'conventions',
      title: 'Three libraries, three error conventions',
      kind: 'concept',
      importance: 'must',
      body: md`The most common midterm mistake is checking a return value the wrong way. Each library has its own convention:

| | success | failure | init needed? |
|---|---|---|---|
| **OpenSSL** (most EVP calls) | \`1\` | \`0\` (sometimes negative) | no (auto-init since 1.1.0) |
| OpenSSL constructors (\`*_new\`, \`*_fetch\`) | non-NULL pointer | \`NULL\` | |
| **libgcrypt** | \`0\` (\`gcry_error_t\`) | non-zero error code | \`gcry_check_version()\` + \`GCRYCTL_INITIALIZATION_FINISHED\` |
| **libsodium** | \`0\` | \`-1\` | \`sodium_init()\` (returns 0, or 1 if already done, -1 on error) |

Consequences:
- In OpenSSL write \`if (EVP_DigestInit_ex2(...) != 1) goto err;\` — **not** \`if (!f())\` when the function may return a negative value (e.g. \`EVP_PKEY_verify\`, \`BIO_do_connect\`). \`!= 1\` is always safe.
- In gcrypt/sodium \`if (f()) goto err;\` is right — any non-zero is an error.
- OpenSSL pushes details onto a per-thread **error queue**: print it with \`ERR_print_errors_fp(stderr)\` or read it with \`ERR_get_error()\` + \`ERR_error_string_n()\`.
- gcrypt: \`gcry_strsource(err)\` / \`gcry_strerror(err)\` turn the code into text.

Link with \`-lcrypto\` (OpenSSL; \`-lssl\` too for TLS), \`-lgcrypt\`, \`-lsodium\`.`,
    },
    {
      id: 'rng',
      title: 'Random bytes',
      kind: 'concept',
      importance: 'must',
      body: md`| library | call | can fail? |
|---|---|---|
| OpenSSL | \`int RAND_bytes(unsigned char *buf, int num)\` | yes — returns 1 on success, check it |
| OpenSSL (private values) | \`RAND_priv_bytes()\` | same; separate DRBG instance for secrets |
| libgcrypt | \`void gcry_randomize(buf, len, GCRY_STRONG_RANDOM)\` | no return value (aborts internally on fatal failure) |
| libsodium | \`void randombytes_buf(buf, len)\` | no return value; needs \`sodium_init()\` first |
| libsodium | \`uint32_t randombytes_uniform(upper)\` | unbiased number in [0, upper) |
| Linux | \`ssize_t getrandom(buf, len, 0)\` | yes: may return **fewer bytes** or -1/\`EINTR\` → loop |

All of them are CSPRNGs seeded from the OS (\`getrandom()\` / \`/dev/urandom\`). Never use \`rand()\`/\`random()\` (an LCG — predictable, cf. the RNG seminar) for keys, IVs, salts or nonces.

"Simple" is deceptive: is it a true RNG or a DRBG, does it block before the pool is seeded, can it fail, is it usable in FIPS mode? The API signature (\`void\` vs \`int\`) tells you whether *you* must handle failure.`,
      examples: [
        {
          title: 'Fill a key with random bytes, correctly',
          problem: md`Generate a 32-byte AES key with OpenSSL and wipe it after use.`,
          solution: md`\`\`\`c
unsigned char key[32];
if (RAND_bytes(key, sizeof(key)) != 1) {     /* can fail: check it */
    ERR_print_errors_fp(stderr);
    return 1;
}
/* ... use key ... */
OPENSSL_cleanse(key, sizeof(key));            /* memset() may be optimised out */
\`\`\``,
        },
      ],
    },
    {
      id: 'evp-lifecycle',
      title: 'The OpenSSL 3 pattern: fetch → CTX → init → update → final → free',
      kind: 'concept',
      importance: 'must',
      body: md`OpenSSL 3 implements algorithms in **providers** (default, legacy, fips, …). Every high-level API follows the same shape:

1. **fetch** the algorithm implementation by name: \`EVP_MD_fetch(NULL, "SHA256", NULL)\`, \`EVP_CIPHER_fetch\`, \`EVP_MAC_fetch\`, \`EVP_KDF_fetch\`. Arguments: library context (\`NULL\` = default), name (case-insensitive), property query (\`NULL\`, or e.g. \`"fips=yes"\`). Returns NULL if no provider has it.
2. **create a context**: \`EVP_MD_CTX_new()\`, \`EVP_CIPHER_CTX_new()\`, \`EVP_MAC_CTX_new(mac)\`, \`EVP_KDF_CTX_new(kdf)\`.
3. **init** (with key/IV/parameters), 4. **update** any number of times (streaming), 5. **final** (writes the result).
6. **free** everything: \`EVP_MD_CTX_free\` *and* \`EVP_MD_free\` for the fetched object. Free functions accept NULL, which makes a single \`goto err\` cleanup label easy.

Fetched objects are reference-counted and can be reused for many contexts — fetch once, not in a loop.

**Legacy getters** like \`EVP_sha256()\` or \`EVP_aes_256_cbc()\` still work (they return \`const\` objects you must *not* free) and do an implicit fetch at init time. The seminar code shows both styles.`,
    },
    {
      id: 'hash',
      title: 'Hash functions',
      kind: 'concept',
      importance: 'must',
      body: md`| step | libgcrypt | OpenSSL 3 (EVP) | libsodium |
|---|---|---|---|
| algorithm | \`gcry_md_map_name("sha256")\` → id | \`EVP_MD_fetch(NULL, "SHA256", NULL)\` | fixed per function |
| start | \`gcry_md_open(&hd, GCRY_MD_SHA256, 0)\` | \`EVP_MD_CTX_new()\` + \`EVP_DigestInit_ex2(ctx, md, NULL)\` | \`crypto_hash_sha256_init(&st)\` |
| feed | \`gcry_md_write(hd, buf, len)\` (void) | \`EVP_DigestUpdate(ctx, buf, len)\` | \`crypto_hash_sha256_update(&st, buf, len)\` |
| result | \`gcry_md_read(hd, 0)\` → pointer *into* hd | \`EVP_DigestFinal_ex(ctx, out, &outlen)\` | \`crypto_hash_sha256_final(&st, out)\` |
| clean up | \`gcry_md_close(hd)\` | \`EVP_MD_CTX_free\`, \`EVP_MD_free\` | (stack state) |
| one-shot | \`gcry_md_hash_buffer(algo, out, buf, len)\` | \`EVP_Digest(...)\`, \`EVP_Q_digest(NULL, "SHA256", NULL, buf, len, out, &outlen)\` | \`crypto_hash_sha256(out, buf, len)\` |
| output size | \`gcry_md_get_algo_dlen(id)\` | \`EVP_MD_get_size(md)\` (alias \`EVP_MD_size\`), max \`EVP_MAX_MD_SIZE\` (64) | \`crypto_hash_sha256_BYTES\` (32) |

Notes:
- gcrypt's \`gcry_md_read\` returns a pointer to memory owned by the handle: copy the digest **before** \`gcry_md_close\`.
- libsodium's generic \`crypto_generichash\` is **BLAKE2b**, not SHA-256; \`crypto_hash\` is SHA-512.
- The digest is binary: print it as hex with \`printf("%02x", d[i])\` — never with \`%s\` (it contains zero bytes and is not terminated).

**Test vectors to check your program:** SHA-256("abc") = \`ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad\`; SHA-256("") = \`e3b0c442…b855\`. On the command line: \`printf abc | sha256sum\`, \`openssl dgst -sha256 file\`.`,
      examples: [
        {
          title: 'Streaming SHA-256 of a file (OpenSSL 3)',
          problem: md`Hash a file of any size without loading it into memory.`,
          solution: md`\`\`\`c
EVP_MD *sha = EVP_MD_fetch(NULL, "SHA256", NULL);
EVP_MD_CTX *ctx = EVP_MD_CTX_new();
unsigned char buf[4096], md[EVP_MAX_MD_SIZE];
unsigned int md_len;
size_t n;

if (!sha || !ctx || EVP_DigestInit_ex2(ctx, sha, NULL) != 1)
    goto err;
while ((n = fread(buf, 1, sizeof(buf), f)) > 0)
    if (EVP_DigestUpdate(ctx, buf, n) != 1)
        goto err;
if (ferror(f) || EVP_DigestFinal_ex(ctx, md, &md_len) != 1)
    goto err;
\`\`\`
Final frees nothing — still call \`EVP_MD_CTX_free(ctx); EVP_MD_free(sha);\` in the cleanup.`,
        },
      ],
    },
    {
      id: 'hmac',
      title: 'HMAC (keyed hash)',
      kind: 'concept',
      importance: 'must',
      body: md`| step | libgcrypt | OpenSSL 3 | libsodium |
|---|---|---|---|
| start | \`gcry_md_open(&hd, GCRY_MD_SHA256, GCRY_MD_FLAG_HMAC)\` | \`mac = EVP_MAC_fetch(NULL, "HMAC", NULL)\`, \`ctx = EVP_MAC_CTX_new(mac)\` | \`crypto_auth_hmacsha256_init(&st, key, keylen)\` |
| key | \`gcry_md_setkey(hd, key, keylen)\` | \`EVP_MAC_init(ctx, key, keylen, params)\` — params name the digest | (in init) |
| feed | \`gcry_md_write\` | \`EVP_MAC_update(ctx, msg, len)\` | \`..._update\` |
| result | \`gcry_md_read\` | \`EVP_MAC_final(ctx, out, &outlen, sizeof(out))\` | \`..._final(&st, out)\` |
| one-shot | — | \`EVP_Q_mac(...)\` | \`crypto_auth(out, msg, len, key)\` / \`crypto_auth_verify(tag, msg, len, key)\` |

In OpenSSL 3 the hash for HMAC is a **parameter**, passed as an \`OSSL_PARAM\` array terminated by \`OSSL_PARAM_END\`:
\`\`\`c
OSSL_PARAM params[] = {
    OSSL_PARAM_utf8_string(OSSL_MAC_PARAM_DIGEST, "SHA256", 0),
    OSSL_PARAM_END
};
\`\`\`
(\`#include <openssl/core_names.h>\` for the \`OSSL_MAC_PARAM_*\` names, \`<openssl/params.h>\` for the \`OSSL_PARAM_*\` macros.)

The four-argument \`EVP_MAC_final\` takes the **size of the output buffer** as its last argument and writes the real length to \`outlen\`.

**libsodium's \`crypto_auth\` is HMAC-SHA-512-256** (SHA-512 truncated to 32 bytes) with a fixed 32-byte key — it does *not* give the RFC 4231 HMAC-SHA256 values. Use \`crypto_auth_hmacsha256*\` for those.

**Verification must be constant time:** recompute the tag and compare with \`CRYPTO_memcmp(a, b, n) == 0\` (OpenSSL) or \`sodium_memcmp\` / \`crypto_auth_verify\` — \`memcmp\` returns early at the first different byte, which leaks how many leading bytes of a forged tag were right (timing attack).

**Test vector (RFC 4231 case 2):** key \`"Jefe"\`, data \`"what do ya want for nothing?"\` → HMAC-SHA256 = \`5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843\`. Check on the CLI: \`printf 'what do ya want for nothing?' | openssl mac -digest SHA256 -macopt key:Jefe HMAC\`.

OpenSSL 1.1 used \`HMAC_CTX_new/HMAC_Init_ex/…\` and the one-shot \`HMAC()\`; the \`HMAC_CTX\` functions are **deprecated in 3.0** — use \`EVP_MAC\`.`,
    },
    {
      id: 'pbkdf',
      title: 'Password-based key derivation (PBKDF2, Argon2)',
      kind: 'concept',
      importance: 'must',
      body: md`A password is not a key: it has little entropy and the wrong length. A **PBKDF** turns (password, **salt**, cost) into a key of any length and makes each guess expensive.

- **Salt**: random, ≥ 16 bytes, unique per password/file, stored *in clear* next to the result. Prevents precomputed tables and makes equal passwords give different keys.
- **Cost**: PBKDF2 has only an iteration count (CPU cost; GPUs/ASICs parallelise it well). **Argon2id** is *memory-hard* — it also needs a lot of RAM per guess, which hurts GPU/ASIC attackers. Prefer Argon2id for new designs.

| | call |
|---|---|
| libgcrypt | \`gcry_kdf_derive(pw, pwlen, GCRY_KDF_PBKDF2, GCRY_MD_SHA256, salt, saltlen, iterations, keylen, key)\` (returns \`gcry_error_t\`) |
| OpenSSL 3 | \`EVP_KDF_fetch(NULL, "PBKDF2", NULL)\` → \`EVP_KDF_CTX_new\` → \`EVP_KDF_derive(ctx, key, keylen, params)\` |
| OpenSSL ≥ 3.2 | the same with \`"ARGON2ID"\` (+ memcost, lanes, threads params) |
| libsodium | \`crypto_pwhash(key, keylen, pw, pwlen, salt, opslimit, memlimit, crypto_pwhash_ALG_ARGON2ID13)\` — **no PBKDF2** in sodium |
| OpenSSL 1.1 | \`PKCS5_PBKDF2_HMAC(pw, pwlen, salt, saltlen, iter, EVP_sha256(), keylen, key)\` (still works) |

OpenSSL 3 PBKDF2 parameters (all from \`core_names.h\`):
\`\`\`c
unsigned int iter = 600000;
OSSL_PARAM params[] = {
    OSSL_PARAM_octet_string(OSSL_KDF_PARAM_PASSWORD, pw, strlen(pw)),
    OSSL_PARAM_octet_string(OSSL_KDF_PARAM_SALT, salt, sizeof(salt)),
    OSSL_PARAM_uint(OSSL_KDF_PARAM_ITER, &iter),
    OSSL_PARAM_utf8_string(OSSL_KDF_PARAM_DIGEST, "SHA256", 0),
    OSSL_PARAM_END
};
if (EVP_KDF_derive(kctx, key, sizeof(key), params) != 1) goto err;
\`\`\`
Numeric params are passed **by pointer** (\`&iter\`) and the type must match the macro (\`OSSL_PARAM_uint\` ↔ \`unsigned int\`, \`OSSL_PARAM_ulong\` ↔ \`unsigned long\`, \`OSSL_PARAM_size_t\` ↔ \`size_t\`). The arrays can also be filled at run time with \`OSSL_PARAM_construct_octet_string(...)\`, \`OSSL_PARAM_construct_end()\` etc.

libsodium cost presets: \`crypto_pwhash_OPSLIMIT_INTERACTIVE/MODERATE/SENSITIVE\` and \`crypto_pwhash_MEMLIMIT_*\`; salt must be exactly \`crypto_pwhash_SALTBYTES\` (16). \`crypto_pwhash\` returns -1 when it cannot allocate the memory. For **storing** passwords use \`crypto_pwhash_str\` (encodes algorithm, cost and salt into one ASCII string) and \`crypto_pwhash_str_verify\`.

**Test vectors (PBKDF2-HMAC-SHA256, password "password", salt "salt", 32 bytes):** 1 iteration → \`120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b\`; 4096 iterations → \`c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a\`. CLI: \`openssl kdf -keylen 32 -kdfopt digest:SHA256 -kdfopt pass:password -kdfopt salt:salt -kdfopt iter:1 PBKDF2\`.`,
    },
    {
      id: 'v1-v3',
      title: 'OpenSSL 1.1 vs 3 vs 4 — what changed',
      kind: 'summary',
      importance: 'understand',
      body: md`- **3.0 (2021)**: providers + \`*_fetch\`, \`OSSL_PARAM\`, new \`EVP_MAC\` and \`EVP_KDF\` APIs, \`EVP_*Init_ex2\` functions; low-level APIs (\`SHA256_Init\`, \`AES_encrypt\`, \`HMAC_CTX\`, \`RSA_*\`, \`EC_KEY_*\`) are **deprecated** — they still compile, with warnings. Getters were renamed with \`get\`: \`EVP_MD_get_size\`, \`EVP_CIPHER_get_key_length\`, \`EVP_PKEY_get_bits\` (old names remain as macros).
- **1.1.0**: contexts became opaque — you must use \`EVP_MD_CTX_new()\` instead of a stack variable; library initialisation became automatic (\`OpenSSL_add_all_algorithms\`, \`SSL_library_init\` are no-ops kept for compatibility).
- **3.2**: Argon2 KDF.
- **4.0** (non-LTS, 2026): more of the deprecated API removed or deprecated (e.g. \`SSL_set1_host\` warns as deprecated). The seminar machines use 3.x; the next LTS will be 4.2 — use OpenSSL 3 unless you maintain legacy code.

Compile-time version checks: \`#if OPENSSL_VERSION_NUMBER >= 0x30000000L\`; run time: \`OpenSSL_version(OPENSSL_VERSION)\`.`,
    },
  ],
  flashcards: [
    { id: 'c1-f1', front: md`OpenSSL: what do most EVP functions return on success / failure?`, back: md`\`1\` on success, \`0\` (or sometimes a negative value) on failure → test \`!= 1\`. Constructors return NULL on failure.` },
    { id: 'c1-f2', front: md`libsodium / libgcrypt success value?`, back: md`\`0\`. Sodium: -1 on failure. Gcrypt: a non-zero \`gcry_error_t\` (print with \`gcry_strerror\`).` },
    { id: 'c1-f3', front: md`Random bytes in OpenSSL, gcrypt, sodium?`, back: md`\`RAND_bytes(buf, n)\` (returns 1, check it!), \`gcry_randomize(buf, n, GCRY_STRONG_RANDOM)\` (void), \`randombytes_buf(buf, n)\` (void, after \`sodium_init()\`).` },
    { id: 'c1-f4', front: md`OpenSSL 3 hash call sequence?`, back: md`\`EVP_MD_fetch\` → \`EVP_MD_CTX_new\` → \`EVP_DigestInit_ex2\` → \`EVP_DigestUpdate\`… → \`EVP_DigestFinal_ex\` → \`EVP_MD_CTX_free\` + \`EVP_MD_free\`.` },
    { id: 'c1-f5', front: md`OpenSSL 3 HMAC call sequence?`, back: md`\`EVP_MAC_fetch(NULL,"HMAC",NULL)\` → \`EVP_MAC_CTX_new(mac)\` → \`EVP_MAC_init(ctx,key,klen,params)\` (params: \`OSSL_MAC_PARAM_DIGEST\`) → \`EVP_MAC_update\` → \`EVP_MAC_final(ctx,out,&outlen,outsize)\` → free both.` },
    { id: 'c1-f6', front: md`OpenSSL 3 PBKDF2 call sequence and parameters?`, back: md`\`EVP_KDF_fetch(NULL,"PBKDF2",NULL)\` → \`EVP_KDF_CTX_new\` → \`EVP_KDF_derive(ctx,key,keylen,params)\`. Params: \`OSSL_KDF_PARAM_PASSWORD\`, \`_SALT\` (octet strings), \`_ITER\` (number, by pointer), \`_DIGEST\` (utf8 string), \`OSSL_PARAM_END\`.` },
    { id: 'c1-f7', front: md`Which headers define \`OSSL_*_PARAM_*\` names and the \`OSSL_PARAM_*\` macros?`, back: md`\`<openssl/core_names.h>\` (names) and \`<openssl/params.h>\` (the \`OSSL_PARAM_utf8_string\`, \`OSSL_PARAM_END\`, \`OSSL_PARAM_construct_*\` helpers).` },
    { id: 'c1-f8', front: md`What algorithm is libsodium's \`crypto_auth\`?`, back: md`HMAC-SHA-512-256 (32-byte tag, 32-byte key). For HMAC-SHA256 use \`crypto_auth_hmacsha256*\`.` },
    { id: 'c1-f9', front: md`What does libsodium use for password hashing and why no PBKDF2?`, back: md`\`crypto_pwhash\` = Argon2id (default since 1.0.15): memory-hard, resists GPU/ASIC cracking. Sodium deliberately offers only the modern choice.` },
    { id: 'c1-f10', front: md`gcrypt one-call PBKDF2?`, back: md`\`gcry_kdf_derive(pw, pwlen, GCRY_KDF_PBKDF2, GCRY_MD_SHA256, salt, saltlen, iter, keylen, key)\` → 0 on success.` },
    { id: 'c1-f11', front: md`Pitfall of \`gcry_md_read\`?`, back: md`It returns a pointer into the handle's memory — copy the digest before \`gcry_md_close\`. Also \`gcry_md_write\` returns void.` },
    { id: 'c1-f12', front: md`SHA-256("abc")?`, back: md`\`ba7816bf…20015ad\` — the standard check for a hash program.` },
    { id: 'c1-f13', front: md`Why a salt in PBKDF, and is it secret?`, back: md`Makes the same password give different keys and defeats precomputed tables; it is **public** (stored with the ciphertext/hash) but must be random and unique.` },
    { id: 'c1-f14', front: md`What changed in OpenSSL 3 vs 1.1 for HMAC?`, back: md`\`HMAC_CTX_*\` and low-level hash calls are deprecated; use \`EVP_MAC\` with \`OSSL_PARAM\` (and providers / \`*_fetch\`).` },
    { id: 'c1-f15', front: md`How to print an OpenSSL error after a failing call?`, back: md`\`ERR_print_errors_fp(stderr)\` (prints and clears the thread's error queue).` },
  ],
  quiz: [
    {
      id: 'c1-q1',
      type: 'mcq',
      difficulty: 1,
      prompt: md`Which check of an OpenSSL EVP call is correct and safe in all cases?`,
      options: [md`\`if (EVP_DigestUpdate(ctx, b, n) != 1) goto err;\``, md`\`if (EVP_DigestUpdate(ctx, b, n)) goto err;\``, md`\`if (EVP_DigestUpdate(ctx, b, n) < 0) goto err;\``, md`\`if (EVP_DigestUpdate(ctx, b, n) == -1) goto err;\``],
      answer: 0,
      explanation: md`EVP functions return 1 on success and 0 (sometimes negative) on failure. \`!= 1\` catches both. The second option treats success as failure (that would be correct for sodium/gcrypt).`,
    },
    {
      id: 'c1-q2',
      type: 'mcq',
      difficulty: 1,
      prompt: md`A libsodium function returns \`0\`. This means…`,
      options: ['success', 'failure', 'the output length is zero', 'the library was not initialised'],
      answer: 0,
      explanation: md`libsodium returns 0 on success and -1 on failure (\`sodium_init\` may also return 1 = already initialised).`,
    },
    {
      id: 'c1-q3',
      type: 'mcq',
      difficulty: 2,
      prompt: md`In OpenSSL 3, how do you tell \`EVP_MAC\` HMAC to use SHA-256?`,
      options: [md`Pass an \`OSSL_PARAM\` array with \`OSSL_MAC_PARAM_DIGEST = "SHA256"\` to \`EVP_MAC_init\` (or \`EVP_MAC_CTX_set_params\`)`, md`Fetch the MAC as \`EVP_MAC_fetch(NULL, "HMAC-SHA256", NULL)\``, md`Call \`EVP_DigestInit_ex2\` on the MAC context`, md`Pass \`EVP_sha256()\` as the key argument`],
      answer: 0,
      explanation: md`The MAC algorithm is "HMAC"; its digest is a parameter of the MAC context.`,
    },
    {
      id: 'c1-q4',
      type: 'truefalse',
      difficulty: 1,
      prompt: md`\`gcry_randomize\` and \`randombytes_buf\` return an error code that must be checked.`,
      answer: false,
      explanation: md`Both return \`void\` — the libraries handle (abort on) fatal RNG failure internally. \`RAND_bytes\` (OpenSSL) and \`getrandom\` do return values you must check.`,
    },
    {
      id: 'c1-q5',
      type: 'multi',
      difficulty: 2,
      prompt: md`Which of these must you free after computing a SHA-256 with \`EVP_MD_fetch\`? (select all)`,
      options: [md`the \`EVP_MD_CTX\` (\`EVP_MD_CTX_free\`)`, md`the fetched \`EVP_MD\` (\`EVP_MD_free\`)`, md`the output buffer \`md[]\` (stack array)`, md`the result of \`EVP_sha256()\` if you used it instead`],
      answer: [0, 1],
      explanation: md`Fetched objects are reference-counted and must be freed. \`EVP_sha256()\` returns a static const object that must **not** be freed; a stack array is never freed.`,
    },
    {
      id: 'c1-q6',
      type: 'mcq',
      difficulty: 2,
      prompt: md`Your program prints libsodium \`crypto_auth()\` output for key "Jefe…" and it does not match the RFC 4231 HMAC-SHA256 vector. Why?`,
      options: [md`\`crypto_auth\` is HMAC-SHA-512-256, not HMAC-SHA256`, md`libsodium uses big-endian output`, 'The RFC vectors are only for OpenSSL', md`\`crypto_auth\` requires \`sodium_init\` to return 1`],
      answer: 0,
      explanation: md`\`crypto_auth_primitive()\` is "hmacsha512256". Use \`crypto_auth_hmacsha256\` for HMAC-SHA256.`,
    },
    {
      id: 'c1-q7',
      type: 'mcq',
      difficulty: 2,
      prompt: md`Why is the iteration count passed as \`OSSL_PARAM_uint(OSSL_KDF_PARAM_ITER, &iter)\` with \`unsigned int iter\` and not as \`OSSL_PARAM_ulong(..., &iter)\`?`,
      options: ['The macro type must match the C type of the variable it points to, otherwise OpenSSL reads the wrong number of bytes', 'PBKDF2 only accepts 32-bit iteration counts', 'ulong parameters are deprecated', 'It makes no difference'],
      answer: 0,
      explanation: md`\`OSSL_PARAM\` stores a pointer plus a size; the provider reads exactly that size. Mismatched types give garbage or a failed derive. Either is fine as long as macro and variable agree.`,
    },
    {
      id: 'c1-q8',
      type: 'mcq',
      difficulty: 1,
      prompt: md`Which property makes Argon2id preferable to PBKDF2 for passwords?`,
      options: ['It is memory-hard, so parallel GPU/ASIC guessing is expensive', 'It needs no salt', 'It is faster to compute, so users wait less', 'It produces longer keys'],
      answer: 0,
      explanation: md`PBKDF2 costs only CPU time, which parallelises cheaply on GPUs. Argon2 forces each guess to use lots of RAM. Both need a salt.`,
    },
    {
      id: 'c1-q9',
      type: 'numeric',
      difficulty: 1,
      prompt: md`What is \`EVP_MAX_MD_SIZE\` in bytes (enough for any digest, e.g. SHA-512)?`,
      answer: 64,
      tolerance: 0,
      explanation: md`64 bytes = 512 bits. Use it for digest buffers when the hash is chosen at run time.`,
    },
    {
      id: 'c1-q10',
      type: 'mcq',
      difficulty: 2,
      prompt: md`What is wrong with \`printf("%s\n", digest);\` for a SHA-256 result?`,
      options: ['The digest is binary: it can contain 0x00 bytes and is not NUL-terminated — print it as hex', 'Nothing, it prints the hash as hex', 'SHA-256 digests are already Base64', md`It should be \`%d\``],
      answer: 0,
      explanation: md`Loop with \`printf("%02x", d[i])\` over the digest length.`,
    },
    {
      id: 'c1-q11',
      type: 'mcq',
      difficulty: 3,
      prompt: md`With libgcrypt, you compute an HMAC: \`gcry_md_open(&hd, GCRY_MD_SHA256, GCRY_MD_FLAG_HMAC); gcry_md_write(hd, msg, n); out = gcry_md_read(hd, 0);\` What is missing?`,
      options: [md`\`gcry_md_setkey(hd, key, keylen)\` before writing (and checking its return value)`, md`\`gcry_md_final(hd)\` is mandatory before read`, md`\`GCRY_STRONG_RANDOM\``, 'Nothing'],
      answer: 0,
      explanation: md`Without a key the HMAC cannot be computed (read returns NULL / error). Also remember to initialise the library and copy \`out\` before \`gcry_md_close\`.`,
    },
    {
      id: 'c1-q12',
      type: 'truefalse',
      difficulty: 2,
      prompt: md`In OpenSSL 3, \`EVP_MD_fetch\` may return NULL even for a well-known name like "MD5" (e.g. when only the FIPS provider is loaded).`,
      answer: true,
      explanation: md`Fetching depends on which providers are loaded and the property query. Always check the result.`,
    },
  ],
};
