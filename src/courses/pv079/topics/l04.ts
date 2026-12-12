import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l04: Topic = {
  id: 'l04',
  lecture: 4,
  tag: 'L04',
  examGroup: 'HASH',
  title: 'Hash functions, MACs, authenticated encryption',
  summary: md`Integrity vs authenticity vs non-repudiation; what hash functions are used for; preimage, second-preimage and collision resistance (with the attack each prevents); the birthday bound; Merkle–Damgård vs sponge; length extension and chosen-prefix collisions; SHA-1, SHA-2, SHA-3/Keccak, Whirlpool; MACs (CBC-MAC, CMAC, HMAC); EtM / MtE / E&M; AEAD and the CAESAR portfolio.`,
  sections: [
    {
      id: 'goals',
      title: 'Integrity, authenticity, non-repudiation',
      kind: 'definition',
      importance: 'must',
      body: md`- **Integrity:** detect changes to the message.
- **(Origin) authenticity:** know who sent or approved it.
- **Non-repudiation:** the sender cannot later deny it, and a **third party** can verify this.

| tag | key | gives |
|---|---|---|
| hash $H(M)$ | none | integrity **only if the hash is delivered over a trusted channel** |
| MAC $\text{MAC}_K(M)$ | shared symmetric | integrity + authenticity (between the key holders) |
| signature $\text{Sig}_{sk}(M)$ | private key | integrity + authenticity + **non-repudiation** |

A MAC gives no non-repudiation: both parties hold $K$, so either could have produced the tag.

**Uses of hash functions:** commitments (publish $h$, reveal $M$ later), comparing downloads against a published hash, pre-hashing for signatures, content addressing (Git), integrity monitoring (TPM/IMA), and as a building block (HMAC, HKDF, Merkle trees, password hashing with salt and stretching).`,
    },
    {
      id: 'props',
      title: 'Security properties and why they are needed',
      kind: 'definition',
      importance: 'must',
      body: md`| property | definition | generic cost ($n$-bit hash) | attack prevented |
|---|---|---|---|
| **preimage** (one-way) | given $h$, find any $x$ with $H(x)=h$ | $2^n$ | inverting a commitment or a password hash; faking a timestamp |
| **second preimage** (weak collision) | given $x$, find $y\neq x$ with $H(y)=H(x)$ | $2^n$ | swapping an already signed or published document for another one |
| **collision** (strong collision) | find any $x\neq y$ with $H(x)=H(y)$ | $2^{n/2}$ | the attacker prepares **two** documents, gets the harmless one signed, then claims the signature is on the other |

Collision resistance ⇒ second-preimage resistance. Neither implies preimage resistance formally, but in practice preimage resistance is the hardest property to break.

**Why signatures need collision resistance:** we sign $H(M)$. If an attacker can create $M\neq M'$ with $H(M)=H(M')$ (a contract for 1 000 vs 100 000), the victim's signature on $M$ is also valid for $M'$.`,
      formulas: [
        {
          id: 'birthday-p',
          name: 'Birthday paradox',
          tex: md`p\approx1-e^{-k^2/(2N)},\quad N=2^n;\qquad k\approx1.18\sqrt N\Rightarrow p\approx\tfrac12`,
          symbols: [
            { sym: 'k', meaning: 'number of hashed values' },
            { sym: 'N', meaning: md`number of possible outputs, $2^n$` },
          ],
          intuition: md`$k$ values form about $k^2/2$ pairs, and each pair collides with probability $1/N$. With $k=\sqrt N$ you already have about $N/2$ pairs. For $k=c\sqrt N$: $c=1$ → ≈ 40 %, $c=2$ → ≈ 86 %, $c=3$ → ≈ 99 %.`,
          pitfalls: md`Design rule: choose $n$ so that $2^{n/2}$ is infeasible. A 128-bit hash gives only ~64-bit collision security, so use ≥ 256 bits.`,
        },
      ],
      viz: [{ id: 'birthday' }],
    },
    {
      id: 'constructions',
      title: 'Constructions: Merkle–Damgård, sponge, block-cipher based',
      kind: 'concept',
      importance: 'must',
      body: md`**Processing:** pad the message (including its length), start from a fixed IV, iterate a compression function $h_i=F(h_{i-1},M_i)$, finalise.

**Merkle–Damgård** (MD5, SHA-1, SHA-2): with **MD strengthening** (the length in the padding), a collision-resistant $F$ gives a collision-resistant $H$. Preimage resistance needs extra assumptions. Weaknesses:
- **length extension:** from $H(M)$ and $|M|$ you can compute $H(M\|\text{pad}(M)\|M')$ without knowing $M$, because the output is the full internal state. This breaks the MAC $H(K\|M)$.
- **collision extension:** $H(M)=H(M')$ ⇒ $H(M\|B)=H(M'\|B)$ for any $B$ (same length).
- **chosen-prefix collisions:** for given prefixes $P,P'$ find suffixes with $H(P\|S)=H(P'\|S')$. These are the practical attacks: MD5 rogue CA certificate (2008), the Flame malware, SHA-1 "Shambles" (2020, $2^{63.4}$).

**Sponge** (SHA-3/Keccak): a state of $b=r+c$ bits. **Absorb:** XOR $r$-bit blocks into the state and apply the permutation $f$. **Squeeze:** output $r$ bits at a time. The capacity part $c$ is never output directly. Generic security ≈ $c/2$ bits (indifferentiable from a random oracle up to that bound). **No length extension** (the output is not the full state), and arbitrary output length (**XOF**: SHAKE128/256). The duplex mode allows absorbing between squeezes (AEAD, PRNG).

**Block-cipher based:** compression function from a cipher, e.g. **Miyaguchi–Preneel** $H_i=E_{H_{i-1}}(M_i)\oplus M_i\oplus H_{i-1}$ (Whirlpool: AES-like 512-bit cipher, 8×8 byte state).

**Tree modes** (BLAKE3, ParallelHash): parallel hashing.`,
      viz: [{ id: 'merkleDamgard', props: { part: 'md' } }, { id: 'merkleDamgard', props: { part: 'sponge' } }],
      formulas: [
        { id: 'sponge-sec', name: 'Sponge security and rate', tex: md`b=r+c=1600,\qquad \text{security}\approx c/2`, symbols: [{ sym: 'r', meaning: 'rate: bits absorbed/squeezed per call of f' }, { sym: 'c', meaning: 'capacity: hidden part of the state' }], intuition: md`SHA3-256: $r=1088$, $c=512$, so collisions cost $2^{128}$ (the output bound) and preimages $2^{256}$. A bigger $c$ is more secure but slower (smaller $r$).`, pitfalls: md`With $c=0$ the whole state is exposed and controllable, and the security collapses (assignment 2).` },
      ],
    },
    {
      id: 'functions',
      title: 'SHA-1, SHA-2, SHA-3',
      kind: 'concept',
      importance: 'understand',
      body: md`- **SHA-1** (NIST/NSA 1993/95, 160-bit, MD4 lineage): theoretical attack 2005 ($2^{69}$, Wang et al.), **SHAttered** collision 2017 (≈ $2^{63.1}$), chosen-prefix "Shambles" 2020 (≈ $2^{63.4}$). Not for new use (deprecated in signatures).
- **SHA-2** (FIPS 180-2, 2002): SHA-224/256 (32-bit words, 512-bit blocks, 64 rounds), SHA-384/512 (64-bit words, 1024-bit blocks, 80 rounds). Same MD structure as SHA-1 with stronger rounds and message expansion. Still secure, but has length extension.
- **SHA-3** (competition 2007/08–2012, 64 → 51 → 14 → 5 finalists, Keccak won, FIPS 202 in 2015): chosen for **diversity** (a design independent of SHA-2) and resistance to length extension. Keccak-f[1600], 24 rounds of θ (column parity mixing), ρ (rotations), π (lane permutation), χ (the only non-linear step, AND/NOT/XOR), ι (round constant). It uses only XOR, AND, NOT and rotations: no tables, constant-time friendly, efficient in hardware. Best attacks reach ~5–6 rounds for collisions and ~8 for preimages.`,
    },
    {
      id: 'mac',
      title: 'MACs: CBC-MAC, CMAC, HMAC',
      kind: 'concept',
      importance: 'must',
      body: md`**MAC** $t=\text{MAC}_K(M)$; the verifier recomputes the tag. Requirement: **unforgeable under chosen-message attack**: even after seeing tags of chosen messages, the attacker cannot produce a valid tag for a new message. Tags should look random, and every message bit should affect the tag. **Use separate keys for encryption and MAC.**

**Encryption is not authentication:** appending a CRC to the plaintext before encrypting with a stream cipher or CTR fails, because the attacker flips bits and fixes the linear CRC. CBC is malleable too and allows padding oracles.

**CBC-MAC:** CBC encryption with $IV=0$, the tag is the last ciphertext block. Secure **only for fixed-length messages** (and a fixed zero IV). Forgery with variable length: given $t_1=\text{MAC}(M_1)$ and $t_2=\text{MAC}(M_2)$ for one-block messages, $\text{MAC}(M_1\|(M_2\oplus t_1))=t_2$. A random or attacker-chosen IV also breaks it. **Fix: CMAC** (SP 800-38B), which XORs the last block with a derived subkey $K_1$ or $K_2$ (10* padding), or EMAC/XCBC (encrypt the result once more under a second key).

**HMAC** (RFC 2104): the naive $H(K\|M)$ is broken by **length extension** (and $H(M\|K)$ by hash collisions). Instead:
$$\text{HMAC}_K(M)=H\big((K^+\oplus\text{opad})\,\|\,H((K^+\oplus\text{ipad})\,\|\,M)\big)$$
It costs about 2 hash calls plus key processing, works with any hash (SHA-2, SHA-3), is immune to length extension, and **hash collisions do not directly break it**: its security is about forgery, not collisions. Attacks need brute force on the key, tag guessing, or a structural weakness of the compression function.`,
      viz: [{ id: 'macLab', props: { tab: 'cbc' } }, { id: 'macLab', props: { tab: 'hmac' } }],
      formulas: [
        { id: 'cbcmac-forge', name: 'CBC-MAC length forgery', tex: md`t_1=E_K(M_1),\ t_2=E_K(M_2)\ \Rightarrow\ \text{MAC}(M_1\|M_2\oplus t_1)=E_K(t_1\oplus M_2\oplus t_1)=t_2`, intuition: 'The second block "cancels" the chaining value, so the forged two-block message has a known tag.', pitfalls: 'Holds for raw CBC-MAC with variable lengths. CMAC, or a length prefix, prevents it.' },
      ],
    },
    {
      id: 'ae',
      title: 'Combining encryption and MAC; AEAD',
      kind: 'concept',
      importance: 'must',
      body: md`| composition | how | verdict |
|---|---|---|
| **Encrypt-then-MAC** (EtM) | $C=E_{K_1}(P)$, $t=\text{MAC}_{K_2}(IV\|C\|\text{metadata})$ | **secure**: verify the tag before decrypting, so there is no oracle. IPsec, TLS EtM extension, SSH etm modes |
| **MAC-then-Encrypt** (MtE) | $C=E(P\|\text{MAC}(P))$ | must decrypt before checking → **padding oracle** (Lucky 13, POODLE on SSL 3.0 / TLS CBC) |
| **Encrypt-and-MAC** (E&M) | $E(P)$, $\text{MAC}(P)$ | the MAC over the plaintext can leak equality of plaintexts; the ciphertext is not authenticated (old SSH) |

Also authenticate the metadata (IV, headers) and use **sequence numbers against replay**.

**AEAD:** $\text{Enc}(K,N,AD,P)\to(C,T)$; decryption verifies $T$ over $(N,AD,C)$ and outputs $P$ or ⊥. It gives **confidentiality of $P$** and **integrity of $P$ and $AD$** (the associated data, e.g. headers, is authenticated but not encrypted). The nonce must be unique. Examples: **AES-GCM** (CTR + GHASH; nonce reuse leaks the GHASH key → forgeries), **ChaCha20-Poly1305**, CCM, OCB. TLS 1.3 allows only AEAD.

**CAESAR portfolio (2019):** no single winner. Lightweight: **Ascon** (NIST lightweight standard 2023), ACORN. High-performance: AEGIS, OCB. Defence in depth / misuse resistance: Deoxys-II, COLM.`,
      viz: [{ id: 'aeLab' }],
    },
  ],
  flashcards: [
    { id: 'l04-c1', front: 'Hash vs MAC vs signature: which security goals?', back: 'Hash: integrity only (needs a trusted channel for the hash). MAC: integrity + authenticity between key holders. Signature: integrity + authenticity + non-repudiation (third-party verifiable).' },
    { id: 'l04-c2', front: 'Why does a MAC not provide non-repudiation?', back: 'Both parties hold the same key, so either could have computed the tag, and a judge cannot tell who did.' },
    { id: 'l04-c3', front: 'Define second-preimage resistance and give the attack it prevents.', back: md`Given $x$, it is infeasible to find $y\neq x$ with $H(y)=H(x)$. It prevents replacing an already signed or published document with a different one with the same hash.` },
    { id: 'l04-c4', front: 'Define collision resistance and give the attack it prevents.', back: md`It is infeasible to find any $x\neq y$ with $H(x)=H(y)$. It prevents the "two contracts" attack: get one signed, then claim the signature is on the other.` },
    { id: 'l04-c5', front: 'Generic cost of preimage, second preimage, collision for an n-bit hash?', back: md`$2^n$, $2^n$, $2^{n/2}$ (birthday).` },
    { id: 'l04-c6', front: 'Birthday probability formula?', back: md`$p\approx1-e^{-k^2/(2N)}$, $N=2^n$. Hashing $\approx1.18\sqrt N$ values gives a 50 % chance of a collision.` },
    { id: 'l04-c7', front: 'What is the length extension attack?', back: md`For Merkle–Damgård hashes: from $H(M)$ and $|M|$ (without $M$) compute $H(M\|\text{pad}\|M')$, because the digest is the full chaining state. It breaks the MAC $H(K\|M)$.` },
    { id: 'l04-c8', front: 'Why is SHA-3 immune to length extension?', back: 'A sponge outputs only part of the state (the rate). The capacity bits stay hidden, so the attacker cannot continue the computation.' },
    { id: 'l04-c9', front: 'Sponge parameters and generic security?', back: md`State $b=r+c$ (1600 for Keccak); the generic security is about $c/2$ bits. SHA3-256: $r=1088$, $c=512$.` },
    { id: 'l04-c10', front: 'Merkle–Damgård: which property provably carries over from the compression function?', back: 'Collision resistance (with MD strengthening: the length is in the padding). Preimage resistance needs extra assumptions.' },
    { id: 'l04-c11', front: 'What is a chosen-prefix collision, and why does it matter?', back: md`For **given** different prefixes $P,P'$, find $S,S'$ with $H(P\|S)=H(P'\|S')$. It enables real attacks: a rogue CA certificate (MD5 2008), Flame, SHA-1 Shambles 2020.` },
    { id: 'l04-c12', front: 'Status of SHA-1?', back: 'Broken for collisions: SHAttered 2017 (~2^63 work), chosen-prefix 2020. Do not use in signatures or certificates.' },
    { id: 'l04-c13', front: 'Why was SHA-3 standardised although SHA-2 is not broken?', back: 'Design diversity (independent of the SHA-2/MD structure) as a backup, plus extra features: no length extension, XOF output (SHAKE).' },
    { id: 'l04-c14', front: 'The only non-linear step of Keccak-f?', back: 'χ (chi): bitwise AND/NOT/XOR along rows. θ, ρ, π and ι are linear or affine.' },
    { id: 'l04-c15', front: 'When is CBC-MAC secure?', back: 'Only for messages of a fixed length with a fixed zero IV. For variable lengths use CMAC (or EMAC/XCBC).' },
    { id: 'l04-c16', front: 'HMAC formula?', back: md`$\text{HMAC}_K(M)=H((K^+\oplus\text{opad})\|H((K^+\oplus\text{ipad})\|M))$, with $K^+$ the key padded to the block size.` },
    { id: 'l04-c17', front: 'Do hash collisions (e.g. MD5) break HMAC?', back: 'Not directly. HMAC security is about forgery (it is a PRF), not about collisions. HMAC-MD5 is not known to be practically broken, but it should not be used.' },
    { id: 'l04-c18', front: 'Why is H(K‖M) a bad MAC? H(M‖K)?', back: 'H(K‖M): length extension lets anyone append data and compute a valid tag. H(M‖K): an offline hash collision M, M′ gives a forgery.' },
    { id: 'l04-c19', front: 'EtM vs MtE vs E&M?', back: 'EtM: MAC over the ciphertext, checked before decryption, the secure choice. MtE: decrypt first → padding oracles (Lucky13/POODLE). E&M: the MAC over the plaintext may leak plaintext equality, and the ciphertext is not authenticated.' },
    { id: 'l04-c20', front: 'What does AEAD guarantee for AD vs plaintext?', back: 'Plaintext: confidentiality + integrity. Associated data: integrity/authenticity only (sent in the clear).' },
    { id: 'l04-c21', front: 'What happens if an AES-GCM nonce repeats?', back: 'The CTR keystream repeats (XOR of the plaintexts leaks), and the GHASH authentication key can be computed → arbitrary forgeries.' },
    { id: 'l04-c22', front: 'Why is encrypt(P‖CRC32(P)) with a stream cipher not authentication?', back: 'CRC is linear and the cipher malleable: the attacker flips plaintext bits and fixes the CRC with a computable XOR difference, without the key.' },
    { id: 'l04-c23', front: 'Miyaguchi–Preneel compression function?', back: md`$H_i=E_{H_{i-1}}(M_i)\oplus M_i\oplus H_{i-1}$ (used by Whirlpool with an AES-like 512-bit cipher).` },
  ],
  quiz: [
    { id: 'l04-q1', type: 'mcq', prompt: 'A signature scheme signs H(M). Which hash property prevents an attacker from preparing two contracts with the same hash?', options: ['preimage resistance', 'second-preimage resistance', 'collision resistance', 'length-extension resistance'], answer: 2, explanation: 'The attacker chooses both messages → collision resistance.' },
    { id: 'l04-q2', type: 'numeric', prompt: md`Generic collision security in bits of SHA3-256 (= $\log_2$ of the work)?`, answer: 128, explanation: 'Birthday bound 2^(256/2); also c/2 = 512/2 = 256 for preimages.' },
    { id: 'l04-q3', type: 'numeric', prompt: md`About how many hashes (as a power of 2, give the exponent) must be computed for a 50 % chance of a collision in a 128-bit hash?`, answer: 64, tolerance: 0.5, explanation: md`$1.18\cdot2^{64}\approx2^{64.2}$.` },
    { id: 'l04-q4', type: 'truefalse', prompt: 'SHA-256 is vulnerable to length-extension attacks.', answer: true, explanation: 'It is a Merkle–Damgård hash; use HMAC or SHA-3/KMAC for keyed hashing.' },
    { id: 'l04-q5', type: 'mcq', prompt: 'Raw CBC-MAC is secure when…', options: ['messages have variable length', 'messages have a fixed length and IV = 0', 'a random IV is sent with the tag', 'the last block is encrypted with the same key twice'], answer: 1, explanation: 'Variable length or a variable IV allow forgeries.' },
    { id: 'l04-q6', type: 'mcq', prompt: 'Which composition is vulnerable to padding oracle attacks because the receiver decrypts before verifying?', options: ['Encrypt-then-MAC', 'MAC-then-Encrypt', 'AES-GCM', 'ChaCha20-Poly1305'], answer: 1, explanation: 'MtE (SSL 3.0, TLS CBC suites).' },
    { id: 'l04-q7', type: 'multi', prompt: 'Which constructions resist length extension?', options: ['SHA-256(K‖M)', 'HMAC-SHA-256', 'SHA3-256(K‖M)', 'SHA-1(K‖M)'], answer: [1, 2], explanation: 'HMAC (nested) and sponge hashes resist it; raw MD hashes do not.' },
    { id: 'l04-q8', type: 'mcq', prompt: 'In AEAD, the associated data is…', options: ['encrypted and authenticated', 'authenticated but not encrypted', 'encrypted but not authenticated', 'neither'], answer: 1, explanation: 'E.g. packet headers are readable but protected against modification.' },
    { id: 'l04-q9', type: 'mcq', prompt: 'Which step of Keccak-f is non-linear?', options: ['θ', 'ρ', 'χ', 'ι'], answer: 2, explanation: 'χ combines bits with AND.' },
    { id: 'l04-q10', type: 'truefalse', prompt: 'Collision resistance implies second-preimage resistance.', answer: true, explanation: 'A second preimage is a collision.' },
    { id: 'l04-q11', type: 'mcq', prompt: 'Which hash construction is SHA-2 based on?', options: ['sponge', 'Merkle–Damgård', 'Miyaguchi–Preneel with AES', 'tree hashing'], answer: 1, explanation: 'SHA-1/SHA-2/MD5 are MD designs.' },
    { id: 'l04-q12', type: 'mcq', prompt: 'Which CAESAR finalist became the NIST lightweight standard?', options: ['AEGIS', 'Ascon', 'Deoxys-II', 'COLM'], answer: 1, explanation: 'Ascon (2023).' },
  ],
  notes: md`**Hash**: integrity only (trusted channel); **MAC**: integrity + authenticity (shared key, no non-repudiation); **signature**: + non-repudiation (third party can verify).
**Properties:** preimage (given $h$ → $x$; cost $2^n$; protects commitments, passwords) · 2nd preimage (given $x$ → $y\ne x$; $2^n$; swapping a signed doc) · collision (any pair; $2^{n/2}$; "two contracts", needed for signatures). CR ⇒ 2nd-PR.
**Birthday:** $p\approx1-e^{-k^2/2N}$; $k=\sqrt N$ ≈ 40 %, $2\sqrt N$ ≈ 86 %; 50 % at $1.18\sqrt N$. Pick $n$ with $2^{n/2}$ infeasible.
**MD** (MD5, SHA-1/2): pad + length, $h_i=F(h_{i-1},M_i)$; CR of F ⇒ CR of H. **Length extension** ($H(K\|M)$ broken), collision extension, chosen-prefix (MD5 rogue CA, SHA-1 Shambles $2^{63.4}$). **Sponge** (SHA-3): $b=r+c=1600$, absorb/squeeze, security $c/2$; SHA3-256 $r=1088$, $c=512$; no length extension; XOF (SHAKE). **Miyaguchi–Preneel** $H_i=E_{H_{i-1}}(M_i)\oplus M_i\oplus H_{i-1}$ (Whirlpool).
**SHA-1** 160 b: 2005 $2^{69}$, SHAttered 2017 $2^{63.1}$. **SHA-2**: 256 (64 rounds, 512-b blocks), 512 (80 rounds, 1024-b blocks). **SHA-3**: diversity + no length extension; Keccak θ ρ π **χ** (non-linear) ι, 24 rounds.
**MAC:** EUF-CMA; separate keys. CRC inside encryption is not a MAC (linear + malleable). **CBC-MAC**: fixed length, IV=0 only; forgery $\text{MAC}(M_1\|M_2\oplus t_1)=t_2$ → **CMAC** (subkeys $K_1/K_2$). **HMAC** $H((K^+\oplus\text{opad})\|H((K^+\oplus\text{ipad})\|M))$: no length extension, collisions do not directly break it.
**EtM** (secure; IPsec, TLS-EtM, SSH etm) · **MtE** (padding oracle: Lucky13, POODLE) · **E&M** (leaks equality; old SSH). + sequence numbers vs replay, authenticate IV/headers.
**AEAD** $(K,N,AD,P)\to(C,T)$: P confidential + integrity, AD integrity only, unique N. GCM (CTR + GHASH; nonce reuse → forgery), ChaCha20-Poly1305, CCM, OCB. TLS 1.3 AEAD-only. CAESAR: Ascon (NIST LWC 2023), AEGIS, OCB, Deoxys-II, COLM.`,
};
