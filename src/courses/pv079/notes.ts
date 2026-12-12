/**
 * Printable exam notes (open-book exam): one block per topic, structured for scanning —
 * short headed groups, bullets and comparison tables. Written in my own words.
 */
import { md } from './md';

export const NOTES: Record<string, string> = {
  l01: md`#### Generators
- **Uses:** keys, IVs/nonces, salts, challenges, padding, masks (side-channel protection).
- **TRNG**: physical noise (jitter, thermal, ring oscillators). **+** real entropy, not reproducible. **−** slow, biased or correlated (needs conditioning and health tests), not always available.
- **PRNG**: deterministic Init(seed) / Update(state) / Generate(output). Fast; reproducible (simulations with a recorded seed).
- **Hybrid (OS)**: sources → **pool** (mix $S\leftarrow H(S\Vert x)$, never replace or XOR) → (re)seed → **CSPRNG** → output (getrandom, /dev/urandom).

#### Entropy and quality
- Good output: **unpredictable** (entropy), **unbiased**, **independent** (no correlation).
- Shannon $H=-\sum p\log_2 p$; min-entropy $H_\infty=-\log_2\max p$ (worst case, used for seeding).
- $P(1)=0.1$: $H=0.47$, $H_\infty=0.15$ · $P(1)=0.2$: $H=0.72$.
- Estimates depend on block size and sample count, so they usually **over-estimate**.
- **Attack cost = entropy of the seed**, not the size of the state or key.
- **Conditioning** removes bias but **never adds entropy**: von Neumann (pairs 01→0, 10→1, drop 00/11; needs independent bits; yields $p(1-p)$ bits per input bit), hash, AES-CBC-MAC.

#### Attacks on PRNGs
- Small state → brute force. Low-entropy seed: Netscape (time + PIDs), Debian OpenSSL (≈15 bits), cloned VMs, first boot (shared RSA primes).
- State from outputs: LCG (2–3 outputs), LFSR ($2L$ bits, Berlekamp–Massey), MT19937 (624 outputs).
- Attacker-controlled inputs; state compromise (remedy: reseed).

#### CSPRNG requirements
- Next bit unpredictable from previous outputs.
- **Backtracking resistance**: a leaked state does not reveal **past** outputs (one-way update).
- **Prediction resistance / forward security**: after reseeding with enough fresh entropy, **future** outputs are safe again.
- Built from AES-CTR, a stream cipher, a hash or HMAC (SP 800-90A Hash/HMAC/CTR_DRBG); BBS (provable, slow). **Dual_EC_DRBG**: backdoor if $Q=dP$ is known.

#### Designs
| design | idea | weakness |
|---|---|---|
| ANSI X9.17/X9.31 | $I=E_K(T)$, $R=E_K(I\oplus V)$, $V'=E_K(R\oplus I)$ | leak of $K$: no recovery, no entropy input |
| Yarrow | fast + slow pool, entropy estimator | estimator fragile |
| Fortuna | 32 pools; reseed $n$ uses $P_i$ if $2^i$ divides $n$; AES-CTR, rekey per request | no estimator needed |

#### Testing
- $H_0$ = data are random. **Type I**: reject a good generator (probability $\alpha$, 0.001–0.01). **Type II**: accept a bad one ($\beta$). Reject if p-value $<\alpha$.
- NIST STS (15 tests), Diehard(er), TestU01. A test checks one statistic. **Passing ≠ secure** (AES-CTR with a public key passes).`,

  l02: md`#### Basics
- Block cipher = keyed **permutation** on $n$-bit blocks. Small $n$: codebook; birthday collisions after $2^{n/2}$ blocks (Sweet32 on 64-bit 3DES/Blowfish).
- Speed: 1 core ≈ $5\cdot10^8$ AES/s; $10^{12}$/s ≈ $2^{40}$/s; 1 year ≈ $2^{25}$ s. 56 bits = hours, 80 = borderline, 128 = safe (256 against Grover).
- Kerckhoffs: only the key is secret.

#### Design principles
- **Confusion**: key ↔ ciphertext relation complex and non-linear (S-boxes) → against **key recovery**.
- **Diffusion**: every plaintext bit affects many ciphertext bits (linear mixing; avalanche/SAC: flip one input bit → each output bit flips with $p=\tfrac12$) → hides **statistics/structure**.
- Many rounds + **key schedule** (rounds differ → no slide attack).
- **SPN** (AES): S-layer, P-layer, key XOR; all layers invertible.
- **Feistel** (DES): $L'=R$, $R'=L\oplus F(R,K_i)$; $F$ need not be invertible; decryption = same circuit, reversed round keys.

#### DES and 3DES
- **DES** (1977): 64-bit block, **56-bit key** (+8 parity), 16 Feistel rounds, 8 S-boxes 6→4 bits. Broken by brute force (EFF Deep Crack 1998, 56 h). Differential $2^{47}$ CP, linear $2^{43}$ KP.
- **2DES**: meet-in-the-middle $2^{57}$ time, $2^{56}$ memory ≈ DES.
- **3DES EDE** $E_{K_3}(D_{K_2}(E_{K_1}(P)))$: 3-key ≈ 112 bits, 2-key ($K_3=K_1$) 80–112; $K_1=K_2=K_3$ = single DES (compatibility). Deprecated (64-bit block).

#### AES
- Competition 1997 → 15 candidates → finalists MARS, RC6, **Rijndael**, Serpent, Twofish → FIPS 197 (2001). Criteria: security, cost/speed, implementation flexibility (smartcards, side channels).
- Block **128**; key 128/192/256 → **10/12/14 rounds**. Round: SubBytes → ShiftRows → MixColumns → AddRoundKey; initial AddRoundKey; no MixColumns in the last round.
- **AES vs Rijndael = block size** (Rijndael allows 128/192/256-bit blocks; AES only 128).

#### Modes of operation
| mode | $C_i=$ | IV | properties (error = 1 bit flipped in $C_i$) |
|---|---|---|---|
| ECB | $E(P_i)$ | – | parallel, padding; **leaks equal blocks**; error: $P_i$ garbled |
| CBC | $E(P_i\oplus C_{i-1})$ | unpredictable | enc sequential, dec parallel, padding; error: $P_i$ garbled + same bit in $P_{i+1}$ |
| CFB | $P_i\oplus E(C_{i-1})$ | unpredictable | self-synchronising, enc sequential; error: same bit in $P_i$ + next block garbled |
| OFB | $P_i\oplus O_i$, $O_i=E(O_{i-1})$ | unique | keystream precomputable; error: same bit; lost bit: desync |
| CTR | $P_i\oplus E(N\Vert i)$ | unique | parallel + random access; error: same bit only |
- Stream modes (CFB/OFB/CTR) use only $E$, need no padding.
- Disks: **XTS** (tweak = sector, no expansion). Key wrapping: KW/KWP. **No plain mode gives integrity → AEAD** (GCM, CCM, OCB, ChaCha20-Poly1305).

#### Padding
- Zeros are ambiguous; bit padding 0x80 00…; **PKCS#7**: $p$ bytes of value $p$ (1–16); aligned message → a full extra block of 0x10. 13 B → 03 03 03. Ciphertext stealing avoids expansion.

#### Pitfalls
- ECB: equal blocks visible, blocks can be replayed/reordered.
- Predictable CBC IV (TLS 1.0, BEAST): submit $G\oplus IV_{old}\oplus IV_{next}$ → equal ciphertext iff the guess is right.
- CTR/OFB (key, nonce) reuse: $C_1\oplus C_2=P_1\oplus P_2$.
- CBC + distinguishable padding errors → padding oracle (Vaudenay 2002). Malleability: bit flips go through.`,

  l03: md`#### Stream ciphers
- $c_i=p_i\oplus z_i$, keystream from (key, nonce): a practical one-time pad (OTP: perfect secrecy, key ≥ message, never reused).
- **Synchronous** (keystream independent of the message: CTR, OFB, ChaCha20, RC4, A5/1): bit error → one bit; lost/inserted bit → desync.
- **Self-synchronising** (keystream from the last $t$ ciphertext bits, CFB): recovers after $t$ bits.
- **Never reuse (key, nonce)**: $c\oplus c'=p\oplus p'$ (VENONA, WEP). Malleable → add a MAC (Poly1305). No padding, low latency, cheap hardware.

#### LFSR
- $s_j=c_1s_{j-1}\oplus\dots\oplus c_Ls_{j-L}$; connection polynomial $C(x)=1+c_1x+\dots+c_Lx^L$.
- **Primitive** $C(x)$ → maximum period $2^L-1$ (all non-zero states), good statistics.
- **Linear**: Berlekamp–Massey recovers the shortest LFSR (linear complexity $L$) from **$2L$** keystream bits → never use the output directly.
- Adding non-linearity: **combination generator** (Boolean $f$ of several LFSRs; must be **correlation-immune**, else a **correlation attack** breaks the LFSRs one at a time), **filter generator** (non-linear $f$ of one state), **clock control** (stop-and-go, shrinking, A5/1 majority). Algebraic attacks.
- Examples: **A5/1** (GSM; LFSRs 19/22/23 = 64-bit state; TMTO/rainbow attacks, ciphertext-only thanks to error-correction redundancy), E0 (Bluetooth), Trivium, Grain (eSTREAM).

#### RC4
- Byte permutation of 256; biased output (2nd byte is 0 with prob. 2/256); no nonce input → WEP used IV‖key → FMS related-key attack. Banned in TLS (RFC 7465).

#### ChaCha20
- 512-bit state: 4 constants, 256-bit key, 32-bit counter, 96-bit nonce. 20 rounds (10 double rounds) of ARX quarter rounds + feed-forward → 64-byte block.
- Counter mode (parallel, random access); **constant-time** (no tables), fast without AES-NI; Linux RNG. **ChaCha20-Poly1305** AEAD (TLS 1.3, WireGuard, SSH).`,

  l04: md`#### Hash vs MAC vs signature
- **Hash**: integrity only, and only if the hash arrives over a trusted channel; no key.
- **MAC**: integrity + authenticity between holders of the shared key; **no non-repudiation** (either party could have made it).
- **Signature**: integrity + authenticity + **non-repudiation**: anyone verifies with the public key.

#### Security properties ($n$-bit output)
| property | attacker must | generic cost | needed for |
|---|---|---|---|
| preimage | given $h$, find $x$ | $2^n$ | passwords, commitments |
| 2nd preimage | given $x$, find $y\ne x$ with $H(y)=H(x)$ | $2^n$ | fixed published files |
| collision | find any $x\ne y$ with $H(x)=H(y)$ | $2^{n/2}$ | signatures (signer may sign attacker's doc) |
- Collision resistance ⇒ 2nd-preimage resistance.
- Birthday: $p\approx1-e^{-k^2/2N}$; $k=\sqrt N$ → 39 %, $1.18\sqrt N$ → 50 %, $2\sqrt N$ → 86 %. Memoryless: Floyd cycle finding (ρ).

#### Constructions
- **Merkle–Damgård** (MD5, SHA-1, SHA-2): pad with the **length**, $h_i=f(h_{i-1},M_i)$ from fixed IV; $f$ collision-resistant ⇒ $H$ too. Weak: **length extension**, multicollisions (Joux), herding.
- From a block cipher: **Davies–Meyer** $h_i=E_{M_i}(h_{i-1})\oplus h_{i-1}$ (SHA-2), **Miyaguchi–Preneel** $h_i=E_{h_{i-1}}(M_i)\oplus M_i\oplus h_{i-1}$ (Whirlpool).
- **Sponge** (SHA-3/Keccak): state $b=r+c=1600$; absorb $r$-bit blocks, squeeze; security ≈ $c/2$; no length extension; **XOF** (SHAKE128/256), KMAC, duplex AEAD. SHA3-256: $r=1088$, $c=512$. Keccak-f: θ ρ π **χ** (only non-linear step) ι, 24 rounds.

#### Hash functions
- **MD5** (128 b): collisions in seconds; chosen-prefix → rogue CA (2008), Flame.
- **SHA-1** (160 b): 2005 $2^{69}$; SHAttered 2017 ($2^{63.1}$); Shambles 2020 chosen-prefix ($2^{63.4}$, PGP).
- **SHA-2**: 224/256 (64 rounds, 512-b blocks), 384/512 (80 rounds, 1024-b blocks). **SHA-3** (2015): different structure (diversity), no length extension.

#### MACs
- Goal: existential unforgeability under chosen-message attack. Separate keys for encryption and MAC. CRC is no MAC (linear).
- $H(K\Vert M)$ → **length extension** with MD hashes. $H(M\Vert K)$ → offline collision gives a forgery.
- **HMAC** $H((K^+\oplus\text{opad})\Vert H((K^+\oplus\text{ipad})\Vert M))$; a PRF; collisions of $H$ do not directly break it.
- **CBC-MAC** (IV = 0, last block): secure for **fixed length** only; $\text{MAC}(M_1\Vert(M_2\oplus t_1))=t_2$; random IV insecure. Fixes: **CMAC** (last block ⊕ subkey $K_1$/$K_2$), EMAC, length prefix.
- One-time polynomial MACs (Carter–Wegman): GHASH, Poly1305.

#### Authenticated encryption
- **Encrypt-then-MAC** (MAC over IV + ciphertext, check before decrypting): secure (IPsec, TLS EtM, SSH etm). **MAC-then-encrypt**: padding/MAC oracles (Lucky 13, POODLE). **Encrypt-and-MAC**: MAC may leak plaintext equality (old SSH).
- Add sequence numbers (replay, reordering) and authenticate headers.
- **AEAD** $(K,N,A,P)\to(C,T)$: $P$ confidential + authentic, $A$ authentic only; nonce unique.
- **GCM** = CTR + GHASH with $H=E_K(0)$; $T=\text{GHASH}_H(A,C)\oplus E_K(J_0)$; **nonce reuse** → keystream reuse + $H$ recoverable → forgeries. CCM (2 passes), OCB (1 pass), ChaCha20-Poly1305, AES-GCM-SIV (misuse-resistant). TLS 1.3 = AEAD only. CAESAR; NIST lightweight (2023): **Ascon**.`,

  l05: md`#### Concepts
- Key pair; public operation easy, inversion needs the private key (RSA: trapdoor one-way function).
- **Encryption** (anyone → key owner), **signatures** (owner → anyone verifies), **key agreement** (DH).
- ~1000× slower than symmetric → **hybrid**: PKC/KEM carries a session key, AEAD encrypts the data.
- Encryption only: ElGamal, ML-KEM, McEliece · agreement: (EC)DH, X25519 · signatures: DSA, ECDSA, EdDSA, ML-DSA, SLH-DSA, FN-DSA · RSA: both (use separate keys).

#### Arithmetic
- Multiplication $O(n^2)$; square-and-multiply ≈ $\log_2 e$ squarings + HW($e$) multiplications; inverses by extended Euclid; CRT.
- Primality: Fermat (Carmichael numbers fool it), **Miller–Rabin** (error ≤ $4^{-k}$), Baillie–PSW; provable: Pocklington, Maurer, ECPP; AKS (impractical). Strong prime: $p\pm1$ has a large factor; safe prime $p=2q+1$.

#### RSA
- $N=pq$, $\varphi=(p-1)(q-1)$, $e=65537$, $d=e^{-1}\bmod\varphi$. Encrypt $c=m^e$, decrypt $m=c^d\bmod N$. Sign $s=\text{pad}(H(m))^d$, verify $s^e$.
- Knowing $d$ or $\varphi$ ⇔ factoring $N$.
- **CRT**: $m_p=c^{d\bmod(p-1)}\bmod p$, $m_q$ likewise, recombine → ~4× faster. A fault in one half → $\gcd(s^e-m,N)=p$ (Bellcore): verify before output.
- Toy: $p=17,q=11$ → $N=187$, $\varphi=160$, $e=7$, $d=23$; $88^7\bmod187=11$.
- Textbook RSA: deterministic, malleable ($c\cdot s^e\mapsto ms$). Encryption: PKCS#1 v1.5 → **Bleichenbacher** padding oracle (1998, ROBOT 2017) → use **OAEP**. Signatures: PKCS#1 v1.5 or **PSS** (randomised, provable).

#### Attacks on RSA
- Factoring: GNFS, sub-exponential; record 829 bits; 1024 no longer acceptable, ≥ 2048 (3072 for 128-bit security).
- Small $d$: $<N^{0.25}$ **Wiener** (continued fractions), $<N^{0.292}$ Boneh–Durfee.
- **Coppersmith**: small roots, partial knowledge of $p$ → **ROCA** (Infineon key structure, 2017).
- **Håstad**: same $m$ to $e$ recipients, no padding → CRT + integer root.
- **Shared primes** (weak RNG): $\gcd(N_1,N_2)=p$. Key-generation fingerprints (library identification).
- Timing/SPA on square-and-multiply → Montgomery ladder, blinding. RSA fails by one key flaw (ROCA); ECDSA by many slightly leaky signatures (Minerva).

#### Discrete-log systems
- **DH**: public $p,g$; $A=g^a$, $B=g^b$; $K=g^{ab}$. **ElGamal**: $(g^r,\ m\cdot y^r)$.
- **DSA**: $y=g^x$; sign $r=(g^k\bmod p)\bmod q$, $s=k^{-1}(H(m)+xr)\bmod q$; verify $w=s^{-1}$, $u_1=H(m)w$, $u_2=rw$, $r\overset?=(g^{u_1}y^{u_2}\bmod p)\bmod q$.
- **Schnorr**: $R=g^k$, $e=H(R\Vert m)$, $s=k+xe$; verify $g^s=R\,y^e$. EdDSA = Schnorr on an Edwards curve with deterministic $k$.
- **Nonce $k$** must be secret, unique, unbiased. Reuse: $k=(h_1-h_2)(s_1-s_2)^{-1}$, $x=(sk-h)r^{-1}$ (PS3). Biased/leaked bits → lattice/HNP (Minerva, TPM-FAIL). RFC 6979 deterministic $k$.

#### Elliptic curves
- $y^2=x^3+ax+b$ over $\mathbb F_p$; point addition, scalar multiplication. Only generic attacks (Pollard ρ, $\sqrt n$) → 256-bit curve ≈ 128-bit security; small keys, fast.
- **ECDSA**: $r=x([k]G)\bmod n$, $s=k^{-1}(h+rd)$; verify $X=[hs^{-1}]G+[rs^{-1}]Q$, $x(X)\overset?=r$.
- Curves: P-256 (constants need trust), Brainpool, Curve25519/Ed25519. Validate points (on curve, in subgroup, not low order) against invalid-curve attacks; constant-time ladder.

#### Key sizes (equivalent security)
| security | symmetric | RSA / DH | ECC | hash |
|---|---|---|---|---|
| 80 | 2-key 3DES | 1024 | 160 | 160 |
| 112 | 3-key 3DES | 2048 | 224 | 224 |
| **128** | AES-128 | **3072** | **256** | 256 |
| 192 | AES-192 | 7680 | 384 | 384 |
| 256 | AES-256 | 15360 | 512 | 512 |
- Why: symmetric → brute force $2^k$; RSA/DH → sub-exponential (GNFS, index calculus); ECC → only $\sqrt n$.

#### Signatures in general
- Requirements: depends on the message; uses information unique to the signer; easy to produce and verify; infeasible to forge; practical to store.
- **Appendix** (DSA, ECDSA, Schnorr, PSS: message needed to verify) vs **message recovery** (raw RSA, Rabin, Nyberg–Rueppel).
- **Sign, then encrypt**. Never one key for encryption and signing.
- Post-quantum: ML-KEM (Kyber), ML-DSA (Dilithium), SLH-DSA (SPHINCS+), FN-DSA (Falcon); Shor breaks RSA/DH/ECC, Grover halves symmetric security.`,

  l06: md`#### Basics
- Protocol: an algorithm executed by several parties, an exact sequence of steps towards a security goal (entity authentication, key establishment, confidentiality, integrity, non-repudiation).
- Entity authentication = proof of **possession of a key**. Shared key: trust the partner too. Public key: trust the key holder + the key↔identity binding (certificate).
- Dolev–Yao attacker: reads, blocks, modifies, injects and replays any message.

#### Freshness
| mechanism | needs | weakness |
|---|---|---|
| nonce (random challenge) | RNG, extra message | repeated or predictable → replay |
| timestamp | synchronised, secure clocks; window + cache | replay inside the window, clock manipulation |
| sequence number | state per pair | resets, desync |

#### Entity authentication (ISO/IEC 9798)
- **9798-2 (shared $K$)**: one pass $E_K(t_A,B)$ · two pass $r_B$; $E_K(r_B,B)$ · mutual $r_B$; $E_K(r_A,r_B,B)$; $E_K(r_B,r_A)$. Identity $B$ inside stops **reflection**. MAC variants send data in clear + MAC.
- **9798-3 (signatures)**: $r_B$; cert$_A$, $r_A$, $B$, $S_A(r_A,r_B,B)$. A's own $r_A$: A never signs data chosen by others.
- **By decryption**: $h(r),B,P_A(r,B)$; reply $r$. $h(r)$ is a **witness**: A is not a decryption oracle.
- **Zero knowledge**: completeness, soundness, zero knowledge (transcript simulatable); cheating probability $2^{-t}$ after $t$ rounds (Fiat–Shamir, Schnorr ID).

#### Key establishment
- **Key transport** (one party chooses the key: $P_B(k,t_A)$, KDC) vs **key agreement** (both contribute: DH). Transport under a long-term key gives no PFS.
- **Session keys**: limit ciphertext per key, limit damage of a compromise, avoid storing many keys, independent sessions.
- **Implicit key authentication**: only the intended partner can know the key. **Key confirmation**: the partner proves it has the key. Explicit = both.
- **PFS**: leaking long-term keys does not reveal past session keys (ephemeral DH). **Known-key security**: old session keys give no future keys and allow no impersonation.

#### Protocols
- **DH**: unauthenticated → MITM (Eve runs DH with each side). Fix: **STS** ($\alpha^x$; $\alpha^y$, $E_k(S_B(\alpha^y,\alpha^x))$; $E_k(S_A(\alpha^x,\alpha^y))$), signed DH (TLS 1.3), PSK MAC, password (DHEKE) + key confirmation.
- **Shamir three-pass**: commutative cipher ($X^a\bmod p$): $E_A(X)$, $E_B(E_A(X))$, $E_B(X)$. XOR version: $m_1\oplus m_2\oplus m_3=X$. No authentication → MITM.
- **Needham–Schroeder (KDC)**: $A,B,n_A$; $E_{K_{AT}}(n_A,B,k,E_{K_{BT}}(k,A))$; ticket to B; $E_k(n_B)$, $E_k(n_B-1)$. **Denning–Sacco**: B cannot check freshness → replay of an old compromised $k$ → timestamps (Kerberos).
- **NS public key**: Lowe 1995 interleaving attack → add B's identity to message 2.
- **AKEP2**: MACed nonces, key $W=h'_{K'}(r_B)$. **Merkle puzzles** (1978): $O(n)$ vs $O(n^2)$ work, no auth.
- Asymmetric transport: $P_B(k,t_A)$ · $P_B(k,t_A),S_A(B,k,t_A)$ · **sign, then encrypt**: $P_B(k,t_A,S_A(B,k,t_A))$. X.509 two- and three-pass.
- COMSET → interleaving attack (A used as an oracle in a parallel run) → Helsinki protocol fix.
- **PAKE** (EKE, DHEKE, SPEKE, SRP): weak password → strong key; no **offline** dictionary attack, only online guessing. EKE: $E_P(V_A)$; $E_P(E_{V_A}(K))$; challenge–response under $K$.

#### Attack classes
- Eavesdropping, replay, **reflection**, **interleaving** (parallel sessions), MITM, oracle (signing / decryption / encryption), forced delay, known-key, type confusion.

#### Non-repudiation
- Origin: $S_A(A,B,t,m)$, easy (+ timestamping). Receipt: $S_B(\dots)$, hard, since B can read and then refuse → TTP / fair exchange.`,

  l07: md`#### Distributing public keys
| method | advantage | problem |
|---|---|---|
| public announcement | simple | forgery (anyone claims an identity) |
| public directory | central | directory can be tampered with |
| public-key authority | fresh, online | bottleneck, must be online |
| **certificates** | verifiable **offline** | revocation, trust in CAs |

#### X.509 v3
- Version, serial, signature algorithm, issuer, validity, subject, subject public key, **extensions** (key usage, basic constraints CA:TRUE + path length, SAN, CRL distribution points, AIA/OCSP), CA signature.
- **Critical** extension not understood → **reject** the certificate.
- Chain: end entity ← intermediate ← root (self-signed trust anchor). Validate signatures, validity period, revocation, constraints, key usage, name.

#### Revocation
- Reasons: key or CA compromise, change of affiliation, superseded.
- Policy: **conservative** (invalid until freshly confirmed) vs **liberal** (valid until known revoked; fooled by blocked CRLs).
- **CRL**: periodically signed list of serials. Window of vulnerability, size, **peak load** at expiry, **blocking** (DoS), roots cannot be revoked. Delta CRLs, partitioning.
- **OCSP**: online status good / revoked / unknown. Availability, **privacy** (responder sees what you check), "not revoked" ≠ "good" if fed from CRLs; **stapling**; short-lived certificates.

#### Trust models
- Hierarchy (one root), cross-certification / bridge CA, browser model (many roots), **PGP web of trust** (users sign each other's keys, no CA), TOFU (SSH).
- TTP roles: **off-line** (CA), **on-line** (KDC), **in-line** (gateway). Trusting a party to keep secrets (KDC) ≠ trusting it to certify honestly (CA).
- ISO/IEC 11770: 1 framework, 2 symmetric, 3 asymmetric, 4 weak secrets, 5 groups, 6 key derivation.
- **Identity-based**: public key = identity string; the PKG computes all private keys → built-in escrow; revocation hard.

#### Kerberos v5
- Symmetric TTP: **KDC = AS + TGS**; Needham–Schroeder + timestamps.
- Login: $A\to AS$: $A$, TGS, $n_1$; $AS\to A$: **TGT** $=E_{K_{TGS}}(k_{A,TGS},A,L)$ + $E_{K_A}(k_{A,TGS},n_1,L)$, $K_A$ from the password.
- Service: $A\to TGS$: TGT, $E_{k_{A,TGS}}(A,t)$, $B$, $n_2$; $TGS\to A$: ticket $E_{K_B}(k,A,L)$ + $E_{k_{A,TGS}}(k,n_2,L,B)$.
- Use: $A\to B$: ticket, **authenticator** $E_k(A,t_A)$ (freshness + proof of $k$); $B\to A$: $E_k(t_A)$ (mutual).
- Why a TGS: the password key is used once per login. Weaknesses: clock sync, replay cache, KDC = single point of failure holding all keys, offline password guessing on the AS reply, stolen tickets valid until expiry.`,

  l08: md`#### Side channels
- Unintended leakage: **time, power, EM, sound, light, cache**, faults. **Black-box** (I/O only) vs **grey-box** (I/O + leakage) model; black-box security does not imply grey-box security.
- Passive analysis vs active **fault injection** (glitches, laser). Cases: TPM-FAIL, Minerva, LadderLeak, EUCLEAK, ROCA.

#### Timing
- Early-exit comparison (PIN, MAC): $\le b\cdot n$ guesses instead of $b^n$ (4-digit PIN ≤ 40; 16-byte MAC ≤ 4096) → **constant-time compare**.
- Cache timing on table-based AES (Bernstein; Prime+Probe, Flush+Reload) → AES-NI, bitslicing.
- Square-and-multiply leaks exponent bits → Montgomery ladder, always-multiply, blinding. Works remotely too. Spectre/Meltdown.

#### Power analysis
- CMOS dynamic power $P\approx C V_{DD}^2 P_{0\to1} f$: depends on processed data.
- Models: **Hamming weight** (software, precharged bus), **Hamming distance** $HW(v_0\oplus v_1)$ (register updates in HW).
- **SPA**: one or few traces, read operation sequences (rounds, key length, RSA/ECC exponent bits, CRT).
- **DPA** (Kocher 1999): intermediate $v$ depends on known data + small key part ($\text{Sbox}(p\oplus k)$); many traces; predict $v$ for all $k$; difference of means.
- **CPA** (Brier 2004): Pearson correlation between $HW(v_k)$ and the traces; max $|\rho|$ → key byte; divide and conquer $16\cdot256$.
- **EM**: local probes, decapsulation; SoCs, contactless. Also optical emission, acoustic, thermal.

#### Countermeasures
- **Hiding**: constant time, noise, dual-rail logic, shuffling, random delays.
- **Masking**: random shares so intermediates are independent of the key (beaten by higher-order attacks).
- Blinding (RSA/ECC), protocol-level re-keying, fault detection (verify results).`,

  l09: md`#### Sensor networks
- Cheap battery nodes (8-bit MCU, ~kB RAM), $10^2$–$10^6$ nodes, random deployment, multi-hop radio.
- Differences: **energy** (radio expensive), **node capture** (no tamper resistance), temporary links / partitions, neighbours unknown before deployment.
- Attacker: classical (all traffic, nodes safe) · WSN **strong** (+ node capture) · **weaker** (captures a fraction of nodes, monitors a fraction of links, esp. right after deployment).

#### Why classical key distribution fails
- **One master key**: one captured node exposes the whole network.
- **Pairwise keys**: memory $N-1$ per node; captured keys reusable.
- **Online TTP**: multi-hop energy, disconnected parts.
- **PKC**: too slow (ECDSA ≈ 2.5 s on 8-bit), memory, revocation.

#### Protocols
- **SNEP**: shared counter (not sent) → semantic security, 8-B MAC, weak freshness, one key per direction.
- **µTESLA**: key chain $K_{i-1}=F(K_i)$, commitment $K_0$ preloaded; MAC with $K_i$, disclose $K_i$ later; needs **loose time sync** and buffering.
- **Eschenauer–Gligor**: pool $P$, random ring of $k$ keys per node; neighbours with a common key form a link. $p=1-\binom{P-k}{k}/\binom{P}{k}$; $P=10\,000$, $k=100$ → ≈ 0.63. Capture also exposes links of **other** nodes using the same keys.
- **Key infection**: exchange link keys in plaintext right after deployment (weaker attacker).
- **Secrecy amplification**: send a fresh key over **another path** (PUSH via a neighbour, PULL from a neighbour to both), combine with the old key; secure if either path is. Preventive, works with any scheme, local keys (40 % → 82 %, 60 % → 97 % secure links). Protocols optimised by **evolutionary algorithms** + simulator.

#### IDS vs privacy
- IDS links events (who sent what); privacy hides links (pseudonyms $E_{K_s}(\text{seq})$, hop-by-hop re-encryption, constant-rate dummy traffic).
- IDS shrinks the anonymity set and its own messages leak; periodic collection blinds the IDS to drops and modifications. Neighbourhood watch: parents/children overhear forwarded packets.`,

  l10: md`#### HSMs
- Keys on PCs leak (memory, swap, backups, failed deletion). Uses: banking (ATMs, PINs; insiders), CAs, cloud KMS.
- Inside: shielding, sensors, TRNG, crypto coprocessor, battery-backed memory, minimal I/O. **Top-level keys never leave.**
- Security layers: physical · **logical (API)** · environmental · operational.
- Tamper **evidence → resistance → detection → response** (zeroise).

#### Key management
- **Hierarchy**: master key (inside) → key-encrypting / transport keys → working keys (PIN, MAC, data). Working keys stored outside, encrypted.
- **Typing**: implicit vs rigorous. **Key separation**: keys of the same form but different purpose must not be usable for each other's functions.
- **Control vector** (IBM CCA): key stored as $E_{KM\oplus CV}(K)$; a wrong CV decrypts to a useless key.

#### API attacks
- **Known key** (VSM): enter the same key part twice → $E_{KM}(0)$ → export the PIN key under a known key.
- **Two-time type**: a key used for two types (InsertKey of a PAN, ReEncrypt → $E_{KPD}(\text{PAN})$ = PIN material). Encrypted data still sensitive.
- **Parallel key search**: generate $2^{16}$ keys with known test-vector encryptions → find one in $2^{56-16}=2^{40}$.
- Conjured keys (random blobs accepted; parity check $2^{-8}$/$2^{-16}$). 3DES key binding: swap halves → $2^{112}\to2^{56}$.
- **IBM 3624 PIN**: $E_{PDK}(\text{PAN})$ → 4 hex digits → **decimalisation table** → IPIN; PIN = IPIN + offset (mod 10).
- **Decimalisation-table attack**: table $D_i$ maps digit $i$→1, rest→0, verify against EPB(0000): success ⇔ digit $i$ absent → digits in 10 calls, $10^4\to\le36$. Lesson: never let the caller choose security parameters.
- PIN blocks (ECI-2, Visa-3, **ANSI X9.8** = PIN ⊕ PAN): change a PAN digit, digits > 9 fail → $10^4\to400$. EMV offset + truncation → $k\cdot256$ queries.
- **PKCS#11**: wrap + decrypt on one key → extract keys; weak wrapping (RC2/DES); related keys; 40-bit derivation; small $e$ without padding; Trojan keys. → formal analysis.
- New targets: crypto-as-a-service logic, cloud HSMs, mobile APIs, YubiHSM.

#### FIPS 140
| level | requirement |
|---|---|
| 1 | approved algorithms, no physical protection |
| 2 | tamper **evidence**, role-based authentication |
| 3 | tamper **detection + response**, identity-based authentication |
| 4 | complete envelope, **environmental failure** protection |
- FIPS 140-3 (2019): ISO 19790/24759, non-invasive attacks (SPA/DPA), self-tests. Hardware raises attack cost, it is not absolute security.`,

  l11: md`#### Attack models
| model | attacker gets | examples |
|---|---|---|
| ciphertext-only | ciphertexts | exhaustive search with redundancy |
| known plaintext | (P, C) pairs | linear cryptanalysis, slide, brute force |
| chosen plaintext (adaptive) | encryption oracle | differential, Hellman table on a cipher |
| chosen ciphertext (adaptive) | decryption oracle | padding oracle, Bleichenbacher |

#### Generic attacks on keys
- **Exhaustive search**: $T=2^k$, $M=1$, known plaintext. Countermeasures: longer keys, key stretching.
- **Full pre-computation**: $M=2^k$, $T=1$ online (one-off $2^k$), chosen plaintext.
- **Hellman TMTO**: chains key → $E_{\text{key}}(P_0)$ → reduce → …; store (start, end). Online: iterate until an endpoint matches, rebuild that chain; the predecessor is the key; false alarms. $TM^2=N^2$ (e.g. $T=M=N^{2/3}$); with data $D$: $TM^2D^2=N^2$.
- Chains **merge** (key → ciphertext is a random function); several tables with different reductions; **rainbow**: new reduction per column → merges only in the same column; lookup ≈ $t^2/2$. Defence: **salt**, key stretching. Uses: password hashes, A5/1, MS-CHAPv2, WPA2.
- **Meet-in-the-middle** (2DES): table $E_{K_1}(P)$, match $D_{K_2}(C)$ → $T\approx2^{57}$, $M\approx2^{56}$ (not reusable, depends on $P$). 3DES → $2^{112}$.

#### Cryptanalysis
- **Linear** (Matsui): biased linear relations between P, C, K bits; known plaintext ($2^{43}$ for DES).
- **Differential** (Biham–Shamir; IBM knew in 1974): input differences → output differences; chosen plaintext ($2^{47}$).
- **Slide**: cipher $F^n$ with identical rounds, weak $F$, known structure. Slid pair $P'=F(P)$, $C'=F(C)$; $2^{n/2}$ known pairs (birthday), $2^{n/4}$ for weak Feistel. **Independent of the number of rounds.** Fix: round constants / key schedule. Victim: KeeLoq.`,

  l12: md`#### Trust
- **Untrusted** (not relied upon, own protection) · **trusted** (relied upon: its failure breaks the policy) · **trustworthy** (good reasons to trust: testing, certification, small interface). Trusted ≠ trustworthy.
- **TCB**: everything security depends on; keep it small and simple.
- Trusted for whom: bank (payment card), operator (SIM), utility (meter; customer = attacker), remote verifier (TPM), authorities (tachograph), user vs cloud (KMS).

#### Secure elements
- Provide: key storage, tamper resistance, secure computation, root of trust, logging, policy (PIN before signing), portability.
- Types: RFID ID → memory → memory + PIN → crypto (DESFire) → programmable (JavaCard) → TEE (TrustZone, SGX).
- Hardware: 8–32-bit CPU, 5–50 MHz, 32–200 kB EEPROM, < 10 kB RAM, TRNG, crypto coprocessor; ~10 billion per year. Certification FIPS 140 L4 / CC EAL5+; **certified ≠ secure**. Contact ISO 7816 vs contactless ISO 14443 (13.56 MHz, powered by the field).
- Speed: ms (symmetric, hash, RNG), tens of ms (I/O), hundreds of ms (asymmetric), seconds (RSA keygen).

#### Usage modes and attacks
| mode | key during use | attack |
|---|---|---|
| fixed ID | – | clone |
| secure carrier | copied into the PC | PC malware steals the key |
| **signing/encryption device** | stays on the card | malware **misuses** it after PIN entry |
| verification device | – | redirect or fake the answer → secure channel |
| root of trust (TPM) | inside | measured boot, attestation |
| computational device | code + keys on SE | supply chain, developer |
| accelerator / HSM | inside | API attacks |

#### Applications
- JavaCard: applet → CAP file → GlobalPlatformPro → APDUs.
- **FIDO2/WebAuthn**: key pair per site, signature over origin + challenge → phishing-resistant; passkeys.
- Hardware wallets: Trezor (general MCU, open, fault attacks on PIN) vs Ledger (certified SE, proprietary) vs two SEs from different vendors + seed shares.
- **Threshold** $k$-of-$n$: the key never exists in one place; output is one standard signature. **Smart-ID**: 2-of-2 RSA, shares 3072 + 3072 → 6144-bit signature. Myst: 120 cards, quorums of 3.`,

  asg: md`#### HW2: Keccak with $c=0$
- Security ≈ $c/2$. With $c=0$ the whole state is rate: visible and controllable; $f$ is a public permutation (invertible).
- Next block $M=f^{-1}(T)\oplus S$ moves state $S$ to any target $T$ → second preimages, collisions; $H(K\Vert M)$ extendable (forgery). SHA3-256 uses $c=512$.

#### HW3: Lamport and Merkle signatures
- **Lamport**: $2n$ random secrets $x_{i,b}$, public key = their hashes; sign digest bit $m_i$ by revealing $x_{i,m_i}$. $n=256$, 32-B values: key 16 KiB, signature 8 KiB. **One-time**: two signatures reveal both halves where digests differ.
- **Merkle tree**: leaves = $H$(OTS public keys), root = public key. Signature = index, OTS signature, OTS public key, **authentication path** (siblings, $\log_2N$ hashes).
- $k$-ary tree: path $(k-1)\log_kN$ hashes → **binary is smallest** ($N=4096$: 12 / 18 / 28 for $k=2/4/8$); larger $k$ = fewer levels (fewer hash calls).
- **Stateful**: never reuse a leaf; losing state (backup, VM clone) → reuse → forgery. XMSS, LMS (SP 800-208); SPHINCS+ stateless. Extending: sign a new root with an unused OTS key (hyper-tree). Hash-only → post-quantum.

#### HW4: ECDSA timing leak
- $s=k^{-1}(h+rd)$ ⇒ $k=s^{-1}h+s^{-1}r\,d\pmod n$: each signature is a linear relation in $d$.
- Signing time ∝ bit length of $k$ → fastest signatures have short nonces → hidden number problem → lattice reduction (LLL/BKZ) → $d$. Minerva, TPM-FAIL.
- Fix: constant-time scalar multiplication with fixed length ($k+n$ or $k+2n$, ladder); RFC 6979 stops biased RNGs, not timing.

#### HW5: CBC padding oracle
- Server reveals whether PKCS#7 padding is valid → adaptive chosen-ciphertext attack; recovers the **plaintext**, not the key.
- $P_i=D_K(C_i)\oplus C_{i-1}$. Send $(C',C_i)$ with $C'[j]=C_{i-1}[j]\oplus g\oplus p$; valid ⇒ $P_i[j]=g$. Start at the last byte with $p$ = 01, then 02 02, 03 03 03…
- False positive at the last byte (accidental 02 02): flip the previous byte and ask again.
- Cost ≤ 256 queries per byte (128 for ASCII): 64 B → ≤ 16 384 (8192 ASCII). The IV acts as $C_0$.
- Fix: **Encrypt-then-MAC / AEAD**; uniform errors alone are not enough (Lucky 13 timing).`,
};

