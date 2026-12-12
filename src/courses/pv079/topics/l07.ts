import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l07: Topic = {
  id: 'l07',
  lecture: 7,
  tag: 'L07',
  examGroup: 'PROT',
  title: 'Public-key distribution, PKI, Kerberos',
  summary: md`Four ways to distribute public keys (announcement, directory, authority, certificates), X.509 certificates and critical extensions, revocation (conservative vs liberal reliance, CRL problems, delta CRLs, OCSP), the PGP web of trust, ISO/IEC 11770, roles of trusted third parties, identity-based systems and Kerberos.`,
  sections: [
    {
      id: 'dist',
      title: 'Distribution of public keys',
      kind: 'concept',
      importance: 'must',
      body: md`| method | how | weakness |
|---|---|---|
| **public announcement** | users broadcast their keys (PGP key in email, mailing lists) | **forgery**: anyone can claim to be someone else |
| **publicly available directory** | trusted directory of {name, key}, secure registration, periodically published | the directory can be tampered with or forged |
| **public-key authority** | users query the authority online and get signed answers; they must know the authority's key | needs **real-time access**: a bottleneck and single point of failure |
| **public-key certificates** | a CA signs the binding (identity, public key, validity, usage); anyone with the CA key verifies | revocation; trust in the CA |

Certificates enable key exchange **without real-time contact** with the authority.

**X.509 certificate:** version, serial number, signature algorithm, issuer, validity period, subject, subject public key, extensions, CA signature.

**Extensions** = (type, value, **critical flag**). If critical, a relying party that does not understand the extension **must reject** the certificate. This protects the CA against software that would ignore restrictions (e.g. key usage, basic constraints). In practice the semantics are often vague.`,
    },
    {
      id: 'revocation',
      title: 'Revocation: CRL and OCSP',
      kind: 'concept',
      importance: 'must',
      body: md`**Reliance policy:**
- **conservative:** treat the certificate as bad until a trusted, fresh confirmation says it is good (fresh confirmation, from a trusted party; useful in disputes);
- **liberal:** the certificate is valid unless we are told it was revoked.

**CRL** (certificate revocation list), a signed "anti-certificate" blacklist:
- not issued often enough to stop an attacker (a window of vulnerability);
- expensive to distribute (size grows);
- simple DoS: block CRL delivery, and a liberal client keeps accepting the revoked certificate;
- revoking a **self-signed** (root) certificate is a problem: who signs the revocation?
- peak load when a CRL expires (all clients download at once): 10M clients × 1 MB CRL each minute ≈ 150 GB/s.
- Mitigations: CRL segmentation (by reason or urgency), **delta CRLs**.

**OCSP:** ask the CA (responder) about a specific certificate → "good", "revoked" or "unknown". Caveats: **"not revoked" does not mean "good"** (the responder may just consult an old CRL), and "unknown" can mean anything from "never issued" to "no CRL available". The responder learns which sites you visit (privacy) and must be online. In practice: OCSP stapling, short-lived certificates.

**PGP web of trust:** no central CA; users sign each other's keys, and trust follows chains of acquaintances (small-world phenomenon: any two people are linked through a few intermediaries). Bob knows people who know Alice, so he trusts Alice's key. It reflects real-life trust, but trust is not transitive, and revocation and scale are hard.`,
    },
    {
      id: 'ttp',
      title: 'Trusted third parties, ISO/IEC 11770, identity-based crypto',
      kind: 'concept',
      importance: 'understand',
      body: md`**ISO/IEC 11770 key management:** part 1 framework, 2 symmetric mechanisms, 3 asymmetric (11 key agreement + 6 key transport mechanisms, public key transport with and without a CA), 4 weak secrets (passwords), 5 group keys, 6 key derivation.

**Trusted parties** can be involved at setup and/or in each run, **off-line** (CA issuing certificates), **on-line** (KDC answering requests) or **in-line** (relaying traffic). There is a difference between trusting a party **to keep secrets** (a KDC knows the keys) and trusting it **to certify data** (a CA only vouches for bindings). We assume TTPs follow the protocol and do not collude with attackers.

**Identity-based systems:** the public key is derived from the identity (e.g. an email address), so there are no certificates. But a **TTP (private key generator) computes every user's private key**: key escrow by design. Identities must be unique, and revocation is hard (you cannot revoke an identity).`,
    },
    {
      id: 'kerberos',
      title: 'Kerberos',
      kind: 'concept',
      importance: 'must',
      body: md`MIT's **centralised symmetric-key third-party authentication** for distributed networks. Users access services without every service trusting every workstation; everybody trusts the central server. It is based on the **Needham–Schroeder** symmetric protocol, with timestamps instead of nonces.

**Components:** **Authentication Server (AS):** the user authenticates once and gets a **ticket-granting ticket (TGT)**. **Ticket-Granting Server (TGS):** issues service tickets based on the TGT, so the password is used only once per login.

**Simplified protocol** (T = trusted server, $L$ = lifetime, $K_{AT}$, $K_{BT}$ long-term keys shared with T):
1. $A\to T: A,B,n_A$
2. $T\to A: \text{ticket}_B,\ E_{K_{AT}}(k,n_A,L,B)$, where $\text{ticket}_B=E_{K_{BT}}(k,A,L)$
3. $A\to B: \text{ticket}_B,\ \text{auth}=E_k(A,T_A)$
4. $B\to A: E_k(T_A)$ (mutual authentication / key confirmation)

**Why each element:** $n_A$ gives A freshness of message 2. The ticket can only be read by B and carries the session key and A's identity. The **authenticator** with timestamp $T_A$ proves that A currently knows $k$ and prevents ticket replay (B keeps a cache of recent authenticators). The lifetime $L$ limits the usefulness of stolen tickets.

**Weaknesses:** needs **synchronised clocks**; the KDC is a **single point of failure** and a high-value target (it knows all keys); **offline password guessing** on the AS reply, which is encrypted with a password-derived key; a stolen TGT can be used until it expires.`,
    },
  ],
  flashcards: [
    { id: 'l07-c1', front: 'Four ways to distribute public keys?', back: 'Public announcement, publicly available directory, public-key authority (online), public-key certificates (CA-signed bindings).' },
    { id: 'l07-c2', front: 'Main weakness of public announcement of keys?', back: 'Forgery: anyone can publish a key under another person’s name and impersonate them until the fake is noticed.' },
    { id: 'l07-c3', front: 'Drawback of a public-key authority vs certificates?', back: 'Real-time access to the authority is needed for every lookup (bottleneck, availability); certificates can be verified offline.' },
    { id: 'l07-c4', front: 'What does a certificate bind, and who vouches for it?', back: 'An identity to a public key (plus validity, usage rights…), signed by a trusted CA whose public key the verifier knows.' },
    { id: 'l07-c5', front: 'Meaning of the critical flag in X.509 extensions?', back: 'If set, software that does not recognise or process the extension must reject the certificate. It protects the CA against software ignoring restrictions.' },
    { id: 'l07-c6', front: 'Conservative vs liberal reliance on certificates?', back: 'Conservative: invalid unless freshly and reliably confirmed valid. Liberal: valid unless explicitly told it was revoked.' },
    { id: 'l07-c7', front: 'Problems of CRLs?', back: 'Infrequent (vulnerability window), expensive to distribute, delivery can be blocked (DoS), peak load when a CRL expires, self-signed roots cannot really be revoked.' },
    { id: 'l07-c8', front: 'OCSP answers and their caveats?', back: '"good", "revoked", "unknown". Not revoked ≠ good (the responder may only check an old CRL); "unknown" is ambiguous; privacy and availability of the responder.' },
    { id: 'l07-c9', front: 'Delta CRL?', back: 'A list of only the changes since the last full (base) CRL, which reduces distribution cost and allows more frequent updates.' },
    { id: 'l07-c10', front: 'PGP web of trust?', back: 'Users sign each other\'s keys; a key is trusted through chains of people one knows (small-world). No central CA, but trust is not transitive and it scales poorly.' },
    { id: 'l07-c11', front: 'Trusting a TTP to keep secrets vs to certify data?', back: 'A KDC (keeps secrets) knows the session/long-term keys and can read traffic. A CA (certifies) only vouches for bindings and does not know private keys.' },
    { id: 'l07-c12', front: 'Main drawbacks of identity-based cryptography?', back: 'The TTP (PKG) computes all private keys (inherent escrow), unique identity choice, hard revocation.' },
    { id: 'l07-c13', front: 'Kerberos AS vs TGS?', back: 'AS: initial login, issues the ticket-granting ticket. TGS: issues service tickets on presentation of the TGT, so the password is only used once.' },
    { id: 'l07-c14', front: 'What is inside a Kerberos ticket for B and who can read it?', back: md`$E_{K_{BT}}(k,A,L)$: the session key, the client identity and the lifetime, encrypted for B (only B and T can read it).` },
    { id: 'l07-c15', front: 'Purpose of the Kerberos authenticator E_k(A, T_A)?', back: 'It proves that A currently knows k (a ticket alone can be replayed) and gives freshness via the timestamp; B caches recent authenticators.' },
    { id: 'l07-c16', front: 'Weaknesses of Kerberos?', back: 'Needs synchronised clocks, the KDC is a single point of failure / high-value target, offline password guessing on AS replies, stolen tickets usable until expiry.' },
  ],
  quiz: [
    { id: 'l07-q1', type: 'mcq', prompt: 'Which public-key distribution method needs real-time access to a central party for every lookup?', options: ['public announcement', 'certificates', 'public-key authority', 'web of trust'], answer: 2, explanation: 'Certificates were introduced to avoid exactly this.' },
    { id: 'l07-q2', type: 'truefalse', prompt: 'An OCSP answer "not revoked" proves that the certificate is valid and was properly issued.', answer: false, explanation: '"Not revoked" ≠ "good"; the responder may only reflect an old CRL.' },
    { id: 'l07-q3', type: 'mcq', prompt: 'A relying party does not understand an extension marked critical. It must…', options: ['ignore the extension', 'reject the certificate', 'ask OCSP', 'accept but warn'], answer: 1, explanation: 'Definition of the critical flag.' },
    { id: 'l07-q4', type: 'multi', prompt: 'Known problems of CRL-based revocation:', options: ['delivery can be blocked (DoS)', 'peak loads at CRL expiry', 'reveals visited sites to the CA in real time', 'vulnerability window between updates'], answer: [0, 1, 3], explanation: 'The privacy issue is OCSP\'s; CRLs are downloaded in bulk.' },
    { id: 'l07-q5', type: 'mcq', prompt: 'In Kerberos, what prevents an attacker from simply replaying a captured ticket to B?', options: ['the ticket lifetime alone', 'the authenticator E_k(A, T_A) with a fresh timestamp', 'B\'s certificate', 'the TGS signature'], answer: 1, explanation: 'Only someone who knows k can make a fresh authenticator.' },
    { id: 'l07-q6', type: 'mcq', prompt: 'Kerberos is based on…', options: ['Diffie–Hellman', 'the Needham–Schroeder symmetric-key protocol', 'X.509 two-pass', 'EKE'], answer: 1, explanation: 'With timestamps added (Denning–Sacco fix).' },
    { id: 'l07-q7', type: 'truefalse', prompt: 'In identity-based cryptography no trusted third party is needed.', answer: false, explanation: 'A private key generator links identities to private keys.' },
  ],
  notes: md`**Distribution:** announcement (forgery) · directory (tampering) · **authority** (online, bottleneck) · **certificates** (CA-signed identity↔key, offline verification).
**X.509:** serial, issuer, validity, subject, key, extensions, CA signature. **Critical flag**: unknown → **reject**.
**Reliance:** conservative (invalid unless confirmed) vs liberal (valid unless revoked).
**CRL:** infrequent (window), costly, **DoS by blocking**, expiry peak (10M × 1 MB/min ≈ 150 GB/s), self-signed roots; delta CRL, segmentation. **OCSP:** good / revoked / unknown; not revoked ≠ good; privacy; stapling.
**PGP web of trust:** users sign keys, small-world chains, no CA.
**ISO/IEC 11770:** 1 framework, 2 symmetric, 3 asymmetric, 4 weak secrets, 5 group, 6 derivation. **TTP** off-line (CA) / on-line (KDC) / in-line; trust to keep secrets ≠ trust to certify. **ID-based:** PKG knows all private keys (escrow), unique IDs, revocation hard.
**Kerberos:** central symmetric TTP, Needham–Schroeder + timestamps. AS → **TGT**; TGS → service tickets. $A\to T: A,B,n_A$; $T\to A: E_{K_{BT}}(k,A,L), E_{K_{AT}}(k,n_A,L,B)$; $A\to B$: ticket, $E_k(A,T_A)$; $B\to A: E_k(T_A)$. Authenticator = freshness + proof of $k$. Weak: clocks, KDC single point of failure, offline password guessing, stolen tickets until expiry.`,
};
