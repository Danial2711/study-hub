import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l05: Topic = {
  id: 'l05',
  lecture: 5,
  tag: 'L05',
  examGroup: 'PKC',
  title: 'Public-key cryptography: RSA, ECC, DSA, signatures',
  summary: md`Why PKC, one-way and trapdoor functions, which algorithms do what (encryption, key agreement, signatures, PQC), modular arithmetic costs and CRT, RSA key generation / encryption / decryption, primality tests and prime types, RSA attacks (factoring, small e and d, shared primes, ROCA, padding oracles, timing), padding (PKCS#1 v1.5, OAEP, PSS), equivalent key sizes, ECC benefits and pitfalls, signature requirements and types, DSA.`,
  sections: [
    {
      id: 'idea',
      title: 'Why public-key cryptography',
      kind: 'concept',
      importance: 'must',
      body: md`A **key pair** (private, public) with asymmetric roles; security rests on a computationally hard problem (with a trapdoor for RSA). PKC solves **key distribution** in open networks: Diffie–Hellman 1976, building on Merkle's puzzles; secretly earlier at GCHQ: Ellis 1970, Cocks 1973 (RSA-like), Williamson 1974 (DH-like).

**Uses:**
- **encryption** (public encrypts, private decrypts: RSA-OAEP, ElGamal). It is **slow**, so it encrypts only keys (**hybrid encryption**).
- **signatures** (private signs, public verifies: RSA-PSS, DSA, ECDSA, EdDSA).
- **key agreement** (both combine their private key with the other's public key: DH, ECDH, X25519). This also enables **forward secrecy** with ephemeral keys.

**Easy vs hard:** multiplication vs factoring (RSA: $N$ public, $p,q$ secret); exponentiation vs **discrete logarithm** ($g^x\bmod p$ public, $x$ secret; e.g. $2^x\bmod11$ runs through 2, 4, 8, 5, 10, 9, 7, 3, 6, 1 with no visible order). These problems are believed hard, but they are not proven NP-complete.

**Which algorithm does what:** encryption only: ElGamal, ML-KEM (Kyber), McEliece, HQC. Key agreement only: DH/ECDH/X25519. Signatures only: DSA/ECDSA/EdDSA, ML-DSA (Dilithium), SLH-DSA (SPHINCS+), FN-DSA (Falcon). **RSA does both** (use separate key pairs for encryption and signing).

**Why hybrid encryption?** PKC is about 1000× slower and has ciphertext expansion. Use PKC to transport or agree a symmetric session key and a symmetric cipher for the bulk data. You get key distribution without a pre-shared secret **and** speed.`,
    },
    {
      id: 'arith',
      title: 'Modular arithmetic and CRT',
      kind: 'concept',
      importance: 'understand',
      body: md`Costs for $n$-bit numbers: addition $O(n)$; multiplication $O(n^2)$ (Karatsuba $O(n^{1.58})$, FFT $O(n\log n)$); exponentiation by **square-and-multiply**, $O(\log e)$ multiplications; inverse by the extended Euclidean algorithm $O(n^2)$. Reduction: Montgomery or Barrett.

**CRT:** for pairwise coprime $m_i$, $\mathbb Z_M\cong\mathbb Z_{m_1}\times\dots\times\mathbb Z_{m_k}$: compute modulo each $m_i$ and recombine. Example: $x\equiv1\pmod3$, $x\equiv4\pmod5$ ⇒ $x\equiv4\pmod{15}$.

**RSA-CRT decryption:** compute $c^{d}\bmod p$ and $c^d\bmod q$ (with exponents $d\bmod(p-1)$, $d\bmod(q-1)$), then recombine. That is about **4× faster** (half-size moduli). But a computation fault in one half lets $\gcd(s'^e-m,N)$ reveal a factor (the Bellcore fault attack), so implementations verify the result.

Every operation can **leak through timing or power** if it depends on secret data, so constant-time code is required.`,
    },
    {
      id: 'rsa',
      title: 'RSA',
      kind: 'definition',
      importance: 'must',
      body: md`**Key generation:** random primes $p,q$ of half size; $N=pq$, $\varphi(N)=(p-1)(q-1)$; choose $e$ with $\gcd(e,\varphi(N))=1$ (usually $e=65537=2^{16}+1$); $d\equiv e^{-1}\pmod{\varphi(N)}$. Public key $(N,e)$, private key $d$ (or $p,q$).

**Encryption** $c=m^e\bmod N$; **decryption** $m=c^d\bmod N$. Correct because $ed\equiv1\pmod{\varphi(N)}$ and Euler.

**Requirements:**
- $e$ small for speed, but raw small $e$ with the same message to $e$ recipients → **Håstad broadcast**: CRT gives $m^e$ over the integers, take the $e$-th root.
- $d>N^{1/4}$, otherwise the **Wiener** attack (continued fractions); Boneh–Durfee up to $N^{0.292}$.
- Knowing $\varphi(N)$, or any valid $d$, is equivalent to factoring $N$.

**Primality testing:** Fermat ($a^{p-1}\equiv1$; pseudoprimes / Carmichael numbers fool it); **Miller–Rabin** (error ≤ 1/4 per random base → ≤ $4^{-k}$); Baillie–PSW (no known counterexample); provable primes (Pocklington, Maurer, ECPP); AKS (deterministic polynomial, impractical).
Prime types: **probable**, **provable**, **strong** ($p\pm1$ has a large prime factor), **safe** ($p=2q+1$).

**Key generation leaves fingerprints:** library-specific restrictions (MSB patterns, $p\equiv q\equiv3 \pmod 4$, no small factors of $p-1$) make the library that produced a key identifiable from the public modulus (CRoCS "Million-Key Question"). **ROCA** (2017, Infineon chips: Estonian ID cards, TPMs): primes of a special structure → fast fingerprinting **and practical factoring** of 2048-bit keys.`,
      viz: [{ id: 'rsaLab', props: { tab: 'basic' } }],
      formulas: [
        { id: 'rsa-key', name: 'RSA key relation', tex: md`N=pq,\quad\varphi(N)=(p-1)(q-1),\quad ed\equiv1\pmod{\varphi(N)}`, symbols: [{ sym: 'e', meaning: 'public exponent, e.g. 65537' }, { sym: 'd', meaning: 'private exponent' }], intuition: md`$m^{ed}=m^{1+k\varphi(N)}\equiv m$: $d$ "undoes" $e$ in the exponent group of order $\varphi(N)$, which only someone who knows $p,q$ can compute.` },
        { id: 'rsa-enc', name: 'RSA encryption / decryption', tex: md`c=m^e\bmod N,\qquad m=c^d\bmod N`, pitfalls: 'Textbook RSA is deterministic and malleable. Always use padding (OAEP for encryption, PSS for signatures).' },
      ],
      examples: [
        {
          title: 'Toy RSA',
          problem: md`$p=17$, $q=11$, $e=7$. Find $d$ and encrypt $m=88$.`,
          solution: md`$N=187$, $\varphi=16\cdot10=160$. $7d\equiv1\pmod{160}$ ⇒ $d=23$ ($7\cdot23=161$). $c=88^7\bmod187=11$; check $11^{23}\bmod187=88$.`,
        },
      ],
    },
    {
      id: 'attacks',
      title: 'Attacks on RSA and PKC in general',
      kind: 'concept',
      importance: 'must',
      body: md`**Number-theoretic** (larger keys help):
- **Factoring** with GNFS, which is **sub-exponential**. Records: RSA-768 (2009), 795 bits (2019), 829 bits (2020, ~2700 core-years). **1024-bit** RSA is not acceptable for new use; **2048** is the minimum (NIST SP 800-131A).
- Small $d$ (Wiener, Boneh–Durfee); partial knowledge of $p$ or of the message (Coppersmith, used against ROCA keys); small $e$ without padding (Håstad); related messages.
- **Shared primes:** weak RNGs (devices at first boot) produce moduli with a common factor → $\gcd(N_1,N_2)=p$ factors both (millions of keys scanned on the Internet).

**Protocol / padding:**
- Textbook RSA is **malleable**: $c_1c_2$ decrypts to $m_1m_2$. It is deterministic, so it has no semantic security.
- **PKCS#1 v1.5 encryption** padding oracle: **Bleichenbacher 1998**. An adaptive chosen-ciphertext attack: multiply $c$ by $s^e$ and learn from the "padding OK" answers, narrowing the interval containing $m$ (later ROBOT, Manger's attack on OAEP implementations).
- **Fix: RSA-OAEP** (randomised, IND-CCA2 in the random oracle model; must reject uniformly and in constant time).

**Implementation:** timing / cache / power / EM / **fault** attacks; RNG failures: RSA gets one big leak (ROCA), (EC)DSA many small leaks (Minerva: nonce length leaked via timing → lattice). Invalid-curve attacks on ECDH, weak parameters.

**Timing attack on square-and-multiply:** a "multiply" only for 1-bits of $d$ ⇒ time (or the power trace, SPA) reveals $d$. Countermeasures: same work for every key bit (always-multiply, Montgomery ladder, fixed window), uniform memory access, constant-time reduction, **blinding** ($c\cdot r^e$).`,
      viz: [{ id: 'rsaLab', props: { tab: 'attacks' } }],
    },
    {
      id: 'padding',
      title: 'RSA padding schemes',
      kind: 'concept',
      importance: 'understand',
      body: md`- **PKCS#1 v1.5 signature:** $00\,01\,FF\ldots FF\,00\,\|\,\text{HashAlgID}\,\|\,H(M)$ (deterministic, still widely used).
- **ANSI X9.31:** $6B\,BB\ldots BA\,\|\,H(M)\,\|\,3x\,CC$.
- **PSS** (probabilistic signature scheme): random salt, $H=\text{Hash}(\text{salt},M)$, the encoded block contains $H$ and a mask $G(H)$ applied to the salt. It has a security proof.
- **Encryption:** PKCS#1 v1.5 (type 02, random non-zero padding bytes; Bleichenbacher oracle) vs **OAEP** (Feistel-like masking with two hashes; recommended).

Padding destroys the multiplicative structure, randomises the encryption, and adds a redundancy check.`,
    },
    {
      id: 'sizes',
      title: 'Equivalent key sizes, RSA vs ECC',
      kind: 'concept',
      importance: 'must',
      body: md`| security (bits) | symmetric | RSA / DH modulus | ECC key (order of $n$) |
|---|---|---|---|
| 80 | 2TDEA | 1024 | 160 |
| 112 | 3TDEA | 2048 | 224 |
| **128** | **AES-128** | **3072** | **256** |
| 192 | AES-192 | 7680 | 384 |
| 256 | AES-256 | 15360 | 512 |
(NIST SP 800-57)

**Why such different sizes?** The best attack on a good symmetric cipher is **brute force**: cost $2^k$ for a $k$-bit key. RSA/DH keys have **algebraic structure**: factoring and finite-field discrete log fall to **sub-exponential** algorithms (GNFS), so the modulus must be much longer for the same work. For well-chosen **elliptic curves** only generic **square-root** attacks are known (Pollard ρ: about $\sqrt n=2^{k/2}$ operations), so ECC needs **twice the security level** in bits. There is no index-calculus/GNFS analogue for the ECDLP.

**ECC advantages:** smaller keys and signatures (32-byte public values vs 256–384 bytes for DH-3072), faster operations and handshakes, less bandwidth and power (smartcards, IoT).

**ECC in practice:** standard curves (NIST P-256/384/521, SEC 2, Brainpool) because counting points for fresh curves is slow. **Trust in constants:** after Dual_EC, unexplained NIST seeds are viewed with suspicion → **Curve25519/X25519, Ed25519, X448** with "rigid" generation, simple and constant-time formulas (Montgomery ladder).

**ECC implementation pitfalls:** cache and branch timing; validate public points (on the curve, in the correct subgroup, not of low order or the identity), otherwise **invalid-curve / small-subgroup attacks** leak the private key in ECDH.`,
      viz: [{ id: 'ellipticCurve', props: { tab: 'fp' } }],
    },
    {
      id: 'sig',
      title: 'Digital signatures and DSA',
      kind: 'concept',
      importance: 'must',
      body: md`**Requirements:** a signature must depend on the message and on information unique to the signer (against forgery **and** denial); it must be easy to produce and verify and infeasible to forge (no new message for an existing signature, no fake signature for a given message); and it must be practical to store.

**Direct signatures** involve only the sender and receiver; the receiver needs an **authentic copy of the sender's public key** (certificates). Sign **the hash** (efficiency; also needed for collision-resistance arguments).

**Sign and encrypt:** **sign first, then encrypt** the message and signature (the "pivotal envelope" principle: you sign what you see, like signing a letter before putting it in the envelope). Encrypt-then-sign lets anyone strip the signature and re-sign, and you would be signing ciphertext you never saw.

**Types:**
- **with appendix:** the message is needed for verification (DSA, ElGamal, Schnorr, ECDSA, RSA-PSS);
- **with message recovery:** the message is recovered from the signature (textbook RSA, Rabin, Nyberg–Rueppel). Turned into the appendix type by signing a hash.

**DSA / DSS:** NIST/NSA, FIPS 186 (1991; now 186-4/186-5), signature-only, based on the **discrete log** (an ElGamal/Schnorr variant), 320-bit signatures with a 160-bit $q$. Original moduli 512–1024 (multiples of 64); later 2048/3072. Smaller and faster to sign than RSA. FIPS 186 also includes RSA and ECDSA.

**(EC)DSA nonce:** $s=k^{-1}(H(m)+xr)\bmod q$. The per-signature nonce $k$ must be **secret, uniform and unique**. A reused $k$ (Sony PS3) gives the private key by simple algebra; even a few biased or leaked bits per signature reveal it via lattice attacks on the hidden number problem (Minerva, TPM-FAIL, assignment 4). Fix: deterministic nonces (RFC 6979) and a constant-time implementation.`,
      viz: [{ id: 'signatureLab', props: { tab: 'schnorr' } }, { id: 'ecdsaNonce', props: { tab: 'reuse' } }],
      formulas: [
        { id: 'dsa-s', name: 'DSA / ECDSA signing equation', tex: md`r=(g^k\bmod p)\bmod q\ \ [\text{ECDSA: }r=([k]G)_x\bmod n],\qquad s=k^{-1}(H(m)+x\,r)\bmod q`, symbols: [{ sym: 'k', meaning: 'secret per-signature nonce' }, { sym: 'x', meaning: 'private key' }], intuition: 'Every signature is one linear equation in the two unknowns k and x.', pitfalls: md`The same $k$ twice: $k=(h_1-h_2)/(s_1-s_2)$, then $x=(sk-h)/r$.` },
      ],
    },
  ],
  flashcards: [
    { id: 'l05-c1', front: 'Three uses of public-key cryptography and their direction of keys?', back: 'Encryption (public encrypts, private decrypts), signatures (private signs, public verifies), key agreement (each combines own private key with the other\'s public key, e.g. DH).' },
    { id: 'l05-c2', front: 'Why combine symmetric and asymmetric encryption (hybrid encryption)?', back: 'PKC solves key distribution (no pre-shared secret) but is slow and expands data. Symmetric crypto is fast. So PKC transports or agrees a session key, and a symmetric cipher encrypts the data (with forward secrecy if ephemeral DH is used).' },
    { id: 'l05-c3', front: 'Why do symmetric ciphers and RSA need very different key sizes for the same security?', back: 'For a good symmetric cipher the best attack is brute force, 2^k. RSA keys have algebraic structure and factoring (GNFS) is sub-exponential, so the modulus must be much longer: 128-bit security ≈ 3072-bit RSA. ECC: only generic √n attacks → 256-bit keys.' },
    { id: 'l05-c4', front: 'RSA key generation steps?', back: md`Random primes $p,q$; $N=pq$; $\varphi=(p-1)(q-1)$; choose $e$ coprime to $\varphi$ (65537); $d=e^{-1}\bmod\varphi$.` },
    { id: 'l05-c5', front: 'Why is RSA-CRT decryption faster, and what is its risk?', back: 'Two exponentiations with half-size moduli, about 4× faster. A fault in one half reveals a factor via gcd (Bellcore attack), so verify the result before output.' },
    { id: 'l05-c6', front: 'Håstad broadcast attack?', back: md`The same message is encrypted with $e=3$ (no padding) to 3 recipients. CRT combines $m^3\bmod N_1N_2N_3$, which equals $m^3$ over the integers → cube root. Fix: padding / $e=65537$.` },
    { id: 'l05-c7', front: 'Wiener attack?', back: md`If $d<N^{1/4}/3$, continued fractions of $e/N$ reveal $d$. Keep $d$ large (choose $e$ small, compute $d$).` },
    { id: 'l05-c8', front: 'Miller–Rabin error probability with k bases?', back: md`At most $4^{-k}$ (≤ 1/4 per random base).` },
    { id: 'l05-c9', front: 'Safe prime vs strong prime?', back: md`Safe: $p=2q+1$ with $q$ prime. Strong: $p-1$ and $p+1$ have large prime factors (originally against $p-1$ factoring methods).` },
    { id: 'l05-c10', front: 'What was ROCA?', back: 'Infineon RSA key generation (Estonian ID cards, TPMs, 2017) used primes of a special structure: keys could be fingerprinted from the public modulus and 2048-bit keys factored in practice (Coppersmith).' },
    { id: 'l05-c11', front: 'Shared-prime RSA problem?', back: md`Weak RNG at boot → different devices share a prime: $\gcd(N_1,N_2)=p$ factors both keys instantly.` },
    { id: 'l05-c12', front: 'Why is textbook RSA insecure for encryption?', back: md`Deterministic (equal messages ⇒ equal ciphertexts, guessable) and malleable ($c_1c_2$ ↦ $m_1m_2$). Use OAEP.` },
    { id: 'l05-c13', front: 'Bleichenbacher 1998 attack?', back: 'An adaptive chosen-ciphertext attack on PKCS#1 v1.5 encryption: a server revealing "padding valid / invalid" acts as an oracle. Multiplying c by s^e and observing the answers narrows m down → full decryption (or a forged signature).' },
    { id: 'l05-c14', front: 'Equivalent sizes for 128-bit security?', back: 'AES-128 ≈ RSA/DH 3072 ≈ ECC 256 (and 112 bits ≈ RSA 2048 ≈ ECC 224).' },
    { id: 'l05-c15', front: 'ECC advantages?', back: 'Same security with much smaller keys (256 vs 3072 bits), so smaller signatures and public values (32 B vs 384 B), faster handshakes, less power and bandwidth.' },
    { id: 'l05-c16', front: 'What must be validated for received EC public points?', back: 'The point is on the curve, in the right prime-order subgroup (cofactor clearing), and not the identity or of low order. Otherwise invalid-curve / small-subgroup attacks leak the private key.' },
    { id: 'l05-c17', front: 'Signature with appendix vs with message recovery?', back: 'Appendix: the message is needed to verify (DSA, Schnorr, ECDSA, RSA-PSS). Message recovery: the message comes out of the verification (textbook RSA, Rabin, Nyberg–Rueppel); signing a hash turns it into the appendix type.' },
    { id: 'l05-c18', front: 'Sign-then-encrypt or encrypt-then-sign?', back: 'Sign then encrypt (pivotal envelope): the signature covers the plaintext you saw, and nobody can strip it and re-sign the ciphertext as their own.' },
    { id: 'l05-c19', front: 'DSA basics?', back: 'FIPS 186 (NIST/NSA 1991), signature only, discrete log (ElGamal/Schnorr variant), 160-bit q → 320-bit signature; moduli now 2048/3072.' },
    { id: 'l05-c20', front: 'Recover the ECDSA private key from two signatures with the same nonce?', back: md`$k=(h_1-h_2)(s_1-s_2)^{-1}\bmod n$, then $x=(s_1k-h_1)r^{-1}\bmod n$.` },
    { id: 'l05-c21', front: 'Countermeasures against timing attacks on modular exponentiation?', back: 'Same operations for every key bit (Montgomery ladder, always-multiply, fixed window), constant-time reduction and memory access, message/exponent blinding.' },
    { id: 'l05-c22', front: 'Why Curve25519/Ed25519 instead of NIST curves?', back: 'Rigid, explainable constants (no trust in unexplained seeds after Dual_EC), simple constant-time formulas (Montgomery ladder), fewer validation pitfalls.' },
  ],
  quiz: [
    { id: 'l05-q1', type: 'numeric', prompt: md`Toy RSA with $p=17$, $q=11$, $e=7$. Compute $d$.`, answer: 23, explanation: md`$\varphi=160$; $7\cdot23=161\equiv1$.` },
    { id: 'l05-q2', type: 'numeric', prompt: md`Same key ($N=187$, $e=7$): encrypt $m=88$.`, answer: 11, explanation: md`$88^7\bmod187=11$.` },
    { id: 'l05-q3', type: 'numeric', prompt: 'RSA modulus size (bits) for the same security as AES-128 (NIST)?', answer: 3072, explanation: 'SP 800-57: 128 bits ↔ 3072-bit RSA ↔ 256-bit ECC.' },
    { id: 'l05-q4', type: 'numeric', prompt: 'ECC key size (bits) for 128-bit security?', answer: 256, explanation: 'Pollard ρ costs √n = 2^128.' },
    { id: 'l05-q5', type: 'mcq', prompt: 'Why does ECC need shorter keys than RSA?', options: ['EC operations are faster', 'No sub-exponential (GNFS-like) attack is known for the ECDLP', 'EC keys are random', 'ECC uses hashing'], answer: 1, explanation: 'Only generic square-root attacks are known on good curves.' },
    { id: 'l05-q6', type: 'mcq', prompt: 'The attack on PKCS#1 v1.5 encryption that uses a padding-validity oracle is by…', options: ['Wiener', 'Håstad', 'Bleichenbacher', 'Coppersmith'], answer: 2, explanation: 'Bleichenbacher 1998 (adaptive CCA).' },
    { id: 'l05-q7', type: 'mcq', prompt: 'Which padding should be used for RSA encryption in new designs?', options: ['PKCS#1 v1.5', 'OAEP', 'ANSI X9.31', 'none with e = 65537'], answer: 1, explanation: 'OAEP is randomised and IND-CCA2 secure in the ROM.' },
    { id: 'l05-q8', type: 'truefalse', prompt: 'Knowing φ(N) for an RSA modulus is as hard as factoring N.', answer: true, explanation: md`From $N$ and $\varphi(N)$: $p+q=N-\varphi(N)+1$, then solve a quadratic.` },
    { id: 'l05-q9', type: 'numeric', prompt: 'Upper bound on the Miller–Rabin error probability after 10 independent random bases: 4^(−k) with k = ? (enter k)', answer: 10, explanation: '4^−10 ≈ 10^−6.' },
    { id: 'l05-q10', type: 'multi', prompt: 'Which are signature schemes with appendix?', options: ['DSA', 'ECDSA', 'textbook RSA', 'Schnorr', 'Rabin'], answer: [0, 1, 3], explanation: 'Textbook RSA and Rabin allow message recovery.' },
    { id: 'l05-q11', type: 'mcq', prompt: 'Two ECDSA signatures by the same key share the nonce k. What can an observer compute?', options: ['nothing', 'only k', 'k and the private key', 'only the message'], answer: 2, explanation: 'Two linear equations, two unknowns.' },
    { id: 'l05-q12', type: 'mcq', prompt: 'Which algorithm is a post-quantum KEM (encryption only)?', options: ['ML-DSA', 'SLH-DSA', 'ML-KEM', 'X25519'], answer: 2, explanation: 'ML-KEM (Kyber); ML-DSA/SLH-DSA are signatures.' },
  ],
  notes: md`**PKC**: key pair, hard problem (trapdoor for RSA). Encryption (pub→priv; slow → only keys), signatures (priv→pub), key agreement (DH; forward secrecy). **Hybrid**: PKC for key distribution + symmetric for speed. Enc only: ElGamal, ML-KEM, McEliece; KA only: DH/ECDH/X25519; Sig only: DSA, ECDSA, EdDSA, ML-DSA, SLH-DSA, FN-DSA; RSA both (separate keys).
**Costs:** mul $O(n^2)$, exp $O(\log e)$ mults (square-and-multiply), inverse ext. Euclid. **CRT**: RSA decryption 4× faster; fault → gcd reveals $p$ (verify!).
**RSA:** $N=pq$, $\varphi=(p-1)(q-1)$, $e=65537$, $d=e^{-1}\bmod\varphi$; $c=m^e$, $m=c^d$. Toy: $p=17,q=11,e=7$ → $d=23$, $88\mapsto11$. Knowing $\varphi$ or $d$ ⇔ factoring.
**Primes:** Fermat (pseudoprimes), **Miller–Rabin** $\le4^{-k}$, Baillie–PSW, provable (Pocklington, Maurer, ECPP), AKS impractical. Probable / provable / strong ($p\pm1$ big factor) / safe ($2q+1$).
**Attacks:** GNFS sub-exponential (829 b record; 1024 not acceptable, 2048 minimum). Small $d<N^{1/4}$ Wiener; Boneh–Durfee; Coppersmith (partial $p$ → ROCA); Håstad (small $e$, no padding, CRT + root); shared primes (gcd); keygen fingerprints (Million-Key). Textbook RSA deterministic + malleable. **Bleichenbacher** PKCS#1 v1.5 oracle (adaptive CCA) → **OAEP**. Signatures: PKCS#1 v1.5, **PSS** (salted). Timing/SPA on square-and-multiply → ladder, always-multiply, blinding. RSA one big leak (ROCA) vs (EC)DSA many small (Minerva).
**Sizes (sym / RSA / ECC):** 80/1024/160 · 112/2048/224 · **128/3072/256** · 192/7680/384 · 256/15360/512. Symmetric: brute force $2^k$; RSA: sub-exponential GNFS; ECC: generic $\sqrt n$ only → 2× bits.
**ECC:** small keys, fast; standard curves (P-256, Brainpool); constants trust → Curve25519/Ed25519; validate points (on curve, subgroup, not low order) vs invalid-curve attacks; constant-time ladder.
**Signatures:** depend on message + signer's unique info, easy to make and verify, infeasible to forge, storable. **Sign then encrypt** (pivotal envelope). Appendix (DSA, Schnorr, ECDSA, PSS) vs message recovery (RSA, Rabin, Nyberg–Rueppel). **DSA** FIPS 186, DL, 320-bit signature. $s=k^{-1}(H+xr)$: $k$ secret, unique, unbiased; reuse → $k=(h_1-h_2)/(s_1-s_2)$, $x=(sk-h)/r$ (PS3); biased bits → lattice (Minerva, HW4); RFC 6979.`,
};
