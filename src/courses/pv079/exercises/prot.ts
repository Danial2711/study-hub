import type { Exercise } from '../../../platform/types';
import { md } from '../md';

export const prot: Exercise[] = [
  {
    id: 'PR1',
    title: 'Session keys; key transport vs key agreement',
    tutorial: 6,
    examGroup: 'PROT',
    topicId: 'l06',
    category: 'compare',
    ref: 'cf. Exam slides (example topics), L06',
    tier: 'core',
    prompt: md`a) Why are session (short-term) keys used? Give three reasons. **[3 pts]**
b) Explain the difference between key transport and key agreement and give an example of each. **[4 pts]**
c) Which of the two can provide perfect forward secrecy, and under what condition? **[3 pts]**`,
    solution: md`a) To **limit the amount of ciphertext** under one key (cryptanalysis); to **limit the exposure** (time window and data) if a key is compromised; to **avoid storing** many long-term keys (create them when needed); **independence** between sessions and applications.
b) **Key transport:** one party generates the key and securely sends it to the other (e.g. $A\to B: P_B(k,t_A)$, a KDC as in Kerberos). **Key agreement:** both parties contribute and the key is derived from both contributions, ideally neither can predetermine it (e.g. **Diffie–Hellman**: $K=\alpha^{xy}$).
c) **Key agreement with ephemeral keys** (fresh DH exponents per session, deleted afterwards): a later compromise of long-term (signing) keys does not reveal past session keys. With key transport under a long-term encryption key, compromising that key decrypts all recorded past sessions.`,
    rubric: ['a) three valid reasons', 'b) transport definition + example', 'b) agreement definition + example', 'c) ephemeral key agreement', 'c) why transport lacks PFS'],
  },
  {
    id: 'PR2',
    title: 'Assess: timestamp and nonce authentication',
    tutorial: 6,
    examGroup: 'PROT',
    topicId: 'l06',
    category: 'protocol',
    ref: 'cf. L06 (ISO/IEC 9798-2)',
    tier: 'core',
    prompt: md`A and B share a key $K$.
Protocol 1: $A\to B: E_K(t_A,\text{"B"})$.
Protocol 2: $A\leftarrow B: r_B$; $A\to B: E_K(r_B,\text{"B"})$.
a) Give two attacks on protocol 1 and the assumptions it relies on. **[4 pts]**
b) Give the simplest attack on protocol 2 and a condition that makes it practical. **[3 pts]**
c) Why is the identifier "B" included in the encrypted part? **[3 pts]**`,
    solution: md`a) **Replay** within the acceptance window of $t_A$ (copy and resend quickly, possibly to a second server sharing the key); **clock manipulation**: record the message and later set B's clock back to $t_A$ (or exploit unsynchronised clocks), then replay. Assumes **secure, synchronised clocks** and a check against duplicates within the window.
b) Record many pairs $(r_B, E_K(r_B,B))$ and wait until B **repeats a challenge**, then replay the matching answer. Practical if $r_B$ is short, repeats, or is **predictable / influenceable** (weak RNG, counter).
c) Against **reflection / parallel-session attacks**: without it, an attacker could send A's challenge to A itself (or use a response from the opposite direction) when both directions use the same key. The identifier binds the response to the intended verifier and direction.`,
    rubric: ['a) replay in window', 'a) clock change + clock assumption', 'b) record and wait for repeated r_B', 'b) predictable/short nonce condition', 'c) reflection explained'],
  },
  {
    id: 'PR3',
    title: 'Diffie–Hellman under attack',
    tutorial: 6,
    examGroup: 'PROT',
    topicId: 'l06',
    category: 'protocol',
    ref: 'cf. L06',
    tier: 'core',
    prompt: md`a) Write the basic Diffie–Hellman protocol. **[2 pts]**
b) Describe the man-in-the-middle attack (which keys does the attacker share with whom?). **[4 pts]**
c) Propose a fix and explain which property it adds. **[4 pts]**`,
    solution: md`a) Public $p,\alpha$. $A\to B:\alpha^x$; $B\to A:\alpha^y$; both compute $K=\alpha^{xy}\bmod p$.
b) Eve intercepts $\alpha^x$ and sends B her own $\alpha^{x'}$; intercepts $\alpha^y$ and sends A $\alpha^{y'}$. A computes $\alpha^{xy'}$ (shared with Eve), B computes $\alpha^{x'y}$ (shared with Eve). Eve decrypts and re-encrypts everything; neither party notices, because the **DH values are not authenticated**.
c) **Authenticate the exchange**: each party signs its DH value together with the other's value and identities (station-to-station / TLS 1.3 CertificateVerify), with certificates binding the keys to identities; or a MAC with a pre-shared key; or password-encrypted DH (DHEKE). Add **key confirmation** (MAC over the transcript under $K$). This gives **mutual entity and key authentication**; with ephemeral $x,y$ also **PFS**.`,
    rubric: ['a) protocol', 'b) substitution of both values', 'b) two separate keys with Eve', 'c) authentication mechanism', 'c) property: key authentication / confirmation'],
  },
  {
    id: 'PR4',
    title: 'Shamir three-pass with XOR',
    tutorial: 6,
    examGroup: 'PROT',
    topicId: 'l06',
    category: 'protocol',
    ref: 'cf. L06',
    tier: 'core',
    prompt: md`Alice wants to send a key $X$ to Bob without a shared secret using Shamir's three-pass protocol: $A\to B: E_{K_A}(X)$; $B\to A: E_{K_B}(E_{K_A}(X))$; $A\to B: E_{K_B}(X)$.
a) Which property must the cipher have and why? **[2 pts]**
b) A designer instantiates $E_K(X)=X\oplus K$ (fresh one-time keys). Show how a passive eavesdropper obtains $X$. **[4 pts]**
c) Even with a secure commutative cipher (modular exponentiation), which attack remains, and why? **[4 pts]**`,
    solution: md`a) **Commutativity** $E_{K_B}(E_{K_A}(X))=E_{K_A}(E_{K_B}(X))$, so Alice can remove her layer in step 3 although Bob's layer was added afterwards.
b) The messages are $m_1=X\oplus K_A$, $m_2=X\oplus K_A\oplus K_B$, $m_3=X\oplus K_B$. Then $m_1\oplus m_2\oplus m_3=X$ (each key appears twice and cancels). Alternatively $m_1\oplus m_2=K_B$, then $X=m_3\oplus K_B$.
c) **Man-in-the-middle**: the protocol has no authentication. Mallory plays "Bob" towards Alice (adds his own layer, receives $E_{K_M}(X)$, removes it) and so learns $X$; he can relay to Bob as "Alice". Authentication (signatures, certificates) is needed.`,
    rubric: ['a) commutativity', 'b) three messages written', 'b) XOR combination yields X', 'c) MITM', 'c) reason: no authentication'],
  },
  {
    id: 'PR5',
    title: 'Properties of key establishment',
    tutorial: 6,
    examGroup: 'PROT',
    topicId: 'l06',
    category: 'principles',
    ref: 'cf. L06',
    tier: 'core',
    prompt: md`Define (each **[2 pts]**):
a) perfect forward secrecy;
b) known-key attack resistance;
c) implicit key authentication;
d) key confirmation;
e) non-repudiation of receipt, and why it is hard to achieve.`,
    solution: md`a) Compromise of **long-term** keys does not compromise **past session keys**.
b) Compromise of past **session keys** does not allow a passive adversary to learn future session keys, nor an active adversary to impersonate a party later.
c) One party is assured that **only the intended partner** (and itself) could possibly hold the key, even if it has not yet proved possession.
d) Assurance that the other party **actually possesses** the key (e.g. it sent a MAC computed with it). Together with (c): explicit key authentication.
e) Proof that the recipient **received** a message (e.g. B returns $S_B(A,B,m)$). Hard because B can read the message and then **refuse to send the receipt** or claim it arrived corrupted; it needs a **trusted third party** or other non-cryptographic support (fair exchange).`,
    rubric: ['a) PFS', 'b) known-key resistance', 'c) implicit key authentication', 'd) key confirmation', 'e) receipt + why hard (TTP)'],
  },
  {
    id: 'PR6',
    title: 'Assess: asymmetric challenge–response',
    tutorial: 6,
    examGroup: 'PROT',
    topicId: 'l06',
    category: 'protocol',
    ref: 'cf. L06 (ISO/IEC 9798-3)',
    tier: 'core',
    prompt: md`a) In the protocol $A\leftarrow B: r_B$; $A\to B: \text{cert}_A, S_A(r_B)$, A signs whatever B sends. Explain the risk and how ISO/IEC 9798-3 fixes it. **[4 pts]**
b) In authentication by decryption, $A\leftarrow B: h(r), \text{"B"}, P_A(r,\text{"B"})$; $A\to B: r$. What is the role of $h(r)$? **[3 pts]**
c) Why do signature-based protocols include identities of both parties? **[3 pts]**`,
    solution: md`a) A acts as a **signing oracle**: an attacker can send a chosen value (e.g. the hash of a document or a challenge from another protocol) as "$r_B$" and obtain A's signature on it (chosen-text attack). The fix: A adds its **own random $r_A$** and the identity: $S_A(r_A,r_B,\text{"B"})$, so A never signs data chosen entirely by the other side.
b) A **witness**: it shows that B already knows $r$, so A does not act as a **decryption oracle** for arbitrary ciphertexts (A only returns $r$ if $h(r)$ matches its decryption).
c) To bind the response to the intended verifier (against **reflection** and **interleaving / MITM** relays, as in Lowe's attack on Needham–Schroeder), so a signed message for B cannot be reused towards someone else.`,
    rubric: ['a) signing oracle risk', 'a) fix: own nonce r_A + identity', 'b) witness → no decryption oracle', 'c) identity binding vs reflection/relay'],
  },
  {
    id: 'PR7',
    title: 'Revocation: CRL vs OCSP',
    tutorial: 7,
    examGroup: 'PROT',
    topicId: 'l07',
    category: 'compare',
    ref: 'cf. L07',
    tier: 'core',
    prompt: md`a) Compare CRLs and OCSP (how they work, two problems each). **[6 pts]**
b) What is the difference between conservative and liberal reliance on certificates, and which one does a blocked CRL download break? **[2 pts]**
c) What is the meaning of the critical flag on an X.509 extension? **[2 pts]**`,
    solution: md`a) **CRL:** a signed list of revoked serial numbers published periodically by the CA. Problems: **window of vulnerability** between issues; large and expensive to distribute; **peak load** when all clients refresh at expiry; delivery can be **blocked** (DoS); revoking self-signed roots. **OCSP:** online query to a responder about a single certificate (good / revoked / unknown). Problems: the responder must be **online** (availability); **privacy** (it learns which certificates you check); "**not revoked ≠ good**" (it may just mirror an old CRL); "unknown" is ambiguous.
b) **Conservative:** treat as invalid unless freshly confirmed valid. **Liberal:** valid unless told it is revoked. A blocked CRL download fools the **liberal** policy (it keeps accepting a revoked certificate).
c) If set, a relying party that does not recognise / cannot process the extension **must reject the certificate**; this prevents software from silently ignoring restrictions intended by the CA.`,
    rubric: ['a) CRL mechanism + 2 problems', 'a) OCSP mechanism + 2 problems', 'b) definitions + liberal affected', 'c) critical flag'],
  },
  {
    id: 'PR8',
    title: 'Kerberos',
    tutorial: 7,
    examGroup: 'PROT',
    topicId: 'l07',
    category: 'protocol',
    ref: 'cf. L07',
    tier: 'core',
    prompt: md`Simplified Kerberos: (1) $A\to T: A,B,n_A$; (2) $T\to A: E_{K_{BT}}(k,A,L),\ E_{K_{AT}}(k,n_A,L,B)$; (3) $A\to B: E_{K_{BT}}(k,A,L),\ E_k(A,T_A)$; (4) $B\to A: E_k(T_A)$.
a) What is the purpose of $n_A$, of the ticket, and of the authenticator $E_k(A,T_A)$? **[4 pts]**
b) What do message (4) and the lifetime $L$ achieve? **[2 pts]**
c) Give two weaknesses of Kerberos. **[2 pts]**
d) Why does Kerberos use a separate ticket-granting server? **[2 pts]**`,
    solution: md`a) $n_A$: **freshness** of message 2 for A (it is not a replayed old answer with an old $k$). Ticket: delivers $k$ and A's identity to B in a form **only B (and T) can read**; A cannot modify it. Authenticator: proves that the presenter **currently knows $k$** (the ticket alone can be replayed); the timestamp $T_A$ gives freshness, and B caches recent authenticators.
b) (4) authenticates B to A (**mutual authentication**, key confirmation). $L$ limits the time a stolen ticket or $k$ is useful.
c) Needs **synchronised clocks**; the KDC is a **single point of failure** and a high-value target (knows all keys); **offline password guessing** on message 2 (encrypted under a password-derived $K_{AT}$); stolen tickets usable until they expire.
d) The user's password-derived key is needed only once (to get the TGT from the AS); later service tickets are obtained with the TGT and its session key, so the password does not have to be typed or kept in memory.`,
    rubric: ['a) n_A freshness', 'a) ticket and authenticator roles', 'b) mutual authentication + lifetime', 'c) two weaknesses', 'd) TGT avoids repeated password use'],
  },
  {
    id: 'PR9',
    title: 'Password-based key exchange',
    tutorial: 6,
    examGroup: 'PROT',
    topicId: 'l06',
    category: 'principles',
    ref: 'cf. L06',
    tier: 'extra',
    prompt: md`a) A naive protocol sends $E_P(r)$ with a password-derived key $P$, and the server answers $E_P(r+1)$. Why is this insecure against an eavesdropper? **[3 pts]**
b) Describe EKE and explain why it resists offline dictionary attacks. **[5 pts]**
c) Which attack can password-based protocols never prevent? **[2 pts]**`,
    solution: md`a) The ciphertexts are **verifiable**: an eavesdropper tries every password guess offline, decrypts both messages and checks whether the second decrypts to the first + 1 → offline dictionary attack on the low-entropy password.
b) A generates a **fresh public key $V_A$** and sends $E_P(V_A)$; B decrypts, picks a session key $K$ and sends $E_P(E_{V_A}(K))$; then challenge–response under $K$ ($E_K(R_A)$, $E_K(R_A,R_B)$, $E_K(R_B)$) for freshness and key confirmation. An eavesdropper who guesses $P$ obtains a **random-looking public key** (and an RSA/ElGamal ciphertext) that cannot be checked without the private key; $K$ is random. So guesses cannot be verified offline. (DHEKE: $E_P(\alpha^x)$, $E_P(\alpha^y)$.)
c) **Online guessing**: the attacker can always try a password in a real protocol run; limit the attempts.`,
    rubric: ['a) verifiable ciphertexts → offline guessing', 'b) EKE messages', 'b) why guesses cannot be verified', 'c) online guessing'],
  },
  {
    id: 'PR10',
    title: 'Public-key distribution',
    tutorial: 7,
    examGroup: 'PROT',
    topicId: 'l07',
    category: 'compare',
    ref: 'cf. L07',
    tier: 'extra',
    prompt: md`a) Compare public announcement, a public-key authority and certificates (one advantage and one weakness each). **[6 pts]**
b) How does the PGP web of trust differ from a hierarchical PKI? **[2 pts]**
c) What is the main drawback of identity-based encryption? **[2 pts]**`,
    solution: md`a) **Public announcement:** simple, no infrastructure; weakness: **forgery** (anyone can claim an identity). **Public-key authority:** keys obtained securely from a trusted authority on request; weakness: **real-time access** needed (bottleneck, availability). **Certificates:** signed identity–key bindings verifiable **offline** by anyone who has the CA key; weakness: **revocation** and trust in CAs.
b) No central CA: users certify each other's keys, and trust is derived from chains of personally known signers (small world). It is decentralised, but trust is not transitive, and it is hard to scale and revoke.
c) A **private key generator** computes all private keys (built-in key escrow; it can decrypt everything); revocation of identities is difficult.`,
    rubric: ['a) announcement', 'a) authority', 'a) certificates', 'b) web of trust', 'c) key escrow'],
  },
];
