import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l06: Topic = {
  id: 'l06',
  lecture: 6,
  tag: 'L06',
  examGroup: 'PROT',
  title: 'Protocols: entity authentication and key establishment',
  summary: md`Protocol objectives; authentication by key possession; time-variant parameters (nonces, timestamps, sequence numbers); symmetric and asymmetric challenge–response (ISO/IEC 9798) and their attacks; zero-knowledge; key transport vs key agreement; session keys; Shamir three-pass; Merkle's simple transfer; hybrid key distribution; asymmetric key transport and the pivotal envelope; Diffie–Hellman and MITM; attack types; forward secrecy and known-key security; key authentication/confirmation; non-repudiation; COMSET family and Needham–Schroeder; password-based EKE.`,
  sections: [
    {
      id: 'basics',
      title: 'Protocols and entity authentication',
      kind: 'definition',
      importance: 'must',
      body: md`**Protocol** (HAC): an algorithm run by several parties, i.e. an exact sequence of steps telling each party what to do to reach a security goal. Security objectives: confidentiality, origin authentication, **entity authentication**, integrity, **key establishment**, non-repudiation…

**Authentication = demonstrating possession of a key:**
- shared key: trust in the party you share the key with; you prove the ability to encrypt, decrypt or MAC;
- public key: trust in the holder of the private key **and** in the binding of the public key to an identity (certificate); you prove the ability to sign or decrypt.

Entity authentication is **unilateral** or **mutual**. Strength: weak (passwords), **challenge–response**, **zero-knowledge**.

**Time-variant parameters** give **freshness** (against replay):
| | needs | pitfalls |
|---|---|---|
| **random nonce** (challenge) | a good RNG, an extra message (interactive) | a predictable or repeating nonce enables replay |
| **timestamp** | secure, synchronised clocks; an acceptance window | replay inside the window; clock manipulation |
| **sequence number** | per-pair counter state | counter maintenance, resets, loss of state |`,
    },
    {
      id: 'cr',
      title: 'Challenge–response (ISO/IEC 9798) and attacks',
      kind: 'concept',
      importance: 'must',
      body: md`**Symmetric (9798-2), A and B share $K$:**
1. timestamp, unilateral: $A\to B: E_K(t_A,B)$. *Attacks:* **replay** within the validity window; **clock change** (later set B's clock back to $t_A$ and replay).
2. random number, unilateral: $A\leftarrow B: r_B$; $A\to B: E_K(r_B,B)$. *Attacks:* record pairs until $r_B$ repeats, or predict or influence B's RNG.
3. mutual: $A\leftarrow B: r_B$; $A\to B: E_K(r_A,r_B,B)$; $A\leftarrow B: E_K(r_B,r_A)$. The same works with MACs: $r_A,\text{MAC}_K(r_A,r_B,B)$ / $\text{MAC}_K(r_B,r_A,A)$.

**Why the identifier "B" inside?** It prevents **reflection**: otherwise an attacker can bounce A's own challenge back to A (or use B's answer in a parallel session in the other direction) when both directions use the same key.

**Asymmetric:**
- by decryption: $A\leftarrow B: h(r),B,P_A(r,B)$; $A\to B: r$. The **witness $h(r)$** shows that B knows $r$, so A is not used as a decryption oracle for arbitrary ciphertexts.
- by signature, timestamp: $A\to B:\text{cert}_A,t_A,B,S_A(t_A,B)$ (attacks: replay, clock change).
- by signature, nonces: $A\leftarrow B: r_B$; $A\to B:\text{cert}_A,r_A,B,S_A(r_A,r_B,B)$. Mutual: $A\leftarrow B:\text{cert}_B,A,S_B(r_B,r_A,A)$. **$r_A$ is there so that A never signs data chosen entirely by the other side** (chosen-plaintext / oracle attacks).

**Zero-knowledge proofs:** witness → challenge → response (repeated). **Completeness:** an honest prover convinces the verifier. **Soundness:** a cheating prover (who does not know the secret) cannot convince the verifier, except with small probability. **Zero knowledge:** the transcript can be **simulated** without the secret, so the verifier learns nothing beyond the fact that the claim is true.`,
      viz: [{ id: 'zkProof' }],
    },
    {
      id: 'ke',
      title: 'Key establishment: transport vs agreement',
      kind: 'definition',
      importance: 'must',
      body: md`**Key establishment:** a shared secret becomes available to two or more parties.
- **Key transport:** one party creates the key and securely sends it to the other(s).
- **Key agreement:** the key is **derived from contributions of both** parties (ideally neither can predetermine it). Example: Diffie–Hellman.

| | key transport | key agreement |
|---|---|---|
| who decides the key | one party (it must have a good RNG and be trusted) | both contribute |
| example | $P_B(k)$, Kerberos/KDC, AKEP2 | DH, ECDH, MQV, DHEKE |
| forward secrecy | no (long-term decryption key reveals all past $k$) | **yes with ephemeral DH** |
| messages | can be 1 message | usually ≥ 2 |

**Why session (short-term) keys?** (exam favourite)
1. **limit the amount of ciphertext** under one key available for cryptanalysis;
2. **limit the exposure** (time window and data volume) if a key is compromised;
3. avoid **storing** many long-term keys: create keys only when needed;
4. **independence** across sessions and applications (a broken session does not affect others).

**Symmetric key transport:** $A\to B: E_K(r_A,t_A,B)$ (1 message, timestamp) or $A\leftarrow B: n_B$; $A\to B: E_K(r_A,n_B,B)$. **Key derivation:** $A\to B: r_A$, $W=E_K(r_A)$ (no authentication, no freshness guarantee for A). **AKEP2:** MAC-protected nonces $r_A$, $r_B$ with identities, then the new key $W=h'_{K'}(r_B)$.

**Shamir's no-key (three-pass) protocol:** needs a **commutative** cipher: $A\to B: E_A(X)$; $B\to A: E_B(E_A(X))$; $A\to B: E_B(X)$ (A removed her layer); B decrypts. With **XOR as the cipher** it is broken: XOR of the three messages gives $X$. With modular exponentiation (Massey–Omura) it works but is **unauthenticated** (MITM).

**Merkle 1979 simple transfer:** A sends a fresh public key + identity, B returns the session key encrypted under it. It has no authentication, so a MITM replaces A's public key.

**Hybrid key distribution:** a KDC shares a master key with each user and distributes session keys under it. Public-key crypto distributes the master keys (performance + backward compatibility).`,
    },
    {
      id: 'asym-kt',
      title: 'Asymmetric key transport; pivotal envelope; X.509 two-pass',
      kind: 'concept',
      importance: 'understand',
      body: md`- **Encrypting signed keys:** $A\to B: P_B(S_A(B,k,t_A))$. Needs a signature with message recovery (otherwise $k$ would have to be sent separately).
- **Separate encryption and signature:** $A\to B: P_B(k,t_A),\ S_A(B,k,t_A)$. Works with appendix signatures, but the signature over $k$ must not leak $k$ (the signature is public).
- **Signing encrypted keys:** $A\to B: t_A,P_B(A,k),S_A(B,t_A,P_B(A,k))$. The identity A inside the encryption stops an attacker from re-signing the ciphertext as his own.

**Pivotal envelope principle:** like a paper letter, **sign first, then encrypt** (put it in the envelope). It is the safe default.

**X.509 two-pass mutual authentication with key establishment:** $D_A=(t_A,r_A,B,P_B(k_1))$; $A\to B:\text{cert}_A,D_A,S_A(D_A)$; $A\leftarrow B:\text{cert}_B,D_B,S_B(D_B)$.`,
    },
    {
      id: 'dh',
      title: 'Diffie–Hellman and man-in-the-middle',
      kind: 'concept',
      importance: 'must',
      body: md`Public prime $p$ and generator $\alpha$. A picks a secret $x$ and sends $\alpha^x\bmod p$; B picks $y$ and sends $\alpha^y\bmod p$; both compute $K=\alpha^{xy}\bmod p$. A passive eavesdropper must solve the DH problem.

**MITM:** the plain DH messages are **unauthenticated**. Eve replaces $\alpha^x$ with $\alpha^{x'}$ and $\alpha^y$ with $\alpha^{y'}$, so she shares $\alpha^{xy'}$ with A and $\alpha^{x'y}$ with B and re-encrypts all traffic. Neither side notices.

**Fixes:** authenticate the DH values: sign them (station-to-station, TLS 1.3 handshake signature with certificates), MAC them with a pre-shared key, or encrypt them with a password (DHEKE); then add **key confirmation** (prove knowledge of $K$, e.g. a MAC over the transcript).

Ephemeral DH (fresh $x,y$ per session, deleted afterwards) gives **perfect forward secrecy**.`,
      viz: [{ id: 'dhLab' }],
    },
    {
      id: 'attacks',
      title: 'Attacks on protocols; properties of key establishment',
      kind: 'concept',
      importance: 'must',
      body: md`**The attacker (Dolev–Yao style) can:** record messages, **replay** them later (in a different order, several times, or not at all), modify or inject messages, and start parallel sessions.

**Attack types:**
- **man-in-the-middle:** relay and substitute between two honest parties;
- **replay:** reuse an old message (fix: nonces, timestamps, sequence numbers);
- **reflection:** send a party's own message back to it (fix: identities and direction in messages, different keys per direction);
- **interleaving:** combine messages from parallel runs (fix: bind all values of a run together);
- **oracle (chosen-text):** trick a party into decrypting or signing chosen data (fix: own random contribution, witnesses);
- **forced delay:** hold a message and deliver it later (fix: timestamps or deadlines).

**Effects of key compromise:**
- **Perfect forward secrecy:** compromise of **long-term** keys does not reveal **past session keys**.
- **Known-key security:** compromise of past session keys does not let a passive attacker learn future session keys, nor an active attacker impersonate someone later.

**Was key transport successful?**
- **(implicit) key authentication:** you are assured that **only the intended partner** could hold the key;
- **key confirmation:** assurance that the other party **actually has** the key;
- **explicit key authentication** = both together;
- **key receipt indication:** an indication that the other party received the key.

**Protocol design:** secure primitives are necessary but not sufficient. Specify precisely what is done before, during and after a run, and under which **assumptions**. Analysis tools help but are not foolproof.`,
    },
    {
      id: 'nr',
      title: 'Non-repudiation',
      kind: 'concept',
      importance: 'must',
      body: md`- **Non-repudiation of origin (easy):** $A\to B:\text{cert}_A,E_B(m),S_A(A,B,m)$. The signature proves to a third party that A sent $m$ to B.
- **Non-repudiation of receipt (tricky):** $A\to B: E_B(A,B,m)$; $A\leftarrow B: S_B(A,B,m)$ = proof of receipt. But B can simply **not answer**, or claim "the message arrived corrupted", after reading it. Cryptography alone cannot force fairness: it needs **non-cryptographic / logistic support**, e.g. a **trusted third party** (an escrow or delivery service that releases the message only against a receipt), or gradual-release protocols.`,
    },
    {
      id: 'comset',
      title: 'COMSET family, Needham–Schroeder, EKE',
      kind: 'concept',
      importance: 'understand',
      body: md`**COMSET:** $A\leftarrow B: r_B,P_A(r_B,r_A,K_B)$; $A\to B: r_A$. A authenticates to B (only A can decrypt and return $r_A$), and B transports $K_B$; $r_B$ shows that B knows the encrypted content.

**R-COMSET:** mutual authentication + two key halves, final key $=$ one-way function of $K_A,K_B$ (XOR combination is prone to attacks). It has an **interleaving attack**: M runs a parallel session with A and uses **A as an oracle** to decrypt the value it needs, completes the run with B as "A", and then aborts the parallel session with a "communication problem".
**RRC / Helsinki protocol:** fixes that make sure A does not behave as an oracle (identities inside, the last message is a one-way function of the nonce). The Helsinki protocol is effectively a modified **Needham–Schroeder public-key** protocol: $A\to B: P_B(K_A,A)$; $A\leftarrow B: P_A(K_A,K_B)$; $A\to B: P_B(K_B)$. To detect replays, the session keys (or their images) must be stored. (Lowe's attack on NSPK is the classic interleaving MITM; the fix is to put B's identity into message 2.)

**Password-based ("escalatory") protocols:** from a **low-entropy** password, establish a strong key and **resist offline dictionary attacks**; only online guessing remains, and no secure client storage is needed. Examples: EKE, DHEKE, SPEKE, SRP.
- **EKE:** $A\to B: E_P(V_A)$ (a fresh public key encrypted with password $P$); $A\leftarrow B: E_P(E_{V_A}(K))$; then challenge–response under $K$ ($E_K(R_A)$, $E_K(R_A,R_B)$, $E_K(R_B)$) against replay and to confirm the key. An eavesdropper who guesses $P$ gets only a random-looking public key, which cannot be verified offline.
- **DHEKE:** $E_P(\alpha^x)$, $E_P(\alpha^y)$, $K=\alpha^{xy}$, plus confirmation. The DH values look random, so password guesses cannot be tested offline.`,
    },
  ],
  flashcards: [
    { id: 'l06-c1', front: 'Define a cryptographic protocol (HAC).', back: 'An algorithm run by two or more parties: an exact sequence of steps saying what each party must do so that together they reach a given security goal.' },
    { id: 'l06-c2', front: 'Three kinds of time-variant parameters and their weak points?', back: 'Random nonces (need a good RNG and interaction; predictable or repeated → replay), timestamps (need secure synchronised clocks; replay in the window, clock change), sequence numbers (counter state, resets).' },
    { id: 'l06-c3', front: md`Attacks on $A\to B: E_K(t_A,B)$?`, back: 'Replay within the acceptance window of tA; clock change: record it, later set B\'s clock back to tA and replay.' },
    { id: 'l06-c4', front: md`Simplest attack on $A\leftarrow B: r_B$, $A\to B: E_K(r_B,B)$?`, back: md`Record many $(r_B,E_K(r_B,B))$ pairs until B repeats $r_B$ (or predict or influence B's RNG), then replay the answer.` },
    { id: 'l06-c5', front: 'Why include the identity "B" in E_K(r_B, "B")?', back: 'Against reflection / parallel-session attacks: a response computed for one direction or party cannot be reused for the other.' },
    { id: 'l06-c6', front: md`Purpose of $h(r)$ in $A\leftarrow B: h(r),B,P_A(r,B)$?`, back: 'A witness that B knows r. Otherwise anyone could use A as a decryption oracle by sending arbitrary ciphertexts.' },
    { id: 'l06-c7', front: md`Why does A add $r_A$ in $S_A(r_A,r_B,B)$?`, back: 'So that A never signs data fully chosen by the other side (protection against chosen-plaintext / oracle attacks on the signature).' },
    { id: 'l06-c8', front: 'Three properties of zero-knowledge proofs?', back: 'Completeness (an honest prover succeeds), soundness (a cheating prover fails except with small probability), zero knowledge (the transcript can be simulated without the secret, so nothing leaks).' },
    { id: 'l06-c9', front: 'Key transport vs key agreement?', back: 'Transport: one party creates the key and securely sends it (e.g. P_B(k), KDC). Agreement: the key is derived from contributions of both, ideally neither can predetermine it (e.g. DH).' },
    { id: 'l06-c10', front: 'Four reasons for using session keys?', back: 'Limit ciphertext under one key (cryptanalysis), limit exposure on compromise (time/data), avoid storing many long-term keys, independence across sessions/applications.' },
    { id: 'l06-c11', front: 'Shamir three-pass protocol, and why XOR fails as its cipher?', back: md`$E_A(X)$, $E_B(E_A(X))$, $E_B(X)$ with a commutative cipher. With XOR: $(X\oplus a)\oplus(X\oplus a\oplus b)\oplus(X\oplus b)=X$, so an eavesdropper gets $X$.` },
    { id: 'l06-c12', front: 'Problem of Merkle\'s simple secret key transfer (1979)?', back: 'No authentication of A\'s temporary public key: an attacker intercepts and substitutes its own key (MITM) and impersonates both halves.' },
    { id: 'l06-c13', front: 'Pivotal envelope principle?', back: 'Sign first, then encrypt (like signing a letter before putting it in the envelope). The signature covers the plaintext and cannot be stripped and replaced.' },
    { id: 'l06-c14', front: 'MITM on Diffie–Hellman and the fix?', back: md`Eve replaces $\alpha^x$, $\alpha^y$ with her own values and shares a key with each side. Fix: authenticate the exchange (signatures/certificates as in STS or TLS, PSK MAC, password-encrypted DH) + key confirmation.` },
    { id: 'l06-c15', front: 'Perfect forward secrecy?', back: 'Past session keys stay secret even if long-term keys leak later (e.g. ephemeral DH whose exponents are deleted after use).' },
    { id: 'l06-c16', front: 'Known-key attack resistance?', back: 'Compromise of past session keys does not let a passive attacker learn future session keys nor an active attacker impersonate a party in the future.' },
    { id: 'l06-c17', front: 'Key authentication vs key confirmation vs key receipt indication?', back: '(Implicit) key authentication: only the intended party can know the key. Key confirmation: the other party actually has the key. Key receipt indication: the other party indicates it received the key.' },
    { id: 'l06-c18', front: 'Six types of protocol attacks?', back: 'Man-in-the-middle, replay, reflection, interleaving, oracle (chosen-text), forced delay.' },
    { id: 'l06-c19', front: 'Why is non-repudiation of receipt harder than of origin?', back: 'The receiver can read the message and then refuse to send the signed receipt (or claim corruption). It needs a TTP or other non-cryptographic support for fair exchange.' },
    { id: 'l06-c20', front: 'R-COMSET interleaving attack idea?', back: 'The attacker opens a parallel session with A and uses A as an oracle to obtain the value needed to answer B, completes B\'s run impersonating A, and aborts the second run ("communication problem").' },
    { id: 'l06-c21', front: 'What do password-based protocols like EKE achieve?', back: 'A strong session key from a weak password, resistant to offline dictionary attacks (only online guessing is possible), without secure storage at the client.' },
    { id: 'l06-c22', front: 'Why can an eavesdropper not test password guesses offline in DHEKE?', back: md`Decrypting $E_P(\alpha^x)$ with a wrong guess gives another random-looking group element; without $x$ or $y$ there is nothing to check the guess against.` },
    { id: 'l06-c23', front: 'Needham–Schroeder public-key protocol messages?', back: md`$A\to B: P_B(K_A,A)$; $A\leftarrow B: P_A(K_A,K_B)$; $A\to B: P_B(K_B)$. To detect replays, past keys (or their images) must be stored. Lowe's MITM fix: B's identity in message 2.` },
  ],
  quiz: [
    { id: 'l06-q1', type: 'mcq', prompt: 'Which is a key AGREEMENT protocol?', options: ['A sends P_B(k)', 'Kerberos ticket from a KDC', 'Diffie–Hellman', 'AKEP2 derived from A\'s nonce only'], answer: 2, explanation: 'In DH both contribute to the key.' },
    { id: 'l06-q2', type: 'mcq', prompt: 'A timestamp-based authentication A → B: E_K(t_A, "B") is vulnerable to…', options: ['reflection only', 'replay within the acceptance window and clock manipulation', 'MITM on DH', 'birthday attacks'], answer: 1, explanation: 'Freshness from timestamps depends on the window and on secure clocks.' },
    { id: 'l06-q3', type: 'truefalse', prompt: 'Unauthenticated Diffie–Hellman is secure against passive eavesdroppers but not against active man-in-the-middle attackers.', answer: true, explanation: 'A passive attacker faces the DH problem; an active one substitutes values.' },
    { id: 'l06-q4', type: 'mcq', prompt: 'Long-term keys of a server leak; old recorded sessions stay confidential. This property is…', options: ['known-key security', 'perfect forward secrecy', 'key confirmation', 'non-repudiation'], answer: 1, explanation: 'PFS, e.g. thanks to ephemeral DH.' },
    { id: 'l06-q5', type: 'mcq', prompt: 'Which property assures A that B really possesses the new key?', options: ['implicit key authentication', 'key confirmation', 'key freshness', 'known-key security'], answer: 1, explanation: 'Key confirmation (e.g. B proves knowledge by a MAC under the key).' },
    { id: 'l06-q6', type: 'multi', prompt: 'Valid reasons for session keys:', options: ['limit ciphertext available for cryptanalysis under one key', 'limit damage after compromise', 'make public-key crypto unnecessary', 'independence between sessions', 'avoid storing many long-term keys'], answer: [0, 1, 3, 4], explanation: 'They do not remove the need for PKC or long-term keys to establish them.' },
    { id: 'l06-q7', type: 'mcq', prompt: 'Shamir\'s three-pass protocol requires the cipher to be…', options: ['a block cipher in CBC', 'commutative', 'public-key', 'deterministic and length-preserving only'], answer: 1, explanation: 'B must be able to remove A\'s layer order-independently.' },
    { id: 'l06-q8', type: 'truefalse', prompt: 'In a zero-knowledge proof, "soundness" means that the verifier learns nothing about the secret.', answer: false, explanation: 'That is the zero-knowledge property; soundness means a cheating prover cannot convince the verifier.' },
    { id: 'l06-q9', type: 'mcq', prompt: 'Sending a party\'s own challenge back to it in a parallel session is called…', options: ['replay', 'reflection', 'forced delay', 'interleaving'], answer: 1, explanation: 'Reflection; prevented by identities/direction in messages.' },
    { id: 'l06-q10', type: 'mcq', prompt: 'Main goal of password-based protocols like EKE?', options: ['avoid public-key crypto', 'resist offline dictionary attacks on the low-entropy password', 'provide non-repudiation', 'remove the need for nonces'], answer: 1, explanation: 'Only online guessing remains.' },
  ],
  notes: md`**Protocol** = multi-party algorithm with precise steps for an objective. Authentication = proving key possession (shared key: trust the partner; public key: trust the private-key holder + the key–identity binding).
**Freshness:** nonce (RNG, interactive; repeats or prediction → replay), timestamp (synced secure clocks; replay in window, **clock change**), sequence number (state, resets).
**9798-2:** $E_K(t_A,B)$ (replay in window, clock change); $r_B$ / $E_K(r_B,B)$ (repeated or predictable $r_B$); mutual $E_K(r_A,r_B,B)$, $E_K(r_B,r_A)$; MAC variants. **"B" inside → against reflection.** Asymmetric: $h(r),B,P_A(r,B)$ (witness → A is not a decryption oracle); $S_A(r_A,r_B,B)$ ($r_A$ → A never signs chosen data).
**ZK:** completeness, soundness, zero knowledge (simulatable transcript).
**Transport** (one creates; $P_B(k)$, KDC; no PFS) vs **agreement** (both contribute; DH; PFS if ephemeral). **Session keys:** less ciphertext per key, limited exposure, no storage of many keys, independence.
**Shamir 3-pass**: commutative cipher; XOR → XOR of the 3 messages = X; unauthenticated. **Merkle 1979**: no auth → MITM. **Hybrid distribution**: KDC master keys via PKC. AKEP2 (MAC'd nonces, $W=h'_{K'}(r_B)$).
**Asymmetric transport:** $P_B(S_A(B,k,t_A))$ (message recovery); $P_B(k,t_A),S_A(B,k,t_A)$; $t_A,P_B(A,k),S_A(B,t_A,P_B(A,k))$. **Pivotal envelope: sign, then encrypt.** X.509 2-pass $D_A=(t_A,r_A,B,P_B(k_1))$.
**DH** $\alpha^x,\alpha^y\to\alpha^{xy}$; **MITM** substitution → fix: sign (STS/TLS), PSK MAC, password (DHEKE) + key confirmation.
**Attacks:** MITM, replay, reflection, interleaving, oracle, forced delay. **PFS** (long-term leak → past sessions safe); **known-key security** (old session keys → no future keys, no impersonation). **Key authentication** (only the partner can know it) / **confirmation** (the partner has it) / **receipt indication**.
**Non-repudiation:** origin easy ($S_A(A,B,m)$); receipt hard (B may not reply / claim corruption) → TTP, logistics.
**COMSET** → R-COMSET (interleaving: A used as an oracle in a parallel run) → RRC/Helsinki ≈ Needham–Schroeder PK ($P_B(K_A,A)$, $P_A(K_A,K_B)$, $P_B(K_B)$; store keys to detect replay).
**EKE/DHEKE/SPEKE/SRP:** weak password → strong key, no offline dictionary attack, only online guessing; $E_P(V_A)$, $E_P(E_{V_A}(K))$ + challenge–response.`,
};
