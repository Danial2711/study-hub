/**
 * Original "find the bugs" tasks: each snippet compiles (mostly) and seems to work,
 * but contains planted mistakes typical of crypto code in C.
 */
import type { Exercise } from '../../../platform/types';
import { md } from '../md';

const R_BUGS = ['Finds the most severe bug(s)', 'Finds most of the remaining bugs', 'Explains the impact of each bug', 'Gives a correct fix', 'No false "bugs" claimed'];

export const bugs: Exercise[] = [
  {
    id: 'B1',
    title: 'Key from /dev/urandom and a password check',
    examGroup: 'SC',
    topicId: 'c0',
    category: 'bugs',
    ref: 'cf. Seminar 9, intro',
    tier: 'core',
    prompt: md`Find at least six problems.
\`\`\`c
int check_and_make_key(const char *password, unsigned char *key)
{
    char expected[] = "hunter2";
    int fd = open("/dev/urandom", O_RDONLY);
    read(fd, key, 32);
    close(fd);

    if (memcmp(password, expected, strlen(password)) != 0)
        return 0;

    char copy[64];
    strcpy(copy, password);
    /* ... use copy ... */
    memset(copy, 0, 64);
    return 1;
}
\`\`\``,
    solution: md`1. **Hard-coded password** in the binary (\`strings\` reveals it) — store a salted Argon2/PBKDF2 hash instead (\`crypto_pwhash_str_verify\`).
2. \`open\` not checked → \`read(-1, …)\` fails → **key stays uninitialised** but the function may still return 1.
3. \`read\` not checked: partial read / EINTR / error not handled; magic number 32 (the caller's buffer size is unknown — pass a length).
4. \`memcmp(..., strlen(password))\`: comparing only \`strlen(password)\` bytes means the **empty password or any prefix ("h", "hun") is accepted**; also not constant time (timing leak).
5. \`strcpy\` into a 64-byte buffer: **stack buffer overflow** for long passwords → use length checks / \`snprintf\`, or avoid the copy.
6. \`memset\` of a dying buffer can be optimised away → \`explicit_bzero\` / \`OPENSSL_cleanse\`.
7. No error reporting — 0 means both "wrong password" and "RNG failure".

Fixed core:
\`\`\`c
if (getrandom_all(key, key_len) != 0)          /* loop + EINTR, see exercise P13 */
    return -1;
if (crypto_pwhash_str_verify(stored_hash, password, strlen(password)) != 0)
    return 0;
\`\`\``,
    rubric: R_BUGS,
  },
  {
    id: 'B2',
    title: 'HMAC with EVP_MAC',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'bugs',
    ref: 'cf. Seminar 9, example 2',
    tier: 'core',
    prompt: md`The function should return 1 iff \`tag\` is the HMAC-SHA256 of \`msg\` under the binary key \`key\` (32 random bytes). Find the bugs.
\`\`\`c
int verify(const unsigned char *key, const unsigned char *msg, size_t msg_len,
           const unsigned char *tag)
{
    unsigned char out[32];
    size_t out_len;
    EVP_MAC *mac = EVP_MAC_fetch(NULL, "HMAC", NULL);
    EVP_MAC_CTX *ctx = EVP_MAC_CTX_new(mac);
    OSSL_PARAM params[] = {
        OSSL_PARAM_utf8_string(OSSL_MAC_PARAM_DIGEST, "SHA256", 0),
    };

    EVP_MAC_init(ctx, key, strlen((const char *)key), params);
    EVP_MAC_update(ctx, msg, msg_len);
    if (!EVP_MAC_final(ctx, out, &out_len, 16))
        return 0;
    return memcmp(out, tag, out_len) == 0;
}
\`\`\``,
    solution: md`1. **\`strlen\` on a binary key**: stops at the first 0x00 byte (probability ≈ 12% that a 32-byte random key contains one) and may read past the end if there is none → wrong/short key. Pass the length explicitly.
2. **\`OSSL_PARAM_END\` missing** — OpenSSL walks past the array (undefined behaviour).
3. \`EVP_MAC_fetch\`, \`EVP_MAC_CTX_new\`, \`EVP_MAC_init\`, \`EVP_MAC_update\` not checked.
4. **Output size 16** passed to \`EVP_MAC_final\`, but HMAC-SHA256 needs 32 → final fails (function always returns 0) — pass \`sizeof(out)\`.
5. **\`memcmp\` is not constant time** → \`CRYPTO_memcmp\`; also check \`out_len == 32\`.
6. **Leaks**: \`ctx\` and \`mac\` never freed (on every call!).

Fixed version: see exercise P2 (\`hmac_sha256\` + \`hmac_verify\`).`,
    rubric: R_BUGS,
  },
  {
    id: 'B3',
    title: 'CBC encryption helper',
    examGroup: 'ENC',
    topicId: 'c2',
    category: 'bugs',
    ref: 'cf. Seminar 10, example 4',
    tier: 'core',
    prompt: md`\`\`\`c
static const unsigned char IV[16] = { 0 };

/* returns ciphertext length */
int encrypt_msg(const char *password, const char *msg, unsigned char *out /* strlen(msg) bytes */)
{
    int len;
    EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();

    EVP_EncryptInit_ex2(ctx, EVP_aes_256_cbc(), (const unsigned char *)password, IV, NULL);
    EVP_EncryptUpdate(ctx, out, &len, (const unsigned char *)msg, strlen(msg));
    EVP_EncryptFinal_ex(ctx, out, &len);
    return len;
}
\`\`\`
Find the bugs and explain the security impact of each.`,
    solution: md`1. **Password used as the key**: AES-256 reads 32 bytes from the password pointer → out-of-bounds read, low-entropy key. Derive the key with PBKDF2/Argon2 and a random salt.
2. **Constant (zero) IV**: CBC needs a fresh unpredictable IV per message; with a fixed IV equal message prefixes give equal ciphertexts. Generate with \`RAND_bytes\` and output it with the ciphertext.
3. **Output buffer too small**: the comment says \`strlen(msg)\` bytes, but padding adds 1–16 bytes → heap/stack overflow. Needs \`strlen(msg) + 16\`.
4. **Final writes to \`out\`** instead of \`out + len\` → overwrites the first block.
5. **Returned length** is only the Final part (16), not Update + Final.
6. No return value checked; \`EVP_CIPHER_CTX_new\` may return NULL.
7. **Context leaked** (\`EVP_CIPHER_CTX_free\` missing).
8. Design: no integrity (CBC) — use AES-GCM for messages.

Fix: see exercise P5 (random salt + IV, PBKDF2, correct length accounting).`,
    rubric: R_BUGS,
  },
  {
    id: 'B4',
    title: 'GCM decryption',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'bugs',
    ref: 'cf. Seminar 10, example 5',
    tier: 'core',
    prompt: md`\`\`\`c
int gcm_decrypt(const unsigned char *key, const unsigned char *iv,
                const unsigned char *ct, int ct_len, const unsigned char *tag,
                const unsigned char *aad, int aad_len, unsigned char *pt)
{
    int len, pt_len;
    EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();

    EVP_DecryptInit_ex2(ctx, EVP_aes_256_gcm(), key, iv, NULL);
    EVP_DecryptUpdate(ctx, pt, &len, ct, ct_len);
    EVP_DecryptUpdate(ctx, NULL, &len, aad, aad_len);
    pt_len = len;
    printf("Decrypted: %.*s\n", pt_len, pt);
    EVP_DecryptFinal_ex(ctx, pt + pt_len, &len);
    EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_AEAD_SET_TAG, 16, (void *)tag);
    EVP_CIPHER_CTX_free(ctx);
    return pt_len;
}
\`\`\``,
    solution: md`1. **AAD after the ciphertext**: AAD must be supplied *before* any ciphertext. OpenSSL rejects this late AAD call (returns 0, sets \`len = 0\`) — unchecked, so \`pt_len\` becomes 0 and the AAD is never authenticated.
2. **Tag set after Final** → the tag is never checked (Final fails or verifies nothing); must be set before \`EVP_DecryptFinal_ex\`.
3. **Return value of Final ignored** → forged ciphertexts are accepted. Return -1 if Final ≠ 1.
4. **Plaintext printed before authentication** (release of unverified plaintext).
5. No other return values checked, NULL context not handled.

Correct order: Init → Update(NULL, aad) → Update(pt, ct) → SET_TAG → Final (check == 1) → only then use \`pt\`. See exercise P9.`,
    rubric: R_BUGS,
  },
  {
    id: 'B5',
    title: 'PBKDF2 parameters',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'bugs',
    ref: 'cf. Seminar 9, example 3',
    tier: 'extra',
    prompt: md`\`\`\`c
int derive(const char *pw, unsigned char key[32])
{
    int iter = 1000;
    unsigned char salt[16];
    EVP_KDF *kdf = EVP_KDF_fetch(NULL, "PBKDF2", NULL);
    EVP_KDF_CTX *kctx = EVP_KDF_CTX_new(kdf);
    OSSL_PARAM p[] = {
        OSSL_PARAM_octet_string(OSSL_KDF_PARAM_PASSWORD, (void *)pw, strlen(pw)),
        OSSL_PARAM_octet_string(OSSL_KDF_PARAM_SALT, salt, sizeof(salt)),
        OSSL_PARAM_ulong(OSSL_KDF_PARAM_ITER, &iter),
        OSSL_PARAM_utf8_string(OSSL_KDF_PARAM_DIGEST, "MD5", 0),
        OSSL_PARAM_END
    };
    return EVP_KDF_derive(kctx, key, 32, p);
}
\`\`\``,
    solution: md`1. **Salt uninitialised** (random stack garbage) and not returned/stored → the same password gives unpredictable keys and decryption later is impossible. Generate it with \`RAND_bytes\` when creating, read it from the file header when re-deriving.
2. **Type mismatch**: \`OSSL_PARAM_ulong\` with an \`int\` variable → OpenSSL reads 8 bytes from a 4-byte object. Use \`unsigned int\` + \`OSSL_PARAM_uint\` (or \`unsigned long\` + \`OSSL_PARAM_ulong\`).
3. **1000 iterations is far too low** for PBKDF2-SHA256 today (hundreds of thousands are recommended), or better Argon2id.
4. **MD5** as the PRF — use SHA-256 (MD5 is broken for collisions and a poor modern choice).
5. Fetch/CTX not checked; **leaks** (no \`EVP_KDF_CTX_free\`, \`EVP_KDF_free\`).
6. Returns OpenSSL convention (1 = ok) — fine if documented, but callers often assume 0 = ok.`,
    rubric: R_BUGS,
  },
  {
    id: 'B6',
    title: 'TLS client configuration',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'bugs',
    ref: 'cf. Seminar 10, example 8',
    tier: 'extra',
    prompt: md`\`\`\`c
SSL_CTX *ctx = SSL_CTX_new(TLS_client_method());
SSL_CTX_set_verify(ctx, SSL_VERIFY_NONE, NULL);
BIO *bio = BIO_new_ssl_connect(ctx);
BIO_set_conn_hostname(bio, "bank.example:https");
BIO_do_connect(bio);
BIO_puts(bio, "GET / HTTP/1.1\r\nHost: bank.example\r\n\r\n");
\`\`\`
Why is this connection not secure, and what must be added?`,
    solution: md`- \`SSL_VERIFY_NONE\`: any certificate (self-signed by an attacker) is accepted → trivial **man-in-the-middle**. Use \`SSL_VERIFY_PEER\` and load trust anchors with \`SSL_CTX_set_default_verify_paths\`.
- No **hostname verification**: add \`BIO_get_ssl(bio, &ssl); SSL_set1_host(ssl, "bank.example")\` — otherwise any valid certificate for another domain passes.
- No **SNI**: \`SSL_set_tlsext_host_name(ssl, "bank.example")\` (server may present the wrong certificate).
- No check of \`BIO_do_connect\`/\`BIO_do_handshake\` and \`SSL_get_verify_result(ssl) == X509_V_OK\`.
- Optionally \`SSL_CTX_set_min_proto_version(ctx, TLS1_2_VERSION)\`; check \`SSL_CTX_new\` for NULL; free with \`BIO_free_all\` + \`SSL_CTX_free\`.`,
    rubric: R_BUGS,
  },
];
