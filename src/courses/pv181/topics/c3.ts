import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const c3: Topic = {
  id: 'c3',
  lecture: 3,
  tag: 'S10b',
  examGroup: 'AEAD',
  title: 'AEAD, BIO chains, the TLS client and asymmetric keys',
  summary: md`Authenticated encryption with AES-GCM in EVP (AAD, tag get/set, failure on Final) and with libsodium; OpenSSL's BIO I/O abstraction (source/sink vs filter, chains, flushing); the steps of a correctly verifying TLS client; generating EC/Ed25519/RSA keys, writing PEM and signing. cf. Seminar 10, examples 5, 7, 8 and 9.`,
  sections: [
    {
      id: 'gcm',
      title: 'AES-GCM with EVP',
      kind: 'concept',
      importance: 'must',
      body: md`An **AEAD** gives confidentiality *and* integrity of the ciphertext plus optional **additional authenticated data** (AAD: headers, versions, IDs — authenticated but not encrypted). GCM = CTR encryption + GHASH authentication tag.

**Encrypt**
\`\`\`c
EVP_EncryptInit_ex2(ctx, gcm, key, iv, NULL);          /* IV 12 bytes (default) */
EVP_EncryptUpdate(ctx, NULL, &len, aad, aad_len);      /* out == NULL  ->  AAD */
EVP_EncryptUpdate(ctx, ct, &len, pt, pt_len);          /* ct_len == pt_len */
EVP_EncryptFinal_ex(ctx, ct + len, &len);              /* outputs 0 bytes */
EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_AEAD_GET_TAG, 16, tag);   /* only AFTER Final */
\`\`\`
**Decrypt**
\`\`\`c
EVP_DecryptInit_ex2(ctx, gcm, key, iv, NULL);
EVP_DecryptUpdate(ctx, NULL, &len, aad, aad_len);
EVP_DecryptUpdate(ctx, pt, &len, ct, ct_len);
EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_AEAD_SET_TAG, 16, (void *)tag);  /* BEFORE Final */
if (EVP_DecryptFinal_ex(ctx, pt + len, &len) != 1)
    /* authentication failed: discard pt, report an error */;
\`\`\`
(every call checked \`!= 1\` in real code)

- The OpenSSL 3 way to get/set the tag is with params: \`OSSL_PARAM_construct_octet_string(OSSL_CIPHER_PARAM_AEAD_TAG, tag, 16)\` + \`EVP_CIPHER_CTX_get_params\` (after Final) / \`EVP_CIPHER_CTX_set_params\` (before Final), as in the seminar example. Both ways work.
- Non-default IV length: \`OSSL_CIPHER_PARAM_AEAD_IVLEN\` param in the same \`Init_ex2\` call, or \`EVP_CTRL_AEAD_SET_IVLEN\` before the IV is set. Stick to 12 bytes.
- Tag length: 16 bytes default (\`EVP_CIPHER_CTX_get_tag_length\`); shorter tags weaken forgery resistance.
- **Decrypt Update already outputs plaintext before the tag is checked.** Do not use or print it unless Final returned 1.
- **Never reuse a (key, IV) pair.** GCM nonce reuse leaks \`P1 ⊕ P2\` (it is CTR inside) **and** lets the attacker solve for the GHASH key, so they can forge tags for arbitrary messages. Random 96-bit IVs are fine up to about 2³² messages per key; otherwise use a counter.
- No padding: \`ct_len == pt_len\`; transmit \`iv ‖ ct ‖ tag\` (or \`iv ‖ tag ‖ ct\`) — the format is up to you, but both sides must agree.
- ChaCha20-Poly1305 (\`"ChaCha20-Poly1305"\`) uses exactly the same EVP calls.`,
    },
    {
      id: 'sodium-aead',
      title: 'Authenticated encryption in libsodium',
      kind: 'concept',
      importance: 'must',
      body: md`libsodium hides the low-level choices; each API has fixed sizes as constants.

| API | algorithm | nonce | notes |
|---|---|---|---|
| \`crypto_secretbox_easy(c, m, mlen, n, k)\` / \`crypto_secretbox_open_easy\` | XSalsa20-Poly1305 | 24 B | output = 16-byte MAC ‖ ciphertext; open returns -1 on forgery |
| \`crypto_aead_xchacha20poly1305_ietf_encrypt/decrypt\` | XChaCha20-Poly1305 | 24 B | with AD; **random nonces are safe** (192 bits) |
| \`crypto_aead_chacha20poly1305_ietf_*\` | ChaCha20-Poly1305 (RFC 8439) | 12 B | use a counter for nonces |
| \`crypto_aead_aes256gcm_*\` | AES-256-GCM | 12 B | only if \`crypto_aead_aes256gcm_is_available()\` (AES-NI) |

\`\`\`c
if (sodium_init() < 0) return 1;
unsigned char key[crypto_aead_xchacha20poly1305_ietf_KEYBYTES];
unsigned char nonce[crypto_aead_xchacha20poly1305_ietf_NPUBBYTES];
unsigned char ct[MSG_LEN + crypto_aead_xchacha20poly1305_ietf_ABYTES];
unsigned long long ct_len;

crypto_aead_xchacha20poly1305_ietf_keygen(key);
randombytes_buf(nonce, sizeof nonce);
crypto_aead_xchacha20poly1305_ietf_encrypt(ct, &ct_len, msg, MSG_LEN,
                                           ad, ad_len, NULL, nonce, key);
if (crypto_aead_xchacha20poly1305_ietf_decrypt(pt, &pt_len, NULL, ct, ct_len,
                                               ad, ad_len, nonce, key) != 0)
    /* forged or corrupted */;
\`\`\`
The \`NULL\` arguments are the unused "nsec" parameter. Ciphertext = message + 16-byte tag (\`_ABYTES\`).`,
    },
    {
      id: 'bio',
      title: 'BIO: OpenSSL I/O abstraction',
      kind: 'concept',
      importance: 'must',
      body: md`A **BIO** is a stream object. Two kinds:
- **source/sink** BIOs at the end of a chain: \`BIO_s_mem()\` (memory), \`BIO_s_file()\` / \`BIO_new_file(path, "rb")\` / \`BIO_new_fp(stdout, BIO_NOCLOSE)\`, \`BIO_s_fd()\`, \`BIO_s_socket()\`, \`BIO_s_connect()\`/\`BIO_s_accept()\`, \`BIO_s_null()\`.
- **filter** BIOs that transform data passing through: \`BIO_f_base64()\`, \`BIO_f_cipher()\`, \`BIO_f_md()\` (hash everything that passes), \`BIO_f_buffer()\`, \`BIO_f_ssl()\`.

Chains are built with \`BIO_push(head, next)\`, which returns \`head\`. You write to (or read from) the head; data flows toward the sink:
\`\`\`c
BIO *sink = BIO_new_fp(stdout, BIO_NOCLOSE);
BIO *b64  = BIO_new(BIO_f_base64());
BIO *enc  = BIO_new(BIO_f_cipher());
BIO_set_cipher(enc, EVP_aes_256_cbc(), key, iv, 1);      /* 1 = encrypt, 0 = decrypt */
BIO *chain = BIO_push(enc, BIO_push(b64, sink));         /* write: encrypt, then base64 */
BIO_write(chain, data, len);
BIO_flush(chain);                 /* REQUIRED: emits the padded last block and base64 tail */
BIO_free_all(chain);              /* frees every BIO in the chain */
\`\`\`
Equivalent to \`openssl enc -aes-256-cbc -K <hex> -iv <hex> -a\`.

- Forgetting \`BIO_flush\` loses the final cipher block / base64 padding — the output is truncated.
- Memory sink: \`BIO_get_mem_data(bio, &ptr)\` returns the length and a pointer into the BIO (valid until the BIO is freed). \`BIO_new_mem_buf(buf, len)\` makes a read-only source.
- When *reading* through a decrypting cipher BIO, check \`BIO_get_cipher_status(bio)\` at EOF: 0 means the final block/padding was bad.
- Base64 BIO inserts a newline every 64 characters; \`BIO_set_flags(b64, BIO_FLAGS_BASE64_NO_NL)\` disables it.
- \`BIO_free_all\` on the head frees the whole chain; don't also free the members.`,
    },
    {
      id: 'tls',
      title: 'A TLS client that actually verifies',
      kind: 'concept',
      importance: 'understand',
      body: md`Steps of the seminar's TLS client (link with \`-lssl -lcrypto\`):

1. \`SSL_CTX_new(TLS_client_method())\` — negotiates the best version; optionally \`SSL_CTX_set_min_proto_version(ctx, TLS1_2_VERSION)\`.
2. \`SSL_CTX_set_verify(ctx, SSL_VERIFY_PEER, callback_or_NULL)\` — **verify the server certificate chain**.
3. \`SSL_CTX_set_default_verify_paths(ctx)\` — trust the system CA store (or \`SSL_CTX_load_verify_locations\`).
4. \`bio = BIO_new_ssl_connect(ctx)\`, \`BIO_set_conn_hostname(bio, "host:https")\`, \`BIO_get_ssl(bio, &ssl)\`.
5. \`SSL_set_tlsext_host_name(ssl, host)\` — **SNI**, so a server hosting many sites sends the right certificate.
6. \`SSL_set1_host(ssl, host)\` — **hostname verification**: the certificate must be issued *for this name*.
7. \`BIO_do_connect\`, \`BIO_do_handshake\` (check \`<= 0\` / \`!= 1\`), then \`SSL_get_verify_result(ssl) == X509_V_OK\`.
8. \`BIO_puts\`/\`BIO_write\` the request; loop \`BIO_read\` until 0, retrying when \`BIO_should_retry(bio)\`.

Classic mistakes: \`SSL_VERIFY_NONE\` (any certificate accepted → trivial man-in-the-middle); verifying the chain but **not the hostname** (a valid certificate for *attacker.com* is accepted for *bank.com*); ignoring \`SSL_get_verify_result\`. Try the same from the shell: \`openssl s_client -connect host:443 -servername host -verify_hostname host\`.

(OpenSSL 4.0 marks \`SSL_set1_host\` as deprecated; it still works on the OpenSSL 3 systems used in the seminar.)`,
    },
    {
      id: 'keys',
      title: 'Asymmetric keys: generate, export, sign',
      kind: 'concept',
      importance: 'understand',
      body: md`OpenSSL 3 represents every asymmetric key as \`EVP_PKEY\`.

**Generate** (quick helpers):
\`\`\`c
EVP_PKEY *ec  = EVP_PKEY_Q_keygen(NULL, NULL, "EC", "P-256");
EVP_PKEY *rsa = EVP_PKEY_Q_keygen(NULL, NULL, "RSA", (size_t)3072);
EVP_PKEY *ed  = EVP_PKEY_Q_keygen(NULL, NULL, "ED25519");
\`\`\`
or the full path: \`EVP_PKEY_CTX_new_from_name(NULL, "EC", NULL)\` → \`EVP_PKEY_keygen_init\` → \`EVP_PKEY_CTX_set_params\` with \`OSSL_PKEY_PARAM_GROUP_NAME = "P-256"\` (RSA: \`OSSL_PKEY_PARAM_RSA_BITS\`; Ed25519/Ed448: no params) → \`EVP_PKEY_generate(ctx, &pkey)\`. Note the explicit \`(size_t)\` for the RSA size — the helper is variadic.

**Export**: \`PEM_write_PrivateKey(fp, pkey, NULL, NULL, 0, NULL, NULL)\` (PKCS#8, unencrypted) / \`PEM_write_PUBKEY(fp, pkey)\` (SubjectPublicKeyInfo); \`_bio_\` variants write to a BIO. Encrypt the private key file by passing a cipher and passphrase: \`PEM_write_PrivateKey(fp, pkey, EVP_aes_256_cbc(), pass, passlen, NULL, NULL)\`. Read back with \`PEM_read_PrivateKey\`. Inspect: \`openssl pkey -in key.pem -text -noout\`.

**Inspect parameters**: \`EVP_PKEY_get_bits\`, \`EVP_PKEY_get_utf8_string_param(pkey, OSSL_PKEY_PARAM_GROUP_NAME, …)\`, \`EVP_PKEY_get_octet_string_param(pkey, OSSL_PKEY_PARAM_PUB_KEY, …)\`, \`EVP_PKEY_get_bn_param(pkey, OSSL_PKEY_PARAM_PRIV_KEY, &bn)\` (free with \`BN_clear_free\`).

**Sign / verify** with \`EVP_MD_CTX\`:
- ECDSA/RSA: \`EVP_DigestSignInit(mctx, NULL, EVP_sha256(), NULL, pkey)\`, then \`EVP_DigestSignUpdate\`… \`EVP_DigestSignFinal\` (streaming), or one-shot \`EVP_DigestSign\`.
- **Ed25519/Ed448: one-shot only and the digest must be NULL**: \`EVP_DigestSignInit(mctx, NULL, NULL, NULL, pkey)\` + \`EVP_DigestSign(mctx, sig, &siglen, msg, msglen)\`. Call it first with \`sig = NULL\` to learn the size (64 bytes for Ed25519).
- \`EVP_DigestVerify\` returns **1 = valid, 0 = invalid signature, negative = error** — so \`if (EVP_DigestVerify(...))\` would accept errors as valid. Use \`== 1\`.

Sizes worth knowing: Ed25519 public key 32 B, private 32 B, signature 64 B; P-256 uncompressed public point 65 B (\`0x04 ‖ X ‖ Y\`); ECDSA P-256 signature ≈ 70–72 B in DER.`,
    },
  ],
  flashcards: [
    { id: 'c3-f1', front: md`How do you pass AAD to an EVP AEAD cipher?`, back: md`\`EVP_EncryptUpdate(ctx, NULL, &len, aad, aad_len)\` (output pointer NULL) before the plaintext; same with Decrypt.` },
    { id: 'c3-f2', front: md`When do you get / set the GCM tag?`, back: md`Encrypt: **get** after \`EncryptFinal_ex\` (\`EVP_CTRL_AEAD_GET_TAG\` or \`OSSL_CIPHER_PARAM_AEAD_TAG\` via get_params). Decrypt: **set** before \`DecryptFinal_ex\`.` },
    { id: 'c3-f3', front: md`How does GCM decryption report a forged/modified message?`, back: md`\`EVP_DecryptFinal_ex\` returns ≤ 0. Discard the plaintext already output by Update.` },
    { id: 'c3-f4', front: md`Consequences of GCM nonce reuse?`, back: md`XOR of plaintexts leaks (CTR) and the GHASH authentication key can be recovered → universal forgeries.` },
    { id: 'c3-f5', front: md`libsodium secretbox: algorithm, nonce size, output layout?`, back: md`XSalsa20-Poly1305, 24-byte nonce, output = 16-byte MAC ‖ ciphertext (\`_easy\` API); open returns -1 on forgery.` },
    { id: 'c3-f6', front: md`Why can XChaCha20-Poly1305 nonces be random?`, back: md`192-bit nonce: collisions of random nonces are negligible. With 96-bit nonces (GCM, ChaCha20-Poly1305 IETF) prefer counters / limit messages per key.` },
    { id: 'c3-f7', front: md`BIO source/sink vs filter — examples?`, back: md`Source/sink: \`BIO_s_mem\`, \`BIO_s_file\`, \`BIO_s_socket\`, \`BIO_s_connect\`, \`BIO_s_null\`. Filter: \`BIO_f_base64\`, \`BIO_f_cipher\`, \`BIO_f_md\`, \`BIO_f_buffer\`, \`BIO_f_ssl\`.` },
    { id: 'c3-f8', front: md`What does \`BIO_push(a, b)\` return and what is the data flow?`, back: md`Returns \`a\` (the head). Data written to \`a\` passes through \`a\`, then \`b\`… down to the sink.` },
    { id: 'c3-f9', front: md`Why is \`BIO_flush\` required with a cipher/base64 BIO?`, back: md`It finalises: cipher BIO writes the padded last block, base64 BIO writes the remaining characters and \`=\` padding.` },
    { id: 'c3-f10', front: md`Three things a TLS client must do to authenticate the server?`, back: md`\`SSL_VERIFY_PEER\` + trusted CA store (\`set_default_verify_paths\`); hostname check (\`SSL_set1_host\`); check \`SSL_get_verify_result == X509_V_OK\`. Plus SNI so the right cert is served.` },
    { id: 'c3-f11', front: md`Quick EC / Ed25519 / RSA key generation in OpenSSL 3?`, back: md`\`EVP_PKEY_Q_keygen(NULL,NULL,"EC","P-256")\`, \`(…,"ED25519")\`, \`(…,"RSA",(size_t)3072)\`.` },
    { id: 'c3-f12', front: md`Ed25519 signing in EVP — two special rules?`, back: md`One-shot only (\`EVP_DigestSign\`/\`EVP_DigestVerify\`, no Update) and the digest argument must be NULL.` },
    { id: 'c3-f13', front: md`\`EVP_DigestVerify\` return values?`, back: md`1 valid, 0 invalid signature, < 0 error → check \`== 1\`.` },
    { id: 'c3-f14', front: md`Write a key pair as PEM?`, back: md`\`PEM_write_PrivateKey(fp, pkey, NULL, NULL, 0, NULL, NULL)\` (pass a cipher + passphrase to encrypt it) and \`PEM_write_PUBKEY(fp, pkey)\`.` },
  ],
  quiz: [
    {
      id: 'c3-q1',
      type: 'mcq',
      difficulty: 2,
      prompt: md`In GCM decryption, you call \`EVP_DecryptFinal_ex\` first and set the expected tag afterwards. What happens?`,
      options: ['Final fails (or verifies against no/unknown tag) — the tag must be set before Final', 'It works the same, the order does not matter', 'The tag is ignored and decryption succeeds', 'OpenSSL computes the tag automatically'],
      answer: 0,
      explanation: md`Final is where the comparison happens, so the expected tag must already be in the context.`,
    },
    {
      id: 'c3-q2',
      type: 'mcq',
      difficulty: 1,
      prompt: md`How is AAD passed to \`EVP_EncryptUpdate\`?`,
      options: [md`With the output pointer set to \`NULL\`, before the plaintext`, md`Appended to the plaintext buffer`, md`As the IV`, md`Through \`EVP_CIPHER_CTX_set_padding\``],
      answer: 0,
      explanation: md`\`EVP_EncryptUpdate(ctx, NULL, &len, aad, aad_len)\`.`,
    },
    {
      id: 'c3-q3',
      type: 'numeric',
      difficulty: 1,
      prompt: md`AES-256-GCM encrypts a 100-byte message with a 16-byte tag and 12-byte IV. Ciphertext length (without IV and tag)?`,
      answer: 100,
      tolerance: 0,
      explanation: md`GCM is CTR-based: no padding. Total transmitted = 12 + 100 + 16 = 128 bytes.`,
    },
    {
      id: 'c3-q4',
      type: 'truefalse',
      difficulty: 2,
      prompt: md`It is safe to print the plaintext produced by \`EVP_DecryptUpdate\` in GCM before calling \`EVP_DecryptFinal_ex\`.`,
      answer: false,
      explanation: md`Update releases plaintext before authentication. Only after Final returns 1 is it authentic.`,
    },
    {
      id: 'c3-q5',
      type: 'mcq',
      difficulty: 2,
      prompt: md`Which libsodium API lets you safely use **random** nonces for many messages?`,
      options: [md`\`crypto_aead_xchacha20poly1305_ietf_*\``, md`\`crypto_aead_chacha20poly1305_ietf_*\``, md`\`crypto_aead_aes256gcm_*\``, 'none of them'],
      answer: 0,
      explanation: md`The X variant has a 192-bit nonce; the others have 96-bit nonces where random collisions become a concern.`,
    },
    {
      id: 'c3-q6',
      type: 'mcq',
      difficulty: 2,
      prompt: md`\`chain = BIO_push(enc, BIO_push(b64, file));\` with \`enc\` an encrypting cipher BIO. Writing "hello" to \`chain\` puts what into the file?`,
      options: ['Base64 of the AES ciphertext of "hello" (after BIO_flush)', 'AES ciphertext of the Base64 of "hello"', '"hello" in clear followed by a tag', 'Nothing until BIO_free_all'],
      answer: 0,
      explanation: md`Data flows head → sink: first encrypted by \`enc\`, then Base64-encoded by \`b64\`, then written.`,
    },
    {
      id: 'c3-q7',
      type: 'mcq',
      difficulty: 1,
      prompt: md`You forget \`BIO_flush\` before \`BIO_free_all\` in the chain above. Result?`,
      options: ['The output is truncated: the last (padded) cipher block and Base64 tail are missing', 'Nothing, free flushes automatically', 'The program crashes', 'The output is doubled'],
      answer: 0,
      explanation: md`Flush triggers the final block of the cipher filter and the final Base64 group.`,
    },
    {
      id: 'c3-q8',
      type: 'multi',
      difficulty: 2,
      prompt: md`A TLS client calls \`SSL_CTX_set_verify(ctx, SSL_VERIFY_PEER, NULL)\` and loads the system CAs, but never calls \`SSL_set1_host\`. Which statements are true? (select all)`,
      options: ['A man-in-the-middle with any valid CA-signed certificate (for their own domain) is accepted', 'Self-signed attacker certificates are rejected', 'The connection is fully secure', 'SNI is enabled automatically'],
      answer: [0, 1],
      explanation: md`The chain is verified, but nothing checks that the certificate names the host you wanted. SNI needs \`SSL_set_tlsext_host_name\`.`,
    },
    {
      id: 'c3-q9',
      type: 'mcq',
      difficulty: 2,
      prompt: md`\`if (EVP_DigestVerify(mctx, sig, siglen, msg, msglen)) puts("valid");\` — what is the bug?`,
      options: ['A negative return (error) is treated as a valid signature; compare with == 1', 'DigestVerify returns 0 on success', 'The signature must be hashed first', 'There is no bug'],
      answer: 0,
      explanation: md`1 = valid, 0 = invalid, < 0 = error.`,
    },
    {
      id: 'c3-q10',
      type: 'numeric',
      difficulty: 1,
      prompt: md`Size of an Ed25519 signature in bytes?`,
      answer: 64,
      tolerance: 0,
      explanation: md`Ed25519: 32-byte keys, 64-byte signatures.`,
    },
    {
      id: 'c3-q11',
      type: 'mcq',
      difficulty: 3,
      prompt: md`\`EVP_DigestSignInit(mctx, NULL, EVP_sha256(), NULL, ed25519_key)\` fails. Why?`,
      options: ['EdDSA hashes internally: the digest must be NULL (and only one-shot EVP_DigestSign is allowed)', 'Ed25519 keys cannot sign', 'SHA-256 is not fetched', 'The key must be converted to PEM first'],
      answer: 0,
      explanation: md`Pure EdDSA defines its own hashing (SHA-512 inside Ed25519).`,
    },
    {
      id: 'c3-q12',
      type: 'mcq',
      difficulty: 2,
      prompt: md`Which call writes an *unencrypted* PKCS#8 private key to a FILE?`,
      options: [md`\`PEM_write_PrivateKey(fp, pkey, NULL, NULL, 0, NULL, NULL)\``, md`\`PEM_write_PUBKEY(fp, pkey)\``, md`\`BIO_write(fp, pkey, sizeof(pkey))\``, md`\`EVP_PKEY_print_private(fp)\``],
      answer: 0,
      explanation: md`Passing a cipher (e.g. \`EVP_aes_256_cbc()\`) and passphrase encrypts it.`,
    },
  ],
};
