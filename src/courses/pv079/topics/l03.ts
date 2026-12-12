import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l03: Topic = {
  id: 'l03',
  lecture: 3,
  tag: 'L03',
  examGroup: 'SYM',
  title: 'Stream ciphers: LFSRs, RC4, A5/1, ChaCha20',
  summary: md`Synchronous vs self-synchronising stream ciphers, keystream reuse, LFSRs (period, linear complexity, Berlekamp–Massey) and how to make them non-linear, RC4 and A5/1 as cautionary examples, the Salsa20/ChaCha20 ARX design, and stream ciphers vs block cipher stream modes. *Note: the uploaded "stream ciphers" slides are a copy of the block-cipher deck; this lesson follows HAC chapter 6 and standard material.*`,
  sections: [
    {
      id: 'basics',
      title: 'Stream cipher principle',
      kind: 'definition',
      importance: 'must',
      body: md`A stream cipher generates a **keystream** $z_1z_2\ldots$ from a key (and an IV/nonce) and XORs it with the plaintext: $c_i=p_i\oplus z_i$. It is a practical version of the one-time pad, with a short key expanded by a (CS)PRNG.

- **Synchronous** (OFB, CTR, ChaCha20, RC4): the keystream does not depend on the plaintext. Bit errors do not propagate, but a lost or inserted bit desynchronises, so sender and receiver must stay in sync.
- **Self-synchronising** (CFB): the keystream depends on the previous $t$ ciphertext bits, so decryption recovers after $t$ correct bits; errors propagate for $t$ bits.

**Golden rule:** never reuse (key, nonce): $c\oplus c'=p\oplus p'$. Stream ciphers are **malleable** (flipping a ciphertext bit flips the same plaintext bit), so they need a MAC (ChaCha20-Poly1305).

Advantages: fast, no padding, small hardware, low latency, no error propagation (good for radio and voice).`,
    },
    {
      id: 'lfsr',
      viz: [{ id: 'lfsr' }],
      title: 'LFSRs',
      kind: 'concept',
      importance: 'must',
      body: md`A **linear feedback shift register** of length $L$ shifts its state each step; the new bit is an XOR of selected state bits (taps), given by the connection polynomial $C(x)=1+c_1x+\dots+c_Lx^L$:
$$s_{j}=c_1s_{j-1}\oplus c_2s_{j-2}\oplus\dots\oplus c_Ls_{j-L}.$$

- **Maximum period** $2^L-1$ when $C(x)$ is **primitive** (the m-sequence). Such sequences have good statistics (balanced, run properties) and pass many randomness tests.
- **Linear complexity** of a sequence = length of the shortest LFSR that generates it.
- **Berlekamp–Massey** finds that LFSR from $2L$ consecutive output bits. So an LFSR used directly as a keystream is broken by **known plaintext of $2L$ bits**.

**Making LFSRs secure-ish:** destroy linearity:
- **non-linear combination generator:** several LFSRs combined by a non-linear Boolean function. It must be correlation-immune, otherwise **correlation attacks** recover the LFSRs one by one (divide and conquer);
- **non-linear filter generator:** a non-linear function of several stages of one LFSR;
- **clock control:** irregular stepping (A5/1 majority clocking, shrinking generator).

Hardware-oriented eSTREAM ciphers (Trivium, Grain) follow these ideas.`,
      formulas: [
        { id: 'lfsr-period', name: 'LFSR period and linear complexity', tex: md`\text{period}_{\max}=2^L-1,\qquad \text{BM needs }2L\text{ bits}`, symbols: [{ sym: 'L', meaning: 'register length = degree of the primitive connection polynomial' }], intuition: 'The all-zero state is excluded, so all other 2^L − 1 states are visited.', pitfalls: 'A long period does not mean security: linear complexity L means only 2L known keystream bits break it.' },
      ],
    },
    {
      id: 'examples',
      title: 'RC4 and A5/1: what went wrong',
      kind: 'example',
      importance: 'understand',
      body: md`**RC4** (1987): a byte-oriented permutation state of 256 bytes, very simple and fast in software. Problems:
- **biased keystream**: e.g. the second output byte is 0 with probability $2/256$, and the first bytes correlate with the key;
- **no nonce input**: protocols concatenate IV and key, which made the **WEP** key-recovery attacks (Fluhrer–Mantin–Shamir) possible.
- It is prohibited in TLS (RFC 7465, 2015).

**A5/1** (GSM): three LFSRs (19 + 22 + 23 = 64 bits) with majority clocking. Broken by **time–memory trade-off** tables (Barkan–Biham–Keller: ciphertext-only attack using the known structure of GSM error-correction coding) and by rainbow tables (2009).

Lessons: small state, linear building blocks, key and IV setup mistakes and biased early output kill stream ciphers.`,
    },
    {
      id: 'chacha',
      title: 'Salsa20 / ChaCha20',
      kind: 'concept',
      importance: 'must',
      body: md`**ChaCha20** (Bernstein, a Salsa20 variant, eSTREAM portfolio):
- state of 16 32-bit words: 4 constants, a **256-bit key**, a block counter and a nonce (RFC 8439: 32-bit counter + 96-bit nonce);
- **ARX** design: only 32-bit **A**dditions, **R**otations and **X**ORs, so it is **constant-time** by construction (no tables, no cache timing) and fast on CPUs without AES-NI;
- 20 rounds (10 double rounds of column + diagonal **quarter rounds**). The permuted state is **added to the input** (feed-forward), which makes the function non-invertible.
- Each 64-byte keystream block is $\text{ChaCha}(K,\text{nonce},\text{counter})$, so it is a counter-mode design with **random access** and parallelism.

**ChaCha20-Poly1305** is an AEAD (TLS 1.3, WireGuard, SSH). A full stream cipher can serve as a **CSPRNG** (the Linux kernel RNG uses ChaCha20).`,
      viz: [{ id: 'chacha' }],
    },
    {
      id: 'compare',
      title: 'Stream cipher vs block cipher in a stream mode',
      kind: 'summary',
      importance: 'understand',
      body: md`| | dedicated stream cipher (ChaCha20, Trivium) | block cipher in CTR/OFB/CFB |
|---|---|---|
| primitive | keystream generator | PRP turned into a keystream |
| speed | very fast in SW (ARX) or tiny HW (LFSR-based) | fast with AES-NI |
| padding | no | no |
| nonce rule | unique | unique (CTR/OFB) / unpredictable (CFB) |
| integrity | no → add Poly1305 / MAC | no → GCM / CCM / MAC |
| side channels | ARX: constant time | table AES leaks via cache; AES-NI ok |`,
    },
  ],
  flashcards: [
    { id: 'l03-c1', front: 'Synchronous vs self-synchronising stream cipher?', back: 'Synchronous: keystream independent of plaintext/ciphertext (OFB, CTR, ChaCha20). No error propagation, but a lost bit desynchronises. Self-synchronising: keystream depends on previous ciphertext bits (CFB), recovers after t bits, errors propagate t bits.' },
    { id: 'l03-c2', front: 'Why must a stream cipher never reuse (key, nonce)?', back: md`The same keystream gives $c\oplus c'=p\oplus p'$ (two-time pad): known or guessable plaintext reveals the other message.` },
    { id: 'l03-c3', front: 'Maximum period of an L-bit LFSR and the condition?', back: md`$2^L-1$, reached when the connection polynomial is primitive.` },
    { id: 'l03-c4', front: 'What does Berlekamp–Massey do?', back: 'From 2L consecutive output bits it computes the shortest LFSR (linear complexity L) generating the sequence. A plain LFSR keystream is broken by 2L known plaintext bits.' },
    { id: 'l03-c5', front: 'Three ways to add non-linearity to LFSR generators?', back: 'Non-linear combination of several LFSRs, a non-linear filter function on one LFSR, irregular clock control (A5/1, shrinking generator).' },
    { id: 'l03-c6', front: 'What is a correlation attack?', back: 'If the combining function output correlates with one LFSR, that LFSR can be attacked separately (divide and conquer), e.g. 2^L1 + 2^L2 + … instead of 2^(L1+L2+…).' },
    { id: 'l03-c7', front: 'Main weaknesses of RC4?', back: 'Biased keystream bytes (e.g. 2nd byte = 0 with probability 2/256), key correlations in the first outputs, no nonce input (WEP built IV‖key → FMS attack). Prohibited in TLS since 2015.' },
    { id: 'l03-c8', front: 'How was A5/1 (GSM) broken?', back: 'Small 64-bit state of three LFSRs → time–memory trade-off / rainbow tables; ciphertext-only thanks to known redundancy of the GSM error-correction coding.' },
    { id: 'l03-c9', front: 'ChaCha20: key, nonce, counter, rounds, operations?', back: '256-bit key, 96-bit nonce + 32-bit counter (RFC 8439), 20 rounds (10 double rounds), only 32-bit add, rotate, XOR (ARX).' },
    { id: 'l03-c10', front: 'Why is ChaCha20 naturally constant-time?', back: 'ARX uses no secret-dependent table lookups or branches, so there is no cache-timing leak (unlike table-based AES).' },
    { id: 'l03-c11', front: 'Do stream ciphers provide integrity?', back: 'No, they are malleable (a ciphertext bit flip → the same plaintext bit flips). Combine with a MAC → ChaCha20-Poly1305.' },
  ],
  quiz: [
    { id: 'l03-q1', type: 'numeric', prompt: 'Maximum period of a 7-bit LFSR with a primitive connection polynomial?', answer: 127, explanation: '2^7 − 1 = 127 (the all-zero state is excluded).' },
    { id: 'l03-q2', type: 'numeric', prompt: 'How many known keystream bits does Berlekamp–Massey need to recover a 64-bit LFSR?', answer: 128, explanation: '2L = 128.' },
    { id: 'l03-q3', type: 'mcq', prompt: 'Which stream cipher design is self-synchronising?', options: ['CTR', 'OFB', 'CFB', 'ChaCha20'], answer: 2, explanation: 'In CFB the keystream depends on previous ciphertext.' },
    { id: 'l03-q4', type: 'mcq', prompt: 'ChaCha20 is built from…', options: ['S-boxes and MDS matrices', 'additions, rotations and XORs on 32-bit words', 'LFSRs with majority clocking', 'modular exponentiation'], answer: 1, explanation: 'ARX design.' },
    { id: 'l03-q5', type: 'truefalse', prompt: 'A long LFSR period guarantees cryptographic security.', answer: false, explanation: 'Linearity: 2L known bits reveal the whole register by Berlekamp–Massey.' },
    { id: 'l03-q6', type: 'multi', prompt: 'Which statements about RC4 are true?', options: ['Its keystream is biased', 'It takes a separate nonce input by design', 'Its misuse in WEP led to key recovery', 'It is recommended for TLS 1.3'], answer: [0, 2], explanation: 'RC4 has no nonce input (WEP concatenated IV and key); it is banned in TLS.' },
    { id: 'l03-q7', type: 'mcq', prompt: 'One bit of a ChaCha20 ciphertext is flipped in transit (no MAC). Result?', options: ['decryption fails', 'the whole 64-byte block is garbled', 'exactly that plaintext bit flips', 'all following blocks are garbled'], answer: 2, explanation: 'A synchronous stream cipher: no error propagation, fully malleable.' },
  ],
  notes: md`**Stream cipher:** $c_i=p_i\oplus z_i$, keystream from (K, nonce). **Synchronous** (CTR, OFB, ChaCha20, RC4): no error propagation, lost bit → desync. **Self-sync** (CFB): recovers after $t$ bits. **Never reuse (K, nonce)** → $c\oplus c'=p\oplus p'$. Malleable → add MAC (Poly1305).
**LFSR:** $s_j=\bigoplus c_k s_{j-k}$; primitive polynomial → period $2^L-1$, good statistics, but **linear**: Berlekamp–Massey recovers it from $2L$ bits. Fixes: non-linear combiner (must be correlation-immune, otherwise correlation attack = divide and conquer), non-linear filter, clock control (A5/1, shrinking). Trivium, Grain.
**RC4:** biased bytes, no nonce (WEP IV‖key → FMS), banned in TLS. **A5/1:** 3 LFSRs, 64-bit state, broken by TMTO / rainbow tables (ciphertext-only via GSM coding redundancy).
**ChaCha20:** 256-bit key, 96-bit nonce, 32-bit counter, 20 rounds of ARX quarter rounds + feed-forward; constant-time, counter mode (random access), CSPRNG in Linux; AEAD ChaCha20-Poly1305 (TLS 1.3, WireGuard).`,
};
