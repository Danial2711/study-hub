/**
 * Original midterm-style programming tasks. Every solution was compiled with
 * `gcc -Wall -Wextra -Werror` and checked against standard test vectors.
 */
import type { Exercise } from '../../../platform/types';
import { md } from '../md';

const R_CODE = ['Compiles cleanly with -Wall -Wextra', 'Correct API call sequence', 'Every return value checked (right convention for the library)', 'Correct buffer sizes / length accounting', 'Resources freed and secrets wiped on all paths', 'Output verified against a test vector or round trip'];

export const code: Exercise[] = [
  {
    id: 'P0',
    title: '★ Likely midterm: AES-GCM file encryption, streaming, stored nonce + AAD',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'code',
    ref: 'cf. Seminar 1, Task 10 (same task in Python) + Seminar 10, example 5',
    tier: 'core',
    prompt: md`Seminar 1 asked for this in Python; now do it in C with OpenSSL EVP.
1. Write a function that reads a file and encrypts it with **AES-192-GCM**. The key must come from a CSPRNG (\`RAND_bytes\`), not from a "generate key" helper. Store the **nonce and the additional data in the output file** together with the ciphertext (you choose the layout).
2. Write a function that decrypts it. It takes the additional data as an argument and must **fail with an error if it differs** from the one used for encryption.
3. Both must work for files **larger than RAM** (constant memory).
Question: why does your solution work for large files, and what must the decryptor do with plaintext it has already written when the tag check fails?`,
    hints: [
      md`AES-192 → 24-byte key, cipher name \`"AES-192-GCM"\`; 12-byte nonce from \`RAND_bytes\`, never reused with the same key.`,
      md`Layout idea: \`aad_len(2) ‖ aad ‖ nonce(12) ‖ ciphertext ‖ tag(16)\`. Encrypt: write the header, stream \`EncryptUpdate\` chunks, then Final and append the tag.`,
      md`Decrypt: the tag is at the **end** but must be set before Final — \`fseeko(in, -16, SEEK_END)\`, read it, seek back to the ciphertext start, then stream exactly \`end − start\` bytes.`,
      md`AAD goes in with \`Update(ctx, NULL, &len, aad, aad_len)\` before the data; a different AAD simply makes \`DecryptFinal_ex\` fail.`,
      md`Write the plaintext to \`OUT.part\` and \`rename\` it only after Final returned 1; delete it otherwise.`,
    ],
    solution: md`\`\`\`c
/* gcmfile keygen KEYFILE
 * gcmfile enc KEYFILE AAD IN OUT
 * gcmfile dec KEYFILE AAD IN OUT
 *
 * AES-192-GCM, streaming (constant memory, works for files larger than RAM).
 * OUT format: aad_len (2 bytes, big endian) || aad || nonce (12) || ciphertext || tag (16)
 * The stored AAD is informative; dec authenticates with the AAD given on the
 * command line, so a different AAD makes the tag check fail. */
#define _FILE_OFFSET_BITS 64
#include <stdio.h>
#include <string.h>
#include <openssl/evp.h>
#include <openssl/rand.h>
#include <openssl/crypto.h>
#include <openssl/err.h>

#define KEY_LEN 24          /* AES-192 */
#define NONCE_LEN 12
#define TAG_LEN 16
#define CHUNK 65536

static int read_key(const char *path, unsigned char key[KEY_LEN])
{
	FILE *f = fopen(path, "rb");
	int ok = f && fread(key, 1, KEY_LEN, f) == KEY_LEN;
	if (f)
		fclose(f);
	return ok;
}

static int keygen(const char *path)
{
	unsigned char key[KEY_LEN];
	FILE *f = NULL;
	int ok = RAND_bytes(key, sizeof(key)) == 1 &&      /* CSPRNG, not a library keygen */
		 (f = fopen(path, "wb")) != NULL &&
		 fwrite(key, 1, sizeof(key), f) == sizeof(key);
	if (f && fclose(f))
		ok = 0;
	OPENSSL_cleanse(key, sizeof(key));
	return ok ? 0 : 1;
}

static int encrypt_file(const unsigned char *key, const char *aad, FILE *in, FILE *out)
{
	unsigned char nonce[NONCE_LEN], tag[TAG_LEN], buf[CHUNK], obuf[CHUNK];
	size_t aad_len = strlen(aad), n;
	unsigned char hdr[2] = { (unsigned char)(aad_len >> 8), (unsigned char)aad_len };
	int len, ok = 0;
	EVP_CIPHER *c = NULL;
	EVP_CIPHER_CTX *ctx = NULL;

	if (aad_len > 0xffff || RAND_bytes(nonce, sizeof(nonce)) != 1)
		goto out;
	if (fwrite(hdr, 1, 2, out) != 2 || fwrite(aad, 1, aad_len, out) != aad_len ||
	    fwrite(nonce, 1, sizeof(nonce), out) != sizeof(nonce))
		goto out;
	if (!(c = EVP_CIPHER_fetch(NULL, "AES-192-GCM", NULL)) || !(ctx = EVP_CIPHER_CTX_new()))
		goto out;
	if (EVP_EncryptInit_ex2(ctx, c, key, nonce, NULL) != 1)
		goto out;
	if (aad_len && EVP_EncryptUpdate(ctx, NULL, &len, (const unsigned char *)aad, (int)aad_len) != 1)
		goto out;
	while ((n = fread(buf, 1, sizeof(buf), in)) > 0) {
		if (EVP_EncryptUpdate(ctx, obuf, &len, buf, (int)n) != 1 ||
		    fwrite(obuf, 1, (size_t)len, out) != (size_t)len)
			goto out;
	}
	if (ferror(in) || EVP_EncryptFinal_ex(ctx, obuf, &len) != 1)
		goto out;
	if (EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_AEAD_GET_TAG, TAG_LEN, tag) != 1 ||
	    fwrite(tag, 1, TAG_LEN, out) != TAG_LEN)
		goto out;
	ok = 1;
out:
	EVP_CIPHER_CTX_free(ctx);
	EVP_CIPHER_free(c);
	return ok;
}

static int decrypt_file(const unsigned char *key, const char *aad, FILE *in, FILE *out)
{
	unsigned char hdr[2], nonce[NONCE_LEN], tag[TAG_LEN], buf[CHUNK], obuf[CHUNK];
	size_t stored_aad_len, aad_len = strlen(aad), n;
	off_t start, end, remaining;
	int len, ok = 0;
	EVP_CIPHER *c = NULL;
	EVP_CIPHER_CTX *ctx = NULL;

	if (fread(hdr, 1, 2, in) != 2)
		goto out;
	stored_aad_len = ((size_t)hdr[0] << 8) | hdr[1];
	if (fseeko(in, (off_t)stored_aad_len, SEEK_CUR) ||        /* skip stored AAD */
	    fread(nonce, 1, NONCE_LEN, in) != NONCE_LEN)
		goto out;
	/* ciphertext = everything between the nonce and the final 16-byte tag */
	if ((start = ftello(in)) < 0 || fseeko(in, -TAG_LEN, SEEK_END) ||
	    (end = ftello(in)) < start || fread(tag, 1, TAG_LEN, in) != TAG_LEN ||
	    fseeko(in, start, SEEK_SET))
		goto out;
	remaining = end - start;

	if (!(c = EVP_CIPHER_fetch(NULL, "AES-192-GCM", NULL)) || !(ctx = EVP_CIPHER_CTX_new()))
		goto out;
	if (EVP_DecryptInit_ex2(ctx, c, key, nonce, NULL) != 1)
		goto out;
	if (aad_len && EVP_DecryptUpdate(ctx, NULL, &len, (const unsigned char *)aad, (int)aad_len) != 1)
		goto out;
	while (remaining > 0) {
		n = remaining > (off_t)sizeof(buf) ? sizeof(buf) : (size_t)remaining;
		if (fread(buf, 1, n, in) != n)
			goto out;
		if (EVP_DecryptUpdate(ctx, obuf, &len, buf, (int)n) != 1 ||
		    fwrite(obuf, 1, (size_t)len, out) != (size_t)len)
			goto out;
		remaining -= (off_t)n;
	}
	if (EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_AEAD_SET_TAG, TAG_LEN, tag) != 1)
		goto out;
	if (EVP_DecryptFinal_ex(ctx, obuf, &len) != 1) {
		fprintf(stderr, "authentication failed: wrong key/AAD or modified file\n");
		goto out;
	}
	ok = 1;
out:
	EVP_CIPHER_CTX_free(ctx);
	EVP_CIPHER_free(c);
	return ok;
}

int main(int argc, char *argv[])
{
	unsigned char key[KEY_LEN];
	char tmp[4096];
	FILE *in = NULL, *out = NULL;
	int enc, ok = 0;

	if (argc == 3 && !strcmp(argv[1], "keygen"))
		return keygen(argv[2]);
	if (argc != 6 || (strcmp(argv[1], "enc") && strcmp(argv[1], "dec"))) {
		fprintf(stderr, "usage: %s keygen KEY | enc|dec KEY AAD IN OUT\n", argv[0]);
		return 1;
	}
	enc = !strcmp(argv[1], "enc");
	/* write to a temporary file; publish it only if everything (incl. the tag) is OK */
	if (snprintf(tmp, sizeof(tmp), "%s.part", argv[5]) >= (int)sizeof(tmp))
		return 1;
	if (!read_key(argv[2], key) || !(in = fopen(argv[4], "rb")) || !(out = fopen(tmp, "wb")))
		goto done;
	ok = enc ? encrypt_file(key, argv[3], in, out) : decrypt_file(key, argv[3], in, out);
done:
	OPENSSL_cleanse(key, sizeof(key));
	if (in)
		fclose(in);
	if (out && fclose(out))
		ok = 0;
	if (ok && rename(tmp, argv[5]))
		ok = 0;
	if (!ok) {
		if (out)
			remove(tmp);
		ERR_print_errors_fp(stderr);
		fprintf(stderr, "%s failed\n", enc ? "encryption" : "decryption");
	}
	return ok ? 0 : 1;
}
\`\`\`
Test:
\`\`\`
gcc -Wall -Wextra -O2 gcmfile.c -o gcmfile -lcrypto
./gcmfile keygen k.bin
./gcmfile enc k.bin "alice.txt v1" alice.txt alice_enc.txt
./gcmfile dec k.bin "alice.txt v1" alice_enc.txt out.txt     # ok
./gcmfile dec k.bin "alice.txt v2" alice_enc.txt out.txt     # authentication failed, exit 1
\`\`\`
(Verified with a 50 MB file and cross-checked by decrypting with Python \`AESGCM\`.)

**Why it scales:** the file is processed in fixed 64 KiB chunks; GCM is a stream mode (CTR + GHASH), so each \`Update\` outputs as many bytes as it gets and the state is constant-size. Memory use does not depend on the file size.

**Unverified plaintext:** \`DecryptUpdate\` releases plaintext *before* the tag is checked at the end. A streaming decryptor must therefore not treat the output as valid until Final succeeds — here it goes to a temporary file that is deleted on failure and renamed only on success. (Alternatives: two passes — verify first, decrypt second — or chunked AEAD formats with a tag per chunk.)

**Why store the AAD?** It is authenticated, not encrypted: it records context (file name, version) in clear. The decryptor still uses the AAD *supplied by the caller*, so a mismatch is detected cryptographically, not by a string comparison. Also mention: the key file must be protected; a nonce must never repeat for the same key (random 96-bit nonces are fine for a moderate number of files).`,
    rubric: ['Key from RAND_bytes (24 bytes), nonce 12 bytes random', 'Nonce + AAD stored in the output file, documented layout', 'AAD passed with Update(ctx, NULL, …) on both sides', 'Tag read before DecryptFinal (seek to end) and set with SET_TAG', 'Streaming in fixed chunks (no whole-file buffers)', 'Wrong AAD / tampering → error + non-zero exit, unverified output discarded', 'All return values checked, contexts freed, key wiped', 'Explanation of why it works for large files'],
  },
  {
    id: 'P1',
    title: 'Streaming SHA-256 of a file',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'code',
    ref: 'cf. Seminar 9, example 2',
    tier: 'core',
    prompt: md`Write \`sha256file FILE\` in C with OpenSSL 3 that prints the SHA-256 of the file in lowercase hex, exactly like the first column of \`sha256sum\`. The file may be larger than memory. Use \`EVP_MD_fetch\`, check every call, print OpenSSL errors and return a non-zero exit code on failure.`,
    hints: [md`Read with \`fread\` into a 4 KiB buffer and call \`EVP_DigestUpdate\` per chunk.`, md`\`EVP_MAX_MD_SIZE\` is a safe digest buffer size; Final reports the real length.`, md`Test: \`printf abc > a; ./sha256file a\` must print \`ba7816bf…20015ad\`.`],
    solution: md`\`\`\`c
#include <openssl/evp.h>
#include <openssl/err.h>
#include <stdio.h>
#include <stddef.h>
static void hex(const unsigned char *b, size_t n)
{
	for (size_t i = 0; i < n; i++)
		printf("%02x", b[i]);
	printf("\n");
}

int main(int argc, char *argv[])
{
	unsigned char buf[4096], md[EVP_MAX_MD_SIZE];
	unsigned int md_len = 0;
	size_t n;
	int ret = 1;
	FILE *f = NULL;
	EVP_MD *sha = NULL;
	EVP_MD_CTX *ctx = NULL;

	if (argc != 2) {
		fprintf(stderr, "usage: %s FILE\n", argv[0]);
		return 1;
	}
	if (!(f = fopen(argv[1], "rb")))
		goto out;
	if (!(sha = EVP_MD_fetch(NULL, "SHA256", NULL)))
		goto out;
	if (!(ctx = EVP_MD_CTX_new()))
		goto out;
	if (EVP_DigestInit_ex2(ctx, sha, NULL) != 1)
		goto out;
	while ((n = fread(buf, 1, sizeof(buf), f)) > 0)
		if (EVP_DigestUpdate(ctx, buf, n) != 1)
			goto out;
	if (ferror(f))
		goto out;
	if (EVP_DigestFinal_ex(ctx, md, &md_len) != 1)
		goto out;
	hex(md, md_len);
	ret = 0;
out:
	if (ret)
		ERR_print_errors_fp(stderr);
	EVP_MD_CTX_free(ctx);
	EVP_MD_free(sha);
	if (f)
		fclose(f);
	return ret;
}
\`\`\`
Build: \`gcc -Wall -Wextra -O2 sha256_file.c -o sha256file -lcrypto\`. Compare with \`sha256sum FILE\`. Points often lost: \`%s\` instead of hex, forgetting \`ferror\`, not freeing the fetched \`EVP_MD\`.`,
    rubric: R_CODE,
  },
  {
    id: 'P2',
    title: 'HMAC-SHA256 with constant-time verification',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'code',
    ref: 'cf. Seminar 9, example 2',
    tier: 'core',
    prompt: md`Implement two functions with OpenSSL 3 \`EVP_MAC\`:
- \`int hmac_sha256(key, key_len, msg, msg_len, out[32])\` returning 1 on success;
- \`int hmac_verify(key, key_len, msg, msg_len, tag[32])\` returning 1 iff the tag is valid, using a constant-time comparison.

Test with RFC 4231 test case 2 (key "Jefe", message "what do ya want for nothing?") and show that a tag with one flipped bit is rejected.`,
    hints: [md`The digest goes in an \`OSSL_PARAM\` array: \`OSSL_PARAM_utf8_string(OSSL_MAC_PARAM_DIGEST, "SHA256", 0)\`.`, md`\`EVP_MAC_final(ctx, out, &outlen, sizeof_out)\`.`, md`Compare with \`CRYPTO_memcmp\`, wipe the recomputed tag.`],
    solution: md`\`\`\`c
#include <string.h>
#include <openssl/evp.h>
#include <openssl/core_names.h>
#include <openssl/crypto.h>
#include <stdio.h>
#include <stddef.h>
static void hex(const unsigned char *b, size_t n)
{
	for (size_t i = 0; i < n; i++)
		printf("%02x", b[i]);
	printf("\n");
}

/* Returns 1 on success, 0 on error. */
static int hmac_sha256(const unsigned char *key, size_t key_len,
		       const unsigned char *msg, size_t msg_len,
		       unsigned char out[32])
{
	int ok = 0;
	size_t out_len = 0;
	EVP_MAC *mac = NULL;
	EVP_MAC_CTX *ctx = NULL;
	OSSL_PARAM params[] = {
		OSSL_PARAM_utf8_string(OSSL_MAC_PARAM_DIGEST, "SHA256", 0),
		OSSL_PARAM_END
	};

	if (!(mac = EVP_MAC_fetch(NULL, "HMAC", NULL)))
		goto out;
	if (!(ctx = EVP_MAC_CTX_new(mac)))
		goto out;
	if (EVP_MAC_init(ctx, key, key_len, params) != 1)
		goto out;
	if (EVP_MAC_update(ctx, msg, msg_len) != 1)
		goto out;
	if (EVP_MAC_final(ctx, out, &out_len, 32) != 1 || out_len != 32)
		goto out;
	ok = 1;
out:
	EVP_MAC_CTX_free(ctx);
	EVP_MAC_free(mac);
	return ok;
}

/* 1 = valid tag, 0 = invalid or error */
static int hmac_verify(const unsigned char *key, size_t key_len,
		       const unsigned char *msg, size_t msg_len,
		       const unsigned char tag[32])
{
	unsigned char t[32];
	int ok = hmac_sha256(key, key_len, msg, msg_len, t) &&
		 CRYPTO_memcmp(t, tag, 32) == 0;
	OPENSSL_cleanse(t, sizeof(t));
	return ok;
}

int main(void)
{
	const char *key = "Jefe", *msg = "what do ya want for nothing?";
	unsigned char tag[32];

	if (!hmac_sha256((const unsigned char *)key, strlen(key),
			 (const unsigned char *)msg, strlen(msg), tag))
		return 1;
	hex(tag, 32);
	printf("verify good: %d\n", hmac_verify((const unsigned char *)key, 4,
		(const unsigned char *)msg, strlen(msg), tag));
	tag[0] ^= 1;
	printf("verify bad:  %d\n", hmac_verify((const unsigned char *)key, 4,
		(const unsigned char *)msg, strlen(msg), tag));
	return 0;
}
\`\`\`
Expected output: \`5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843\`, \`verify good: 1\`, \`verify bad: 0\`.`,
    rubric: R_CODE,
  },
  {
    id: 'P3',
    title: 'PBKDF2-HMAC-SHA256 with EVP_KDF',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'code',
    ref: 'cf. Seminar 9, example 3',
    tier: 'core',
    prompt: md`Write \`int pbkdf2_sha256(const char *pw, const unsigned char *salt, size_t salt_len, unsigned int iter, unsigned char *key, size_t key_len)\` using \`EVP_KDF\` (OpenSSL 3). Print the 32-byte keys for password "password", salt "salt" and 1 and 4096 iterations.`,
    hints: [md`Params: \`OSSL_KDF_PARAM_PASSWORD\`, \`OSSL_KDF_PARAM_SALT\` (octet strings), \`OSSL_KDF_PARAM_ITER\` (\`OSSL_PARAM_uint\` with \`&iter\`), \`OSSL_KDF_PARAM_DIGEST\`.`, md`Include \`<openssl/params.h>\` — without it the \`OSSL_PARAM_*\` macros are undeclared.`],
    solution: md`\`\`\`c
#include <string.h>
#include <openssl/kdf.h>
#include <openssl/core_names.h>
#include <openssl/params.h>
#include <stdio.h>
#include <stddef.h>
static void hex(const unsigned char *b, size_t n)
{
	for (size_t i = 0; i < n; i++)
		printf("%02x", b[i]);
	printf("\n");
}

static int pbkdf2_sha256(const char *pw, const unsigned char *salt, size_t salt_len,
			 unsigned int iter, unsigned char *key, size_t key_len)
{
	int ok = 0;
	EVP_KDF *kdf = NULL;
	EVP_KDF_CTX *ctx = NULL;
	OSSL_PARAM params[] = {
		OSSL_PARAM_octet_string(OSSL_KDF_PARAM_PASSWORD, (void *)pw, strlen(pw)),
		OSSL_PARAM_octet_string(OSSL_KDF_PARAM_SALT, (void *)salt, salt_len),
		OSSL_PARAM_uint(OSSL_KDF_PARAM_ITER, &iter),
		OSSL_PARAM_utf8_string(OSSL_KDF_PARAM_DIGEST, "SHA256", 0),
		OSSL_PARAM_END
	};

	if (!(kdf = EVP_KDF_fetch(NULL, "PBKDF2", NULL)))
		goto out;
	if (!(ctx = EVP_KDF_CTX_new(kdf)))
		goto out;
	ok = EVP_KDF_derive(ctx, key, key_len, params) == 1;
out:
	EVP_KDF_CTX_free(ctx);
	EVP_KDF_free(kdf);
	return ok;
}

int main(void)
{
	unsigned char key[32];
	if (!pbkdf2_sha256("password", (const unsigned char *)"salt", 4, 1, key, sizeof(key)))
		return 1;
	hex(key, sizeof(key));
	if (!pbkdf2_sha256("password", (const unsigned char *)"salt", 4, 4096, key, sizeof(key)))
		return 1;
	hex(key, sizeof(key));
	return 0;
}
\`\`\`
Expected: \`120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b\` (1 iteration) and \`c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a\` (4096). Cross-check: \`openssl kdf -keylen 32 -kdfopt digest:SHA256 -kdfopt pass:password -kdfopt salt:salt -kdfopt iter:4096 PBKDF2\`.`,
    rubric: R_CODE,
  },
  {
    id: 'P4',
    title: 'The same in libgcrypt',
    examGroup: 'PRIM',
    topicId: 'c1',
    category: 'code',
    ref: 'cf. Seminar 9, examples 1–3 (gcrypt)',
    tier: 'extra',
    prompt: md`With libgcrypt: initialise the library correctly, print SHA-256("abc"), derive PBKDF2-SHA256("password", "salt", 1 iteration, 32 bytes) and fill a buffer with strong random bytes. Print gcrypt's error text if a call fails.`,
    hints: [md`\`gcry_check_version\` must be the first call, then \`gcry_control(GCRYCTL_INITIALIZATION_FINISHED, 0)\`.`, md`\`gcry_md_hash_buffer\` is the one-shot hash; \`gcry_kdf_derive\` returns a \`gcry_error_t\` (0 = ok).`],
    solution: md`\`\`\`c
#include <string.h>
#include <gcrypt.h>
#include <stdio.h>
#include <stddef.h>
static void hex(const unsigned char *b, size_t n)
{
	for (size_t i = 0; i < n; i++)
		printf("%02x", b[i]);
	printf("\n");
}
int main(void)
{
	unsigned char out[32], key[32];
	gcry_error_t err;
	if (!gcry_check_version(GCRYPT_VERSION))      /* must be first call */
		return 1;
	gcry_control(GCRYCTL_INITIALIZATION_FINISHED, 0);
	gcry_md_hash_buffer(GCRY_MD_SHA256, out, "abc", 3);   /* one-shot */
	hex(out, 32);
	err = gcry_kdf_derive("password", 8, GCRY_KDF_PBKDF2, GCRY_MD_SHA256,
			      "salt", 4, 1, sizeof(key), key);
	if (err) {
		fprintf(stderr, "%s/%s\n", gcry_strsource(err), gcry_strerror(err));
		return 1;
	}
	hex(key, 32);
	gcry_randomize(key, sizeof(key), GCRY_STRONG_RANDOM);
	return 0;
}
\`\`\`
Build with \`-lgcrypt\`. Both outputs must match the OpenSSL versions (P1/P3 test vectors).`,
    rubric: R_CODE,
  },
  {
    id: 'P5',
    title: 'Password-based file encryption tool (AES-256-CBC + PBKDF2)',
    examGroup: 'ENC',
    topicId: 'c2',
    category: 'code',
    ref: 'cf. Seminar 9 example 3 + Seminar 10 example 4',
    tier: 'core',
    prompt: md`Write \`pwenc enc|dec PASSWORD IN OUT\`:
- **enc**: random 16-byte salt and IV; key = PBKDF2-HMAC-SHA256(password, salt, 600 000 iterations, 32 bytes); output file = \`salt ‖ iv ‖ AES-256-CBC ciphertext\` (PKCS#7 padding).
- **dec**: read salt and IV from the file, derive the key, decrypt; report "wrong password?" if Final fails and return 1.
Stream the data (files may be large). Check every call, free everything, wipe the key. Then answer: does a successful decryption prove the password was right and the file untouched?`,
    hints: [md`\`EVP_CipherInit_ex2(ctx, cipher, key, iv, enc, NULL)\` lets one loop do both directions.`, md`Output buffer for each Update: chunk size + 16.`, md`Verify interoperability: derive the key with \`openssl kdf\` and decrypt the body with \`openssl enc -d -aes-256-cbc -K … -iv …\`.`],
    solution: md`\`\`\`c
/* pwenc enc|dec PASSWORD IN OUT
 * File format: salt[16] || iv[16] || AES-256-CBC(PKCS#7) ciphertext
 * Key = PBKDF2-HMAC-SHA256(password, salt, 600000 iterations, 32 bytes) */
#include <string.h>
#include <openssl/evp.h>
#include <openssl/kdf.h>
#include <openssl/params.h>
#include <openssl/core_names.h>
#include <openssl/rand.h>
#include <openssl/crypto.h>
#include <openssl/err.h>

#define SALT_LEN 16
#define ITER 600000u

static int derive(const char *pw, const unsigned char *salt, unsigned char key[32])
{
	unsigned int iter = ITER;
	int ok = 0;
	EVP_KDF *kdf = EVP_KDF_fetch(NULL, "PBKDF2", NULL);
	EVP_KDF_CTX *ctx = kdf ? EVP_KDF_CTX_new(kdf) : NULL;
	OSSL_PARAM p[] = {
		OSSL_PARAM_octet_string(OSSL_KDF_PARAM_PASSWORD, (void *)pw, strlen(pw)),
		OSSL_PARAM_octet_string(OSSL_KDF_PARAM_SALT, (void *)salt, SALT_LEN),
		OSSL_PARAM_uint(OSSL_KDF_PARAM_ITER, &iter),
		OSSL_PARAM_utf8_string(OSSL_KDF_PARAM_DIGEST, "SHA256", 0),
		OSSL_PARAM_END
	};
	if (ctx)
		ok = EVP_KDF_derive(ctx, key, 32, p) == 1;
	EVP_KDF_CTX_free(ctx);
	EVP_KDF_free(kdf);
	return ok;
}

int main(int argc, char *argv[])
{
	unsigned char salt[SALT_LEN], iv[16], key[32];
	unsigned char in[4096], out[4096 + 16];
	int enc, outl, ret = 1;
	size_t n;
	FILE *fi = NULL, *fo = NULL;
	EVP_CIPHER *aes = NULL;
	EVP_CIPHER_CTX *ctx = NULL;

	if (argc != 5 || (strcmp(argv[1], "enc") && strcmp(argv[1], "dec"))) {
		fprintf(stderr, "usage: %s enc|dec PASSWORD IN OUT\n", argv[0]);
		return 1;
	}
	enc = !strcmp(argv[1], "enc");
	if (!(fi = fopen(argv[3], "rb")) || !(fo = fopen(argv[4], "wb")))
		goto out;

	if (enc) {
		if (RAND_bytes(salt, sizeof(salt)) != 1 || RAND_bytes(iv, sizeof(iv)) != 1)
			goto out;
		if (fwrite(salt, 1, sizeof(salt), fo) != sizeof(salt) ||
		    fwrite(iv, 1, sizeof(iv), fo) != sizeof(iv))
			goto out;
	} else {
		if (fread(salt, 1, sizeof(salt), fi) != sizeof(salt) ||
		    fread(iv, 1, sizeof(iv), fi) != sizeof(iv))
			goto out; /* file too short */
	}
	if (!derive(argv[2], salt, key))
		goto out;

	if (!(aes = EVP_CIPHER_fetch(NULL, "AES-256-CBC", NULL)) ||
	    !(ctx = EVP_CIPHER_CTX_new()))
		goto out;
	if (EVP_CipherInit_ex2(ctx, aes, key, iv, enc, NULL) != 1)
		goto out;

	while ((n = fread(in, 1, sizeof(in), fi)) > 0) {
		if (EVP_CipherUpdate(ctx, out, &outl, in, (int)n) != 1)
			goto out;
		if (fwrite(out, 1, outl, fo) != (size_t)outl)
			goto out;
	}
	if (ferror(fi))
		goto out;
	if (EVP_CipherFinal_ex(ctx, out, &outl) != 1) {
		/* decrypt: bad padding -> wrong password or corrupted file */
		fprintf(stderr, "decryption failed (wrong password?)\n");
		goto out;
	}
	if (fwrite(out, 1, outl, fo) != (size_t)outl)
		goto out;
	ret = 0;
out:
	if (ret)
		ERR_print_errors_fp(stderr);
	OPENSSL_cleanse(key, sizeof(key));
	EVP_CIPHER_CTX_free(ctx);
	EVP_CIPHER_free(aes);
	if (fi)
		fclose(fi);
	if (fo && fclose(fo))
		ret = 1;
	return ret;
}
\`\`\`
Test: \`./pwenc enc secret big.bin big.enc && ./pwenc dec secret big.enc out && cmp big.bin out\`; with a wrong password Final reports \`bad decrypt\`.

**No integrity:** a wrong password is detected only because the padding is (almost always) invalid — about 1 in 256 wrong passwords still yields "valid" padding and garbage output. An attacker can also flip bits (CBC) without detection. A real tool would use AES-GCM (tag over salt‖iv as AAD) or encrypt-then-MAC with a second derived key.`,
    rubric: R_CODE,
  },
  {
    id: 'P6',
    title: 'Exploit CTR keystream reuse',
    examGroup: 'ENC',
    topicId: 'c2',
    category: 'code',
    ref: 'cf. Seminar 10, example 6 (case 5)',
    tier: 'core',
    prompt: md`A service encrypts every message with AES-128-CTR under the same key **and the same IV**. You know one plaintext \`P1\` (32 bytes) and its ciphertext \`C1\`, and you intercept \`C2\`. Write a program that simulates the service (random key/IV, encrypt both messages) and then recovers \`P2\` using only \`P1\`, \`C1\`, \`C2\`.`,
    hints: [md`In CTR, \`C = P ⊕ KS\` and KS depends only on key and IV.`],
    solution: md`\`\`\`c
/* Same key + same IV in CTR => same keystream.
 * Knowing (p1, c1) and c2 we recover p2 = c2 ^ c1 ^ p1 without the key. */
#include <stdio.h>
#include <string.h>
#include <openssl/evp.h>
#include <openssl/rand.h>

static int ctr(const unsigned char *k, const unsigned char *iv,
	       const unsigned char *in, int n, unsigned char *out)
{
	int len, ok;
	EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();
	ok = ctx && EVP_EncryptInit_ex2(ctx, EVP_aes_128_ctr(), k, iv, NULL) == 1 &&
	     EVP_EncryptUpdate(ctx, out, &len, in, n) == 1 &&
	     EVP_EncryptFinal_ex(ctx, out + len, &len) == 1;
	EVP_CIPHER_CTX_free(ctx);
	return ok;
}

int main(void)
{
	unsigned char k[16], iv[16], c1[32], c2[32], rec[33];
	const unsigned char *p1 = (const unsigned char *)"known plaintext, 32 bytes long!!";
	const unsigned char *p2 = (const unsigned char *)"SECRET: launch code 0000-1234-99";

	if (RAND_bytes(k, 16) != 1 || RAND_bytes(iv, 16) != 1)
		return 1;
	if (!ctr(k, iv, p1, 32, c1) || !ctr(k, iv, p2, 32, c2))  /* IV reused! */
		return 1;
	for (int i = 0; i < 32; i++)
		rec[i] = c2[i] ^ c1[i] ^ p1[i];
	rec[32] = 0;
	printf("%s\n", rec);
	return 0;
}
\`\`\`
Prints \`SECRET: launch code 0000-1234-99\`. The same keystream lets the attacker *encrypt* any chosen 32-byte message as well. Fix: a unique IV/nonce per message (random 16 bytes, or nonce‖counter), and an AEAD for integrity.`,
    rubric: ['Simulation encrypts both messages with reused key+IV', 'Correct recovery formula P2 = C2 ⊕ C1 ⊕ P1', 'Explains why it works and the fix', 'Return values checked', 'Clean code'],
  },
  {
    id: 'P7',
    title: 'Detect ECB-encrypted files',
    examGroup: 'ENC',
    topicId: 'c2',
    category: 'code',
    ref: 'cf. Seminar 10, example 6 (case 1)',
    tier: 'extra',
    prompt: md`Write \`ecbdetect FILE\` that reports whether a ciphertext file contains two identical 16-byte aligned blocks (a strong sign of ECB). Exit 0 if it does, 1 if not, 2 on I/O error. Test it on \`head -c 64 /dev/zero | openssl enc -aes-128-ecb -K 00112233445566778899aabbccddeeff\` and on the same data in CBC mode.`,
    solution: md`\`\`\`c
/* Report whether a file contains two equal 16-byte blocks (aligned). */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[])
{
	unsigned char *d = NULL;
	long sz;
	size_t blocks;
	FILE *f;

	if (argc != 2 || !(f = fopen(argv[1], "rb")))
		return 2;
	if (fseek(f, 0, SEEK_END) || (sz = ftell(f)) < 0 || fseek(f, 0, SEEK_SET))
		{ fclose(f); return 2; }
	if (sz && (!(d = malloc(sz)) || fread(d, 1, sz, f) != (size_t)sz))
		{ free(d); fclose(f); return 2; }
	fclose(f);
	blocks = (size_t)sz / 16;
	for (size_t i = 0; i < blocks; i++)
		for (size_t j = i + 1; j < blocks; j++)
			if (!memcmp(d + 16 * i, d + 16 * j, 16)) {
				printf("repeat: block %zu == block %zu -> likely ECB\n", i, j);
				free(d);
				return 0;
			}
	printf("no repeated blocks\n");
	free(d);
	return 1;
}
\`\`\`
ECB output repeats block 0 four times (plus a different final padding block); CBC output has no repeats because each block is chained with the previous ciphertext. For large files sort or hash the blocks instead of the quadratic loop.`,
    rubric: ['Reads the file safely (size, errors)', 'Compares aligned 16-byte blocks', 'Correct exit codes', 'Tested on ECB and CBC'],
  },
  {
    id: 'P8',
    title: 'CBC bit flipping through the IV',
    examGroup: 'ENC',
    topicId: 'c2',
    category: 'code',
    ref: 'cf. Seminar 10, example 6 (case 2)',
    tier: 'core',
    prompt: md`Encrypt \`"Pay 0100 EUR to Eve"\` with AES-128-CBC under a random key and IV. Then, **modifying only the IV**, make the receiver decrypt \`"Pay 9100 EUR to Eve"\`. Which plaintext bytes can an attacker change this way, and what would happen if they changed ciphertext byte 4 of the first block instead?`,
    solution: md`\`\`\`c
/* Change "Pay 0100 EUR to Eve" into "Pay 9100 EUR to Eve" by editing only the IV. */
#include <stdio.h>
#include <string.h>
#include <openssl/evp.h>
#include <openssl/rand.h>

static int cbc(int enc, const unsigned char *key, const unsigned char *iv,
	       const unsigned char *in, int inl, unsigned char *out)
{
	int len, total = -1;
	EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();

	if (ctx && EVP_CipherInit_ex2(ctx, EVP_aes_128_cbc(), key, iv, enc, NULL) == 1 &&
	    EVP_CipherUpdate(ctx, out, &len, in, inl) == 1) {
		total = len;
		if (EVP_CipherFinal_ex(ctx, out + total, &len) == 1)
			total += len;
		else
			total = -1;
	}
	EVP_CIPHER_CTX_free(ctx);
	return total;
}

int main(void)
{
	const char *msg = "Pay 0100 EUR to Eve";      /* byte 4 is '0' */
	unsigned char key[16], iv[16], ct[64], pt[65];
	int ct_len, pt_len;

	if (RAND_bytes(key, 16) != 1 || RAND_bytes(iv, 16) != 1)
		return 1;
	if ((ct_len = cbc(1, key, iv, (const unsigned char *)msg, (int)strlen(msg), ct)) < 0)
		return 1;

	iv[4] ^= '0' ^ '9';                            /* attacker edits the IV only */

	if ((pt_len = cbc(0, key, iv, ct, ct_len, pt)) < 0)
		return 1;
	pt[pt_len] = '\0';
	printf("%s\n", pt);                            /* Pay 9100 EUR to Eve */
	return 0;
}
\`\`\`
Only the **first block** (bytes 0–15) can be set via the IV, each bit independently: \`IV'[i] = IV[i] ⊕ P[i] ⊕ P'[i]\`. Changing \`C₁[4]\` instead would turn the whole first block into garbage and flip byte 4 of the *second* block (\`P₂ = D(C₂) ⊕ C₁\`). Decryption still succeeds — CBC has no integrity.`,
    rubric: ['Correct encryption/decryption with EVP', 'Correct XOR on the right IV byte', 'Explains first-block-only effect', 'Explains effect of changing C1 (garbage + next block flip)'],
  },
  {
    id: 'P9',
    title: 'AES-256-GCM with AAD and tag verification',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'code',
    ref: 'cf. Seminar 10, example 5',
    tier: 'core',
    prompt: md`Implement \`gcm_encrypt(key, iv12, aad, aad_len, pt, pt_len, ct, tag16)\` and \`gcm_decrypt(…)\` with EVP, returning the output length or -1. Show (a) the NIST test case "all-zero 256-bit key, all-zero IV, empty plaintext" gives tag \`530f8afbc74536b9a963b4f1c4cb738b\`, (b) a random key/IV round trip, (c) that a modified ciphertext byte **and** a modified AAD are both rejected.`,
    hints: [md`AAD: \`EVP_EncryptUpdate(ctx, NULL, &len, aad, aad_len)\`.`, md`Get the tag after EncryptFinal; set the expected tag before DecryptFinal.`],
    solution: md`\`\`\`c
#include <string.h>
#include <openssl/evp.h>
#include <openssl/rand.h>
#include <openssl/err.h>
#include <stdio.h>
#include <stddef.h>
static void hex(const unsigned char *b, size_t n)
{
	for (size_t i = 0; i < n; i++)
		printf("%02x", b[i]);
	printf("\n");
}

/* Returns ciphertext length (== pt_len) or -1. */
static int gcm_encrypt(const unsigned char key[32], const unsigned char iv[12],
		       const unsigned char *aad, int aad_len,
		       const unsigned char *pt, int pt_len,
		       unsigned char *ct, unsigned char tag[16])
{
	int len, ct_len = -1;
	EVP_CIPHER *c = EVP_CIPHER_fetch(NULL, "AES-256-GCM", NULL);
	EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();

	if (!c || !ctx)
		goto out;
	if (EVP_EncryptInit_ex2(ctx, c, key, iv, NULL) != 1)   /* default IV len = 12 */
		goto out;
	if (aad_len > 0 && EVP_EncryptUpdate(ctx, NULL, &len, aad, aad_len) != 1)
		goto out;                                     /* out == NULL -> AAD */
	if (EVP_EncryptUpdate(ctx, ct, &len, pt, pt_len) != 1)
		goto out;
	ct_len = len;
	if (EVP_EncryptFinal_ex(ctx, ct + ct_len, &len) != 1)   /* len == 0 for GCM */
		{ ct_len = -1; goto out; }
	ct_len += len;
	if (EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_AEAD_GET_TAG, 16, tag) != 1)
		ct_len = -1;                                  /* tag only AFTER Final */
out:
	EVP_CIPHER_CTX_free(ctx);
	EVP_CIPHER_free(c);
	return ct_len;
}

/* Returns plaintext length or -1 (error or authentication failure). */
static int gcm_decrypt(const unsigned char key[32], const unsigned char iv[12],
		       const unsigned char *aad, int aad_len,
		       const unsigned char *ct, int ct_len,
		       const unsigned char tag[16], unsigned char *pt)
{
	int len, pt_len = -1;
	EVP_CIPHER *c = EVP_CIPHER_fetch(NULL, "AES-256-GCM", NULL);
	EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();

	if (!c || !ctx)
		goto out;
	if (EVP_DecryptInit_ex2(ctx, c, key, iv, NULL) != 1)
		goto out;
	if (aad_len > 0 && EVP_DecryptUpdate(ctx, NULL, &len, aad, aad_len) != 1)
		goto out;
	if (EVP_DecryptUpdate(ctx, pt, &len, ct, ct_len) != 1)
		goto out;
	/* expected tag must be set BEFORE Final */
	if (EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_AEAD_SET_TAG, 16, (void *)tag) != 1)
		goto out;
	if (EVP_DecryptFinal_ex(ctx, pt + len, &pt_len) != 1) {  /* tag check */
		pt_len = -1;
		goto out;
	}
	pt_len += len;
out:
	EVP_CIPHER_CTX_free(ctx);
	EVP_CIPHER_free(c);
	return pt_len;
}

int main(void)
{
	unsigned char key[32], iv[12], tag[16], ct[64], pt[64];
	const char *msg = "attack at dawn", *aad = "header-v1";
	int n;

	/* NIST GCM test case 13: zero key, zero IV, empty pt -> tag 530f8afbc74536b9a963b4f1c4cb738b */
	memset(key, 0, 32); memset(iv, 0, 12);
	if (gcm_encrypt(key, iv, NULL, 0, (const unsigned char *)"", 0, ct, tag) != 0)
		return 1;
	hex(tag, 16);

	if (RAND_bytes(key, 32) != 1 || RAND_bytes(iv, 12) != 1)
		return 1;
	n = gcm_encrypt(key, iv, (const unsigned char *)aad, strlen(aad),
			(const unsigned char *)msg, strlen(msg), ct, tag);
	printf("ct len %d\n", n);
	n = gcm_decrypt(key, iv, (const unsigned char *)aad, strlen(aad), ct, n, tag, pt);
	printf("dec ok: %d '%.*s'\n", n, n, pt);
	ct[0] ^= 1;
	printf("tampered ct: %d\n", gcm_decrypt(key, iv, (const unsigned char *)aad, strlen(aad), ct, (int)strlen(msg), tag, pt));
	ct[0] ^= 1;
	printf("wrong aad:   %d\n", gcm_decrypt(key, iv, (const unsigned char *)"header-v2", 9, ct, (int)strlen(msg), tag, pt));
	return 0;
}
\`\`\`
Output: the NIST tag, \`ct len 14\`, \`dec ok: 14 'attack at dawn'\`, \`tampered ct: -1\`, \`wrong aad: -1\`. In real use, generate the IV with \`RAND_bytes\` and never reuse it with the same key; send \`iv ‖ ct ‖ tag\`.`,
    rubric: R_CODE,
  },
  {
    id: 'P10',
    title: 'libsodium: AEAD and password storage',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'code',
    ref: 'cf. Seminar 9, examples 2–3 (sodium)',
    tier: 'core',
    prompt: md`With libsodium: (1) encrypt "attack at dawn" with XChaCha20-Poly1305 and associated data "header-v1", decrypt it, and show that tampering is detected; (2) encrypt it with \`crypto_secretbox_easy\`; (3) store the password "correct horse" with \`crypto_pwhash_str\` and verify a right and a wrong password. Print the relevant size constants.`,
    hints: [md`Start with \`if (sodium_init() < 0) return 1;\`.`, md`Ciphertext buffer = message length + \`crypto_aead_xchacha20poly1305_ietf_ABYTES\`.`],
    solution: md`\`\`\`c
#include <string.h>
#include <stdio.h>
#include <sodium.h>


int main(void)
{
	unsigned char key[crypto_aead_xchacha20poly1305_ietf_KEYBYTES];
	unsigned char nonce[crypto_aead_xchacha20poly1305_ietf_NPUBBYTES];
	const unsigned char *msg = (const unsigned char *)"attack at dawn";
	const unsigned char *ad = (const unsigned char *)"header-v1";
	size_t msg_len = strlen((const char *)msg), ad_len = 9;
	unsigned char ct[64], pt[64];
	unsigned long long ct_len, pt_len;
	char hash[crypto_pwhash_STRBYTES];

	if (sodium_init() < 0)          /* 0 = ok, 1 = already initialised, -1 = error */
		return 1;

	crypto_aead_xchacha20poly1305_ietf_keygen(key);
	randombytes_buf(nonce, sizeof(nonce));     /* 24-byte nonce: random is safe */

	crypto_aead_xchacha20poly1305_ietf_encrypt(ct, &ct_len, msg, msg_len,
		ad, ad_len, NULL, nonce, key);
	printf("ct_len = %llu (= %zu + %d)\n", ct_len, msg_len, crypto_aead_xchacha20poly1305_ietf_ABYTES);

	if (crypto_aead_xchacha20poly1305_ietf_decrypt(pt, &pt_len, NULL, ct, ct_len,
			ad, ad_len, nonce, key) != 0)
		printf("forged!\n");
	else
		printf("ok: %.*s\n", (int)pt_len, pt);
	ct[3] ^= 0x80;
	printf("tampered -> %d\n", crypto_aead_xchacha20poly1305_ietf_decrypt(pt, &pt_len, NULL, ct, ct_len, ad, ad_len, nonce, key));

	/* secretbox: XSalsa20-Poly1305, MAC first in output */
	{
		unsigned char k[crypto_secretbox_KEYBYTES], n[crypto_secretbox_NONCEBYTES];
		unsigned char c[crypto_secretbox_MACBYTES + 14], p[14];
		crypto_secretbox_keygen(k);
		randombytes_buf(n, sizeof(n));
		crypto_secretbox_easy(c, msg, 14, n, k);
		printf("secretbox open: %d\n", crypto_secretbox_open_easy(p, c, sizeof(c), n, k));
		sodium_memzero(k, sizeof(k));
	}

	/* password storage */
	if (crypto_pwhash_str(hash, "correct horse", 13,
			crypto_pwhash_OPSLIMIT_INTERACTIVE, crypto_pwhash_MEMLIMIT_INTERACTIVE) != 0)
		return 1;  /* out of memory */
	printf("%s\n", hash);
	printf("verify good: %d bad: %d\n",
		crypto_pwhash_str_verify(hash, "correct horse", 13),
		crypto_pwhash_str_verify(hash, "wrong horse", 11));
	printf("sizes: secretbox key %d nonce %d mac %d | aead xchacha nonce %d | auth %d | saltbytes %d | hash %d\n",
		crypto_secretbox_KEYBYTES, crypto_secretbox_NONCEBYTES, crypto_secretbox_MACBYTES,
		crypto_aead_xchacha20poly1305_ietf_NPUBBYTES, crypto_auth_BYTES, crypto_pwhash_SALTBYTES, crypto_hash_sha256_BYTES);
	printf("crypto_auth primitive: %s, pwhash primitive: %s, ALG_DEFAULT=%d ARGON2ID13=%d\n", crypto_auth_primitive(), crypto_pwhash_primitive(), crypto_pwhash_ALG_DEFAULT, crypto_pwhash_ALG_ARGON2ID13);
	sodium_memzero(key, sizeof(key));
	return 0;
}
\`\`\`
Build with \`-lsodium\`. Output: \`ct_len = 30 (= 14 + 16)\`, decryption ok, \`tampered -> -1\`, \`secretbox open: 0\`, an \`argon2id\` hash string (algorithm, memory/time cost and salt are encoded in it), \`verify good: 0 bad: -1\`, sizes (secretbox key 32, nonce 24, MAC 16; \`crypto_auth\` is \`hmacsha512256\`).`,
    rubric: R_CODE,
  },
  {
    id: 'P11',
    title: 'BIO chain: encrypt and Base64 in one stream',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'code',
    ref: 'cf. Seminar 10, example 7',
    tier: 'core',
    prompt: md`Read stdin, encrypt it with AES-256-CBC (fixed demo key/IV) and write Base64 to stdout using **only BIO filters** (no explicit EVP_Encrypt calls). The output must be identical to \`openssl enc -aes-256-cbc -K <key hex> -iv <iv hex> -a\`.`,
    hints: [md`\`BIO_push(cipher, BIO_push(b64, sink))\` — the head is where you write.`, md`Don't forget \`BIO_flush\`.`],
    solution: md`\`\`\`c
/* Encrypt stdin with AES-256-CBC and write Base64 to stdout using a BIO chain:
 *   write -> [cipher filter] -> [base64 filter] -> [stdout sink]          */
#include <stdio.h>
#include <openssl/bio.h>
#include <openssl/evp.h>
#include <openssl/err.h>

static const unsigned char KEY[32] = { 1, 2, 3 };   /* demo only */
static const unsigned char IV[16]  = { 4, 5, 6 };

int main(void)
{
	char buf[4096];
	size_t n;
	int ret = 1;
	BIO *sink = BIO_new_fp(stdout, BIO_NOCLOSE);
	BIO *b64 = BIO_new(BIO_f_base64());
	BIO *enc = BIO_new(BIO_f_cipher());
	BIO *chain = NULL;

	if (!sink || !b64 || !enc)
		goto out;
	if (BIO_set_cipher(enc, EVP_aes_256_cbc(), KEY, IV, 1) != 1)
		goto out;
	chain = BIO_push(enc, BIO_push(b64, sink));   /* enc -> b64 -> sink */
	sink = b64 = enc = NULL;                     /* chain owns them now */

	while ((n = fread(buf, 1, sizeof(buf), stdin)) > 0)
		if (BIO_write(chain, buf, (int)n) != (int)n)
			goto out;
	if (BIO_flush(chain) != 1)       /* adds padding block + final base64 line */
		goto out;
	if (!BIO_get_cipher_status(chain))
		goto out;
	ret = 0;
out:
	if (ret)
		ERR_print_errors_fp(stderr);
	BIO_free_all(chain);
	BIO_free(enc);
	BIO_free(b64);
	BIO_free(sink);
	return ret;
}
\`\`\`
Check: \`./bio_chain < f > a.b64; openssl enc -aes-256-cbc -K 0102030000…00 -iv 0405060000…00 -a < f > b.b64; cmp a.b64 b.b64\` (64 and 32 hex digits). After \`BIO_push\` the chain owns the BIOs: free only the head with \`BIO_free_all\`.`,
    rubric: ['Correct chain order (cipher before base64)', 'BIO_set_cipher with encrypt flag', 'BIO_flush before free', 'Ownership / freeing correct', 'Output matches openssl enc -a'],
  },
  {
    id: 'P12',
    title: 'Ed25519 key, PEM export, sign and verify',
    examGroup: 'AEAD',
    topicId: 'c3',
    category: 'code',
    ref: 'cf. Seminar 10, example 9',
    tier: 'extra',
    prompt: md`Generate an Ed25519 key with OpenSSL 3, write the private and public key to \`ed25519.pem\`, sign the message "pay 10 EUR to Bob", verify the signature, then flip one bit of the signature and show verification fails. Inspect the file with \`openssl pkey -in ed25519.pem -text -noout\`.`,
    hints: [md`\`EVP_PKEY_Q_keygen(NULL, NULL, "ED25519")\`.`, md`EdDSA: \`EVP_DigestSignInit(mctx, NULL, NULL, NULL, key)\` (digest NULL) and one-shot \`EVP_DigestSign\`.`],
    solution: md`\`\`\`c
#include <stdio.h>
#include <string.h>
#include <openssl/evp.h>
#include <openssl/pem.h>
#include <openssl/err.h>

int main(void)
{
	const unsigned char msg[] = "pay 10 EUR to Bob";
	unsigned char sig[64];
	size_t sig_len = sizeof(sig);
	int ret = 1;
	FILE *f = NULL;
	EVP_PKEY *key = NULL;
	EVP_MD_CTX *mctx = NULL;

	if (!(key = EVP_PKEY_Q_keygen(NULL, NULL, "ED25519")))
		goto out;
	if (!(f = fopen("ed25519.pem", "w")) ||
	    PEM_write_PrivateKey(f, key, NULL, NULL, 0, NULL, NULL) != 1 ||
	    PEM_write_PUBKEY(f, key) != 1)
		goto out;

	/* EdDSA: one-shot only, digest must be NULL */
	if (!(mctx = EVP_MD_CTX_new()) ||
	    EVP_DigestSignInit(mctx, NULL, NULL, NULL, key) != 1 ||
	    EVP_DigestSign(mctx, sig, &sig_len, msg, sizeof(msg) - 1) != 1)
		goto out;
	printf("signature: %zu bytes\n", sig_len);

	EVP_MD_CTX_free(mctx);
	if (!(mctx = EVP_MD_CTX_new()) ||
	    EVP_DigestVerifyInit(mctx, NULL, NULL, NULL, key) != 1)
		goto out;
	printf("verify: %d\n", EVP_DigestVerify(mctx, sig, sig_len, msg, sizeof(msg) - 1));
	sig[0] ^= 1;
	EVP_MD_CTX_free(mctx);
	mctx = EVP_MD_CTX_new();
	EVP_DigestVerifyInit(mctx, NULL, NULL, NULL, key);
	printf("verify tampered: %d\n", EVP_DigestVerify(mctx, sig, sig_len, msg, sizeof(msg) - 1));
	ret = 0;
out:
	if (ret)
		ERR_print_errors_fp(stderr);
	if (f)
		fclose(f);
	EVP_MD_CTX_free(mctx);
	EVP_PKEY_free(key);
	return ret;
}
\`\`\`
Output: \`signature: 64 bytes\`, \`verify: 1\`, \`verify tampered: 0\`. A new \`EVP_MD_CTX\` (or re-init) is needed for each one-shot operation.`,
    rubric: R_CODE,
  },
  {
    id: 'P13',
    title: 'Read randomness robustly without a library',
    examGroup: 'SC',
    topicId: 'c0',
    category: 'code',
    ref: 'cf. Seminar 9, example 0',
    tier: 'core',
    prompt: md`Write \`int get_random(void *buf, size_t len)\` that fills the buffer completely from the kernel CSPRNG (\`getrandom\`), handles partial results and \`EINTR\`, and returns 0/-1. Use it to print a 32-byte key in hex and wipe the key afterwards in a way the optimiser cannot remove.`,
    solution: md`\`\`\`c
#include <stdio.h>
#include <errno.h>
#include <string.h>
#include <sys/random.h>

/* Fill buf completely from the kernel CSPRNG; 0 = ok, -1 = error. */
static int get_random(void *buf, size_t len)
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

int main(void)
{
	unsigned char key[32];
	if (get_random(key, sizeof(key)) != 0) {
		perror("getrandom");
		return 1;
	}
	for (size_t i = 0; i < sizeof(key); i++)
		printf("%02x", key[i]);
	printf("\n");
	explicit_bzero(key, sizeof(key));
	return 0;
}
\`\`\`
Compile with \`-D_GNU_SOURCE\` (for \`explicit_bzero\`). With \`/dev/urandom\` the loop is the same, plus checking \`open\` and closing the descriptor.`,
    rubric: ['Loop until all bytes read', 'EINTR retried, other errors returned', 'Error reported with exit code', 'Key wiped with explicit_bzero/OPENSSL_cleanse', 'No magic numbers (sizeof)'],
  },
];