/** Reference sheet printed after the diagrams and formulas. */
export const APPENDIX = md`#### More formulas
- **Von Neumann**: $p(1-p)$ output bits per input bit. **Min-entropy** $H_\infty=-\log_2\max p$.
- **RSA-CRT**: $d_p=d\bmod(p-1)$, $d_q=d\bmod(q-1)$, $m=m_q+q\,\big((m_p-m_q)q^{-1}\bmod p\big)$.
- **DH** $K=g^{ab}$ · **ElGamal** $(c_1,c_2)=(g^r,\,m y^r)$, $m=c_2c_1^{-x}$.
- **DSA/ECDSA verify**: $u_1=hs^{-1}$, $u_2=rs^{-1}$, check $r=x(u_1G+u_2Q)$. Nonce reuse: $k=\frac{h_1-h_2}{s_1-s_2}$, $x=\frac{sk-h}{r}$.
- **Schnorr**: $s=k+xe$, $e=H(R\Vert m)$, check $g^s=R\,y^e$.
- **TMTO** with data: $TM^2D^2=N^2$; Hellman matrix $mt^2\approx N$, about $t$ tables.
- **Generic costs**: key search $2^k$ (Grover $2^{k/2}$) · (2nd) preimage $2^n$ · collision $2^{n/2}$ · sponge $2^{c/2}$ · block-cipher birthday $2^{n/2}$ blocks per key · ECDLP $\sqrt n$, factoring sub-exponential.
- Padding oracle $\le256$ queries/byte · BM $2L$ bits · slide $2^{n/2}$ known pairs · Lamport: sk $2n$, sig $n$ values.

#### Numbers
| value | ≈ |
|---|---|
| $2^{10}$ / $2^{20}$ / $2^{30}$ | $10^3$ / $10^6$ / $10^9$ |
| $2^{32}$ / $2^{40}$ / $2^{56}$ | $4.3\cdot10^9$ / $1.1\cdot10^{12}$ / $7.2\cdot10^{16}$ |
| $2^{64}$ / $2^{80}$ / $2^{128}$ | $1.8\cdot10^{19}$ / $1.2\cdot10^{24}$ / $3.4\cdot10^{38}$ |
| 1 day / 1 year | $2^{16.4}$ s / $2^{25}$ s |
| AES on 1 core | $5\cdot10^8$ blocks/s ≈ $2^{29}$ |

#### Parameters
| primitive | block / state | key | rounds |
|---|---|---|---|
| DES | 64 | 56 | 16 (Feistel) |
| 3DES | 64 | 112 / 168 | 48 |
| AES | 128 | 128 / 192 / 256 | 10 / 12 / 14 |
| ChaCha20 | 512 state | 256 (+96 nonce, 32 ctr) | 20 |
| A5/1 | 64 (19+22+23) | 64 | – |
| MD5 / SHA-1 | 512-b block | out 128 / 160 | 64 / 80 |
| SHA-256 / SHA-512 | 512 / 1024-b block | out 256 / 512 | 64 / 80 |
| SHA3-256 | 1600 ($r$ 1088, $c$ 512) | out 256 | 24 |`;
