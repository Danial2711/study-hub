import type { Topic } from '../../../platform/types';
import { md } from '../md';

/**
 * Concepts behind the PV079 assignments (the exam may draw on them). General background only;
 * no assignment data, results or solutions.
 */
export const asg: Topic = {
  id: 'asg',
  lecture: 13,
  tag: 'HW',
  examGroup: 'ASG',
  title: 'Assignments recap: Keccak, Merkle signatures, ECDSA timing, padding oracle',
  summary: md`The ideas behind assignments 2–5, since exam questions may be based on them: why sponge security depends on the capacity (Keccak with $c=0$), Lamport one-time signatures and Merkle trees (tree arity, extending a key pair), the timing leak of ECDSA nonces and the lattice (hidden number problem) attack, and the CBC padding oracle attack with its cost and fixes.`,
  sections: [
    {
      id: 'keccak',
      title: 'Sponge with zero capacity (assignment 2)',
      kind: 'concept',
      importance: 'must',
      body: md`In a sponge, message blocks are XORed into the **rate** part $r$ of the state; the **capacity** $c$ is never directly read or written. Generic security is about $c/2$ bits.

With $c=0$ ($r=1600$):
- the **whole state** is controlled by the attacker (each block is XORed into all 1600 bits) and, for a 1600-bit output, fully **revealed by the hash**;
- $f$ = Keccak-f[1600] is a public **permutation**, so it can be **inverted**;
- so for any state you want to reach, you can compute the block that gets you there: after a prefix that leads to state $S$, the block $M=f^{-1}(T)\oplus S$ leads to any target state $T$. This gives **second preimages and collisions** almost for free. Also, from $H(K\|M)$ the full state is known, so the attacker can continue absorbing without knowing $K$ (forgery / length extension).

**Lesson:** the hidden capacity is what makes a sponge secure; the security level is limited by $c/2$ regardless of the output size. SHA3-256 uses $c=512$, $r=1088$.`,
      formulas: [
        { id: 'sponge-c0', name: 'Reaching a target state when c = 0', tex: md`S_{i}=f(S_{i-1}\oplus M_i)\ \Rightarrow\ M_i=f^{-1}(T)\oplus S_{i-1}\text{ gives }S_i=T`, intuition: 'Nothing is hidden and f is invertible, so the attacker can steer the state anywhere.', pitfalls: md`With $c>0$ only the rate part can be chosen; matching the hidden capacity costs about $2^{c/2}$ (birthday on the capacity).` },
      ],
    },
    {
      id: 'merkle',
      title: 'Lamport one-time signatures and Merkle trees (assignment 3)',
      kind: 'concept',
      importance: 'must',
      body: md`**Lamport OTS** (based only on a one-way/hash function): for an $n$-bit message digest, the private key is $2n$ random values $x_{i,0},x_{i,1}$; the public key is their hashes $y_{i,b}=H(x_{i,b})$. To sign, reveal $x_{i,m_i}$ for each bit $m_i$; the verifier hashes and compares.
- Sizes for $n=256$ and 256-bit values: private key $2\cdot256\cdot32$ B = **16 KiB**, signature $256\cdot32$ B = **8 KiB**.
- **One-time only:** each signature reveals half of the secrets; a second signature on a different message reveals both halves for some bits, so an attacker can mix and match and forge.

**Merkle signature scheme:** generate $N=2^h$ OTS key pairs; the leaves are hashes of the OTS public keys; inner nodes are hashes of their children; the **root is the single public key**. A signature contains the OTS signature, the OTS public key, and the **authentication path**: the $h=\log_2N$ sibling hashes needed to recompute the root.
- **Tree arity trade-off:** a $k$-ary tree has $\log_kN$ levels, but each level needs $k-1$ siblings, i.e. $(k-1)\log_kN$ hashes in the path. **Binary trees minimise the signature size**; larger arity means fewer levels and hash calls per verification but larger signatures. Bandwidth usually matters more.
- **Stateful:** a leaf (OTS key) must **never be used twice**, so the signer keeps a counter. Standards: **XMSS, LMS** (NIST SP 800-208, 2020); stateless variant **SPHINCS+ / SLH-DSA**.
- **More signatures with the same public key:** a new tree can be certified by signing its root with one of the remaining OTS keys of the old tree (hyper-trees, XMSS^MT). A verifier who has only the old root follows the chain of signed roots.
- It is **post-quantum secure**: it relies only on hash function security.`,
      formulas: [
        { id: 'merkle-path', name: 'Merkle authentication path length', tex: md`|\text{path}|=(k-1)\log_k N\ \text{hashes};\quad k=2:\ \log_2 N`, symbols: [{ sym: 'N', meaning: 'number of one-time keys (leaves)' }, { sym: 'k', meaning: 'arity (children per node)' }], intuition: md`$N=1024$: binary 10 hashes; 4-ary $3\cdot5=15$; 32-ary $31\cdot2=62$.` },
      ],
      viz: [{ id: 'merkleTree' }],
    },
    {
      id: 'ecdsa',
      viz: [{ id: 'ecdsaNonce', props: { tab: 'partial' } }],
      title: 'Timing leak of ECDSA nonces and lattice attacks (assignment 4)',
      kind: 'concept',
      importance: 'must',
      body: md`ECDSA signing: $r=([k]G)_x\bmod n$, $s=k^{-1}(h+rd)\bmod n$. Each signature is a linear relation between the unknown nonce $k$ and the private key $d$: $k\equiv s^{-1}h+s^{-1}r\,d\pmod n$.

**Leak:** a scalar multiplication whose loop runs over the **bit length** of $k$ (skipping leading zeros) takes less time when $k$ is short. So **fast signatures** reveal that the top bits of $k$ are zero: each one leaks a few bits of $k$.

**Hidden number problem → lattice:** with enough signatures whose nonces are known to be small (top $\ell$ bits zero), the relations $k_i=a_i+b_id$ with $|k_i|<n/2^\ell$ form a lattice in which the vector built from the $k_i$ (and $d$) is unusually short; **LLL/BKZ** finds it and reveals $d$. Real cases: **Minerva** (smartcards and libraries, 2019), **TPM-FAIL** (2019); one known bit per signature is enough with enough signatures.

**Countermeasures:** a constant-time scalar multiplication with a **fixed number of iterations** (e.g. compute with $k+n$ or $k+2n$ so the bit length is constant; Montgomery ladder), no secret-dependent branches or memory access; uniformly random nonces or **deterministic nonces (RFC 6979)**, which prevent RNG bias but not timing leaks.`,
    },
    {
      id: 'po',
      title: 'CBC padding oracle attack (assignment 5)',
      kind: 'concept',
      importance: 'must',
      body: md`**Setting:** a server decrypts attacker-supplied (IV, C) in **AES-CBC** and reveals whether the **PKCS#7 padding is valid** (an HTTP 200 vs 400 response, a different error, or timing). That bit is a decryption oracle: an **adaptive chosen-ciphertext** attack (Vaudenay 2002; Lucky 13, POODLE).

**Key fact:** $P_i=D_K(C_i)\oplus C_{i-1}$. The attacker controls $C_{i-1}$ (or the IV for the first block), so XORing a value $\Delta$ into $C_{i-1}$ XORs the same $\Delta$ into $P_i$ without affecting $D_K(C_i)$.

**Recovering a block $C_i$ byte by byte from the end:**
1. Send $(C'_{i-1},C_i)$ where the last byte of $C'_{i-1}$ is $C_{i-1}[15]\oplus g\oplus\texttt{0x01}$ for a guess $g$.
2. If the padding is valid, most likely the last plaintext byte became 0x01, so $P_i[15]=g$. (Rule out the rare false positive where it became 0x02 0x02 by changing byte 14 and asking again.)
3. Next byte: set the known last byte to give 0x02 and search for the byte at position 14 that makes 0x02 0x02; continue up to 0x10 for the first byte.
4. Repeat for every block (each block needs only itself and its predecessor; the first block uses the IV).

**Cost:** at most 256 guesses per byte (128 if the plaintext is ASCII), about 128 (64) on average. For a $B$-byte ciphertext the worst case is $256B$ requests (ASCII: $128B$; e.g. 48 bytes → 6144 requests). The attacker never learns the key, only the plaintext; the same idea can also **encrypt** chosen plaintexts.

**Fixes:** **Encrypt-then-MAC** (verify the MAC over IV‖C before decrypting or checking the padding) or an **AEAD** (GCM, ChaCha20-Poly1305); uniform error messages and constant-time processing are only partial fixes (timing differences remain: Lucky 13).`,
      formulas: [
        { id: 'po-byte', name: 'Padding oracle: one plaintext byte', tex: md`C'_{i-1}[j]=C_{i-1}[j]\oplus g\oplus p\ \text{valid}\ \Rightarrow\ P_i[j]=g`, symbols: [{ sym: 'p', meaning: 'the padding value being forced (0x01, 0x02, …)' }, { sym: 'g', meaning: 'guess for the plaintext byte' }], intuition: md`$P'_i[j]=D_K(C_i)[j]\oplus C'_{i-1}[j]=P_i[j]\oplus g\oplus p$, which equals $p$ exactly when $g=P_i[j]$.`, pitfalls: 'For the last byte, a valid answer can also come from an accidental 0x02 0x02 ending; confirm by changing the previous byte.' },
      ],
      viz: [{ id: 'paddingOracle' }],
    },
  ],
  flashcards: [
    { id: 'asg-c1', front: 'Why is a sponge with capacity c = 0 insecure?', back: md`The whole state is controlled and revealed, and $f$ is an invertible permutation: any target state is reachable with $M=f^{-1}(T)\oplus S$ → trivial second preimages, collisions, forgeries. The security is $\approx c/2=0$.` },
    { id: 'asg-c2', front: 'Lamport OTS key and signature sizes for a 256-bit digest (256-bit values)?', back: 'Private key: 512 values = 16 KiB; public key: 512 hashes = 16 KiB; signature: 256 values = 8 KiB.' },
    { id: 'asg-c3', front: 'Why can a Lamport key sign only one message?', back: 'Each signature reveals one secret per bit; two signatures on different messages reveal both secrets for differing bits, allowing forgeries by combination.' },
    { id: 'asg-c4', front: 'What does a Merkle signature contain?', back: 'The OTS signature, the OTS public key (or leaf index) and the authentication path (the sibling hashes up to the root, which is the public key).' },
    { id: 'asg-c5', front: 'Merkle tree arity: why are binary trees usually optimal?', back: md`A $k$-ary path has $(k-1)\log_k N$ sibling hashes, which is minimal for $k=2$. Larger arity means fewer levels/hash calls, but larger signatures, and bandwidth is usually the bottleneck.` },
    { id: 'asg-c6', front: 'Why are XMSS/LMS called stateful?', back: 'The signer must track which one-time keys (leaves) were used and never reuse one. Losing state (backups, VM clones) breaks security. SPHINCS+ (SLH-DSA) is stateless.' },
    { id: 'asg-c7', front: 'How can a Merkle key pair be extended to more signatures?', back: 'Generate a new tree and sign its root with an unused OTS key of the old tree (hyper-tree / XMSS^MT); verifiers follow the chain from the old root.' },
    { id: 'asg-c8', front: 'How does a timing leak reveal ECDSA nonce information?', back: 'If the scalar multiplication time depends on the bit length of k, fast signatures indicate nonces with leading zero bits.' },
    { id: 'asg-c9', front: 'How are partially known ECDSA nonces turned into the private key?', back: md`Each signature gives $k_i=s_i^{-1}h_i+s_i^{-1}r_id\bmod n$; known-small $k_i$ form a hidden number problem; lattice reduction (LLL/BKZ) finds the short vector containing $d$.` },
    { id: 'asg-c10', front: 'Countermeasures to ECDSA nonce timing leaks?', back: 'Constant-time scalar multiplication with a fixed iteration count (k + n or k + 2n trick, Montgomery ladder), no secret-dependent branches or memory access; RFC 6979 deterministic nonces against RNG bias.' },
    { id: 'asg-c11', front: 'What does a padding oracle reveal and how is it used?', back: md`Whether the decrypted CBC plaintext has valid PKCS#7 padding. Changing $C_{i-1}$ by $\Delta$ changes $P_i$ by $\Delta$, so guessing $g$ until the padding becomes valid reveals $P_i$ byte by byte from the end.` },
    { id: 'asg-c12', front: 'Worst-case number of oracle queries to decrypt a 48-byte CBC ciphertext with ASCII plaintext?', back: '128 guesses per byte × 48 bytes = 6144 (256 × 48 = 12 288 for arbitrary bytes).' },
    { id: 'asg-c13', front: 'Proper fix for padding oracles?', back: 'Encrypt-then-MAC (verify the MAC over IV‖C before any decryption or padding check) or AEAD (AES-GCM, ChaCha20-Poly1305). Uniform errors alone are insufficient (timing: Lucky 13).' },
  ],
  quiz: [
    { id: 'asg-q1', type: 'numeric', prompt: 'Worst-case number of padding-oracle requests to recover one 16-byte block of arbitrary (non-ASCII) plaintext?', answer: 4096, explanation: '256 × 16.' },
    { id: 'asg-q2', type: 'numeric', prompt: 'Authentication path length (number of hashes) in a binary Merkle tree with 1024 leaves?', answer: 10, explanation: 'log2 1024 = 10.' },
    { id: 'asg-q3', type: 'numeric', prompt: 'Same 1024 leaves but a 4-ary tree: number of sibling hashes in the path?', answer: 15, explanation: '(4 − 1) · log4 1024 = 3 · 5 = 15.' },
    { id: 'asg-q4', type: 'mcq', prompt: 'In the CBC padding oracle attack the attacker modifies…', options: ['the target block C_i', 'the previous block C_{i−1} (or IV)', 'the key', 'the MAC'], answer: 1, explanation: 'XOR changes in C_{i−1} map directly onto P_i.' },
    { id: 'asg-q5', type: 'truefalse', prompt: 'The padding oracle attack recovers the AES key.', answer: false, explanation: 'It recovers the plaintext (and can forge ciphertexts), not the key.' },
    { id: 'asg-q6', type: 'mcq', prompt: 'Generic security of a sponge hash is bounded by…', options: ['the rate r', 'c/2 bits', 'the output length only', 'the number of rounds'], answer: 1, explanation: 'Capacity c determines the generic bound.' },
    { id: 'asg-q7', type: 'mcq', prompt: 'A timing leak shows that some ECDSA nonces have their top 4 bits equal to zero. The usual way to recover the private key is…', options: ['brute force over d', 'lattice reduction on the hidden number problem', 'Pollard rho', 'a birthday attack on r'], answer: 1, explanation: 'HNP + LLL/BKZ.' },
  ],
  notes: md`**HW2 Keccak c = 0:** security $\approx c/2$; with $c=0$ the state is fully controlled and visible, $f$ is invertible → $M=f^{-1}(T)\oplus S$ reaches any state → second preimages, collisions, forgery from $H(K\|M)$. SHA3-256: $c=512$.
**HW3 Merkle/Lamport:** Lamport: $2n$ secrets, public key = hashes, signature reveals $x_{i,m_i}$; one-time (2 signatures → mix and forge); $n=256$: private 16 KiB, signature 8 KiB. Merkle: leaves = $H$(OTS pk), root = public key; signature = OTS signature + OTS pk + **auth path** ($\log_2N$). $k$-ary path $(k-1)\log_kN$ → **binary smallest**; larger $k$ → fewer levels/hashes. **Stateful** (never reuse a leaf; XMSS, LMS, SP 800-208); SPHINCS+ stateless. Extension: sign the new root with an unused OTS key (hyper-tree). Post-quantum (hash only).
**HW4 ECDSA timing:** $s=k^{-1}(h+rd)$ → $k=s^{-1}h+s^{-1}rd$; time ∝ bit length of $k$ → fast signatures = short $k$ → HNP → lattice (LLL/BKZ) → $d$. Minerva, TPM-FAIL. Fix: fixed-length constant-time scalar multiplication ($k+n$/$k+2n$, ladder), RFC 6979.
**HW5 padding oracle:** CBC + PKCS#7, the server leaks validity (adaptive CCA). $P_i=D(C_i)\oplus C_{i-1}$; set $C'_{i-1}[j]=C_{i-1}[j]\oplus g\oplus p$; valid ⇒ $P_i[j]=g$. From the last byte (p = 0x01, 0x02, …); check the 0x02 0x02 false positive. Cost ≤ 256/byte (ASCII 128): 48 B ≤ 6144 (ASCII). Plaintext only, not the key. Fix: **EtM / AEAD**; uniform errors are not enough (Lucky 13).`,
};
