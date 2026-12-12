import type { Exercise } from '../../../platform/types';
import { md } from '../md';

export const rest: Exercise[] = [
  // ---------------------------------------------------------------- ATT
  {
    id: 'A1',
    title: 'Attack models',
    tutorial: 11,
    examGroup: 'ATT',
    topicId: 'l11',
    category: 'principles',
    ref: 'cf. L11',
    tier: 'core',
    prompt: md`a) Define the four basic attack models (from the weakest to the strongest attacker). **[4 pts]**
b) Assign the model each attack needs: exhaustive key search, Hellman table on a block cipher, differential cryptanalysis, CBC padding oracle, slide attack, linear cryptanalysis. **[6 pts]**`,
    solution: md`a) **Ciphertext-only** (only ciphertexts); **known plaintext** (pairs not chosen by the attacker); **chosen plaintext** (encryption oracle, adaptive if choices depend on previous answers); **chosen ciphertext** (decryption oracle, adaptive).
b) Exhaustive search: **known plaintext** (or ciphertext-only with redundancy). Hellman table: **chosen plaintext** (the same fixed plaintext under the unknown key). Differential: **chosen plaintext** (pairs with a fixed difference). Padding oracle: **adaptive chosen ciphertext** (only a valid/invalid bit returned). Slide attack: **known plaintext** ($2^{b/2}$ pairs). Linear: **known plaintext**.`,
    rubric: ['a) four models correctly ordered and defined', 'b) exhaustive + Hellman', 'b) differential + linear', 'b) padding oracle + slide'],
  },
  {
    id: 'A2',
    title: 'Time–memory trade-offs',
    tutorial: 11,
    examGroup: 'ATT',
    topicId: 'l11',
    category: 'calc',
    ref: 'cf. L11',
    tier: 'core',
    prompt: md`a) Give time and memory of exhaustive search and full pre-computation for a $k$-bit key. **[2 pts]**
b) For a 56-bit key, Hellman's trade-off is used with $M=2^{36}$ stored chains. Estimate the online time. Which point on the curve has $T=M$? **[4 pts]**
c) Why do chains merge, and how do multiple tables and rainbow tables address it? **[4 pts]**`,
    solution: md`a) Exhaustive: $T=2^k$, $M=O(1)$. Pre-computation: $M=2^k$, $T=O(1)$ (plus a one-off $2^k$ build).
b) $TM^2=N^2$ ⇒ $T=2^{112}/2^{72}=\mathbf{2^{40}}$. $T=M=N^{2/3}=2^{37.3}$.
c) The map key → $E_{key}(P_0)$ is a **random function**, not a permutation, so two chains that reach the same value continue identically (**merge**), wasting coverage (more in big tables). **Multiple tables** use different reduction functions, so chains from different tables do not merge after a collision (but every table must be searched). **Rainbow tables** change the reduction function in each column, so chains merge only if they collide in the same column; one table, fewer merges, and the lookup tries all columns.`,
    rubric: ['a) both extremes', 'b) T = 2^40', 'b) T = M = 2^37.3', 'c) random function → merges', 'c) multiple tables / rainbow'],
  },
  {
    id: 'A3',
    title: 'Slide attack',
    tutorial: 11,
    examGroup: 'ATT',
    topicId: 'l11',
    category: 'principles',
    ref: 'cf. L11',
    tier: 'core',
    prompt: md`a) Which requirements must a cipher meet for the slide attack to apply? **[3 pts]**
b) Define a slid pair and explain how many known plaintexts are needed for a 64-bit block cipher and why. **[4 pts]**
c) Why do more rounds not help, and what does? Give a real-world victim. **[3 pts]**`,
    solution: md`a) The cipher is $F^n$, the **same keyed function** $F$ (same round key) repeated; $F$ is **weak** (breakable from a few known pairs); the **structure** is known.
b) $(P,C)$, $(P',C')$ with $P'=F(P,K)$ and therefore $C'=F(C,K)$. About $2^{b/2}=\mathbf{2^{32}}$ known pairs: there are about $2^{64}$ pairs of pairs, each slid with probability $2^{-64}$ (**birthday**), so one slid pair is expected. ($2^{b/4}$ for weak Feistel structures.)
c) The attack works on a single round function and **does not depend on the number of rounds**. Fix: make the rounds **different** (key schedule, round constants) and $F$ harder. Victim: **KeeLoq** (car remotes).`,
    rubric: ['a) identical F, weak F, known structure', 'b) slid pair definition', 'b) 2^32 with birthday reason', 'c) independent of rounds + fix', 'c) KeeLoq'],
  },
  {
    id: 'A4',
    title: 'SPA, DPA, CPA',
    tutorial: 8,
    examGroup: 'ATT',
    topicId: 'l08',
    category: 'compare',
    ref: 'cf. L08',
    tier: 'core',
    prompt: md`a) Compare SPA and DPA (number of traces, what they exploit, typical target). **[4 pts]**
b) Describe the steps of a CPA attack on the first round of software AES, including the leakage model. **[4 pts]**
c) Name two countermeasures of different types. **[2 pts]**`,
    solution: md`a) **SPA:** one or a few traces, visual or simple analysis of **operation sequences** (instruction-dependent): e.g. square vs multiply in RSA, double vs add in ECC, number of rounds. **DPA:** many traces (thousands or more) + **statistics** on a predicted **data-dependent** intermediate value; works under noise; typical target: a symmetric key byte by byte.
b) (1) Choose an intermediate value depending on known data and a small key part: $v=\text{Sbox}(p\oplus k)$ for one key byte; (2) record traces for many random known plaintexts with a fixed key; (3) for each of the 256 key guesses compute $v$ for every trace; (4) map to hypothetical power with the **Hamming weight** model (software, precharged bus); (5) compute the **Pearson correlation** between the predictions and the measured power at each time sample; the guess with the highest correlation is the key byte. Repeat for 16 bytes ($16\cdot256$ guesses).
c) **Hiding**: constant time, noise, shuffling, dual-rail logic. **Masking**: random shares, so intermediates do not depend on the key. (Also protocol-level re-keying.)`,
    rubric: ['a) SPA characteristics', 'a) DPA characteristics', 'b) intermediate value + traces', 'b) HW model + correlation + key byte', 'c) hiding and masking'],
  },
  {
    id: 'A5',
    title: 'Timing leaks',
    tutorial: 8,
    examGroup: 'ATT',
    topicId: 'l08',
    category: 'calc',
    ref: 'cf. L08, L05',
    tier: 'core',
    prompt: md`a) A device checks a 6-digit PIN digit by digit and returns at the first wrong digit. How many guesses does a timing attacker need in the worst case, compared with brute force? **[3 pts]**
b) The same flaw exists in a 16-byte MAC comparison (memcmp). Worst-case number of forgery attempts? How to fix it? **[3 pts]**
c) Explain why naive square-and-multiply RSA leaks the exponent through timing or power, and give two countermeasures. **[4 pts]**`,
    solution: md`a) At most $10\cdot6=\mathbf{60}$ guesses (each position separately) vs $10^6$ by brute force.
b) $256\cdot16=\mathbf{4096}$ attempts (byte by byte) vs $2^{128}$. Fix: **constant-time comparison** (OR together all byte differences, no early exit), or compare MACs of the values.
c) A multiplication happens **only for 1-bits** of $d$: the total time depends on the Hamming weight, and the per-step pattern (visible in power traces, SPA) reveals each bit. Countermeasures: **Montgomery ladder / always-multiply** (the same operations for every bit), fixed windows, **blinding** of the message or exponent, constant-time modular reduction.`,
    rubric: ['a) 60 vs 10^6', 'b) 4096 + constant-time compare', 'c) why it leaks', 'c) two countermeasures'],
  },
  // ---------------------------------------------------------------- HW
  {
    id: 'W1',
    title: 'Tamper protection and FIPS 140',
    tutorial: 10,
    examGroup: 'HW',
    topicId: 'l10',
    category: 'principles',
    ref: 'cf. L10',
    tier: 'core',
    prompt: md`a) Define tamper evidence, resistance, detection and response. **[4 pts]**
b) Which of them are required at FIPS 140-2 levels 2, 3 and 4? **[3 pts]**
c) Why do HSMs keep top-level keys inside but allow other keys to be stored outside? **[3 pts]**`,
    solution: md`a) **Evidence:** tampering leaves visible traces (seals, coatings). **Resistance:** materials and shielding make penetration hard (only to some level). **Detection:** sensors, meshes and environmental monitors notice the intrusion. **Response:** on detection, **destroy the secrets** (zeroise).
b) Level 2: **tamper evidence** (+ role-based authentication). Level 3: **detection and response** (+ identity-based authentication). Level 4: a complete protective envelope with **environmental failure protection** (voltage/temperature).
c) HSM memory is limited; keys can be organised in a **hierarchy**: master keys never leave, and working keys are stored outside **encrypted under them** (and with type information). Only master keys need physical protection; working keys can be renewed often.`,
    rubric: ['a) four definitions', 'b) levels 2/3/4', 'c) hierarchy / limited memory / encrypted export'],
  },
  {
    id: 'W2',
    title: 'Security API attacks',
    tutorial: 10,
    examGroup: 'HW',
    topicId: 'l10',
    category: 'protocol',
    ref: 'cf. L10',
    tier: 'core',
    prompt: md`a) An HSM builds a terminal key from parts: $\text{Combine}(E_{KM}(K_1),E_{KM}(K_2))=E_{KM}(K_1\oplus K_2)$. Describe an attack by a single insider and the fix. **[4 pts]**
b) The HSM generates DES keys without limit, and each key encrypts a public test vector. Show how to recover one key in about $2^{40}$ work. **[3 pts]**
c) Explain the principle of key separation and how control vectors implement it. **[3 pts]**`,
    solution: md`a) Enter the **same part twice**: $E_{KM}(K_1\oplus K_1)=E_{KM}(0)$ → a terminal key with a **known value** (0). Under it, the insider can export other keys (e.g. the PIN derivation key) and compute customers' PINs. Fix: check that the parts differ, require different authenticated officers per part (enforced dual control), bind parts with integrity checks.
b) Generate $2^{16}$ keys and get $E_{K_i}(\text{test})$ for each; brute force DES, comparing each trial encryption against **all $2^{16}$** stored values (a hash table). The expected work to hit some $K_i$ is $2^{56}/2^{16}=\mathbf{2^{40}}$. With poor type separation, the recovered key can be used as a key of another (sensitive) type.
c) Keys that look alike but have different purposes must not be usable for each other's functions (e.g. a PIN key must not be usable as a data-encryption key). **Control vectors** (IBM CCA): the key is encrypted under $KM\oplus CV$, where the CV encodes the allowed usage; presenting a different CV decrypts to a different (useless) key, so usage is **cryptographically bound**.`,
    rubric: ['a) same part twice → known key', 'a) consequence + fix', 'b) 2^16 targets → 2^40', 'c) key separation', 'c) control vectors'],
  },
  {
    id: 'W3',
    title: 'Decimalisation table attack',
    tutorial: 10,
    examGroup: 'HW',
    topicId: 'l10',
    category: 'calc',
    ref: 'cf. L10',
    tier: 'core',
    prompt: md`a) Describe IBM 3624 PIN generation with an offset. **[3 pts]**
b) The verify function takes the decimalisation table as a parameter. With an encrypted PIN block of the PIN 0000 and offset 0000, show how to find which digits occur in a customer's PIN. How many calls? **[4 pts]**
c) By how much does the PIN space shrink in the worst case for 4-digit PINs, and what is the general lesson? **[3 pts]**`,
    solution: md`a) Encrypt the validation data (PAN) under the PIN derivation key; take the first 4 hex digits; map them to decimal digits with the **decimalisation table** (e.g. 0123456789012345) → intermediate PIN; customer PIN = IPIN + **offset** (digit-wise mod 10, the offset is public). Verification recomputes this in the HSM and compares it with the decrypted PIN block.
b) For each digit $i$, use a table $D_i$ that maps hex digits whose original image is $i$ to **1**, all others to 0, and verify against the **0000** PIN block. If $i$ does not appear among the computed digits, the result is 0000 and **verification succeeds**; if it appears, it fails. **10 calls** reveal the set of digits.
c) From $10^4$ to at most **36** candidates (three distinct digits). Lesson: **security-relevant parameters must not be caller-controlled** (fix the table inside the HSM, authenticate it), and verification functions must not be usable as oracles (limit attempts).`,
    rubric: ['a) PAN encryption + decimalisation + offset', 'b) D_i construction', 'b) success/failure interpretation, 10 calls', 'c) 36 + lesson'],
  },
  {
    id: 'W4',
    title: 'Secure element usage modes',
    tutorial: 12,
    examGroup: 'HW',
    topicId: 'l12',
    category: 'compare',
    ref: 'cf. L12',
    tier: 'core',
    prompt: md`a) Compare the usage modes "secure carrier" and "encryption/signing device": where is the key during use, performance, and what can an attacker controlling the PC achieve? **[6 pts]**
b) Explain the difference between trusted and trustworthy with the example of a payment card. **[2 pts]**
c) What is the TCB and why is a smartcard's TCB an advantage? **[2 pts]**`,
    solution: md`a) **Secure carrier:** the key is stored on the card and **loaded into the PC** for use, then erased; fast (PC speed, MB/s); malware on the PC **steals the key** (it is protected only in storage and transport). **Signing device:** the key **never leaves** the card; the card computes; slow (kB/s, limited by I/O and CPU); malware cannot extract the key but can **misuse** it (have arbitrary data signed or decrypted once the card is inserted and the PIN entered); the attacker otherwise must attack the card physically.
b) **Trusted:** relied upon; if the card fails (e.g. its key leaks), the security policy (payments) breaks, for both the bank and the customer. **Trustworthy:** we have reasons to trust it: certification (CC EAL5+), tamper resistance, a minimal interface. A card can be trusted without being trustworthy (e.g. an uncertified clone).
c) The **trusted computing base**: all components critical for security. A smartcard has a **small, simple TCB** (limited interface, dedicated OS), so fewer bugs and a smaller attack surface than a PC or phone.`,
    rubric: ['a) carrier: key location + speed + theft', 'a) signing device: key location + speed + misuse', 'b) trusted vs trustworthy', 'c) TCB + small'],
  },
  {
    id: 'W5',
    title: 'Hardware wallets and threshold signatures',
    tutorial: 12,
    examGroup: 'HW',
    topicId: 'l12',
    category: 'apply',
    ref: 'cf. L12',
    tier: 'extra',
    prompt: md`a) A hardware wallet can run its crypto on a general MCU (Trezor-like) or inside a certified secure element (Ledger-like). Give one security advantage and one disadvantage of each. **[4 pts]**
b) How does an open wallet with two secure elements from different vendors reduce the required trust? Is the trust problem solved? **[3 pts]**
c) Explain the Smart-ID 2-of-2 signature scheme and its advantage over the user having a full key on the phone. **[3 pts]**`,
    solution: md`a) **MCU:** open and auditable, but weak against physical attacks (fault injection bypassing the PIN, side channels). **SE:** strong physical and side-channel protection, certified, but **proprietary**: you must trust the vendor (bugs, backdoors, seed exfiltration).
b) The seed is split into shares stored on the MCU, SE1 and SE2; an attacker or a malicious vendor needs to compromise **several independent vendors and supply chains**. Not fully solved: the integration firmware, RNG, display and supply chain of the device itself must still be trusted.
c) The phone and the provider each hold a **3072-bit RSA key share** and jointly compute a standard **6144-bit RSA signature**. Neither can sign alone: theft of the phone or compromise of the server does not suffice, and the output is an ordinary signature verifiable by existing systems.`,
    rubric: ['a) MCU pro/con', 'a) SE pro/con', 'b) split trust + not fully solved', 'c) 2-of-2 shares + advantage'],
  },
  // ---------------------------------------------------------------- WSN
  {
    id: 'N1',
    title: 'Why classical key distribution fails in WSNs',
    tutorial: 9,
    examGroup: 'WSN',
    topicId: 'l09',
    category: 'compare',
    ref: 'cf. L09',
    tier: 'core',
    prompt: md`a) Which WSN properties make classical key establishment difficult? Name three. **[3 pts]**
b) For a single master key, full pairwise keys and PKC, give one advantage and the reason each fails in large WSNs. **[6 pts]**
c) What does the "weaker attacker model" assume? **[1 pt]**`,
    solution: md`a) Battery-powered nodes (communication and computation are expensive); **node capture** without tamper resistance (all keys extractable); unknown neighbours before deployment; temporary links / disconnected network; little memory and CPU.
b) **Master key:** minimal memory, but **one captured node compromises the whole network**. **Full pairwise keys:** capture affects only that node's links, but memory **does not scale** ($N-1$ keys per node, $10^3$–$10^5$), and captured keys can be reused anywhere. **PKC:** capture affects only that node, easy authentication, but **too expensive** (ECDSA verification ~2.5 s on 8-bit, memory, energy) and revocation is hard.
c) The attacker captures only a **fraction of nodes** and eavesdrops only a **fraction of links**, especially in a short period after deployment; the pre-distribution site is trusted.`,
    rubric: ['a) three properties', 'b) master key', 'b) pairwise keys', 'b) PKC', 'c) weaker model'],
  },
  {
    id: 'N2',
    title: 'Probabilistic key pre-distribution',
    tutorial: 9,
    examGroup: 'WSN',
    topicId: 'l09',
    category: 'calc',
    ref: 'cf. L09',
    tier: 'core',
    prompt: md`a) Describe the Eschenauer–Gligor scheme. **[3 pts]**
b) With a pool of $P=1000$ keys and rings of $k=40$ keys, compute the probability that two neighbours share at least one key (formula + approximate value). **[4 pts]**
c) How does node capture affect the EG scheme compared with full pairwise keys? **[3 pts]**`,
    solution: md`a) Before deployment, generate a large **key pool**; give each node a random **key ring** of $k$ keys (keys are returned to the pool, so rings overlap). After deployment, neighbours exchange key identifiers; if they share at least one key (by chance, **birthday effect**), they establish a secure link; otherwise they can go via a path of secure links.
b) $p=1-\binom{P-k}{k}/\binom{P}{k}\approx1-(1-k/P)^k=1-0.96^{40}\approx\mathbf{0.80}$ (exactly ≈ 0.81).
c) A captured node's keys also occur in rings of **other, uncaptured nodes**, so links between uncaptured nodes become compromised too, and the damage grows with the number of captured nodes. With full pairwise keys only links to the captured node are affected (but memory is huge). EG trades some security for much less memory.`,
    rubric: ['a) pool, ring, shared-key discovery', 'b) formula', 'b) ≈ 0.8', 'c) other nodes\' links compromised + trade-off'],
  },
  {
    id: 'N3',
    title: 'Secrecy amplification and µTESLA',
    tutorial: 9,
    examGroup: 'WSN',
    topicId: 'l09',
    category: 'principles',
    ref: 'cf. L09',
    tier: 'core',
    prompt: md`a) What is secrecy amplification, on which assumption does it rely, and what are its main advantages? **[5 pts]**
b) Why is a network-wide MAC key unsuitable for authenticating base-station broadcasts, and how does µTESLA solve this with symmetric crypto only? **[5 pts]**`,
    solution: md`a) A protocol run after the initial key establishment (e.g. key infection, EG): a **fresh key component is sent over a different path** through neighbours (PUSH or PULL, multi-hop variants) and **combined with the old link key**. A compromised link becomes secure if the attacker did not also compromise the new path. It relies on the attacker **not controlling all links / nodes** (partial compromise, weaker attacker model). Advantages: **preventive** (no need to know which links are compromised), works in partially compromised networks, works with different pre-distribution schemes, creates only locally usable keys, can be optimised automatically (e.g. 40 % → 82 % secure links).
b) With a shared MAC key, **any captured node can forge broadcasts**, and signatures are too expensive. µTESLA: a one-way **key chain** $K_{i-1}=F(K_i)$, nodes hold the commitment $K_0$; packets in interval $i$ are MACed with $K_i$, which is **disclosed only later**; receivers buffer packets, verify the disclosed key ($F(K_i)=K_{i-1}$), then the MACs. Asymmetry comes from **time**: requires **loose time synchronisation** so that a receiver knows a packet arrived before its key was disclosed.`,
    rubric: ['a) definition: fresh key via other path, combined', 'a) assumption: partial compromise', 'a) advantages', 'b) problem of a shared MAC key', 'b) key chain + delayed disclosure + time sync'],
  },
  {
    id: 'N4',
    title: 'IDS vs privacy in sensor networks',
    tutorial: 9,
    examGroup: 'WSN',
    topicId: 'l09',
    category: 'apply',
    ref: 'cf. L09',
    tier: 'extra',
    prompt: md`a) Why do intrusion detection and anti-traffic-analysis privacy mechanisms conflict? Give two concrete problems in each direction. **[6 pts]**
b) In a periodic-collection scheme (constant rate, dummy packets, hop-by-hop encryption), what can and cannot an IDS still detect, and how can neighbours help? **[4 pts]**`,
    solution: md`a) The IDS detects attacks by **linking events** (who sends what to whom); privacy mechanisms **hide these links**. Privacy → IDS: with changing pseudonyms and re-encryption the IDS cannot tell who sent a packet or whether a node sends too many, cannot see whether Y forwarded X's packet, and does not know whom to monitor. IDS → privacy: excluding suspicious nodes **shrinks the anonymity set**; IDS messages themselves leak identities and relations (they must be protected too).
b) It **cannot** see packet drops, modifications or injections (all packets look alike, so the IDS is in the attacker's position). It **can** still detect dead or malfunctioning nodes and jamming (missing periodic traffic). Neighbours (parents and children) share keys and counters (SNEP-like) and **overhear** forwarded packets, so they can check that a packet was forwarded unmodified (drop watch, modification watch).`,
    rubric: ['a) linking vs hiding', 'a) two problems each direction', 'b) cannot detect drop/modification', 'b) can detect dead nodes/jamming + neighbourhood watch'],
  },
  // ---------------------------------------------------------------- ASG
  {
    id: 'G1',
    title: 'Sponge capacity (Keccak assignment)',
    tutorial: 13,
    examGroup: 'ASG',
    topicId: 'asg',
    category: 'calc',
    ref: 'cf. Assignment 2',
    tier: 'core',
    prompt: md`a) What are the rate and capacity of SHA3-256 and what generic security do they give? **[3 pts]**
b) Explain why a Keccak sponge with $c=0$ allows an attacker to reach any internal state and thus create second preimages. **[5 pts]**
c) Why does $c=0$ also break the MAC $H(K\|M)$? **[2 pts]**`,
    solution: md`a) $r=1088$, $c=512$ ($b=1600$): generic security ≈ $c/2=256$ bits against preimages (bounded by the output: $2^{256}$) and $2^{128}$ for collisions (256-bit output).
b) Absorption: $S_i=f(S_{i-1}\oplus M_i)$. With $c=0$ the message block covers the **whole state** and $f$ is a public **permutation**, so $f^{-1}$ is computable. After processing a prefix that leads to state $S$, the next block $M=f^{-1}(T)\oplus S$ leads to any chosen target state $T$, e.g. the state reached by the original message, after which both messages hash identically → **second preimage** (and collisions). The only effort is evaluating $f^{-1}$.
c) The full state is revealed by the (1600-bit) output, so the attacker can continue absorbing chosen blocks from $H(K\|M)$ without knowing $K$ and compute valid tags for extended messages (forgery).`,
    rubric: ['a) r, c and c/2 security', 'b) whole state controllable + f invertible', 'b) construction of the block', 'c) state known → extension forgery'],
  },
  {
    id: 'G2',
    title: 'Merkle signatures (assignment 3)',
    tutorial: 13,
    examGroup: 'ASG',
    topicId: 'asg',
    category: 'calc',
    ref: 'cf. Assignment 3',
    tier: 'core',
    prompt: md`a) Describe the Lamport one-time signature for a 256-bit digest; give private key and signature sizes when each secret is 256 bits. Why is it one-time only? **[4 pts]**
b) A Merkle tree has $N=4096$ leaves. How many hashes are in the authentication path for arity 2, 4 and 8? Which arity minimises the signature size and what does larger arity improve? **[4 pts]**
c) Why are Merkle signatures called stateful, and what goes wrong if the state is lost? **[2 pts]**`,
    solution: md`a) Private key: 2 × 256 random values $x_{i,b}$; public key: their hashes. Sign: for each digest bit $m_i$ reveal $x_{i,m_i}$; verify by hashing. Sizes: private (and public) key $512\cdot32$ B = **16 KiB**, signature $256\cdot32$ B = **8 KiB**. One-time: each signature reveals one secret of each pair; a second signature reveals the other secrets where the digests differ, letting an attacker combine them into signatures on new digests.
b) Path length $(k-1)\log_kN$: binary $1\cdot12=\mathbf{12}$; 4-ary $3\cdot6=\mathbf{18}$; 8-ary $7\cdot4=\mathbf{28}$. **Binary** minimises the signature; larger arity means fewer levels (fewer hash calls to verify or build the path), at the cost of bandwidth.
c) Each leaf (one-time key) may be used **only once**, so the signer must store which leaves were used. Losing or rolling back the state (backup restore, VM clone) leads to **reusing a one-time key** → forgeries.`,
    rubric: ['a) scheme + sizes', 'a) one-time reason', 'b) 12 / 18 / 28', 'b) binary optimal + trade-off', 'c) state = used leaves; reuse → forgery'],
  },
  {
    id: 'G3',
    title: 'ECDSA timing leak (assignment 4)',
    tutorial: 13,
    examGroup: 'ASG',
    topicId: 'asg',
    category: 'protocol',
    ref: 'cf. Assignment 4, L08',
    tier: 'core',
    prompt: md`a) Write the ECDSA signing equation and explain why each signature gives a linear relation between the nonce and the private key. **[3 pts]**
b) An implementation's signing time depends on the bit length of the nonce. Explain how an attacker turns timing measurements into the private key. **[4 pts]**
c) Propose countermeasures. **[3 pts]**`,
    solution: md`a) $r=([k]G)_x\bmod n$, $s=k^{-1}(h+rd)\bmod n$ ⇒ $k\equiv s^{-1}h+s^{-1}r\,d\pmod n$: known $s,h,r$ give $k=a+bd$ with known $a,b$.
b) Scalar multiplication processes only the significant bits of $k$, so **short nonces → faster signatures**. Collect many signatures with timings; the fastest ones have nonces with several **leading zero bits**, i.e. $k_i<n/2^\ell$. These relations form a **hidden number problem**; build a lattice in which the vector of small $k_i$ (and $d$) is unusually short and run **LLL/BKZ** to recover $d$. Even one or two leaked bits per signature suffice with enough signatures (Minerva, TPM-FAIL).
c) **Constant-time scalar multiplication** with a fixed number of iterations (e.g. compute with $k+n$ or $k+2n$ so the bit length is constant, Montgomery ladder), no secret-dependent branches or memory access, plus side-channel testing. Deterministic nonces (RFC 6979) prevent biased RNGs, but **not** timing leakage.`,
    rubric: ['a) equation + linear relation', 'b) fast ⇒ short nonce selection', 'b) HNP + lattice reduction', 'c) fixed-length constant-time scalar multiplication'],
  },
  {
    id: 'G4',
    title: 'Padding oracle (assignment 5)',
    tutorial: 13,
    examGroup: 'ASG',
    topicId: 'asg',
    category: 'protocol',
    ref: 'cf. Assignment 5',
    tier: 'core',
    prompt: md`A web service decrypts (IV, C) with AES-CBC and returns "400" if the PKCS#7 padding is invalid and "200" otherwise.
a) Which attack model is this and what does the attacker learn? **[2 pts]**
b) Explain how the last byte of a plaintext block $P_i$ is recovered, including the possible false positive. **[4 pts]**
c) Worst-case number of requests to decrypt a 64-byte ciphertext of ASCII text? **[2 pts]**
d) How should the service be fixed? **[2 pts]**`,
    solution: md`a) An **adaptive chosen-ciphertext** attack with a 1-bit (padding valid?) decryption oracle; the attacker learns the **plaintext** (not the key) and can even forge ciphertexts.
b) $P_i=D_K(C_i)\oplus C_{i-1}$. Send $(C'_{i-1},C_i)$ where the last byte of $C'_{i-1}$ is $C_{i-1}[15]\oplus g\oplus\texttt{01}$. If $g=P_i[15]$, the decrypted last byte is 0x01 → valid padding → "200". Try $g$ until "200". **False positive:** the original plaintext may end so that the forged block ends with 0x02 0x02 (or longer valid padding); confirm by also flipping byte 14 and checking that the padding is still valid. Then continue with the target 0x02 0x02, etc.
c) $64\cdot128=\mathbf{8192}$ (ASCII: 128 candidates per byte); 16 384 for arbitrary bytes. (The IV acts as $C_0$ for the first block.)
d) **Encrypt-then-MAC** (verify the MAC over IV‖C before decryption) or an **AEAD** (AES-GCM, ChaCha20-Poly1305); uniform error responses and timing alone are not sufficient (Lucky 13).`,
    rubric: ['a) adaptive CCA, plaintext', 'b) modification of the previous block', 'b) validity ⇒ byte; false positive', 'c) 8192', 'd) EtM / AEAD'],
  },
];
