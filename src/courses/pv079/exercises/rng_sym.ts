/**
 * Original exam-style questions (10 points each, split into sub-questions like the real exam).
 * Model answers are deliberately short: they list what earns the points.
 */
import type { Exercise } from '../../../platform/types';
import { md } from '../md';

export const rngSym: Exercise[] = [
  {
    id: 'R1',
    title: 'TRNG, PRNG and the hybrid design',
    tutorial: 1,
    examGroup: 'RNG',
    topicId: 'l01',
    category: 'principles',
    ref: 'cf. L01',
    tier: 'core',
    prompt: md`a) Give two advantages and two disadvantages of a TRNG compared with a PRNG. **[3 pts]**
b) Why do operating systems use the chain TRNG → entropy pool → CSPRNG instead of the TRNG alone? **[4 pts]**
c) A colleague hashes 32 bits of timer jitter with SHA-256 and uses the result as an AES-256 key. How strong is the key? **[3 pts]**`,
    hints: ['Think about speed, availability and bias.', 'What does hashing do to entropy?'],
    solution: md`a) TRNG **+** real, non-deterministic entropy; no seed to protect / not reproducible by an attacker. **−** slow; biased or correlated (needs conditioning); not available on all platforms; quality hard to estimate.
b) The TRNG supplies (slow, biased) entropy; the **pool** collects and mixes many weak sources (bias and correlation removed, robust if one source is bad or attacker-controlled); the **CSPRNG** expands the seed into **fast**, always-available output; regular **reseeding** restores security after a state compromise.
c) At most **32 bits** (≈ $2^{32}$ guesses). Hashing conditions the distribution but **does not add entropy**. Attack cost = entropy, not key length.`,
    rubric: ['a) two correct pros and two correct cons', 'b) role of the pool (mixing/collecting)', 'b) role of the CSPRNG (speed/availability) and reseeding', 'c) states ≤ 32-bit strength', 'c) justification: conditioning does not create entropy'],
  },
  {
    id: 'R2',
    title: 'Entropy calculations',
    tutorial: 1,
    examGroup: 'RNG',
    topicId: 'l01',
    category: 'calc',
    ref: 'cf. L01',
    tier: 'core',
    prompt: md`A raw noise source outputs independent bits with $P(1)=0.2$.
a) Compute the Shannon entropy per bit. **[3 pts]**
b) How many raw bits are needed (at least) to seed a 128-bit key, assuming ideal conditioning? **[2 pts]**
c) Explain how the von Neumann extractor works and what fraction of input bits it outputs for this source. **[3 pts]**
d) Why are entropy estimates often too optimistic? **[2 pts]**`,
    solution: md`a) $H=-0.2\log_2 0.2-0.8\log_2 0.8=0.464+0.258\approx\mathbf{0.72}$ bit.
b) $128/0.72\approx\mathbf{178}$ raw bits (more in practice as a safety margin).
c) Take non-overlapping pairs: 01 → 0, 10 → 1, discard 00 and 11. Since $P(01)=P(10)=p(1-p)$, the output is unbiased **if the bits are independent**. A pair yields a bit with probability $2p(1-p)=0.32$, i.e. **0.16 output bits per input bit**.
d) The estimate depends on the block size chosen (correlation over longer blocks is missed); limited samples; endless possible correlations cannot all be tested. So entropy is usually **over-estimated**.`,
    rubric: ['a) correct formula', 'a) correct value ≈ 0.72', 'b) ≈ 178 bits', 'c) rule + independence assumption', 'c) rate 0.16 per input bit', 'd) block size / correlation / sample size argument'],
  },
  {
    id: 'R3',
    title: 'CSPRNG properties and state compromise',
    tutorial: 1,
    examGroup: 'RNG',
    topicId: 'l01',
    category: 'compare',
    ref: 'cf. L01',
    tier: 'core',
    prompt: md`a) Define backtracking resistance and prediction resistance (forward security) of a CSPRNG. Which design element provides each? **[4 pts]**
b) Why is ANSI X9.17 weak against compromise of its key $K$? **[3 pts]**
c) Why is Fortuna considered more robust than Yarrow? **[3 pts]**`,
    solution: md`a) **Backtracking resistance:** a compromised internal state does not reveal **earlier** outputs. Provided by a **one-way state update** $U$. **Prediction resistance / forward security:** after a compromise, **future** outputs become unpredictable again. Provided by **reseeding with fresh entropy** (enough of it at once).
b) The state $V$ and outputs are computed with a fixed generator key $K$ and a mostly predictable timestamp $T$: an attacker who knows $K$ (and sees an output) can compute future and past values; there is **no mechanism to mix in new entropy**, so the generator never recovers.
c) Yarrow relies on an **entropy estimator** to decide when to reseed, which is fragile and can be fooled. Fortuna uses **32 pools** with pool $i$ used every $2^i$-th reseed, so some pool always accumulates enough entropy, even if the attacker controls some sources or forces frequent outputs. No estimator is needed.`,
    rubric: ['a) correct definition of backtracking resistance (past)', 'a) correct definition of prediction resistance (future)', 'a) one-way update vs reseeding identified', 'b) fixed key, no entropy injection, no recovery', 'c) estimator problem vs 32 pools schedule'],
  },
  {
    id: 'R4',
    title: 'Choosing randomness in practice',
    tutorial: 1,
    examGroup: 'RNG',
    topicId: 'l01',
    category: 'apply',
    ref: 'cf. L01',
    tier: 'core',
    prompt: md`For each case, say what to use (or what went wrong) and why. **[2.5 pts each]**
a) A Monte-Carlo physics simulation that must be reproducible.
b) A web server generating TLS session keys on a freshly cloned VM.
c) An IoT device generating its RSA key at first boot in the factory.
d) A developer argues that a generator is fine because it passes NIST STS.`,
    solution: md`a) A fast non-cryptographic PRNG (e.g. MT19937) **with a recorded seed**. Unpredictability is not needed, reproducibility is.
b) The OS CSPRNG (getrandom / /dev/urandom), **but ensure reseeding after cloning**: clones start with identical pools/states → identical keys. Mix in fresh entropy (hypervisor RNG, virtio-rng) before generating keys.
c) Low entropy at first boot (no user input, identical firmware) → predictable or **shared primes** (gcd attacks). Wait until the pool is seeded, use a hardware TRNG, or inject entropy during manufacturing.
d) Statistical tests check distributions, **not unpredictability**: a counter encrypted under a known key passes them. Security needs a CSPRNG design and a sufficiently entropic seed.`,
    rubric: ['a) reproducible PRNG with seed', 'b) CSPRNG + reseed after clone', 'c) low boot entropy / shared primes + remedy', 'd) passing tests ≠ unpredictability'],
  },
  {
    id: 'R5',
    title: 'Randomness testing',
    tutorial: 1,
    examGroup: 'RNG',
    topicId: 'l01',
    category: 'principles',
    ref: 'cf. L01',
    tier: 'extra',
    prompt: md`a) Explain type I and type II errors in randomness testing and how the significance level relates to them. **[4 pts]**
b) The sequence 0101…01 is tested. Which of the tests "frequency of ones" and "frequency of 2-bit blocks" detects it, and why? **[3 pts]**
c) Why can no test battery be complete? **[3 pts]**`,
    solution: md`a) $H_0$: data are random. **Type I:** rejecting $H_0$ although the data are random (a good generator fails); its probability is the **significance level $\alpha$** (0.0001–0.01). **Type II:** accepting $H_0$ for a bad generator (probability $\beta$). $\alpha$, $\beta$ and the sample size are linked: a smaller $\alpha$ → a larger $\beta$ for a fixed sample. NIST STS rejects when $P<\alpha$.
b) Frequency of ones: 50 %, **passes**. 2-bit blocks: 01 has frequency 50 % (expected 25 %), 00/11 never appear → **fails**.
c) Every test checks only one statistic; there are infinitely many possible regularities (any deterministic generator has some), so a new test may always find a new anomaly. Passing a finite battery proves nothing about unpredictability.`,
    rubric: ['a) type I definition + α', 'a) type II definition + trade-off', 'b) frequency test passes', 'b) 2-bit block test fails with reason', 'c) infinitely many regularities / one statistic per test'],
  },
  {
    id: 'S1',
    title: 'Encryption basics: AES vs Rijndael, key sizes, hybrid encryption',
    tutorial: 2,
    examGroup: 'SYM',
    topicId: 'l02',
    category: 'compare',
    ref: 'cf. Exam slides (example question), L02, L05',
    tier: 'core',
    prompt: md`a) How does AES differ from Rijndael? **[2 pts]**
b) Why do symmetric ciphers and RSA need significantly different key sizes for comparable security? **[4 pts]**
c) Why do security protocols combine symmetric and asymmetric encryption? **[4 pts]**`,
    solution: md`a) **Block size**: Rijndael supports 128-, 192- and 256-bit blocks; **AES fixes the block to 128 bits** (AES is a subset of Rijndael). The key sizes (128/192/256) are the same, so they are not the difference.
b) For a well-designed symmetric cipher, the best known attack is **brute force**, $2^k$ operations. RSA keys have **mathematical structure**: breaking RSA reduces to factoring $N$, for which **sub-exponential** algorithms (GNFS) exist. So $N$ must be much longer for the same work: 128-bit security ≈ **3072-bit** RSA (112 ≈ 2048).
c) Asymmetric crypto solves **key distribution / authentication** (no pre-shared secret, signatures) but is **slow** (~1000×) and limited in message size; symmetric crypto is **fast** for bulk data but needs a shared key. Hybrid: use PKC (or DH) to establish a **symmetric session key**, then encrypt the data symmetrically. This also enables per-session keys and **forward secrecy** with ephemeral DH.`,
    rubric: ['a) block size difference (not key sizes)', 'b) symmetric: brute force 2^k', 'b) RSA: structure, sub-exponential factoring', 'b) example equivalence (3072 ↔ 128)', 'c) PKC: key distribution but slow', 'c) symmetric: fast but needs a key → session key'],
  },
  {
    id: 'S2',
    title: 'Brute force and security levels',
    tutorial: 2,
    examGroup: 'SYM',
    topicId: 'l02',
    category: 'calc',
    ref: 'cf. L02, L11',
    tier: 'core',
    prompt: md`Assume an attacker tests $10^{12}$ keys per second ($\approx2^{40}$).
a) Estimate the expected time to find a 56-bit DES key and a 80-bit key. **[4 pts]**
b) Why does double DES not give 112-bit security? Give time and memory of the attack. **[4 pts]**
c) What is the effective security of 3-key 3DES and why? **[2 pts]**`,
    hints: ['1 year ≈ 2^25 s.'],
    solution: md`a) DES: $2^{56}/2^{40}=2^{16}$ s ≈ 18 h worst case, **≈ 9 h expected** (half the space). 80 bits: $2^{40}$ s ≈ 35 000 years (≈ 17 000 expected): infeasible for this attacker.
b) **Meet-in-the-middle:** for a known (P, C) compute and store $E_{K_1}(P)$ for all $2^{56}$ $K_1$, then compute $D_{K_2}(C)$ for all $K_2$ and look for matches → time $\approx2^{57}$, memory $\approx2^{56}$ (plus a second pair to filter false matches). So 2DES ≈ DES security.
c) About **112 bits**: MITM splits the three encryptions into 1 + 2 layers, needing $2^{112}$ work (with $2^{56}$ memory), although the key has 168 bits.`,
    rubric: ['a) DES estimate ≈ hours', 'a) 80-bit estimate ≈ 10^4 years', 'b) MITM description', 'b) time 2^57, memory 2^56', 'c) ≈ 112 bits via MITM'],
  },
  {
    id: 'S3',
    title: 'Mode equations and error propagation',
    tutorial: 2,
    examGroup: 'SYM',
    topicId: 'l02',
    category: 'calc',
    ref: 'cf. L02',
    tier: 'core',
    prompt: md`a) Write the encryption and decryption equations of CBC and CTR. **[3 pts]**
b) One bit of ciphertext block $C_3$ is flipped in transit. Which plaintext bits are affected after decryption in CBC, CTR and CFB-128? **[4 pts]**
c) Which of the three modes can encrypt in parallel, and which need padding? **[3 pts]**`,
    solution: md`a) CBC: $C_i=E_K(P_i\oplus C_{i-1})$, $P_i=D_K(C_i)\oplus C_{i-1}$, $C_0=IV$. CTR: $C_i=P_i\oplus E_K(N\|i)$, $P_i=C_i\oplus E_K(N\|i)$ (only $E$ used).
b) **CBC:** $P_3$ completely garbled (≈ half its bits), and **the same bit flipped in $P_4$**; others fine. **CTR:** only **that one bit of $P_3$** flips. **CFB-128:** the same bit flips in $P_3$, and $P_4$ is garbled (it uses $E_K(C_3)$); then it resynchronises.
c) Parallel encryption: **CTR** only (CBC and CFB are sequential; their decryption is parallel). Padding: **CBC** only (CTR and CFB are stream modes).`,
    rubric: ['a) CBC equations', 'a) CTR equations', 'b) CBC effect correct', 'b) CTR and CFB effect correct', 'c) parallelism', 'c) padding'],
  },
  {
    id: 'S4',
    title: 'Confusion, diffusion and round design',
    tutorial: 2,
    examGroup: 'SYM',
    topicId: 'l02',
    category: 'principles',
    ref: 'cf. L02',
    tier: 'core',
    prompt: md`a) Define confusion and diffusion and name the attack each prevents. **[4 pts]**
b) Which components of an SPN round provide them? What is the role of the round-key XOR? **[3 pts]**
c) Why is a Feistel round invertible even when its round function is not? **[3 pts]**`,
    solution: md`a) **Confusion:** a complex, non-linear relation between key and ciphertext, so known PT–CT pairs give no local information about key bits; prevents **key recovery** (e.g. byte-wise brute force). **Diffusion:** each plaintext bit affects many ciphertext bits (avalanche ≈ 50 %), hiding plaintext statistics and structure; prevents **plaintext / statistical recovery**.
b) **S-boxes** (non-linear) → confusion; **linear mixing** (permutations, rotations, MixColumns) → diffusion. The key XOR is linear: it only **injects** the key (no confusion by itself). A key schedule makes the rounds different.
c) $L'=R$, $R'=L\oplus F(R,K)$; inverse: $R=L'$, $L=R'\oplus F(L',K)$. Only $F$ evaluated **forward** is needed; XOR is self-inverse.`,
    rubric: ['a) confusion definition + key recovery', 'a) diffusion definition + structure recovery', 'b) S-box vs linear layer', 'b) key XOR only injects the key', 'c) inverse equations'],
  },
  {
    id: 'S5',
    title: 'IV and nonce misuse',
    tutorial: 2,
    examGroup: 'SYM',
    topicId: 'l02',
    category: 'protocol',
    ref: 'cf. L02',
    tier: 'core',
    prompt: md`a) A system uses CTR mode and a hard-coded nonce for every message. What can a passive attacker do? **[3 pts]**
b) A TLS-1.0-like system uses CBC where the IV of the next record is the last ciphertext block of the previous one (known in advance). Describe how a chosen-plaintext attacker can test a guess for a secret block. **[4 pts]**
c) Which property does each mode require from its IV/nonce (CBC, CTR, OFB)? **[3 pts]**`,
    solution: md`a) The same keystream is reused: $C_1\oplus C_2=P_1\oplus P_2$; with known or guessable parts of one message (headers, crib dragging) the other is recovered. Also malleability is unchanged.
b) Secret block $P_s$ was encrypted as $C_s=E_K(P_s\oplus IV_s)$ ($IV_s$ = previous block, known). The attacker knows the next IV $IV_n$ in advance and submits $P^*=G\oplus IV_s\oplus IV_n$. Then $C^*=E_K(G\oplus IV_s)$, which equals $C_s$ **iff $G=P_s$**. Repeated guesses (byte at a time when the attacker controls alignment: BEAST) recover the secret.
c) CBC: **unpredictable** (random) IV. CTR: **unique** nonce/counter per key (never repeated, may be predictable). OFB: **unique** IV (reuse repeats the keystream).`,
    rubric: ['a) keystream reuse → P1 ⊕ P2', 'b) construction of the guess block', 'b) equality test explained', 'c) CBC unpredictable', 'c) CTR/OFB unique'],
  },
  {
    id: 'S6',
    title: 'Choose a mode',
    tutorial: 2,
    examGroup: 'SYM',
    topicId: 'l02',
    category: 'apply',
    ref: 'cf. L02, L04',
    tier: 'core',
    prompt: md`Choose a suitable construction and give one reason each. **[2 pts each]**
a) Encrypting network packets that must also be protected against modification.
b) Full-disk encryption of sectors (no space for IV or tag).
c) Encrypting a single random 128-bit key under a key-encryption key.
d) A satellite link with frequent bit errors where errors must not spread.
e) Encrypting a large file that must support random-access reads.`,
    solution: md`a) **AEAD**: AES-GCM or ChaCha20-Poly1305 (confidentiality + integrity, authenticated headers as AD, unique nonce per packet).
b) **XTS** (tweakable by sector number, no ciphertext expansion; CTR would reuse the keystream when a sector is rewritten).
c) **Key wrap (KW/KWP)** or, for a single random block, ECB is acceptable (no patterns to leak); KW adds integrity.
d) A synchronous stream mode, **CTR (or OFB)**: a bit error affects only the same bit; add a MAC per frame if integrity is needed.
e) **CTR** (or GCM per chunk): any block can be decrypted independently by computing $E_K(N\|i)$.`,
    rubric: ['a) AEAD', 'b) XTS', 'c) key wrap / ECB single block', 'd) CTR/OFB', 'e) CTR'],
  },
  {
    id: 'S7',
    title: 'Padding',
    tutorial: 2,
    examGroup: 'SYM',
    topicId: 'l02',
    category: 'calc',
    ref: 'cf. L02',
    tier: 'core',
    prompt: md`a) Why is zero padding problematic? **[2 pts]**
b) Write the PKCS#7 padding (in hex) for a 13-byte message and for a 32-byte message, block size 16. **[4 pts]**
c) Why can revealing whether the padding is valid be dangerous in CBC mode? **[4 pts]**`,
    solution: md`a) It is **ambiguous**: a message ending in 0x00 bytes cannot be distinguished from padding, so it cannot be removed reliably.
b) 13 bytes → add **03 03 03**. 32 bytes (aligned) → add a **full block of 16 × 0x10**.
c) It creates a **padding oracle** (adaptive chosen-ciphertext). XORing $\Delta$ into $C_{i-1}$ XORs $\Delta$ into $P_i$, so the attacker can try values until the padding is valid and learn $P_i$ byte by byte (≤ 256 queries per byte) without the key. Fix: Encrypt-then-MAC / AEAD.`,
    rubric: ['a) ambiguity', 'b) 03 03 03', 'b) full 0x10 block', 'c) oracle mechanism (XOR into previous block)', 'c) consequence + fix'],
  },
  {
    id: 'S8',
    title: 'LFSR-based stream ciphers',
    tutorial: 3,
    examGroup: 'SYM',
    topicId: 'l03',
    category: 'principles',
    ref: 'cf. HAC ch. 6 (stream ciphers)',
    tier: 'core',
    prompt: md`a) What is the maximum period of a 20-bit LFSR, and when is it reached? **[2 pts]**
b) Why is a single LFSR output unusable as a keystream even with a very long period? How many known plaintext bits does an attack need? **[4 pts]**
c) Name two ways of making LFSR-based generators secure-ish and one attack class designers must consider. **[4 pts]**`,
    solution: md`a) $2^{20}-1=1\,048\,575$, when the connection polynomial is **primitive**.
b) It is **linear**: Berlekamp–Massey recovers the shortest LFSR (linear complexity $L$) from **$2L$ = 40** consecutive keystream bits (obtained from known plaintext ⊕ ciphertext), then the whole keystream is predictable.
c) **Non-linear combination** of several LFSRs, a **non-linear filter** function on the state, **irregular clocking** (A5/1, shrinking generator). Attack classes: **correlation attacks** (if the output correlates with one LFSR, attack it separately), algebraic attacks, TMTO for small states (A5/1).`,
    rubric: ['a) 2^20 − 1 with primitive polynomial', 'b) linearity + Berlekamp–Massey', 'b) 2L = 40 bits', 'c) two methods', 'c) correlation attack (or another valid class)'],
  },
  {
    id: 'S9',
    title: 'Stream cipher vs block cipher',
    tutorial: 3,
    examGroup: 'SYM',
    topicId: 'l03',
    category: 'compare',
    ref: 'cf. HAC ch. 6, L02',
    tier: 'extra',
    prompt: md`a) Compare synchronous and self-synchronising stream ciphers (example, error behaviour). **[4 pts]**
b) Give two reasons why ChaCha20 is preferred over RC4, and one reason it can be preferred over table-based AES. **[4 pts]**
c) Why is ChaCha20 used together with Poly1305? **[2 pts]**`,
    solution: md`a) **Synchronous** (CTR, OFB, ChaCha20): keystream independent of the message; a bit error affects only that bit; a **lost/inserted bit desynchronises**. **Self-synchronising** (CFB): keystream from previous ciphertext; errors propagate for a few segments, then it **recovers automatically**.
b) RC4: **biased keystream**, key correlations, **no nonce input** (WEP attacks), banned in TLS; ChaCha20: a nonce/counter input, no known biases, 256-bit key, large safety margin. Versus table AES: **ARX is constant-time** (no cache timing leaks) and fast without AES-NI.
c) A stream cipher gives **no integrity** (malleable bit flips). Poly1305 adds a one-time MAC → AEAD (TLS 1.3, WireGuard).`,
    rubric: ['a) synchronous: example + error behaviour', 'a) self-synchronising: example + recovery', 'b) two RC4 problems', 'b) constant-time vs table AES', 'c) integrity'],
  },
];
