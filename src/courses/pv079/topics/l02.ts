import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l02: Topic = {
  id: 'l02',
  lecture: 2,
  tag: 'L02',
  examGroup: 'SYM',
  title: 'Block ciphers, modes of operation, padding',
  summary: md`Block cipher = keyed permutation; block and key size vs attacker resources; confusion, diffusion and the avalanche criterion; SPN vs Feistel; DES, its attacks, 2DES/3DES; the AES competition, AES vs Rijndael; modes ECB, CBC, CFB, OFB, CTR (formulas, IV rules, error propagation, parallelism); padding; mode pitfalls and AEAD.`,
  sections: [
    {
      id: 'perm',
      title: 'Block cipher = keyed permutation; block and key size',
      kind: 'definition',
      importance: 'must',
      body: md`A block cipher is a family of permutations $E_K:\{0,1\}^n\to\{0,1\}^n$, one bijection per key. Decryption is the inverse permutation.

**Block size $n$:** a codebook of all $2^n$ plaintext–ciphertext pairs reveals the whole mapping without the key. Small blocks also cause birthday problems: after about $2^{n/2}$ blocks under one key, ciphertext blocks repeat (Sweet32 on 64-bit 3DES/Blowfish). 64-bit blocks: DES, PRESENT, TEA; lightweight 32/48/64 bits: Simon, Speck, KATAN; **AES: 128**.

**Key size:** brute force over $2^k$ keys must be infeasible for the strongest attacker:
- one modern core with AES-NI: about $3$–$5\cdot10^8$ AES operations per second;
- supercomputers: ~1–2 exaFLOPS; the Bitcoin network: ~$10^{20}$ hashes per second.
- So **56 bits** (DES) falls in hours to days on dedicated HW, **80 bits** is borderline against nation states, and **128 bits** is out of reach (≈ $10^{11}$ years even at $10^{20}$/s).

An explicit permutation table is impossible ($n\cdot2^n$ bits, i.e. 16 GB for $n=32$), so ciphers are **compact round-based constructions**.`,
      formulas: [
        {
          id: 'bf-time',
          name: 'Brute-force time',
          tex: md`T\approx\frac{2^{k}}{R}\quad(\text{expected }2^{k-1}/R)`,
          symbols: [
            { sym: 'k', meaning: 'key length in bits' },
            { sym: 'R', meaning: 'keys tested per second (all devices)' },
          ],
          intuition: 'Each extra key bit doubles the work. 10 bits ≈ ×1000.',
          pitfalls: md`One year ≈ $3.15\cdot10^7\approx2^{25}$ s. $10^{12}\approx2^{40}$. So $2^{80}$ at $2^{40}$/s takes $2^{40}$ s ≈ 35 000 years.`,
        },
      ],
    },
    {
      id: 'confdiff',
      title: 'Confusion, diffusion, SAC',
      kind: 'definition',
      importance: 'must',
      body: md`**Confusion** (key → ciphertext): every ciphertext bit should depend on the key in a complex, **non-linear** way, so known PT–CT pairs give no local information about key bits.
- No confusion ($C_i=P_i\oplus K_i$): one known pair reveals the key.
- Weak confusion (each key byte affects one CT byte): brute force byte by byte, $16\cdot2^8=2^{12}$ tries instead of $2^{128}$.

**Diffusion** (plaintext → ciphertext): each plaintext bit should influence many ciphertext bits, which hides plaintext structure and statistics (e.g. outlines in an encrypted image).

**Strict avalanche criterion (SAC):** flipping one input bit flips each output bit with probability ½ (≈ 50 % of the output). Applied to plaintext bits → diffusion; applied to key bits → confusion. A random function satisfies it.

**Round structure:** key mixing (XOR of a round key: linear, injects the key) + **non-linear S-boxes → confusion** + **linear mixing (permutations, shifts, MDS matrices) → diffusion**. A **key schedule** derives different round keys. Identical rounds would allow slide attacks.`,
    },
    {
      id: 'feistel',
      title: 'SPN vs Feistel; DES and 3DES',
      kind: 'concept',
      importance: 'must',
      body: md`**SPN** (substitution–permutation network, e.g. AES): the whole block goes through invertible S-boxes and linear layers. Decryption needs the inverse components.

**Feistel network** (DES): split the block into $L,R$. One round: $L'=R$, $R'=L\oplus F(R,K_i)$. It is **invertible even if $F$ is not** (to decrypt, run the rounds with reversed key order), and encryption and decryption share the same circuit.

**DES:** 64-bit block, **56-bit key** (64 with parity), 16 rounds. The round function expands 32 → 48 bits, XORs the subkey, uses 8 S-boxes (6 → 4, the non-linear part) and a bit permutation P. IBM's Lucifer had a 128-bit key; NSA shortened it to 56 bits and changed the S-boxes (which later turned out to resist differential cryptanalysis). FIPS 46 (1977), withdrawn 2005.

**DES breaking:** differential (Biham–Shamir 1990, $2^{47}$ chosen PT) and linear cryptanalysis (Matsui 1993, $2^{43}$ known PT) are impractical. DES fell to **brute force** on its short key: EFF Deep Crack 1998 (≈ 250 000 USD, 56 h), COPACOBANA 2006 (≈ 10 000 USD). Weak keys (4) with $E_K(E_K(x))=x$ and 6 semi-weak pairs exist.

**2DES** $E_{K_2}(E_{K_1}(x))$: **meet-in-the-middle** gives about $2^{57}$ time and $2^{56}$ memory, so it is barely better than DES and was never adopted.
**3DES:** EDE $E_{K_3}(D_{K_2}(E_{K_1}(x)))$. With 3 keys: 168-bit key, ~112-bit security (MITM). With 2 keys ($K_3=K_1$): 112-bit key, ~80–112-bit security. EDE with $K_1=K_2=K_3$ equals single DES (backward compatibility). Still used in legacy banking; removed from TLS 1.3.

**Timing attacks (Kocher 1996):** key-dependent table lookups and branches leak key bits through execution time. This is an attack on the **implementation**, not the design.`,
    },
    {
      id: 'aes',
      title: 'AES (Rijndael)',
      kind: 'concept',
      importance: 'must',
      body: md`**Competition:** NIST call 1997, 15 candidates (1998), 5 finalists (MARS, RC6, **Rijndael**, Serpent, Twofish, 1999), Rijndael chosen in 2000, FIPS 197 in 2001. The criteria were **security** (resistance to linear, differential and algebraic attacks; random-looking output), **cost** (speed, memory, royalty-free) and **implementation** flexibility (8-bit smartcards to 32-bit CPUs and hardware); side-channel resistance was added later. Rijndael had the best balance.

**AES parameters:** block **128 bits**; keys 128/192/256 with **10/12/14 rounds**. Round: SubBytes (S-box, inversion in GF(2⁸)), ShiftRows, MixColumns (GF(2⁸) matrix), AddRoundKey; the last round has no MixColumns. Fast on 8-bit CPUs (byte operations) and on 32-bit CPUs (4 lookup tables of 256 words, ~4 KB, which leak through cache timing). Today: AES-NI instructions.

> **AES vs Rijndael:** Rijndael supports block sizes of 128, 192 **and 256** bits (and the same key sizes). AES is the subset with a **fixed 128-bit block**. The key sizes are the same, so they are not the difference.

The key schedules of AES-192/256 have related-key weaknesses (Biryukov–Khovratovich), which are not practical in normal use.`,
      viz: [{ id: 'aesRound' }],
    },
    {
      id: 'modes',
      title: 'Modes of operation',
      kind: 'concept',
      importance: 'must',
      body: md`A good cipher is not yet good encryption: **ECB** encrypts equal blocks to equal ciphertexts (the "ECB penguin"). Two fixes: **chaining** (mix in the previous result, needs an **unpredictable** IV) or **stream-like** modes (encrypt a changing value and XOR it with the plaintext, needs a **unique** nonce). Standards: SP 800-38A (ECB, CBC, CFB, OFB, CTR), 38B (CMAC), 38C (CCM), 38D (GCM), 38E (XTS), 38F (key wrap).

| mode | encryption | IV rule | padding | parallel | bit-flip / error in $C_i$ |
|---|---|---|---|---|---|
| **ECB** | $C_i=E_K(P_i)$ | none | yes | enc + dec | only $P_i$ garbled |
| **CBC** | $C_i=E_K(P_i\oplus C_{i-1})$, $C_0=IV$ | **unpredictable** | yes | dec only | $P_i$ garbled + same bit flipped in $P_{i+1}$ |
| **CFB** | $C_i=P_i\oplus E_K(C_{i-1})$ | unpredictable | no | dec only | bit flip in $P_i$, next ~$n/s$ segments garbled, then self-synchronises |
| **OFB** | $O_i=E_K(O_{i-1})$, $C_i=P_i\oplus O_i$ | **unique** | no | no (keystream precomputable) | same bit in $P_i$ only; a lost bit desynchronises |
| **CTR** | $C_i=P_i\oplus E_K(\text{nonce}\|i)$ | **unique** (nonce, counter) | no | enc + dec, random access | same bit in $P_i$ only |

Decryption: CBC $P_i=D_K(C_i)\oplus C_{i-1}$; the stream modes CFB, OFB and CTR use only $E_K$ (no $D_K$) and decrypt by XORing the same keystream.

**Properties to remember**
- CBC: $C_i$ depends on IV and $P_1\ldots P_i$ (chaining is used in CBC-MAC). A change in $P_i$ changes all later ciphertext blocks. Sequential encryption, parallel decryption.
- CFB-$s$ ($s\in\{1,8,64,128\}$): $n/s$ block encryptions per $n$ bits, so the full block is most efficient.
- OFB: use only full-block feedback (shorter feedback → short cycles).
- CTR: fastest, parallel, precomputable, random access. **Not for disk sectors** (rewriting a sector reuses the counter → use XTS).
- **None of these modes gives integrity:** all are malleable → use AEAD.`,
      viz: [{ id: 'blockModes' }],
      formulas: [
        { id: 'cbc', name: 'CBC encryption / decryption', tex: md`C_i=E_K(P_i\oplus C_{i-1}),\quad P_i=D_K(C_i)\oplus C_{i-1},\quad C_0=IV`, symbols: [{ sym: 'C_0', meaning: 'the IV: public, unpredictable, never reused' }], intuition: 'Each block is randomised by the previous ciphertext, so equal plaintext blocks look different.', pitfalls: 'Flipping a bit of C_{i-1} flips the same bit of P_i: this malleability is what the padding oracle attack uses.' },
        { id: 'ctr', name: 'CTR mode', tex: md`C_i=P_i\oplus E_K(N\,\|\,i)`, symbols: [{ sym: 'N', meaning: 'nonce, unique per message under a key' }, { sym: 'i', meaning: 'block counter' }], intuition: 'Turns the block cipher into a synchronous stream cipher.', pitfalls: md`Reusing $(K,N)$: $C\oplus C'=P\oplus P'$, the two-time pad.` },
        { id: 'ofb', name: 'OFB mode', tex: md`O_i=E_K(O_{i-1}),\ O_0=IV;\quad C_i=P_i\oplus O_i`, intuition: 'The keystream does not depend on the message, so it can be computed in advance.', pitfalls: 'IV reuse repeats the keystream. Short feedback gives short cycles.' },
        { id: 'cfb', name: 'CFB mode', tex: md`C_i=P_i\oplus E_K(C_{i-1}),\ C_0=IV`, intuition: 'Self-synchronising: after n bits of correct ciphertext, decryption recovers.', pitfalls: 'Error propagation: one corrupted ciphertext segment garbles the following ⌈n/s⌉ segments.' },
      ],
    },
    {
      id: 'padding',
      viz: [{ id: 'paddingOracle' }],
      title: 'Padding',
      kind: 'concept',
      importance: 'must',
      body: md`Block modes (ECB, CBC) need the plaintext length to be a multiple of the block size.
- **Zero padding is ambiguous:** is a trailing 0x00 data or padding?
- **ISO/IEC 7816-4 (bit padding):** append 0x80, then zeros.
- **PKCS#5/#7:** append $p$ bytes each of value $p$ ($1\le p\le16$). If the message is already a multiple of 16 bytes, add a **whole block** of 0x10. Example: "SECURITY!" (9 bytes) + seven 0x07 bytes.

Padding grows the ciphertext. Stream modes (CTR, OFB, CFB) and ciphertext stealing avoid it. A receiver that reveals whether the padding was valid gives a **padding oracle** (assignment 5).`,
    },
    {
      id: 'pitfalls',
      title: 'Mode pitfalls & other modes',
      kind: 'summary',
      importance: 'must',
      body: md`- **ECB:** equal blocks leak; blocks can be reordered, replayed, cut and pasted. Only safe for single random blocks (e.g. encrypting a key).
- **CBC/CFB with a predictable IV:** the attacker can test a guess. If $IV_2$ is known in advance, submit $P_2=P_1^{guess}\oplus IV_1\oplus IV_2$; equal ciphertexts confirm $P_1$ (the BEAST attack on TLS 1.0).
- **OFB/CTR with (K, IV) reuse:** $C_1\oplus C_2=P_1\oplus P_2$ → recover both plaintexts.
- **OFB:** lost bits desynchronise the stream.
- **CBC + padding check:** padding oracle → full decryption.
- **GCM nonce reuse:** XOR of the plaintexts leaks **and** the GHASH key leaks → forgery.
- **All:** no integrity, malleable → use **AEAD**.

Other modes: **AEAD** GCM (CTR + GHASH), CCM, OCB, ChaCha20-Poly1305; **disk:** XTS, EME2 (no integrity, no expansion); **MAC:** CMAC, GMAC; **key wrap:** KW/KWP.`,
    },
  ],
  flashcards: [
    { id: 'l02-c1', front: 'What is a block cipher, mathematically?', back: md`A keyed permutation $E_K:\{0,1\}^n\to\{0,1\}^n$: for every key a bijection on $n$-bit blocks; decryption is the inverse.` },
    { id: 'l02-c2', front: 'Why must the block size not be too small?', back: md`A codebook of all $2^n$ pairs reveals the mapping, and after about $2^{n/2}$ blocks ciphertext blocks collide (birthday; Sweet32 on 64-bit ciphers).` },
    { id: 'l02-c3', front: 'Confusion vs diffusion?', back: 'Confusion: a complex, non-linear dependency of the ciphertext on the key (from S-boxes), against key recovery. Diffusion: each plaintext bit spreads over the whole ciphertext (from linear mixing), hiding plaintext structure.' },
    { id: 'l02-c4', front: 'Strict avalanche criterion?', back: 'Flipping any single input bit flips each output bit with probability ½. On plaintext bits → diffusion, on key bits → confusion.' },
    { id: 'l02-c5', front: 'Why is a Feistel network invertible even with a non-invertible F?', back: md`Round: $L'=R$, $R'=L\oplus F(R,K)$. Given $(L',R')$: $R=L'$, $L=R'\oplus F(L',K)$. Only F evaluated forward is needed.` },
    { id: 'l02-c6', front: 'DES parameters?', back: '64-bit block, 56-bit key (+8 parity bits), 16 Feistel rounds, 8 S-boxes 6→4 bits.' },
    { id: 'l02-c7', front: 'How was DES actually broken?', back: 'By brute force on the 56-bit key (EFF Deep Crack 1998: 56 h). Differential and linear cryptanalysis need too many plaintexts to be practical.' },
    { id: 'l02-c8', front: 'Why was 2DES never used?', back: md`Meet-in-the-middle: encrypt P under all $K_1$, decrypt C under all $K_2$, match → about $2^{57}$ time and $2^{56}$ memory, barely better than DES.` },
    { id: 'l02-c9', front: '3DES variants and security?', back: md`EDE $E_{K_3}(D_{K_2}(E_{K_1}(x)))$. 3-key: 168-bit key, ~112-bit security (MITM). 2-key ($K_3=K_1$): 112-bit key, ~80–112-bit security. $K_1=K_2=K_3$ = single DES (compatibility).` },
    { id: 'l02-c10', front: 'Difference between AES and Rijndael?', back: 'The block size: Rijndael allows 128, 192 or 256-bit blocks; AES fixes the block to 128 bits. (Key sizes 128/192/256 are the same.)' },
    { id: 'l02-c11', front: 'AES rounds per key size; the round steps?', back: '10/12/14 rounds for 128/192/256-bit keys. SubBytes, ShiftRows, MixColumns, AddRoundKey; no MixColumns in the last round.' },
    { id: 'l02-c12', front: 'AES selection criteria?', back: 'Security (cryptanalysis resistance, sound design, random-looking output), cost (speed, memory, royalty-free), implementation flexibility (8-bit to 32-bit, SW/HW, simplicity); later side-channel resistance.' },
    { id: 'l02-c13', front: 'IV requirement in CBC vs CTR?', back: 'CBC (and CFB): unpredictable IV (random, public). CTR (and OFB): unique nonce/counter, which may be predictable but must never repeat under one key.' },
    { id: 'l02-c14', front: 'CBC: what happens to the plaintext if one bit of C_i is flipped?', back: md`$P_i$ is completely garbled, and the same bit is flipped in $P_{i+1}$. Later blocks are fine.` },
    { id: 'l02-c15', front: 'CTR: effect of one flipped ciphertext bit?', back: 'Exactly that bit of the plaintext flips. No propagation, which makes CTR fully malleable.' },
    { id: 'l02-c16', front: 'Which modes need padding?', back: 'ECB and CBC (block modes). CFB, OFB and CTR (stream modes) do not.' },
    { id: 'l02-c17', front: 'Which modes allow parallel encryption? Parallel decryption?', back: 'Parallel encryption: ECB, CTR. Parallel decryption: ECB, CBC, CFB, CTR. OFB: neither, but its keystream can be precomputed.' },
    { id: 'l02-c18', front: 'Why is zero padding unsafe?', back: 'It is ambiguous: a message that ends in zero bytes cannot be told apart from padding. Use PKCS#7 or 0x80 00…' },
    { id: 'l02-c19', front: 'PKCS#7 padding of a 16-byte message with a 16-byte block?', back: 'A full extra block of sixteen 0x10 bytes, so the padding can always be removed unambiguously.' },
    { id: 'l02-c20', front: 'Why is CTR mode bad for disk encryption?', back: md`Sectors are rewritten in place with the same position-based counter → keystream reuse ($C\oplus C'=P\oplus P'$). Use XTS.` },
    { id: 'l02-c21', front: 'Predictable CBC IV: what can the attacker do?', back: md`Test a guess for an earlier block: choose $P_2=G\oplus IV_1\oplus IV_2$. If $C_2=C_1$, then $P_1=G$ (BEAST).` },
    { id: 'l02-c22', front: 'Why do OFB/CTR break completely on (key, IV) reuse?', back: md`The same keystream is XORed twice: $C_1\oplus C_2=P_1\oplus P_2$, and known or guessable text reveals the other message.` },
  ],
  quiz: [
    { id: 'l02-q1', type: 'mcq', prompt: 'The difference between AES and Rijndael is…', options: ['the key sizes', 'the block size (AES: 128 bits only)', 'the number of S-boxes', 'AES uses a Feistel structure'], answer: 1, explanation: 'Rijndael allows 128/192/256-bit blocks; AES fixes 128. The key sizes are identical.' },
    { id: 'l02-q2', type: 'mcq', prompt: 'Which mode needs an unpredictable (not merely unique) IV?', options: ['CTR', 'OFB', 'CBC', 'ECB'], answer: 2, explanation: 'A predictable CBC IV allows chosen-plaintext guessing attacks (BEAST). CTR/OFB need uniqueness.' },
    { id: 'l02-q3', type: 'multi', prompt: 'In which modes does a single flipped ciphertext bit flip exactly one plaintext bit (no other damage)?', options: ['ECB', 'CBC', 'OFB', 'CTR', 'CFB'], answer: [2, 3], explanation: 'OFB and CTR are synchronous stream modes. CBC/CFB garble a block or segments; ECB garbles the whole block.' },
    { id: 'l02-q4', type: 'numeric', prompt: md`Approximate time complexity exponent of a meet-in-the-middle attack on 2DES, $\log_2 T$?`, answer: 57, explanation: '2^56 encryptions + 2^56 decryptions = 2^57 (and 2^56 memory).' },
    { id: 'l02-q5', type: 'numeric', prompt: 'How many padding bytes does PKCS#7 add to a 41-byte message for AES?', answer: 7, explanation: '41 mod 16 = 9 → add 7 bytes of value 0x07 (total 48).' },
    { id: 'l02-q6', type: 'mcq', prompt: 'Which component of an SPN round provides confusion?', options: ['XOR with round key', 'S-box', 'bit permutation', 'MixColumns'], answer: 1, explanation: 'The non-linear S-box gives confusion. Linear layers give diffusion; the key XOR only injects the key.' },
    { id: 'l02-q7', type: 'truefalse', prompt: 'In a Feistel cipher the round function F must be invertible.', answer: false, explanation: 'Decryption only evaluates F forward.' },
    { id: 'l02-q8', type: 'numeric', prompt: 'Number of AES rounds with a 256-bit key?', answer: 14, explanation: '10/12/14 for 128/192/256.' },
    { id: 'l02-q9', type: 'mcq', prompt: 'At 10^12 keys/s, roughly how long does an exhaustive search of a 56-bit key take?', options: ['about 20 hours', 'about 2 years', 'about 2000 years', 'about 1 minute'], answer: 0, explanation: '2^56 ≈ 7.2·10^16 → 7.2·10^4 s ≈ 20 h (the expected time is half that).' },
    { id: 'l02-q10', type: 'mcq', prompt: 'Two messages were encrypted in CTR mode with the same key and nonce. The attacker obtains…', options: ['the key', md`$P_1\oplus P_2$`, 'nothing', 'only the length'], answer: 1, explanation: 'The keystreams cancel.' },
    { id: 'l02-q11', type: 'truefalse', prompt: 'CBC encryption can be parallelised.', answer: false, explanation: 'Each block needs the previous ciphertext. Only CBC decryption is parallel.' },
    { id: 'l02-q12', type: 'mcq', prompt: 'Which mode is designed for disk/sector encryption?', options: ['CTR', 'XTS', 'OFB', 'GCM'], answer: 1, explanation: 'XTS: tweakable, no expansion, sector rewrites do not reuse a keystream.' },
  ],
  notes: md`**Block cipher** = keyed permutation on $n$ bits. Small $n$ → codebook, birthday after $2^{n/2}$ blocks (Sweet32). **Key**: 1 core ≈ $5\cdot10^8$ AES/s; BTC net ≈ $10^{20}$/s; 1 year ≈ $2^{25}$ s, $10^{12}\approx2^{40}$. 56 bits = hours/days, 80 borderline, 128 safe.
**Confusion** (key→CT, non-linear S-box, against key recovery) vs **diffusion** (PT→CT, linear mixing, hides structure). **SAC**: 1 input bit flip → each output bit flips with $p=½$. Key schedule → different rounds (no slide attack).
**SPN** (AES; invertible layers) vs **Feistel** (DES; $L'=R$, $R'=L\oplus F(R,K)$, F need not be invertible, same circuit for dec with reversed keys).
**DES** 64 b block, 56 b key, 16 rounds, S-boxes 6→4. Broken by brute force (Deep Crack 1998, 56 h). Diff. ($2^{47}$ CP), lin. ($2^{43}$ KP) impractical. **2DES**: MITM $2^{57}$ time / $2^{56}$ memory. **3DES** EDE: 3-key ~112 b, 2-key (K3=K1) ~80–112 b, K1=K2=K3 → DES.
**AES**: 1997 call, 15 → 5 finalists (MARS, RC6, Rijndael, Serpent, Twofish), 2000/FIPS 197. Criteria: security, cost, implementation flexibility (+ side channels). Block 128, keys 128/192/256 → 10/12/14 rounds; last round no MixColumns. **AES vs Rijndael = block size** (Rijndael also 192/256-bit blocks).
**Modes:** ECB $C_i=E(P_i)$ leaks patterns. **CBC** $C_i=E(P_i\oplus C_{i-1})$, unpredictable IV, padding, enc sequential / dec parallel, flip in $C_i$ → $P_i$ garbled + same bit in $P_{i+1}$. **CFB** $C_i=P_i\oplus E(C_{i-1})$, unpredictable IV, self-sync after ~$n/s$ segments. **OFB** $O_i=E(O_{i-1})$, unique IV, precomputable, only full feedback, lost bit → desync. **CTR** $C_i=P_i\oplus E(N\|i)$, unique nonce, parallel + random access, not for disk (XTS). Stream modes: E only, no padding, bit flip → same bit.
**Padding:** zeros ambiguous; 0x80 00…; **PKCS#7** $p$ bytes of value $p$, full block if aligned.
**Pitfalls:** ECB patterns/replay; predictable CBC IV → guess test $P_2=G\oplus IV_1\oplus IV_2$; CTR/OFB reuse → $C_1\oplus C_2=P_1\oplus P_2$; CBC padding oracle; GCM nonce reuse → forgery; **no mode gives integrity → AEAD** (GCM, CCM, OCB, ChaCha20-Poly1305).`,
};
