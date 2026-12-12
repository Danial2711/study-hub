import type { Exercise } from '../../../platform/types';
import { md } from '../md';

export const hashPkc: Exercise[] = [
  {
    id: 'H1',
    title: 'Hash properties and why they are needed',
    tutorial: 4,
    examGroup: 'HASH',
    topicId: 'l04',
    category: 'principles',
    ref: 'cf. L04',
    tier: 'core',
    prompt: md`a) Define preimage, second-preimage and collision resistance. **[3 pts]**
b) For each scenario, name the property that is required and why: (i) storing salted password hashes, (ii) publishing the hash of a software release that an attacker cannot influence, (iii) a signature service that signs hashes of documents submitted by clients. **[6 pts]**
c) Which of the properties has generic cost $2^{n/2}$? **[1 pt]**`,
    solution: md`a) **Preimage:** given $h$, infeasible to find $x$ with $H(x)=h$. **Second preimage:** given $x$, infeasible to find $y\neq x$ with $H(y)=H(x)$. **Collision:** infeasible to find any $x\neq y$ with $H(x)=H(y)$.
b) (i) **Preimage resistance**: the attacker sees $h$ and must not recover the password (plus salt and stretching against dictionaries). (ii) **Second-preimage resistance**: the attacker is given the fixed file and would need a different malicious file with the same hash. (iii) **Collision resistance**: the client chooses the documents, so it can prepare two colliding documents, get the harmless one signed and claim the signature on the other.
c) **Collision resistance** (birthday bound).`,
    rubric: ['a) three correct definitions', 'b) (i) preimage with reason', 'b) (ii) second preimage with reason', 'b) (iii) collision with reason', 'c) collision'],
  },
  {
    id: 'H2',
    title: 'Birthday bound calculations',
    tutorial: 4,
    examGroup: 'HASH',
    topicId: 'l04',
    category: 'calc',
    ref: 'cf. L04',
    tier: 'core',
    prompt: md`a) Give the approximate collision probability after hashing $k$ random messages with an $n$-bit hash. **[2 pts]**
b) How many messages give a ≈ 50 % chance of a collision for a 64-bit tag? For SHA-256? **[3 pts]**
c) SHAttered needed about $2^{63}$ SHA-1 computations. What was the generic bound, and what does the result mean? **[3 pts]**
d) What is the generic collision and preimage security of SHA3-256 ($c=512$)? **[2 pts]**`,
    solution: md`a) $p\approx1-e^{-k^2/(2\cdot2^n)}$.
b) $\approx1.18\cdot2^{32}\approx5\cdot10^9$ messages for 64 bits (feasible!); $\approx1.18\cdot2^{128}$ for SHA-256 (infeasible).
c) Generic: $2^{160/2}=2^{80}$. $2^{63}$ is about $2^{17}$ times faster, so SHA-1 is **cryptanalytically broken** for collision resistance and must not be used for signatures or certificates.
d) Collisions $2^{128}$ (output bound $2^{256/2}$, also $c/2=256$ is higher), preimages $2^{256}$ (min of output size and $c/2=256$).`,
    rubric: ['a) formula', 'b) 64-bit ≈ 2^32', 'b) SHA-256 ≈ 2^128', 'c) generic 2^80 and conclusion', 'd) 2^128 / 2^256'],
  },
  {
    id: 'H3',
    title: 'Keyed hashing done wrong',
    tutorial: 4,
    examGroup: 'HASH',
    topicId: 'l04',
    category: 'protocol',
    ref: 'cf. L04',
    tier: 'core',
    prompt: md`An API authenticates requests by $t=\text{SHA-256}(K\|M)$ where $K$ is a secret shared with the client.
a) Describe the attack and what the attacker needs. **[4 pts]**
b) Would $\text{SHA3-256}(K\|M)$ be vulnerable? Why? **[2 pts]**
c) Give the standard fix and its formula. Why is it not broken even by hash collisions? **[4 pts]**`,
    solution: md`a) **Length extension:** SHA-256 is Merkle–Damgård, and its output is the full chaining state after processing $K\|M\|\text{pad}$. Knowing $t$ and $|K\|M|$ (guessable key length), the attacker continues hashing from state $t$ and computes $t'=H(K\|M\|\text{pad}\|M')$ for any appended $M'$ (e.g. "&admin=true"), without knowing $K$. It needs one valid (M, t) pair.
b) **No**: a sponge outputs only part of the state; the capacity bits stay hidden, so the computation cannot be continued (KMAC is the standard keyed SHA-3).
c) **HMAC**: $H((K^+\oplus\text{opad})\|H((K^+\oplus\text{ipad})\|M))$. The outer hash hides the inner state → no length extension. Its security is about **unforgeability (PRF)**, and finding collisions needs the secret key, since the attacker cannot compute the keyed inner hash offline. So known collisions of the unkeyed hash do not directly give forgeries.`,
    rubric: ['a) length extension mechanism (output = state)', 'a) attacker needs (M, t) + length, not K', 'b) sponge hides capacity', 'c) HMAC formula', 'c) why collisions do not break it'],
  },
  {
    id: 'H4',
    title: 'Hash, MAC or signature?',
    tutorial: 4,
    examGroup: 'HASH',
    topicId: 'l04',
    category: 'compare',
    ref: 'cf. L04, L05',
    tier: 'core',
    prompt: md`a) Compare a hash, a MAC and a digital signature with respect to integrity, authenticity and non-repudiation. **[4 pts]**
b) Why does a MAC not provide non-repudiation? **[2 pts]**
c) A sensor sends readings to a server over an untrusted network; they share a symmetric key. Which tag would you use and why? Would the answer change if a court must later decide who produced a message? **[4 pts]**`,
    solution: md`a) **Hash:** integrity only, and only if the hash comes over a **trusted channel** (anyone can recompute it). **MAC:** integrity + authenticity of origin **between key holders**. **Signature:** integrity + authenticity + **non-repudiation** (verifiable by any third party with the public key).
b) Both parties know the key, so either could have produced the tag; a third party cannot tell who did.
c) A **MAC** (HMAC or AEAD tag): fast, cheap, sufficient since only the server verifies. For disputes → **digital signatures** (private key only on the sensor), or a trusted third party, because a MAC cannot prove which party created it.`,
    rubric: ['a) hash: integrity only via trusted channel', 'a) MAC vs signature properties', 'b) shared key argument', 'c) MAC for the sensor', 'c) signature for disputes'],
  },
  {
    id: 'H5',
    title: 'CBC-MAC forgery',
    tutorial: 4,
    examGroup: 'HASH',
    topicId: 'l04',
    category: 'calc',
    ref: 'cf. L04',
    tier: 'core',
    prompt: md`Raw CBC-MAC with $IV=0$ is used for messages of variable length. The attacker obtains the tags $t_1$ of the one-block message $M_1$ and $t_2$ of the one-block message $M_2$.
a) Construct a new two-block message with a known valid tag and prove it is valid. **[5 pts]**
b) Why does a random IV sent with the tag make CBC-MAC insecure even for one-block messages? **[2 pts]**
c) Name two fixes. **[3 pts]**`,
    solution: md`a) $M^*=M_1\,\|\,(M_2\oplus t_1)$. CBC-MAC: first block $E_K(M_1)=t_1$; second block $E_K(t_1\oplus M_2\oplus t_1)=E_K(M_2)=t_2$. So $\text{MAC}(M^*)=t_2$: a forgery.
b) Tag $E_K(IV\oplus M)$: the attacker can change $M$ to $M\oplus\Delta$ and send $IV\oplus\Delta$, keeping the same tag.
c) **CMAC** (last block XORed with a derived subkey, SP 800-38B), **EMAC/XCBC** (encrypt the final value under a second key), **length prefixing** (prepend the length), or simply HMAC.`,
    rubric: ['a) forged message', 'a) proof of the tag', 'b) IV manipulation', 'c) two valid fixes'],
  },
  {
    id: 'H6',
    title: 'Encryption + MAC compositions and AEAD',
    tutorial: 4,
    examGroup: 'HASH',
    topicId: 'l04',
    category: 'compare',
    ref: 'cf. L04',
    tier: 'core',
    prompt: md`a) Describe Encrypt-then-MAC, MAC-then-Encrypt and Encrypt-and-MAC and give the weakness of the latter two. **[6 pts]**
b) What does an AEAD scheme guarantee for the plaintext and for the associated data? Give an example of associated data. **[2 pts]**
c) What happens if an AES-GCM nonce is reused? **[2 pts]**`,
    solution: md`a) **EtM:** $C=E_{K_1}(P)$, $T=\text{MAC}_{K_2}(IV\|C)$; the receiver checks $T$ **before decrypting** → no oracle; secure (IPsec, TLS EtM). **MtE:** $C=E(P\|\text{MAC}(P))$; the receiver must decrypt first, so padding and MAC errors can be distinguished → **padding oracle** (Lucky 13, POODLE). **E&M:** $E(P)$ and $\text{MAC}(P)$ sent side by side; the MAC over the plaintext can **leak plaintext equality** (deterministic MAC) and the ciphertext itself is not authenticated (SSH legacy).
b) Plaintext: **confidentiality + integrity**; AD: **integrity/authenticity only** (sent in clear). Example: packet header, sequence number, record type.
c) The CTR keystream repeats (XOR of the plaintexts leaks) **and** the GHASH key $H$ can be computed from the two tags → the attacker can **forge** arbitrary messages.`,
    rubric: ['a) EtM correct and why secure', 'a) MtE weakness (padding oracle)', 'a) E&M weakness', 'b) AD vs plaintext guarantees + example', 'c) keystream reuse + forgery'],
  },
  {
    id: 'H7',
    title: 'Merkle–Damgård vs sponge',
    tutorial: 4,
    examGroup: 'HASH',
    topicId: 'l04',
    category: 'compare',
    ref: 'cf. L04',
    tier: 'extra',
    prompt: md`a) Describe the Merkle–Damgård construction including MD strengthening, and what it guarantees. **[4 pts]**
b) Describe the sponge construction (parameters, phases). **[3 pts]**
c) Give two concrete advantages of the sponge design over Merkle–Damgård. **[3 pts]**`,
    solution: md`a) Pad the message **including its length** (MD strengthening), split it into blocks, start from a fixed IV, iterate $h_i=F(h_{i-1},M_i)$, output $h_\ell$. **Guarantee:** if the compression function $F$ is collision-resistant, so is $H$. (Preimage resistance needs more assumptions.)
b) State $b=r+c$ bits (Keccak 1600). **Absorb:** XOR each $r$-bit block into the rate part, apply the permutation $f$. **Squeeze:** output $r$ bits, apply $f$, repeat until enough output. Generic security ≈ $c/2$.
c) **No length extension** (capacity hidden); **arbitrary output length** (XOF, SHAKE: KDFs, PRNG streams); a single permutation (no separate key schedule), duplex mode for AEAD; security level tunable via $c$.`,
    rubric: ['a) construction with length padding', 'a) collision resistance carries over', 'b) b = r + c, absorb/squeeze', 'c) two advantages'],
  },
  {
    id: 'P1',
    title: 'Toy RSA',
    tutorial: 5,
    examGroup: 'PKC',
    topicId: 'l05',
    category: 'calc',
    ref: 'cf. L05',
    tier: 'core',
    prompt: md`Let $p=17$, $q=11$, $e=7$.
a) Compute $N$, $\varphi(N)$ and $d$. **[3 pts]**
b) Encrypt $m=88$. **[3 pts]**
c) Explain how CRT speeds up decryption and why it is about 4× faster. **[2 pts]**
d) Why must real RSA encryption not be used in this textbook form? **[2 pts]**`,
    hints: ['Use square-and-multiply: 88^2, 88^4 mod 187.'],
    solution: md`a) $N=187$, $\varphi=16\cdot10=160$, $d=7^{-1}\bmod160=\mathbf{23}$ ($7\cdot23=161$).
b) $88^2=7744\equiv77$, $88^4\equiv77^2=5929\equiv132$, $88^7=88^4\cdot88^2\cdot88\equiv132\cdot77\cdot88\pmod{187}$: $132\cdot77=10164\equiv66$, $66\cdot88=5808\equiv\mathbf{11}$. So $c=11$ (check: $11^{23}\bmod187=88$).
c) Compute $m_p=c^{d\bmod(p-1)}\bmod p$ and $m_q=c^{d\bmod(q-1)}\bmod q$ and recombine with CRT. Exponents and moduli have half the size; multiplication is quadratic → each exponentiation is ~8× cheaper, two of them ≈ **4×** faster.
d) Textbook RSA is **deterministic** (equal plaintexts → equal ciphertexts; small message spaces can be guessed) and **malleable** ($c\cdot s^e$ decrypts to $m\cdot s$). Use **OAEP**.`,
    rubric: ['a) N and φ', 'a) d = 23', 'b) c = 11 with working', 'c) CRT idea + 4×', 'd) deterministic + malleable → OAEP'],
  },
  {
    id: 'P2',
    title: 'Attacks on RSA',
    tutorial: 5,
    examGroup: 'PKC',
    topicId: 'l05',
    category: 'principles',
    ref: 'cf. L05',
    tier: 'core',
    prompt: md`Briefly explain each attack and how to prevent it. **[2 pts each]**
a) Håstad broadcast attack.
b) Wiener attack.
c) Shared primes between different devices.
d) Bleichenbacher 1998.
e) Timing attack on square-and-multiply.`,
    solution: md`a) The same message to $e$ (e.g. 3) recipients, raw RSA with small $e$: CRT gives $m^e\bmod N_1N_2N_3=m^e$ over the integers → integer $e$-th root. **Prevent:** randomised padding (OAEP), $e=65537$.
b) A small private exponent $d<N^{1/4}$: continued fractions of $e/N$ reveal $d$. **Prevent:** choose small $e$, compute $d$ (large).
c) Weak RNG at key generation (e.g. first boot) → $N_1=pq_1$, $N_2=pq_2$: $\gcd(N_1,N_2)=p$ factors both. **Prevent:** properly seeded CSPRNG.
d) A PKCS#1 v1.5 **padding oracle**: a server reveals whether the decryption has valid padding; adaptive chosen ciphertexts $c\cdot s^e$ narrow down $m$. **Prevent:** OAEP with uniform, constant-time error handling (or no RSA encryption: ECDHE).
e) Multiplications only for 1-bits of $d$ → time/power reveal $d$. **Prevent:** constant-time exponentiation (Montgomery ladder, always-multiply), blinding.`,
    rubric: ['a) Håstad', 'b) Wiener', 'c) shared primes / gcd', 'd) Bleichenbacher', 'e) timing'],
  },
  {
    id: 'P3',
    title: 'Equivalent key sizes and ECC',
    tutorial: 5,
    examGroup: 'PKC',
    topicId: 'l05',
    category: 'calc',
    ref: 'cf. L05',
    tier: 'core',
    prompt: md`a) Fill in the equivalent sizes for 112- and 128-bit security: RSA modulus, ECC key. **[3 pts]**
b) Explain why ECC keys are so much shorter than RSA keys for the same security. **[4 pts]**
c) Give two practical advantages of ECC and two implementation pitfalls. **[3 pts]**`,
    solution: md`a) 112 bits: RSA **2048**, ECC **224**. 128 bits: RSA **3072**, ECC **256**.
b) RSA/DH: **sub-exponential** algorithms (GNFS / index calculus) exploit the structure of integers and finite fields, so the modulus must grow a lot. Well-chosen elliptic curves: only **generic** discrete-log algorithms (Pollard ρ, $\approx\sqrt n=2^{k/2}$) are known → a $2k$-bit group order gives $k$-bit security.
c) Advantages: smaller keys, signatures and handshakes (32 B vs 384 B public values), faster operations, less energy and bandwidth (smartcards, IoT). Pitfalls: **point validation** (on curve, subgroup, not low order → invalid-curve attacks), **constant-time** scalar multiplication (timing/cache leaks), nonce handling in ECDSA, trust in curve constants (→ Curve25519).`,
    rubric: ['a) 2048/224', 'a) 3072/256', 'b) sub-exponential vs generic √n', 'c) two advantages', 'c) two pitfalls'],
  },
  {
    id: 'P4',
    title: 'Digital signatures',
    tutorial: 5,
    examGroup: 'PKC',
    topicId: 'l05',
    category: 'compare',
    ref: 'cf. L05',
    tier: 'core',
    prompt: md`a) List four requirements on a digital signature. **[2 pts]**
b) Signature with appendix vs with message recovery: explain and give one example each. **[3 pts]**
c) A message must be signed and encrypted. In which order and why? **[2 pts]**
d) Two ECDSA signatures $(r,s_1)$ on $h_1$ and $(r,s_2)$ on $h_2$ have the same $r$. What does it mean and how is the private key recovered? **[3 pts]**`,
    solution: md`a) Depends on the message; uses information unique to the signer (prevents forgery and denial); easy to create and verify; computationally infeasible to forge (new message for a given signature or new signature for a given message); practical to store.
b) **Appendix:** the message is needed for verification (DSA, ECDSA, Schnorr, RSA-PSS). **Message recovery:** the message is recovered from the signature (textbook RSA, Rabin, Nyberg–Rueppel); hashing the message turns it into an appendix scheme.
c) **Sign, then encrypt** (pivotal envelope): the signature covers the plaintext the signer saw, and it cannot be stripped and replaced, because it is hidden inside the encryption.
d) The same $r$ ⇒ the **same nonce $k$**. $s_1-s_2=k^{-1}(h_1-h_2)$ ⇒ $k=(h_1-h_2)(s_1-s_2)^{-1}\bmod n$, then $d=(s_1k-h_1)r^{-1}\bmod n$.`,
    rubric: ['a) four requirements', 'b) appendix vs recovery with examples', 'c) sign-then-encrypt + reason', 'd) same nonce identified', 'd) formulas for k and d'],
  },
  {
    id: 'P5',
    title: 'Hybrid encryption and PKC roles',
    tutorial: 5,
    examGroup: 'PKC',
    topicId: 'l05',
    category: 'apply',
    ref: 'cf. L05, L06',
    tier: 'core',
    prompt: md`a) Which public-key primitive would you use for: (i) a messaging app that must protect old messages even if the phone is later seized; (ii) code signing of firmware for a microcontroller with little memory; (iii) encrypting a file to a recipient whose RSA certificate you have? **[6 pts]**
b) Why should the same RSA key pair not be used both for encryption and for signatures? **[2 pts]**
c) Name one post-quantum KEM and one post-quantum signature standard. **[2 pts]**`,
    solution: md`a) (i) **Ephemeral (EC)DH key agreement** (e.g. X25519, ratcheting) → forward secrecy, authenticated by signatures. (ii) **Ed25519 / ECDSA** (small keys and signatures, fast verification) or a hash-based signature (LMS/XMSS) for long-term security. (iii) **Hybrid:** a random AES key encrypted with **RSA-OAEP** to the recipient's key, the file encrypted with an AEAD.
b) **Key separation:** an attacker who can get you to decrypt (or sign) chosen values can use one operation to attack the other (decrypting = signing in textbook RSA); also different lifecycles (escrow of decryption keys vs no escrow of signing keys).
c) KEM: **ML-KEM (Kyber)** (also HQC, McEliece). Signatures: **ML-DSA (Dilithium)**, SLH-DSA (SPHINCS+), FN-DSA (Falcon).`,
    rubric: ['a) (i) ephemeral DH / PFS', 'a) (ii) EC or hash-based signature', 'a) (iii) hybrid RSA-OAEP + symmetric', 'b) key separation reason', 'c) one KEM + one signature'],
  },
];
