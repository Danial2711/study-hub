import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const c0: Topic = {
  id: 'c0',
  lecture: 4,
  tag: 'S9',
  examGroup: 'SC',
  title: 'Writing crypto code in C safely',
  summary: md`Why "it works" is not enough: the bugs hidden in a five-line "read a key from /dev/random" program, how to read randomness robustly, how to wipe secrets so the compiler cannot optimise it away, constant-time comparison, a clean error-handling pattern, and the compiler/analyzer tools that catch mistakes. Also: what crypto libraries offer and how they differ. cf. Seminar 9, intro and example 0.`,
  sections: [
    {
      id: 'naive',
      title: 'How many bugs in five lines?',
      kind: 'example',
      importance: 'must',
      body: md`A typical first attempt (written fresh here, same spirit as the seminar's example):
\`\`\`c
int fd = open("/dev/random", O_RDONLY);
char key[32];
read(fd, key, 32);
close(fd);
/* ... use key ... */
memset(key, 0, 32);
\`\`\`
What can go wrong:
1. \`open()\` can fail (fd = -1: missing device in a container/chroot, file-descriptor limit, MAC policy such as SELinux) — then \`read\` fails and **the key is uninitialised stack memory**.
2. \`read()\` can return **fewer bytes** than requested (a partial read) or -1 with \`errno == EINTR\` (interrupted by a signal) → loop until all bytes are read, retry on EINTR, fail on other errors.
3. Return values are not checked at all, and the program has no error exit code — the caller cannot know it failed.
4. **Magic number** 32 repeated → use \`sizeof(key)\`.
5. \`memset\` before the variable dies is a *dead store*: the compiler may remove it, leaving the key in memory.
6. Bonus: is it a character device at all? (\`fstat\` + \`S_ISCHR\`) — the seminar example checks this too.

Today, prefer \`getrandom(buf, len, 0)\` (no file descriptor, blocks only until the kernel pool is initialised) or simply a crypto library's RNG.`,
      examples: [
        {
          title: 'Robust version with getrandom()',
          problem: md`Fill a buffer completely with kernel randomness and report errors.`,
          solution: md`\`\`\`c
#include <sys/random.h>
#include <errno.h>

static int get_random(void *buf, size_t len)        /* 0 = ok, -1 = error */
{
    unsigned char *p = buf;
    while (len > 0) {
        ssize_t r = getrandom(p, len, 0);
        if (r < 0) {
            if (errno == EINTR)
                continue;
            return -1;
        }
        p += r;
        len -= (size_t)r;
    }
    return 0;
}
\`\`\`
Then \`if (get_random(key, sizeof(key)) != 0) { perror("getrandom"); return 1; }\` and wipe with \`explicit_bzero(key, sizeof(key))\`.`,
        },
      ],
    },
    {
      id: 'wipe',
      title: 'Wiping secrets and comparing in constant time',
      kind: 'concept',
      importance: 'must',
      body: md`**Wiping.** Keys, passwords and plaintexts should be erased when no longer needed (core dumps, swap, later memory disclosure bugs such as Heartbleed). A plain \`memset\` right before \`free\`/return can be removed by the optimiser. Use a function the compiler must keep:

| | call |
|---|---|
| OpenSSL | \`OPENSSL_cleanse(ptr, len)\`; \`OPENSSL_clear_free(ptr, len)\` |
| libsodium | \`sodium_memzero(ptr, len)\`; also \`sodium_malloc\`/\`sodium_mlock\` (guarded, non-swappable memory) |
| libgcrypt | \`gcry_malloc_secure\` (secure memory pool) |
| glibc ≥ 2.25 / BSD | \`explicit_bzero(ptr, len)\` |
| C11 Annex K | \`memset_s\` (rarely available on Linux) |
| fallback | write through a \`volatile\` pointer |

Also free bignums with \`BN_clear_free\`, not \`BN_free\`, when they hold secrets.

**Constant-time comparison.** \`memcmp\` stops at the first different byte; by measuring the time an attacker learns how many leading bytes of a guessed MAC tag were correct and can forge it byte by byte. Compare secrets (MAC tags, password hashes) with \`CRYPTO_memcmp(a, b, n) == 0\` (OpenSSL) or \`sodium_memcmp(a, b, n) == 0\`, or use the library's verify function (\`crypto_auth_verify\`, \`crypto_pwhash_str_verify\`). Note: \`CRYPTO_memcmp\` only reports equal (0) / different (non-zero), not an ordering.`,
    },
    {
      id: 'errors',
      title: 'An error-handling pattern that does not leak',
      kind: 'concept',
      importance: 'must',
      body: md`Crypto code acquires many resources (contexts, fetched algorithms, files, buffers). Returning early from the middle leaks them and skips wiping. The kernel/OpenSSL style — **one cleanup label**:
\`\`\`c
int ret = 1;                          /* assume failure */
EVP_MD *md = NULL;
EVP_MD_CTX *ctx = NULL;
FILE *f = NULL;

if (!(f = fopen(path, "rb")))                   goto out;
if (!(md = EVP_MD_fetch(NULL, "SHA256", NULL))) goto out;
if (!(ctx = EVP_MD_CTX_new()))                  goto out;
if (EVP_DigestInit_ex2(ctx, md, NULL) != 1)     goto out;
/* ... */
ret = 0;                              /* success only at the very end */
out:
if (ret)
    ERR_print_errors_fp(stderr);
EVP_MD_CTX_free(ctx);                 /* all *_free accept NULL */
EVP_MD_free(md);
if (f) fclose(f);
return ret;
\`\`\`
Rules: initialise every pointer to NULL; set \`ret = 0\` only after the last step; check **every** call; return a non-zero exit status from \`main\` on failure; wipe secrets in the cleanup block. Mark helper functions whose result must be checked with \`__attribute__((warn_unused_result))\`.`,
    },
    {
      id: 'tools',
      title: 'Let tools find bugs',
      kind: 'concept',
      importance: 'understand',
      body: md`- **Compiler warnings:** \`gcc -Wall -Wextra\` (add \`-Werror\` to force fixing them; \`-Wformat=2\`, \`-Wconversion\` for more). Never ignore them — implicit declarations (missing include) and signedness/size mismatches are typical crypto bugs.
- **Static analysis:** \`gcc -fanalyzer\`, clang's \`scan-build make\`, \`cppcheck\`.
- **Dynamic analysis:** \`valgrind ./prog\` (uninitialised reads, leaks, invalid accesses), sanitizers \`-fsanitize=address,undefined\`.
- **Fuzzing:** feed random/mutated inputs to parsers (libFuzzer, AFL++) — very effective for ASN.1/certificate/file-format code.
- **Code review** — needs experience, but catches design-level issues tools cannot.

Build with debugging info while developing: \`gcc -O0 -g -Wall -Wextra prog.c -o prog -lcrypto\`. The seminar Makefiles use \`-O0 -g -Wall -D_GNU_SOURCE\`.`,
    },
    {
      id: 'libs',
      title: 'Crypto libraries: what they offer and how they differ',
      kind: 'summary',
      importance: 'understand',
      body: md`**Why use a library:** maintainers handle constant-time code, RNG seeding, test vectors, hardware acceleration and security fixes better than ad-hoc code.

**Typical content:** RNG access; hashes and HMAC; symmetric ciphers and modes; asymmetric crypto; certificates/ASN.1; key exchange and KDFs; helpers (secure memory, constant-time compare, encodings, networking, plugins such as OpenSSL 3 *providers*).

**Differences to consider:** open source vs proprietary; static/embedded vs dynamically linked; **abstraction level** (low: Nettle, libgcrypt; mid/high: OpenSSL EVP; high/opinionated: NaCl/libsodium — "hard to misuse", few choices); portability; **stable API and ABI**; policy (FIPS-approved algorithms only?); side-channel resistance, HW acceleration (AES-NI), secure hardware support.

| library | style | note |
|---|---|---|
| libgcrypt | low/mid-level, from GnuPG | handle-based, \`gcry_error_t\` codes |
| OpenSSL 3 (LibreSSL, BoringSSL forks) | everything incl. TLS, X.509, CLI | EVP + providers; huge API surface |
| NSS | Mozilla (Firefox) | PKCS#11-oriented |
| libsodium (NaCl) | high-level, misuse-resistant | fixed modern algorithms (X25519, Ed25519, ChaCha20-Poly1305, Argon2) |`,
    },
  ],
  flashcards: [
    { id: 'c0-f1', front: md`Bugs in \`fd=open("/dev/random"); read(fd,key,32); …; memset(key,0,32);\`?`, back: md`No check of open/read; partial read and EINTR not handled; uninitialised key on failure; magic numbers; memset can be optimised away; no error exit code.` },
    { id: 'c0-f2', front: md`Why may \`memset(key, 0, n)\` not erase the key?`, back: md`It is a dead store (the buffer is not read afterwards), so the optimiser may delete it. Use \`OPENSSL_cleanse\`, \`sodium_memzero\` or \`explicit_bzero\`.` },
    { id: 'c0-f3', front: md`Constant-time compare functions?`, back: md`\`CRYPTO_memcmp\` (OpenSSL), \`sodium_memcmp\` (libsodium); 0 means equal.` },
    { id: 'c0-f4', front: md`Why must a MAC tag not be compared with \`memcmp\`?`, back: md`Early exit leaks the length of the matching prefix through timing → byte-by-byte forgery.` },
    { id: 'c0-f5', front: md`How must a \`getrandom\`/\`read\` loop handle the return value?`, back: md`r > 0: advance pointer, decrease remaining; r < 0 with EINTR: retry; other r < 0: fail; loop until all bytes read.` },
    { id: 'c0-f6', front: md`Static and dynamic analysis tools mentioned in the seminar?`, back: md`Static: \`gcc -fanalyzer\`, clang \`scan-build\`, \`cppcheck\`. Dynamic: \`valgrind\` (and sanitizers). Plus fuzzing and code review; always \`-Wall\`.` },
    { id: 'c0-f7', front: md`The goto-cleanup pattern in 3 rules?`, back: md`Pointers start NULL; \`ret\` = failure until the last step succeeds; one label frees everything (free functions accept NULL) and wipes secrets.` },
    { id: 'c0-f8', front: md`High- vs low-level crypto libraries — examples?`, back: md`Low: Nettle, libgcrypt. Mid: OpenSSL EVP. High, misuse-resistant: NaCl/libsodium.` },
  ],
  quiz: [
    {
      id: 'c0-q1',
      type: 'multi',
      difficulty: 1,
      prompt: md`Which are real bugs in \`int fd = open("/dev/urandom", O_RDONLY); read(fd, key, 32);\`? (select all)`,
      options: ['open() failure is not detected', 'a partial read is not detected', 'read() failure (e.g. EINTR) is not handled', '/dev/urandom is insecure for keys'],
      answer: [0, 1, 2],
      explanation: md`/dev/urandom is fine for keys on Linux once the system is booted (\`getrandom()\` is better still). The bugs are the unchecked calls.`,
    },
    {
      id: 'c0-q2',
      type: 'mcq',
      difficulty: 1,
      prompt: md`Which call reliably erases a key buffer even with \`-O2\`?`,
      options: [md`\`OPENSSL_cleanse(key, sizeof key)\``, md`\`memset(key, 0, sizeof key)\` right before return`, md`\`free(key)\``, md`\`key[0] = 0\``],
      answer: 0,
      explanation: md`\`OPENSSL_cleanse\`, \`sodium_memzero\` and \`explicit_bzero\` are designed not to be optimised away.`,
    },
    {
      id: 'c0-q3',
      type: 'mcq',
      difficulty: 2,
      prompt: md`Why use \`CRYPTO_memcmp\` to compare HMAC tags?`,
      options: ['Its running time does not depend on where the first differing byte is', 'It is faster than memcmp', 'It also compares the lengths', 'It returns which tag is larger'],
      answer: 0,
      explanation: md`Prevents timing attacks on MAC verification.`,
    },
    {
      id: 'c0-q4',
      type: 'truefalse',
      difficulty: 1,
      prompt: md`\`getrandom(buf, 64, 0)\` may return fewer than 64 bytes, so it should be called in a loop.`,
      answer: true,
      explanation: md`For requests ≤ 256 bytes it normally returns all bytes once initialised, but it can be interrupted by a signal (EINTR); robust code loops.`,
    },
    {
      id: 'c0-q5',
      type: 'mcq',
      difficulty: 2,
      prompt: md`What does \`valgrind\` mainly detect that \`-Wall\` cannot?`,
      options: ['Run-time errors: uninitialised reads, invalid memory access, leaks', 'Syntax errors', 'Weak algorithms', 'Wrong test vectors'],
      answer: 0,
      explanation: md`Valgrind is a dynamic analysis tool; warnings and \`-fanalyzer\` work at compile time.`,
    },
    {
      id: 'c0-q6',
      type: 'mcq',
      difficulty: 2,
      prompt: md`In the goto-cleanup pattern, why are all pointers initialised to NULL?`,
      options: ['So the single cleanup block can free them unconditionally (free functions accept NULL)', 'To make the compiler faster', 'OpenSSL requires NULL contexts as input', 'To wipe secrets'],
      answer: 0,
      explanation: md`Jumping to the label from any point is safe because not-yet-allocated objects are NULL.`,
    },
    {
      id: 'c0-q7',
      type: 'mcq',
      difficulty: 1,
      prompt: md`Which library is designed to be "hard to misuse" with a small set of fixed modern algorithms?`,
      options: ['libsodium (NaCl)', 'libgcrypt', 'OpenSSL', 'Nettle'],
      answer: 0,
      explanation: md`NaCl/libsodium chooses the algorithms for you (e.g. secretbox = XSalsa20-Poly1305).`,
    },
  ],
};
