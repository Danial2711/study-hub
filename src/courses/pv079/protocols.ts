import type { Formula } from '../../platform/types';
import { md } from './md';

/**
 * Protocol message flows (L06/L07) as formulas, one message per line, so they appear on the
 * formula sheet and the printable diagrams & formulas sheet. Keyed by topic id, then section id.
 * Notation: A → B: message;  A ← B: message sent by B;  E_K symmetric encryption,  P_X public-key
 * encryption for X,  S_X signature by X,  h_K keyed hash/MAC,  identities written plainly (A, B).
 */
const flow = (...rows: string[]) => `\\begin{aligned}${rows.join('\\\\')}\\end{aligned}`;

export const PROTOCOL_FORMULAS: Record<string, Record<string, Formula[]>> = {
  l06: {
    cr: [
      {
        id: 'p-9798-2-ts',
        name: 'ISO 9798-2 timestamp, unilateral (attacks: replay in the window, clock change)',
        tex: flow(md`A&\to B:\ E_K(t_A,B)`),
        intuition: md`Only someone holding $K$ can produce a fresh $t_A$ under $K$. The attacker can still replay the message while $t_A$ is accepted, or set B's clock back to $t_A$ later and replay it.`,
      },
      {
        id: 'p-9798-2-nonce',
        name: 'ISO 9798-2 nonce, unilateral (attack: wait until B’s nonce repeats / predict B’s RNG)',
        tex: flow(md`A&\leftarrow B:\ r_B`, md`A&\to B:\ E_K(r_B,B)`),
        intuition: md`Freshness comes from B's random challenge. Recorded pairs $(r_B, E_K(r_B,B))$ become useful if $r_B$ ever repeats or can be predicted.`,
      },
      {
        id: 'p-9798-2-mutual',
        name: 'ISO 9798-2 mutual (symmetric)',
        tex: flow(md`A&\leftarrow B:\ r_B`, md`A&\to B:\ E_K(r_A,r_B,B)`, md`A&\leftarrow B:\ E_K(r_B,r_A)`),
        intuition: md`Each side proves knowledge of $K$ on the other's nonce. The order of the nonces and the identity B stop reflection of A's message back to A.`,
      },
      {
        id: 'p-9798-mac',
        name: 'Mutual with MACs (ISO 9798-4 style)',
        tex: flow(md`A&\leftarrow B:\ r_B`, md`A&\to B:\ r_A,\ \mathrm{MAC}_K(r_A,r_B,B)`, md`A&\leftarrow B:\ \mathrm{MAC}_K(r_B,r_A,A)`),
        intuition: md`Same structure as the encryption version; the nonces travel in clear because a MAC does not hide them.`,
      },
      {
        id: 'p-asym-decrypt',
        name: 'Asymmetric by decryption, unilateral (h(r) = witness, no decryption oracle)',
        tex: flow(md`A&\leftarrow B:\ h(r),\ B,\ P_A(r,B)`, md`A&\to B:\ r`),
        intuition: md`A proves it holds the private key by decrypting. $h(r)$ shows that B already knows $r$, so A answers only for ciphertexts whose content the sender knows: A cannot be abused as a decryption oracle.`,
      },
      {
        id: 'p-9798-3-ts',
        name: 'ISO 9798-3 signature + timestamp, unilateral (attacks: replay, clock change)',
        tex: flow(md`A&\to B:\ \text{cert}_A,\ t_A,\ B,\ S_A(t_A,B)`),
      },
      {
        id: 'p-9798-3-nonce',
        name: 'ISO 9798-3 signature + nonces; 3rd line makes it mutual (A’s own nonce: A never signs data chosen only by B)',
        tex: flow(
          md`A&\leftarrow B:\ r_B`,
          md`A&\to B:\ \text{cert}_A,\ r_A,\ B,\ S_A(r_A,r_B,B)`,
          md`A&\leftarrow B:\ \text{cert}_B,\ A,\ S_B(r_B,r_A,A)`,
        ),
      },
      {
        id: 'p-zk',
        name: 'Zero-knowledge proof round (repeat t times, cheating prob. 2⁻ᵗ)',
        tex: flow(md`A&\to B:\ \text{witness}`, md`A&\leftarrow B:\ \text{challenge}`, md`A&\to B:\ \text{response}`),
      },
    ],
    ke: [
      {
        id: 'p-skt-ts',
        name: 'Symmetric key transport, 1 message + timestamp (A’s random value = new key)',
        tex: flow(md`A&\to B:\ E_K(r_A,t_A,B)`),
      },
      {
        id: 'p-skt-nonce',
        name: 'Symmetric key transport, challenge–response (B’s nonce: random or a sequence number)',
        tex: flow(md`A&\leftarrow B:\ n_B`, md`A&\to B:\ E_K(r_A,n_B,B)`),
      },
      {
        id: 'p-kderiv',
        name: 'Key derivation (no authentication, no confirmation)',
        tex: flow(md`A&\to B:\ r_A`, md`&W=E_K(r_A)`),
      },
      {
        id: 'p-akep2',
        name: 'AKEP2 (keys K for h, K′ for h′; new key W)',
        tex: flow(
          md`A&\to B:\ r_A`,
          md`A&\leftarrow B:\ (B,A,r_A,r_B),\ h_K(B,A,r_A,r_B)`,
          md`A&\to B:\ (A,r_B),\ h_K(A,r_B)`,
          md`&W=h'_{K'}(r_B)`,
        ),
        intuition: md`Mutual authentication with MACs over both nonces, and a fresh key derived from B's nonce with a second keyed function. Both long-term keys are shared in advance.`,
      },
      {
        id: 'p-shamir',
        name: 'Shamir no-key (three-pass), commutative E; with XOR: m₁⊕m₂⊕m₃ = X',
        tex: flow(md`A&\to B:\ E_{K_A}(X)`, md`A&\leftarrow B:\ E_{K_B}(E_{K_A}(X))`, md`A&\to B:\ E_{K_B}(X)`),
        intuition: md`A removes her layer from the doubly encrypted value (possible only because $E$ commutes), B removes his. No authentication, so a MITM can play B. Example: $E_K(X)=X^K \bmod p$.`,
      },
      {
        id: 'p-merkle79',
        name: 'Merkle 1979 simple transfer (A’s temporary public key; a MITM swaps it)',
        tex: flow(md`A&\to B:\ V_A,\ A`, md`A&\leftarrow B:\ E_{V_A}(K)`),
      },
    ],
    'asym-kt': [
      {
        id: 'p-akt-encsig',
        name: 'Encrypting signed keys (needs message-recovery signature)',
        tex: flow(md`A&\to B:\ P_B(S_A(B,k,t_A))`),
      },
      {
        id: 'p-akt-sep',
        name: 'Separate encryption and signature (appendix signature; S must not leak k)',
        tex: flow(md`A&\to B:\ P_B(k,t_A),\ S_A(B,k,t_A)`),
      },
      {
        id: 'p-akt-sigenc',
        name: 'Signing encrypted keys (A inside the encryption stops others re-signing it)',
        tex: flow(md`A&\to B:\ t_A,\ P_B(A,k),\ S_A(B,t_A,P_B(A,k))`),
      },
      {
        id: 'p-x509-2pass',
        name: 'X.509 two-pass mutual authentication + key establishment',
        tex: flow(
          md`D_A&=(t_A,r_A,B,P_B(k_1))`,
          md`D_B&=(t_B,r_B,A,P_A(k_2))`,
          md`A&\to B:\ \text{cert}_A,\ D_A,\ S_A(D_A)`,
          md`A&\leftarrow B:\ \text{cert}_B,\ D_B,\ S_B(D_B)`,
        ),
      },
    ],
    dh: [
      {
        id: 'p-dh',
        name: 'Diffie–Hellman (public p, α; secrets x, y)',
        tex: flow(md`A&\to B:\ \alpha^x \bmod p`, md`A&\leftarrow B:\ \alpha^y \bmod p`, md`K&=\alpha^{xy} \bmod p`),
      },
      {
        id: 'p-dh-mitm',
        name: 'DH man-in-the-middle (Eve: x′, y′); fix: authenticate the DH values',
        tex: flow(
          md`A&\to E:\ \alpha^x,\quad E\to B:\ \alpha^{x'}`,
          md`B&\to E:\ \alpha^y,\quad E\to A:\ \alpha^{y'}`,
          md`K_{AE}&=\alpha^{xy'},\quad K_{EB}=\alpha^{x'y}`,
        ),
      },
    ],
    nr: [
      {
        id: 'p-nro',
        name: 'Non-repudiation of origin (A’s signature = proof of origin)',
        tex: flow(md`A&\to B:\ \text{cert}_A,\ E_B(m),\ S_A(A,B,m)`),
      },
      {
        id: 'p-nrr',
        name: 'Non-repudiation of receipt (B can refuse or claim corruption → needs a TTP)',
        tex: flow(md`A&\to B:\ E_B(A,B,m)`, md`A&\leftarrow B:\ S_B(A,B,m)`),
      },
    ],
    comset: [
      {
        id: 'p-comset',
        name: 'COMSET (A authenticates to B; B transports its key)',
        tex: flow(md`A&\leftarrow B:\ r_B,\ P_A(r_B,r_A,K_B)`, md`A&\to B:\ r_A`),
        intuition: md`Only A can decrypt and return $r_A$. Including $r_B$ inside shows that B knows the content of what it encrypted.`,
      },
      {
        id: 'p-rcomset',
        name: 'R-COMSET: mutual auth., key = one-way function of both key parts (XOR prone to attacks)',
        tex: flow(
          md`(1)\ A&\to B:\ r_{1A},\ P_B(A,K_A,r_{1A},r_{2A},\mathrm{TVP}_A)`,
          md`(2)\ A&\leftarrow B:\ r_{1B},\ r_{2A},\ P_A(B,K_B,r_{1B},r_{2B},\mathrm{TVP}_B)`,
          md`(3)\ A&\to B:\ r_{2B}`,
        ),
      },
      {
        id: 'p-rcomset-attack',
        name: 'R-COMSET interleaving attack (M uses A as a decryption oracle to learn B’s nonce r₂B)',
        tex: flow(
          md`(1)\ A&\to B:\ r_{1A},\ P_B(A,K_A,r_{1A},r_{2A},\mathrm{TVP}_A)`,
          md`(2)\ A(M)&\leftarrow B:\ r_{1B},\ r_{2A},\ P_A(B,K_B,r_{1B},r_{2B},\mathrm{TVP}_B)`,
          md`(\mathrm{i})\ B(M)&\to A:\ r_{1B},\ P_A(B,K_B,r_{1B},r_{2B},\mathrm{TVP}_B)`,
          md`(2')\ B(M)&\to A:\ r_{1M},\ r_{2A},\ P_A(B,K_M,r_{1M},r_{2M},\mathrm{TVP}_M)`,
          md`(\mathrm{ii})\ B(M)&\leftarrow A:\ r'_{1A},\ r_{2B},\ P_B(A,K'_A,r'_{1A},r'_{2A},\mathrm{TVP}'_A)`,
          md`(3')\ A(M)&\to B:\ r_{2B}`,
          md`(\mathrm{iii})\ B(M)&\to A:\ \text{“communication problem”}`,
        ),
        intuition: md`M intercepts B's reply (2) and replays B's encrypted part to A as the start of a new run (i). A answers (ii) and thereby decrypts $r_{2B}$ for M. M finishes B's run as A (3′) and aborts the other run (iii). Meanwhile A accepted M's forged reply (2′) with M's key part $K_M$. Fix: RRC / Helsinki.`,
      },
      {
        id: 'p-rrc',
        name: 'RRC, revised R-COMSET (A no longer acts as an oracle)',
        tex: flow(
          md`(1)\ A&\to B:\ r_{1A},\ P_B(A^*,K_A,r_{1A},r_{2A},\mathrm{TVP}^*_A)`,
          md`(2)\ A&\leftarrow B:\ P_A(B^*,K_B,r_{2A},r_B,\mathrm{TVP}^*_B)`,
          md`(3)\ A&\to B:\ r_B`,
        ),
      },
      {
        id: 'p-helsinki',
        name: 'Helsinki protocol (≈ modified Needham–Schroeder public-key)',
        tex: flow(
          md`(1)\ A&\to B:\ P_B(A,K_A,r_A,\mathrm{TVP}^*_A)`,
          md`(2)\ A&\leftarrow B:\ P_A(B^*,K_B,r_A,r_B,\mathrm{TVP}^*_B)`,
          md`(3)\ A&\to B:\ r_B`,
        ),
      },
      {
        id: 'p-nspk',
        name: 'Needham–Schroeder public-key (keep old keys to detect replay; Lowe: put B in msg 2)',
        tex: flow(md`A&\to B:\ P_B(K_A,A)`, md`A&\leftarrow B:\ P_A(K_A,K_B)`, md`A&\to B:\ P_B(K_B)`),
      },
      {
        id: 'p-eke',
        name: 'EKE (password P, fresh public key Vₐ; last 3 = replay protection + key check)',
        tex: flow(
          md`A&\to B:\ E_P(V_A)`,
          md`A&\leftarrow B:\ E_P(E_{V_A}(K))`,
          md`A&\to B:\ E_K(R_A)`,
          md`A&\leftarrow B:\ E_K(R_A,R_B)`,
          md`A&\to B:\ E_K(R_B)`,
        ),
      },
      {
        id: 'p-dheke',
        name: 'DHEKE (safe prime π; K derived from αˣʸ mod π)',
        tex: flow(
          md`A&\to B:\ E_P(\alpha^x \bmod \pi)`,
          md`A&\leftarrow B:\ E_P(\alpha^y \bmod \pi),\ E_K(R_B)`,
          md`A&\to B:\ E_K(R_A,R_B)`,
          md`A&\leftarrow B:\ E_K(R_A)`,
        ),
      },
    ],
  },
  l07: {
    dist: [
      {
        id: 'p-pk-authority',
        name: 'Public-key authority AU (real-time; T = time, N = nonce)',
        tex: flow(
          md`(1)\ A&\to \mathrm{AU}:\ \mathrm{Req}\Vert T_1`,
          md`(2)\ \mathrm{AU}&\to A:\ E_{PR_{au}}(PU_B\Vert \mathrm{Req}\Vert T_1)`,
          md`(3)\ A&\to B:\ E_{PU_B}(ID_A\Vert N_1)`,
          md`(4)\ B&\to \mathrm{AU}:\ \mathrm{Req}\Vert T_2`,
          md`(5)\ \mathrm{AU}&\to B:\ E_{PR_{au}}(PU_A\Vert \mathrm{Req}\Vert T_2)`,
          md`(6)\ B&\to A:\ E_{PU_A}(N_1\Vert N_2)`,
          md`(7)\ A&\to B:\ E_{PU_B}(N_2)`,
        ),
        intuition: md`Messages 2 and 5 are signed by the authority (encrypted with its private key) and echo the request and time, so they are authentic and fresh. Messages 3, 6, 7 are a nonce handshake that authenticates A and B to each other. Drawback: the authority must be online for every lookup (bottleneck).`,
      },
      {
        id: 'p-pk-cert',
        name: 'Public-key certificates (no online authority needed)',
        tex: flow(
          md`C_A&=E_{PR_{au}}(T_1\Vert ID_A\Vert PU_A)`,
          md`C_B&=E_{PR_{au}}(T_2\Vert ID_B\Vert PU_B)`,
          md`A&\to B:\ C_A,\quad A\leftarrow B:\ C_B`,
        ),
      },
    ],
    revocation: [
      {
        id: 'p-crl-load',
        name: 'CRL peak load (10M clients, 1 MB CRL, every minute)',
        tex: md`10^7\cdot 10^6\ \mathrm{B}\,/\,60\ \mathrm{s}\approx1.7\cdot10^{11}\ \mathrm{B/s}\approx 150\ \mathrm{GB/s}`,
      },
    ],
    kerberos: [
      {
        id: 'p-kerb-simple',
        name: 'Kerberos, simplified (T trusted server, L lifetime)',
        tex: flow(
          md`\text{ticket}_B&=E_{K_{BT}}(k,A,L),\quad \text{auth}=E_k(A,T_A)`,
          md`(1)\ A&\to T:\ A,\ B,\ n_A`,
          md`(2)\ A&\leftarrow T:\ \text{ticket}_B,\ E_{K_{AT}}(k,n_A,L,B)`,
          md`(3)\ A&\to B:\ \text{ticket}_B,\ \text{auth}`,
          md`(4)\ A&\leftarrow B:\ E_k(T_A)`,
        ),
      },
      {
        id: 'p-kerb-tgs',
        name: 'Kerberos with AS + TGS (password used once per login)',
        tex: flow(
          md`\mathrm{TGT}&=E_{K_{TGS}}(k_{A,T},A,L_1),\quad \text{tkt}=E_{K_B}(k,A,L_2)`,
          md`(1)\ A&\to \mathrm{AS}:\ A,\ \mathrm{TGS},\ n_1`,
          md`(2)\ A&\leftarrow \mathrm{AS}:\ \mathrm{TGT},\ E_{K_A}(k_{A,T},n_1,L_1)`,
          md`(3)\ A&\to \mathrm{TGS}:\ \mathrm{TGT},\ E_{k_{A,T}}(A,t_A),\ B,\ n_2`,
          md`(4)\ A&\leftarrow \mathrm{TGS}:\ \text{tkt},\ E_{k_{A,T}}(k,n_2,L_2,B)`,
          md`(5)\ A&\to B:\ \text{tkt},\ E_k(A,t'_A)`,
          md`(6)\ A&\leftarrow B:\ E_k(t'_A)`,
        ),
        intuition: md`$K_A$ is derived from A's password. $k_{A,T}$ is the session key with the TGS, $k$ the session key with service B. Nonces give A freshness; timestamps in authenticators (+ a replay cache) give B freshness.`,
      },
    ],
  },
};
