import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l01: Topic = {
  id: 'l01',
  lecture: 1,
  tag: 'L01',
  examGroup: 'RNG',
  title: 'Random number generators: TRNG, entropy, CSPRNG, Fortuna',
  summary: md`Where crypto needs randomness, true vs pseudo-random generators, how to measure (Shannon entropy) and fix (conditioning) raw randomness, OS entropy pools, the PRNG state machine and its attacks, CSPRNG requirements, standard designs (ANSI X9.17, FIPS 186, Yarrow, Fortuna, NIST DRBGs), famous failures and statistical testing.`,
  sections: [
    {
      id: 'why',
      title: 'Why randomness, TRNG vs PRNG',
      kind: 'concept',
      importance: 'must',
      body: md`Crypto needs random values for **secrets** (symmetric and asymmetric keys, seeds) and for **unique / unpredictable values** (IVs, nonces, salts, challenges in authentication protocols). A key is only as strong as the randomness used to generate it.

| | **TRNG** (true RNG) | **PRNG** (deterministic) |
|---|---|---|
| source | physical noise: CPU jitter, HW noise diodes, interrupts, user input | algorithm expanding a short **seed** |
| speed | slow | fast, scalable |
| quality | biased / correlated → needs **conditioning** | as unpredictable as the seed and state |
| availability | not on every system (servers, VMs, embedded) | always |
| repeatability | no | yes (same seed → same output) |

Quality of a source = **unpredictability** (entropy), **uniformity** (no bias), **independence** (no correlation); speed and availability are secondary.

Typical PC problems: bias (audio noise), correlation (keyboard/mouse timing), low entropy (clock, SSD latency), missing sources (no mouse on servers), slow throughput, **trust** in black-box HW RNGs (RDRAND, TPM).

**Standard architecture:** TRNG → **entropy pool** (collects and mixes many weak sources) → **(re)seed** → **CSPRNG** → output. TRNG gives entropy, the pool mixes it, the CSPRNG gives speed and availability.`,
    },
    {
      id: 'entropy',
      title: 'Entropy and its estimation',
      kind: 'definition',
      importance: 'must',
      body: md`**Entropy** measures uncertainty of the RNG output distribution. A $k$-bit block has entropy between 0 and $k$ bits; $k$ bits only if every block value has probability $2^{-k}$ and blocks are independent.

Examples: fair coin 1 bit; coin with $p=0.1$: only $\approx0.47$ bit per toss.

**Estimation is hard and usually over-estimates:**
- the estimate depends on the **block size** you look at: "10101100 10101100…" looks perfect bit by bit, but 16-bit blocks reveal the repetition;
- you must find the scale at which blocks are independent;
- probabilities are measured from limited samples;
- there are endlessly many possible correlations, so you never test them all.

**Attack complexity = entropy, not state size.** A 4096-bit pool filled with 20 bits of entropy is brute-forced in $2^{20}$ guesses.`,
      formulas: [
        {
          id: 'shannon',
          name: 'Shannon entropy',
          tex: md`H(X)=-\sum_x p(x)\log_2 p(x)`,
          symbols: [
            { sym: 'p(x)', meaning: 'probability of output value x' },
            { sym: 'H(X)', meaning: 'bits of uncertainty per output' },
          ],
          intuition: 'Average number of yes/no questions needed to guess the output. Maximal (= number of bits) for a uniform distribution.',
          pitfalls: md`For key guessing the **min-entropy** $-\log_2\max_x p(x)$ is the conservative measure (the attacker tries the most likely value first). For $p=0.1$: Shannon 0.47 bit, min-entropy 0.15 bit.`,
        },
      ],
      viz: [{ id: 'entropy' }],
      examples: [
        {
          title: 'Biased bit source',
          problem: md`A raw source outputs 1 with probability 0.1. How much entropy per bit? How many raw bits are needed for a 128-bit key (ideal conditioning)?`,
          solution: md`$H=-0.1\log_2 0.1-0.9\log_2 0.9\approx0.469$ bit. You need $128/0.469\approx273$ raw bits, and in practice more, as a safety margin against over-estimation.`,
        },
      ],
    },
    {
      id: 'conditioning',
      title: 'Conditioning (whitening) and entropy pools',
      kind: 'concept',
      importance: 'must',
      body: md`**Conditioning** transforms biased or correlated raw bits into uniform-looking bits:
- **Von Neumann extractor:** read pairs, 01 → 0, 10 → 1, discard 00 and 11. Removes bias of **independent** bits, but throws away most data (rate $p(1-p)$ output bits per input bit).
- **Cryptographic hash** (SHA-2/3) or **block cipher** (AES-CTR/CBC-MAC) compression: destroys bias and correlation.
- XOR of bits or LFSR mixing: reduces bias, weaker.

> Conditioning improves the **distribution**, but **never creates entropy**: hashing 20 bits of entropy into 256 bits still gives 20 bits.

**Entropy pool in the OS** (≈ 4096 bits): mixes events from many sources. Linux uses ChaCha20 + hashing (older: SHA-1), with interfaces /dev/random, /dev/urandom and getrandom(). Windows uses BCryptGenRandom (CNG, AES + SHA-256).

**How to mix fresh data into the pool:** $\text{Pool}=\text{rnd}$ or $\text{Pool}=H(\text{rnd})$ throws away accumulated entropy, and a repeated block gives the same pool. $\text{Pool}=\text{Pool}\oplus\text{rnd}$ cancels when the same block comes twice ($A\oplus A=0$) and lets a malicious source steer the pool. **Correct:** $\text{Pool}=H(\text{Pool}\,\|\,\text{rnd})$: entropy accumulates, and a repeated block still changes the pool.`,
    },
    {
      id: 'prng',
      title: 'PRNG as a state machine and its attacks',
      kind: 'concept',
      importance: 'must',
      body: md`A PRNG is a deterministic finite-state machine with three functions:
- $S_0=\text{Init}(\text{seed})$
- $S_{i+1}=U(S_i)$ (update)
- $O_i=G(S_i)$ (generate output)

The seed determines all future outputs, and the current state determines all following outputs.

**Attacks:**
- **Small state:** a 16-bit state used to derive an AES key → try all $2^{16}$ states, decrypt, done.
- **Low entropy seed:** seed = time + PID (Netscape 1995), Debian OpenSSL (2006–08, ~15 bits), cloned VMs with identical pools → same keys.
- **State reconstruction from outputs:** non-crypto PRNGs leak their state: LCG after 2–3 outputs, an $n$-bit LFSR after $2n$ bits (Berlekamp–Massey), MT19937 after 624 outputs.
- **Direct / distinguishing attacks:** outputs distinguishable from random (e.g. G = a mod operation).
- **Input-based attacks:** attacker-controlled inputs bias the output (FIPS 186 PRNG with chosen $y_i$). Fix: hash the inputs before use.
- **State compromise:** a leaked state (or a backdoor) lets the attacker predict outputs, unless the generator keeps mixing in fresh entropy and reseeds.

**CSPRNG requirements:**
1. **Unpredictability:** outputs indistinguishable from random, even given many previous outputs.
2. **Backtracking resistance:** a compromised state does **not** reveal **past** outputs (needs a one-way update $U$).
3. **Forward security / prediction resistance (break-in recovery):** after a compromise, **future** outputs become secure again once enough fresh entropy has been mixed in (reseeding).

Careful with the terms: the slides call property 3 "forward security" (it protects *future* outputs). Elsewhere "forward secrecy" often means that *past* keys stay safe, which here is property 2. In an answer, say explicitly whether you mean past or future outputs.

$U$ or $G$ must be cryptographic: stream cipher (ChaCha20, Salsa20), block cipher in CTR/OFB, hash, HMAC, or number-theoretic (RSA, BBS).`,
    },
    {
      id: 'designs',
      title: 'Standard CSPRNG designs',
      kind: 'concept',
      importance: 'understand',
      body: md`- **RSA PRNG:** $S_i=S_{i-1}^e\bmod N$, output LSB(s). **Blum Blum Shub:** $S_i=S_{i-1}^2\bmod N$ with $p\equiv q\equiv3\pmod4$, output LSB. **Provably secure** (BBS: if factoring / quadratic residuosity is hard), but very slow.
- **ANSI X9.17 / X9.31:** block cipher (3DES/AES) with a dedicated key $K$, timestamp $T$, state $V$: $I=E_K(T)$, $R=E_K(I\oplus V)$ (output), $V'=E_K(R\oplus I)$. If $K$ leaks, the state can never recover (no reseeding). Weak hard-coded keys in devices led to practical attacks.
- **FIPS 186 (DSS) PRNG:** one-way function $G$ (SHA-1 or DES) with seed $s$, optional input $y_i$.
- **Yarrow (1999):** two pools (fast and slow), reseeds controlled by an **entropy estimator**, which is fragile.
- **Fortuna (2003):** 32 pools, pool $i$ is used in every $2^i$-th reseed. Some pool always accumulates enough entropy before it is used, even if an attacker controls some sources, so **no entropy estimator is needed**. Core: AES-CTR with a periodically changed key. Considered one of the best designs.
- **NIST SP 800-90A DRBGs:** Hash-DRBG, HMAC-DRBG, CTR-DRBG with standardised reseeding and prediction resistance. **Dual_EC_DRBG** was withdrawn: whoever knows $d$ with $Q=dP$ can recover the state from about 30 output bytes (suspected NSA backdoor).`,
    },
    {
      id: 'failures',
      title: 'Famous RNG failures',
      kind: 'example',
      importance: 'understand',
      body: md`| case | what went wrong | lesson |
|---|---|---|
| Netscape SSL 1995 | seed = time + PID | brute-forceable seed |
| Debian OpenSSL 2006–08 | a code "cleanup" removed entropy, leaving ~15 bits | test entropy, not only output |
| Android Bitcoin wallets 2013 | broken SecureRandom → repeated ECDSA nonces | nonces must be unique and secret |
| Sony PS3 2010 | constant ECDSA nonce → private key | same |
| VM cloning / cold boot | identical pools → identical keys | reseed after clone/boot |
| ANSI X9.31 in devices | hard-coded key | keys of the generator must be secret |
| Dual_EC_DRBG 2007 | trapdoor in constants | use transparent constants |`,
    },
    {
      id: 'testing',
      title: 'Statistical randomness testing',
      kind: 'concept',
      importance: 'understand',
      body: md`A **test of randomness** computes a statistic (number of ones, frequency of $m$-bit blocks, longest run, linear complexity, matrix rank…) and compares it with its distribution for truly random data. Example: 0101…01 passes the frequency test (50 % ones) but fails the 2-bit block test (01 appears 50 % instead of 25 %).

**Hypothesis testing:** $H_0$ = "the data are random".
- **Type I error** (probability $\alpha$ = significance level, typically 0.0001–0.01): rejecting good random data.
- **Type II error** ($\beta$): accepting data from a bad generator.
- $\alpha$, $\beta$ and the sample size are linked. NIST STS reports **P-values**: reject $H_0$ if $P<\alpha$.

Test batteries: **NIST STS** (15 tests), Diehard, TestU01. Testing a cipher design needs GBs of data; on-device health tests must be fast.

> **Passing the tests ≠ cryptographic security.** A counter encrypted with a public key passes every test but is fully predictable. No set of tests is complete.`,
    },
  ],
  flashcards: [
    { id: 'l01-c1', front: 'Name four uses of randomness in cryptography.', back: 'Keys (symmetric/asymmetric), IVs and nonces, salts (password hashing), challenges in authentication protocols (also padding, blinding values).' },
    { id: 'l01-c2', front: 'TRNG vs PRNG: main pros and cons?', back: 'TRNG: real entropy, but slow, biased/correlated, not always available. PRNG: fast, always available, deterministic, only as unpredictable as its seed/state.' },
    { id: 'l01-c3', front: 'Why does a hybrid design TRNG → pool → CSPRNG make sense?', back: 'The TRNG supplies real entropy, the pool collects and mixes weak sources, and the CSPRNG expands the seed into fast output. Regular reseeding recovers the generator after a state compromise.' },
    { id: 'l01-c4', front: md`Entropy of a bit that is 1 with probability $p=0.1$?`, back: md`$H=-0.1\log_2 0.1-0.9\log_2 0.9\approx0.47$ bit (min-entropy only $\approx0.15$).` },
    { id: 'l01-c5', front: 'Does conditioning (hashing) increase entropy?', back: 'No. It removes bias and correlation (better distribution), but the output cannot have more entropy than the input.' },
    { id: 'l01-c6', front: 'Von Neumann extractor: rule and assumption?', back: 'Read bit pairs: 01 → 0, 10 → 1, drop 00/11. Removes bias only if the bits are independent; it loses most of the data.' },
    { id: 'l01-c7', front: 'Best way to mix a new random block into a pool?', back: md`$\text{Pool}=H(\text{Pool}\|\text{rnd})$. Replacement loses old entropy, and XOR cancels repeated blocks and lets a malicious source steer the pool.` },
    { id: 'l01-c8', front: 'Three functions of a PRNG?', back: md`Init (seed → $S_0$), Update $S_{i+1}=U(S_i)$, Generate $O_i=G(S_i)$.` },
    { id: 'l01-c9', front: 'Backtracking resistance vs prediction resistance (forward security)?', back: 'Backtracking resistance: a state compromise does not reveal past outputs (one-way update). Prediction resistance (the slides call it forward security): after a compromise, future outputs become secure again after reseeding with fresh entropy.' },
    { id: 'l01-c10', front: 'How many outputs are needed to reconstruct an LCG, an n-bit LFSR, MT19937?', back: 'LCG: 2–3 outputs; LFSR: 2n bits (Berlekamp–Massey); MT19937: 624 32-bit outputs.' },
    { id: 'l01-c11', front: 'Why does Fortuna not need an entropy estimator?', back: 'It has 32 pools, and pool i is used only in every 2^i-th reseed. Some pool always collects enough entropy before it is used, whatever the (unknown) entropy rate.' },
    { id: 'l01-c12', front: 'What was the Dual_EC_DRBG problem?', back: 'Whoever knows d with Q = d·P can recover the internal state from about 30 output bytes and predict all future output. It was a suspected NSA backdoor, and the generator was withdrawn.' },
    { id: 'l01-c13', front: 'What was the Debian OpenSSL bug?', back: 'A patch removed the entropy mixing, so the seed had only ~15 bits (the PID). All keys could be enumerated.' },
    { id: 'l01-c14', front: 'Type I vs type II error in randomness testing?', back: 'Type I (probability α): a good random sequence is rejected. Type II (β): a bad generator is accepted.' },
    { id: 'l01-c15', front: 'Does passing NIST STS prove a generator is secure?', back: 'No. Statistical tests check distribution properties, not unpredictability. A counter encrypted with AES under a known key passes them all.' },
    { id: 'l01-c16', front: 'BBS generator: update, output, security basis?', back: md`$S_i=S_{i-1}^2 \bmod N$, $N=pq$ with $p\equiv q\equiv3\pmod 4$; output the LSB. Secure if quadratic residuosity / factoring is hard, but slow.` },
  ],
  quiz: [
    { id: 'l01-q1', type: 'numeric', prompt: md`Shannon entropy (bits) of a bit that equals 1 with probability 0.1? (2 decimals)`, answer: 0.47, tolerance: 0.01, explanation: md`$-0.1\log_2 0.1-0.9\log_2 0.9=0.332+0.137=0.469$.` },
    { id: 'l01-q2', type: 'truefalse', prompt: 'Hashing raw TRNG output with SHA-256 increases its entropy to 256 bits per output.', answer: false, explanation: 'Conditioning never creates entropy. It only spreads the existing entropy uniformly over the output.' },
    { id: 'l01-q3', type: 'mcq', prompt: 'Which pool update keeps accumulated entropy and still changes the pool when the same input block arrives twice?', options: [md`$\text{Pool}=\text{rnd}$`, md`$\text{Pool}=H(\text{rnd})$`, md`$\text{Pool}=\text{Pool}\oplus\text{rnd}$`, md`$\text{Pool}=H(\text{Pool}\|\text{rnd})$`], answer: 3, explanation: 'Only hashing the old pool together with the new block accumulates entropy. XOR cancels a block that arrives twice.' },
    { id: 'l01-q4', type: 'mcq', prompt: 'A PRNG state of 16 bits is used to derive an AES-128 key. The attacker knows the PRNG design and a ciphertext. Attack cost?', options: [md`$2^{128}$`, md`$2^{64}$`, md`$2^{16}$`, md`$2^{8}$`], answer: 2, explanation: 'Enumerate all 2^16 states, derive each key, test decryption. The effective key strength is the state entropy.' },
    { id: 'l01-q5', type: 'mcq', prompt: 'The property "an attacker who learns the current state cannot compute earlier outputs" is called…', options: ['prediction resistance', 'backtracking resistance', 'unpredictability', 'whitening'], answer: 1, explanation: 'Backtracking resistance needs a one-way state update. Prediction resistance (the slides call it forward security) is about future outputs.' },
    { id: 'l01-q6', type: 'numeric', prompt: 'How many consecutive output bits of a 32-bit LFSR suffice to reconstruct it with Berlekamp–Massey?', answer: 64, explanation: '2n bits for an n-bit LFSR (linear complexity n).' },
    { id: 'l01-q7', type: 'multi', prompt: 'Which generators are NOT suitable for generating keys?', options: ['MT19937', 'LCG / rand()', 'HMAC-DRBG', 'ChaCha20-based CSPRNG', 'LFSR'], answer: [0, 1, 4], explanation: 'MT19937, LCGs and LFSRs leak their state through their outputs.' },
    { id: 'l01-q8', type: 'truefalse', prompt: 'In a NIST STS test, a P-value smaller than the significance level α leads to rejecting the hypothesis that the data are random.', answer: true, explanation: 'P < α ⇒ reject H0. The significance level α is the probability of a type I error.' },
    { id: 'l01-q9', type: 'mcq', prompt: 'Main improvement of Fortuna over Yarrow?', options: ['Uses SHA-1 instead of 3DES', 'Has 32 pools and avoids the fragile entropy estimator', 'Is provably secure under factoring', 'Needs no seed'], answer: 1, explanation: 'Fortuna uses pool i in every 2^i-th reseed, so no entropy estimation is needed.' },
    { id: 'l01-q10', type: 'numeric', prompt: 'How many raw bits from a source with 0.5 bits of entropy per bit are (at least) needed to seed a 128-bit key?', answer: 256, explanation: '128 / 0.5 = 256 raw bits, assuming ideal conditioning.' },
  ],
  notes: md`**Uses:** keys, IV/nonce, salt, challenges. **TRNG**: entropy, but slow, biased, not always present. **PRNG**: deterministic seed expansion. **Hybrid:** TRNG → pool (mix) → (re)seed CSPRNG.
**Quality** = unpredictability (entropy), uniformity (bias), independence (correlation).
**Shannon** $H=-\sum p\log_2p$; $p=0.1$: 0.47 bit, min-entropy $-\log_2 \max p$ = 0.15. Estimates depend on block size and usually over-estimate. **Attack cost = entropy, not state size.**
**Conditioning:** Von Neumann (01→0, 10→1, independent bits), hash, AES. **Never creates entropy.** Pool update $H(\text{Pool}\|\text{rnd})$ (not replace, not XOR).
**PRNG** = Init/Update/Generate. Attacks: small state (brute force), low-entropy seed (Netscape time+PID, Debian ~15 bits, VM clones), state from outputs (LCG 2–3, LFSR $2n$ bits by BM, MT 624), input-based (hash inputs!), state compromise (reseed).
**CSPRNG:** unpredictable; **backtracking resistance** (past outputs safe, one-way U); **forward security / prediction resistance** (future outputs safe after reseed). Built from stream cipher / AES-CTR / hash / HMAC / RSA, BBS (provable, slow).
**Designs:** X9.17: $I=E_K(T)$, $R=E_K(I\oplus V)$, $V'=E_K(R\oplus I)$, no recovery if K leaks. Yarrow: 2 pools + fragile estimator. **Fortuna:** 32 pools, pool $i$ every $2^i$-th reseed, no estimator, AES-CTR. SP 800-90A: Hash/HMAC/CTR-DRBG; **Dual_EC** backdoor ($Q=dP$).
**Testing:** $H_0$ random; type I = reject good ($\alpha$), type II = accept bad ($\beta$); reject if $P<\alpha$. NIST STS 15 tests, Diehard, TestU01. **Passing ≠ secure.**`,
};
