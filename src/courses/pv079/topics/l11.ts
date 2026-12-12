import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l11: Topic = {
  id: 'l11',
  lecture: 11,
  tag: 'L11',
  examGroup: 'ATT',
  title: 'Generic cryptanalysis: TMTO, meet-in-the-middle, slide attacks',
  summary: md`Attack models (ciphertext-only to adaptive chosen-ciphertext); exhaustive search vs full pre-computation; Hellman tables (chains, endpoints, collisions and merges, multiple tables with reduction functions); rainbow tables; defences (salting, key strengthening); the time–memory trade-off curve and TMDTO; real-world uses; meet-in-the-middle on 2DES/3DES; linear and differential cryptanalysis; the slide attack.`,
  sections: [
    {
      id: 'models',
      title: 'Attack models',
      kind: 'definition',
      importance: 'must',
      body: md`Classified by the information available to the attacker (from weakest to strongest attacker):
1. **ciphertext-only:** only ciphertexts;
2. **known plaintext:** pairs (P, C) the attacker did not choose (e.g. standard headers);
3. **chosen plaintext:** the attacker chooses P and gets C (an encryption oracle); **adaptive** if later choices depend on earlier answers;
4. **chosen ciphertext:** the attacker chooses C and gets P (a decryption oracle); **adaptive** CCA. Padding oracles are adaptive CCA attacks that use only a "valid or not" answer.

A secure cipher should withstand the strongest model (IND-CCA for encryption).

Mapping: brute force works with known plaintext (or even ciphertext-only, given plaintext redundancy). Pre-computation and Hellman tables against block ciphers need **chosen plaintext** (a fixed P encrypted under the unknown key). Linear cryptanalysis needs **known** plaintext, differential cryptanalysis **chosen** plaintext, and the slide attack known plaintext.`,
    },
    {
      id: 'bf',
      title: 'Exhaustive search vs pre-computation',
      kind: 'concept',
      importance: 'must',
      body: md`| attack | time | memory | model | notes |
|---|---|---|---|---|
| **exhaustive search** | $O(2^k)$ | $O(1)$ | known PT (even CT-only) | independent of the cipher; heuristics such as dictionaries (WPA2) cut it down |
| **full pre-computation** | $O(1)$ lookup (after $O(2^k)$ once) | $O(2^k)$ | **chosen PT** (a fixed P) | one table per cryptosystem and fixed plaintext |

Countermeasures: a bigger key space; **key stretching** (makes each trial expensive); for pre-computation also refusing the chosen-plaintext model (randomised encryption, salts).`,
    },
    {
      id: 'hellman',
      viz: [{ id: 'tmto' }],
      title: 'Hellman tables and rainbow tables',
      kind: 'concept',
      importance: 'must',
      body: md`**Hellman (1980):** a compromise between exhaustive search and full pre-computation. It inverts **any one-way function** (ciphers with a fixed chosen plaintext, hashes…).

**Pre-computation:** build **chains**: start with a random key $K_0$, compute $C=E_{K_0}(P_0)$ for the fixed plaintext, use $C$ (through a reduction $R$ if sizes differ) as the next key, and repeat $t$ times. Store **only the start and end points**, sorted by endpoint. $m$ chains of length $t$ cover about $mt$ keys with $m$ memory.

**Online:** given $C^*=E_{K^*}(P_0)$: is $R(C^*)$ an endpoint? If not, apply $f$ again, up to $t$ times. On a hit, **rebuild the chain from its start point**: the value just before $C^*$ is the key. A **false alarm** happens when chains **merged** earlier.

**Collisions:** the key → ciphertext map (for fixed P) is a **random function**, not a permutation (unlike P → C for a fixed key). So chains collide and **merge**, wasting coverage; the bigger the table, the more merges (the random-mapping graph has a giant component). **Fix:** **multiple tables**, each with a different reduction function (e.g. XOR with a different pattern). Chains from different tables do not merge after a collision. Cost: you must look up in **every** table.

**Rainbow tables (Oechslin 2003):** one table, but **a different reduction function at each column** of the chain. Two chains merge only if they collide **in the same column**, so there are far fewer merges, no loops, and endpoints are unique. Lookup: try every possible starting column (about $t^2/2$ function evaluations for a chain length $t$), but only one table is needed. Variants differ in the number and distribution of "colours".

**Defences:** **salting** (public random data mixed into the key or password, so a table is bound to one salt and cannot be reused); **key strengthening** (a small secret salt that is not stored, which forces a small brute force on every use, similar to key stretching).

**Trade-off curve:** Hellman $T\cdot M^2=N^2$ (with data: $TM^2D^2=N^2$; quantum-accelerated TMDTO (Dunkelman et al. 2024): $T^{4/3}M^2D^2=N^2$). The extremes are pre-computation ($T=1$) and exhaustive search ($M=1$).

**In the real world:** brute force (WPA/WPA2-PSK, MS-CHAPv2 via crack.sh); rainbow tables for unsalted password hashes (RainbowCrack); Hellman tables against GSM A5/1. Practical issues: random-read IOPS of storage, compact representation and indexing of endpoints, balancing storage speed against chain computation.`,
      formulas: [
        { id: 'tmto', name: 'Hellman time–memory trade-off', tex: md`T\cdot M^{2}=N^{2}\qquad(\text{e.g. }T=M=N^{2/3})`, symbols: [{ sym: 'N', meaning: 'size of the search space (2^k keys)' }, { sym: 'M', meaning: 'memory (number of stored chains)' }, { sym: 'T', meaning: 'online time (function evaluations)' }], intuition: 'Doubling the memory makes the online search 4× faster.', pitfalls: md`The pre-computation still costs about $N$. With $D$ data points: $TM^2D^2=N^2$.` },
      ],
    },
    {
      id: 'mitm',
      title: 'Meet-in-the-middle',
      kind: 'concept',
      importance: 'must',
      body: md`It applies to systems built from **two (or more) independent parts**, e.g. **2DES** $C=E_{K_2}(E_{K_1}(P))$:
1. For a known pair (P, C): compute $E_{K_1}(P)$ for all $2^{56}$ keys $K_1$ and store them (sorted or hashed).
2. Compute $D_{K_2}(C)$ for all $K_2$ and look each up in the table.
3. Matches give candidate $(K_1,K_2)$ pairs; check them on a second pair.

**Cost:** time $2^{56}+2^{56}=2^{57}$, memory $2^{56}$, so 2DES has about the effective security of single DES. The table depends on the particular plaintext, so it **cannot be reused**.
**3DES with 2 keys** (EDE): MITM needs about $2^{112}$ (one side covers two DES layers), so it is not reduced to $2^{56}$, but 3-key 3DES also gives only ~112-bit security.`,
      formulas: [
        { id: 'mitm-cost', name: 'MITM on double encryption', tex: md`T\approx2\cdot2^{k}=2^{k+1},\qquad M\approx2^{k}`, symbols: [{ sym: 'k', meaning: 'length of each key' }], intuition: 'You meet in the middle instead of trying all 2^(2k) pairs.' },
      ],
    },
    {
      id: 'lindiff',
      title: 'Linear and differential cryptanalysis',
      kind: 'concept',
      importance: 'understand',
      body: md`**Linear cryptanalysis (Matsui 1992/93):** a **known-plaintext** attack. Find linear relations between plaintext, ciphertext and key bits, e.g. $P_0\oplus P_6\oplus C_2\oplus C_8\oplus K_3\oplus K_5=0$, that hold with probability $\neq\frac12$ (bias). Collecting many pairs reveals key-bit parities. Against DES: $2^{43}$ known plaintexts.

**Differential cryptanalysis (Biham–Shamir 1990; known to IBM in 1974, which is why the DES S-boxes resist it):** a **chosen-plaintext** attack. Encrypt pairs with a fixed input difference $\Delta P$, observe how differences propagate with high probability (characteristics), and recover round-key bits. Against DES: $2^{47}$ chosen plaintexts.

Designers respond with more rounds and S-boxes with low linear and differential probability. The slide attack is a structural attack that works **independently of the number of rounds**.`,
    },
    {
      id: 'slide',
      title: 'Slide attack',
      kind: 'concept',
      importance: 'must',
      body: md`**Requirements:**
- the cipher can be written as $F^n$, i.e. the **same keyed function $F$ (one or more rounds) repeated** (identical round keys, e.g. a periodic key schedule);
- $F$ is weak, i.e. breakable from a few known input–output pairs;
- the internal structure is known.

**Slid pair:** $(P,C)$ and $(P',C')$ with $P'=F(P,K)$; then automatically $C'=F(C,K)$ (shift one encryption by one round against the other).

**Attack:**
1. Collect about $2^{b/2}$ known (P, C) pairs under one key ($b$ = block size); by the birthday paradox a slid pair is likely among them.
2. Find candidate slid pairs: in general you test pairs of pairs, $O(2^b)$; structure helps (Feistel: $P'_L=P_R$ and $C'_L=C_R$, so sort by halves → about $2^{b/4}$ pairs and $n\log n$ sorting).
3. From a slid pair, solve $F$ for the key and verify by trial encryption.

**Complexity:** in general $O(2^{b/2})$ known plaintexts ($2^{b/4}$ for weak Feistel ciphers, where $F$ changes only half of the block); the search depends on the structure; the key extraction depends on $F$. **The number of rounds does not matter.**

**Prevention:** make $F$ complex; use a key schedule that makes the rounds different (round constants, non-periodic subkeys). Real-world target: **KeeLoq** (car and garage remotes; 528 rounds with a 64-bit key repeated periodically), broken in 2008.`,
    },
  ],
  flashcards: [
    { id: 'l11-c1', front: 'Four basic attack models (weakest to strongest)?', back: 'Ciphertext-only, known plaintext, chosen plaintext (adaptive), chosen ciphertext (adaptive).' },
    { id: 'l11-c2', front: 'Exhaustive search vs full pre-computation: time, memory, model?', back: md`Exhaustive search: time $2^k$, memory $O(1)$, known plaintext. Pre-computation: memory $2^k$ (one-off $2^k$ build), $O(1)$ lookup, chosen (fixed) plaintext.` },
    { id: 'l11-c3', front: 'What does a Hellman table store?', back: 'Only the start and end points of chains built by iterating "encrypt the fixed plaintext under the current key → reduce → next key".' },
    { id: 'l11-c4', front: 'Hellman online phase?', back: 'Apply reduce+encrypt to the observed ciphertext repeatedly, checking the endpoints. On a hit, rebuild that chain from its start point; the value before the ciphertext is the key (or a false alarm if chains merged).' },
    { id: 'l11-c5', front: 'Why do chains in a Hellman table collide and merge?', back: 'The map key → E_key(P_fixed) is a random function (not a bijection), so different keys can give the same value; after that the chains coincide and waste memory.' },
    { id: 'l11-c6', front: 'How do multiple Hellman tables help?', back: 'Each table uses a different reduction function, so chains from different tables do not merge after a collision. More coverage, but a lookup is needed in every table.' },
    { id: 'l11-c7', front: 'Rainbow table idea?', back: 'A single table with a different reduction function in each column. Chains merge only if they collide in the same column: fewer merges, no loops. The lookup tries all start columns.' },
    { id: 'l11-c8', front: 'Defences against Hellman/rainbow tables?', back: 'Salting (a public random salt makes tables salt-specific) and key strengthening/stretching (an unsaved small salt or many iterations, which makes every trial costly).' },
    { id: 'l11-c9', front: 'Hellman trade-off curve?', back: md`$T\cdot M^2=N^2$ (with data $TM^2D^2=N^2$). Extremes: pre-computation (T = 1) and exhaustive search (M = 1).` },
    { id: 'l11-c10', front: 'Meet-in-the-middle on 2DES: cost?', back: md`Time $\approx2^{57}$ ($2^{56}$ encryptions + $2^{56}$ decryptions), memory $2^{56}$, so about the security of single DES.` },
    { id: 'l11-c11', front: 'Linear vs differential cryptanalysis?', back: 'Linear (Matsui): known plaintext, biased linear relations among P, C, K bits. Differential (Biham–Shamir): chosen plaintext, propagation of input differences.' },
    { id: 'l11-c12', front: 'Slide attack requirements?', back: 'The cipher = n repetitions of an identical keyed function F; F is weak against known-plaintext attacks; the structure is known.' },
    { id: 'l11-c13', front: 'What is a slid pair?', back: md`$(P,C)$, $(P',C')$ with $P'=F(P,K)$ and hence $C'=F(C,K)$.` },
    { id: 'l11-c14', front: 'Data needed for a slide attack and its dependence on rounds?', back: md`About $2^{b/2}$ known plaintexts (birthday; $2^{b/4}$ for weak Feistel). Independent of the number of rounds.` },
    { id: 'l11-c15', front: 'How to prevent slide attacks? Real victim?', back: 'A key schedule/round constants that make the rounds different, and a more complex F. KeeLoq (car remotes) was broken this way.' },
    { id: 'l11-c16', front: 'Real-world TMTO examples?', back: 'Rainbow tables for unsalted password hashes; Hellman tables against GSM A5/1; brute force of WPA2-PSK and MS-CHAPv2.' },
  ],
  quiz: [
    { id: 'l11-q1', type: 'mcq', prompt: 'A padding oracle attack falls into which attack model?', options: ['ciphertext-only', 'known plaintext', 'chosen plaintext', 'adaptive chosen ciphertext'], answer: 3, explanation: 'The attacker submits modified ciphertexts and adapts to the answers.' },
    { id: 'l11-q2', type: 'numeric', prompt: md`Hellman TMTO: $N=2^{60}$, memory $M=2^{40}$. Online time exponent ($\log_2 T$)?`, answer: 40, explanation: md`$T=N^2/M^2=2^{120-80}=2^{40}$.` },
    { id: 'l11-q3', type: 'numeric', prompt: md`Same $N=2^{60}$: for $T=M$, what is $\log_2 M$?`, answer: 40, explanation: md`$T=M=N^{2/3}=2^{40}$.` },
    { id: 'l11-q4', type: 'mcq', prompt: 'Why do rainbow tables have fewer chain merges than a single Hellman table?', options: ['they use longer chains', 'chains merge only when they collide in the same column', 'they store all intermediate values', 'they use a perfect hash function'], answer: 1, explanation: 'Different reduction functions per column.' },
    { id: 'l11-q5', type: 'mcq', prompt: 'Which defence makes a pre-computed password table useless for other users?', options: ['longer passwords only', 'salting', 'using SHA-256 instead of MD5', 'TLS'], answer: 1, explanation: 'A table would be needed per salt value.' },
    { id: 'l11-q6', type: 'numeric', prompt: md`Approximate number of known plaintexts for a generic slide attack on a 64-bit block cipher ($\log_2$)?`, answer: 32, explanation: '2^(b/2) = 2^32.' },
    { id: 'l11-q7', type: 'truefalse', prompt: 'Adding more rounds protects a cipher with identical rounds against the slide attack.', answer: false, explanation: 'The slide attack is independent of the number of rounds; the rounds must differ.' },
    { id: 'l11-q8', type: 'mcq', prompt: 'Differential cryptanalysis is a…', options: ['ciphertext-only attack', 'known-plaintext attack', 'chosen-plaintext attack', 'side-channel attack'], answer: 2, explanation: 'Pairs with chosen input differences.' },
    { id: 'l11-q9', type: 'numeric', prompt: 'Memory (log2) of a meet-in-the-middle attack on 2DES?', answer: 56, explanation: 'Store E_K1(P) for all 2^56 keys.' },
  ],
  notes: md`**Models:** CT-only < known PT < chosen PT (adaptive) < chosen CT (adaptive). Padding oracle = adaptive CCA; linear = KP; differential = CP; Hellman on ciphers = CP (fixed P); slide = KP.
**Exhaustive:** $T=2^k$, $M=1$, KP; countermeasures: key space, stretching. **Pre-computation:** $M=2^k$, $T=1$, CP; one-off $2^k$.
**Hellman:** chains key → $E_{key}(P_0)$ → reduce → …; store start and end only; online: iterate until an endpoint matches, rebuild from the start, the predecessor is the key; false alarms. Key→CT is a random function → **merges** (giant component). Multiple tables with different reductions (no cross-merge, but look up all). **Rainbow:** a different reduction per column → merge only in the same column; lookup tries all columns (~$t^2/2$). Defences: **salt**, key strengthening.
**TMTO:** $TM^2=N^2$; $TM^2D^2=N^2$; quantum $T^{4/3}M^2D^2=N^2$. $N=2^{60}$, $M=2^{40}$ → $T=2^{40}$. Uses: WPA2, MS-CHAPv2, rainbow for password hashes, A5/1. Storage IOPS, endpoint indexing.
**MITM** (2DES): table $E_{K_1}(P)$, match $D_{K_2}(C)$ → $T=2^{57}$, $M=2^{56}$; not reusable (depends on P). 3DES-2 → $2^{112}$.
**Linear** (Matsui): biased linear PT/CT/K relations, KP ($2^{43}$ DES). **Differential** (Biham–Shamir, IBM 1974): input differences, CP ($2^{47}$).
**Slide:** needs cipher $=F^n$ with identical rounds, weak F, known structure. Slid pair $P'=F(P)$, $C'=F(C)$. $2^{b/2}$ KP (birthday), $2^{b/4}$ weak Feistel (sort by halves). **Independent of rounds.** Fix: different rounds (key schedule, constants). KeeLoq.`,
};
