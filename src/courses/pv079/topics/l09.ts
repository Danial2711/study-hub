import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l09: Topic = {
  id: 'l09',
  lecture: 9,
  tag: 'L09',
  examGroup: 'WSN',
  title: 'Crypto in wireless sensor networks, privacy',
  summary: md`WSN platform and network properties; how WSNs differ from classical networks; strong vs weaker attacker model; why master key, full pairwise keys, TTP and PKC fail; SPINS (SNEP, µTESLA); probabilistic key pre-distribution (Eschenauer–Gligor); key infection; secrecy amplification (PUSH/PULL) and its evolutionary optimisation; conflicts between IDS and privacy mechanisms.`,
  sections: [
    {
      id: 'wsn',
      title: 'WSNs and why they are different',
      kind: 'concept',
      importance: 'must',
      body: md`**Nodes:** 8-bit CPU, ~1 kB RAM, ~100 kB flash (or 32-bit, 256 kB RAM), a short-range radio, **battery**-powered, a sensor, low cost. **Networks:** $10^2$–$10^6$ nodes plus a few base stations; random deployment (e.g. from a plane); unknown neighbours; multi-hop, local aggregation. Applications: medical, environmental, industrial (bridges, tunnels), agriculture, fire detection, military.

**Differences from classical networks:**
- **energy is the main resource:** communication (and computation) costs battery, and nodes should run for years;
- **nodes can be captured:** no tamper resistance (too expensive), so all keys can be extracted and the node redeployed as a malicious one;
- **links are temporary and the network is often disconnected**, either by design (sleep) or by necessity;
- no fixed infrastructure, neighbours are unknown before deployment.

Tamper-resistant hardware is no cure: it is expensive (crypto card 10–30 USD vs 1 USD memory card) and skilled attackers break it anyway.`,
    },
    {
      id: 'attacker',
      title: 'Attacker models',
      kind: 'definition',
      importance: 'must',
      body: md`**Classical (Needham–Schroeder / Dolev–Yao) model:** the attacker eavesdrops and manipulates **all** communication, but node internals (keys, processing) are safe. In WSNs nodes are **not** tamper resistant, so the attacker is even **stronger** (the **strong attacker model**).

**Weaker attacker model** (realistic, used by **key infection**):
- the pre-distribution site is trusted;
- the attacker captures only a **fraction of nodes** (and extracts all their keys);
- the attacker **monitors only a fraction of links**, especially in a short period right after deployment; later the model reverts to the strong one.

The network lifetime goes from key pre-distribution through deployment, neighbour discovery, link key setup and secrecy amplification to routing, and repeats with redeployments of new nodes.`,
    },
    {
      id: 'fail',
      title: 'Why classical key distribution fails',
      kind: 'concept',
      importance: 'must',
      body: md`| approach | good | why it fails in WSN |
|---|---|---|
| **single master key** | minimal memory | capture of **one node** compromises the whole network |
| **full pairwise keys** ($N-1$ per node) | capture only compromises links of the captured node | **does not scale** in memory ($10^3$–$10^5$ keys); keys of a captured node work anywhere (redeployment) |
| **TTP / base station** establishes every key | good control | multi-hop communication is energy-expensive; the network may be disconnected |
| **asymmetric crypto / PKI** | capture affects only that node; easy authentication and broadcast | heavy computation (ECDSA verification ≈ 2.5 s on 8-bit), memory, energy; revocation hard; dedicated HW raises cost |

So new, **probabilistic** and **compromise-tolerant** approaches are needed.`,
    },
    {
      id: 'spins',
      title: 'SPINS: SNEP and µTESLA',
      kind: 'concept',
      importance: 'understand',
      body: md`**SNEP** (secure network encryption protocol), two-party: A and B share a master key and two counters $C_A,C_B$ (one per direction). Separate encryption and MAC keys per direction are derived with a PRF. Message: $A\to B:\{M\}_{K_{AB},C_A},\ \text{MAC}_{K'_{AB}}(C_A\|\{M\}_{K_{AB},C_A})$.
- **Semantic security** thanks to the counter (CTR-like), and the counter is **not sent** (low overhead).
- Authentication and integrity from the MAC (8 bytes); **freshness** from counter ordering (weak freshness).
- A counter-exchange protocol resynchronises counters after message loss.

**µTESLA** (authenticated **broadcast** from the base station): a shared MAC key would let any captured node forge broadcasts, and signatures are too expensive. Instead:
- one-way **key chain** $K_{i-1}=F(K_i)$. Nodes are preloaded with the commitment $K_0$;
- a message in time slot $i$ is MACed with $K_i$, and $K_i$ is **disclosed later** (in a later slot). Receivers check $F(K_i)=K_{i-1}$ and then verify the buffered MACs;
- requires **loose time synchronisation** (a receiver must know the key was still secret when the message arrived) and buffering.`,
    },
    {
      id: 'eg',
      title: 'Probabilistic key pre-distribution (Eschenauer–Gligor)',
      kind: 'concept',
      importance: 'must',
      body: md`Each node has only 5–20 neighbours, and connectivity survives even if a node can talk securely to only half of them. Simple probabilistic pairwise sharing (pairwise keys with a random subset of nodes) saves a factor 2–3 of memory, which is still too much for > 1000 nodes.

**EG scheme (2002), based on the birthday paradox:**
1. Generate a large **key pool** (e.g. $P=10\,000$ keys).
2. For each node, draw a random **key ring** of $k$ keys (e.g. 100), then return them to the pool.
3. After deployment, neighbours compare key identifiers. If they share at least one key (by chance), they set up a secure link.

With 100 of 10 000 keys, two nodes share a key with probability ≈ 63 % (≈ 60 % on the slides); the parameters are chosen so that the network stays connected.

**How it fails:** a captured node's keys also appear in rings of **uncaptured** nodes, so captures compromise links **between other nodes** too. It is a good trade-off between memory and security, not perfect security.`,
      formulas: [
        { id: 'eg-p', name: 'EG key-sharing probability', tex: md`p=1-\frac{\binom{P-k}{k}}{\binom{P}{k}}\approx1-\Big(1-\frac kP\Big)^{k}`, symbols: [{ sym: 'P', meaning: 'key pool size' }, { sym: 'k', meaning: 'keys per node (ring size)' }], intuition: md`Probability that the second node's ring avoids all $k$ keys of the first, subtracted from 1. The birthday effect makes $p$ large although each node holds only $k/P=1\,\%$ of the pool.`, pitfalls: md`$P=10\,000$, $k=100$: $p\approx0.636$.` },
      ],
    },
    {
      id: 'sa',
      title: 'Key infection and secrecy amplification',
      kind: 'concept',
      importance: 'must',
      body: md`**Key infection** (Anderson, Chan, Perrig 2004): no pre-distributed keys. Neighbours just send fresh link keys **in plaintext** after deployment. Under the weaker attacker model only a fraction of these exchanges is overheard, so most links start secure.

**Secrecy amplification (SA):** a protocol run on top of an already established (partially compromised) key setup to **re-secure compromised links**:
- send a **fresh key component over a different, multi-hop path** through neighbours (**PUSH**: the initiator sends via an intermediate node; **PULL**: an intermediate node generates and sends to both ends; multi-path/multi-hop variants);
- **combine the new key with the old one** (e.g. hash both). The link becomes secure if **either** the old link or the new path was secure;
- it works **without knowing which links are compromised** (it is preventive), with different pre-distribution schemes (key infection, EG), and the new keys are only usable locally.

Example from the slides: 40 % secure links → 82 % after SA; 60 % → 97 %.

**Advantages:** preventive (no detection or reaction needed), works in a partially compromised network, works with different (pre-)distributions, introduces only locally usable secrets, can be automatically parameterised.

**Optimisation:** protocol parameters (neighbours involved, sub-protocol sequence, repetitions, key-pool sizes) trade security against messages and energy. **Evolutionary algorithms** (candidate protocols as bit strings, fitness = % of secure links from a network simulator) found better protocols than the human-designed ones.`,
    },
    {
      id: 'ids',
      title: 'IDS vs privacy',
      kind: 'concept',
      importance: 'understand',
      body: md`**Contradictory aims:** an IDS detects attacks by **linking events** together; privacy mechanisms (anti-traffic-analysis) **hide those links**.

Example privacy scheme: hop-by-hop re-encryption and **pseudonyms** $E_{K_s}(\text{seq})$ that change with every packet. Then the IDS cannot tell who sent a packet to whom, whether a node sends too many packets, or whether Y forwarded X's packet.

Conversely, an IDS can hurt privacy: excluding suspicious nodes shrinks the **anonymity set**, and IDS traffic itself leaks identities and relations (so it must also be protected).

**Case study: periodic collection** (every node sends at a constant rate, with dummy packets if needed, encrypted hop by hop; this gives source unobservability against a global eavesdropper). Problem: the IDS is in the attacker's position, so drop, modification and injection go undetected. Benefit: it can still detect dead nodes and jamming. **Fix ("neighbourhood watch"):** SNEP-like keys and counters shared with neighbours, so parents and children overhear and can verify that a packet was forwarded unmodified (drop watch, modification watch).`,
    },
  ],
  flashcards: [
    { id: 'l09-c1', front: 'Three key differences of WSNs from classical networks (for crypto)?', back: 'Battery is the main resource (communication is expensive), nodes can be captured and all their keys extracted (no tamper resistance), links are temporary and the network often disconnected; neighbours are unknown before deployment.' },
    { id: 'l09-c2', front: 'Strong vs weaker attacker model in WSNs?', back: 'Strong: eavesdrops on everything and can also capture nodes (stronger than Dolev–Yao). Weaker: captures only a fraction of nodes and monitors only a fraction of links (especially shortly after deployment).' },
    { id: 'l09-c3', front: 'Why does a network-wide master key fail?', back: 'Capturing one node reveals the key and compromises the whole network.' },
    { id: 'l09-c4', front: 'Why do full pairwise keys fail?', back: 'Memory does not scale (N−1 keys per node), and keys from a captured node can be used anywhere after redeployment.' },
    { id: 'l09-c5', front: 'Why do TTP-based and PKC-based key establishment fail in WSNs?', back: 'TTP: multi-hop communication to the base station is energy-expensive and the network may be disconnected. PKC: heavy computation (ECDSA verification ~2.5 s), memory, energy, hard revocation.' },
    { id: 'l09-c6', front: 'SNEP properties?', back: 'Semantic security via a shared counter (not transmitted), authentication and integrity via an 8-byte MAC, weak freshness via counter order, low overhead; per-direction keys derived by a PRF.' },
    { id: 'l09-c7', front: 'How does µTESLA authenticate broadcasts with symmetric crypto?', back: md`A one-way key chain $K_{i-1}=F(K_i)$; messages in slot $i$ are MACed with $K_i$, which is disclosed later; receivers verify $F(K_i)=K_{i-1}$. Needs loose time synchronisation.` },
    { id: 'l09-c8', front: 'Eschenauer–Gligor scheme?', back: 'Each node gets a random key ring (e.g. 100) from a large pool (e.g. 10 000). Neighbours that share a key (birthday effect, ~60 %) set up a secure link.' },
    { id: 'l09-c9', front: 'How does the EG scheme fail under node capture?', back: 'Keys from captured nodes also appear in rings of uncaptured nodes, so links between non-captured nodes get compromised too.' },
    { id: 'l09-c10', front: 'What is key infection?', back: 'Link keys are exchanged in plaintext right after deployment. Under the weaker attacker model only a fraction is overheard; secrecy amplification then repairs links.' },
    { id: 'l09-c11', front: 'What is secrecy amplification?', back: 'A protocol run on top of established keys: a fresh key component is sent over a different (multi-hop) path and combined with the old key. A compromised link becomes secure if the new path is secure. It is preventive and needs no knowledge of which links are compromised.' },
    { id: 'l09-c12', front: 'PUSH vs PULL secrecy amplification?', back: 'PUSH: the link end generates a fresh value and sends it via neighbour(s) to the other end. PULL: an intermediate node generates the value and sends it to both ends.' },
    { id: 'l09-c13', front: 'Advantages of secrecy amplification?', back: 'Preventive (no detection), works in a partially compromised network, works with different key (pre-)distributions, keys only locally usable, can be automatically optimised.' },
    { id: 'l09-c14', front: 'Why do IDS and privacy mechanisms conflict?', back: 'The IDS links events (who sends what to whom); privacy hides these links (pseudonyms, re-encryption, dummy traffic). Also, IDS exclusions shrink anonymity sets and IDS traffic leaks relations.' },
  ],
  quiz: [
    { id: 'l09-q1', type: 'numeric', prompt: md`EG scheme: pool $P=10000$, ring $k=100$. Probability (2 decimals) that two nodes share at least one key?`, answer: 0.64, tolerance: 0.02, explanation: md`$1-\binom{9900}{100}/\binom{10000}{100}\approx0.636$.` },
    { id: 'l09-q2', type: 'mcq', prompt: 'Which key distribution approach fails completely after capture of a single node?', options: ['full pairwise keys', 'single network-wide master key', 'EG random key pre-distribution', 'PKI'], answer: 1, explanation: 'One captured node reveals the master key.' },
    { id: 'l09-q3', type: 'mcq', prompt: 'µTESLA achieves broadcast authentication through…', options: ['digital signatures on each packet', 'delayed disclosure of keys from a one-way key chain', 'a network-wide shared MAC key', 'public-key encryption'], answer: 1, explanation: 'Asymmetry from time (keys disclosed after use).' },
    { id: 'l09-q4', type: 'truefalse', prompt: 'Secrecy amplification requires knowing which links are compromised.', answer: false, explanation: 'It is preventive: old and new keys are combined everywhere.' },
    { id: 'l09-q5', type: 'mcq', prompt: 'The "weaker attacker model" assumes the attacker…', options: ['cannot capture any node', 'monitors only a fraction of the links (especially shortly after deployment)', 'has no access to the radio channel', 'knows the pre-distribution keys'], answer: 1, explanation: 'And captures only a fraction of nodes; the pre-distribution site is trusted.' },
    { id: 'l09-q6', type: 'multi', prompt: 'Why is PKC hard to use in WSNs?', options: ['high computation and energy cost', 'memory requirements', 'revocation is hard', 'it cannot authenticate nodes'], answer: [0, 1, 2], explanation: 'PKC would authenticate well; its cost is the problem.' },
  ],
  notes: md`**WSN:** cheap battery nodes (8-bit, ~1 kB RAM), $10^2$–$10^6$ nodes, random deployment, multi-hop. Differences: energy (communication expensive), **node capture** (no tamper resistance), temporary links / disconnected, unknown neighbours.
**Attacker:** classical = all traffic but nodes safe; WSN **strong** = + capture. **Weaker** (key infection): fraction of nodes captured, fraction of links monitored right after deployment.
**Fail:** master key (1 capture = all) · full pairwise (memory $N-1$; captured keys reusable) · TTP (multi-hop energy, disconnection) · PKC (ECDSA ~2.5 s, memory, revocation).
**SNEP:** shared counter (not sent) → semantic security, 8-B MAC, weak freshness, per-direction keys. **µTESLA:** key chain $K_{i-1}=F(K_i)$, MAC with $K_i$, disclose later, loose time sync, buffering.
**EG:** pool $P$, ring $k$; $p=1-\binom{P-k}{k}/\binom Pk$; 100/10 000 → ≈ 0.63. Capture → links of **other** nodes compromised. Memory vs security trade-off.
**Key infection:** plaintext key exchange after deployment. **Secrecy amplification:** fresh key over another path (PUSH: endpoint → via neighbour; PULL: neighbour → both), combine with the old key (secure if either path is); preventive, works with any distribution, local keys. 40 → 82 %, 60 → 97 %. Parameters optimised by **evolutionary algorithms** + simulator.
**IDS vs privacy:** IDS links events, privacy hides links (pseudonyms $E_{K_s}(\text{seq})$, hop-by-hop re-encryption, periodic collection with dummies). IDS shrinks the anonymity set, its traffic leaks. Neighbourhood watch: parents/children overhear (drop / modification watch).`,
};
