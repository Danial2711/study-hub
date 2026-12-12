import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l10: Topic = {
  id: 'l10',
  lecture: 10,
  tag: 'L10',
  examGroup: 'HW',
  title: 'Hardware security modules and security APIs',
  summary: md`Why secure hardware (banking, CAs); HSM architecture; physical, logical, environmental and operational security; tamper evidence/resistance/detection/response; security APIs (PKCS#11, CCA, MSCAPI); key hierarchies, key typing and separation, control vectors; API attacks: integrity of keys (known key, MITM, conjuring keys, 3DES key binding), parameter checking (decimalisation tables, PIN-block formats, EMV), policy (PKCS#11); web/cloud and mobile APIs; FIPS 140-1/2/3 levels.`,
  sections: [
    {
      id: 'why',
      title: 'Why and where secure hardware',
      kind: 'concept',
      importance: 'must',
      body: md`Keys and sensitive data on a general-purpose computer are exposed: privileged users read memory, memory is paged to disk, disks are backed up to unprotected storage, and secure deletion is hard. **HSMs** keep top-level keys inside a protected boundary and perform crypto there (and accelerate it).

Historical driver: **banking** (VISA's ATM network in the 70s). Banks cannot fully trust their own employees or customers, so PINs and keys must never appear in the clear. Later: **CAs** (protecting signing keys, enforcing access policies), anyone storing sensitive keys; today also **cloud HSMs** (AWS KMS / CloudHSM, Azure Key Vault).

Categories: multi-chip HSMs and coprocessors/accelerators (IBM 4758, SafeNet), single-chip devices (smartcards, TPM, iButton, RFID tags).

**Architecture:** like a normal computer plus physical protection (steel, epoxy, sensors), a **TRNG**, crypto coprocessors, **battery-backed NVRAM** for master keys, side-channel countermeasures, and **minimal I/O** (easier to verify).

**Top-level keys always stay inside the HSM.** Other keys may be stored outside, encrypted under them.`,
    },
    {
      id: 'security',
      title: 'Security categories, tamper protection',
      kind: 'definition',
      importance: 'must',
      body: md`- **Physical security:** barriers against physical access and attack.
- **Logical security:** access control, algorithms and protocols implemented in the HSM and exposed through its **API**.
- **Environmental security:** protection of the system's surroundings (guards, cameras, access policies).
- **Operational security:** secure operating and usage procedures.

**Tamper protection (four levels):**
1. **tamper evidence:** tampering leaves visible traces (seals, coatings);
2. **tamper resistance:** materials resist attack (epoxy, shielding), but only to a certain level;
3. **tamper detection:** sensors and meshes notice intrusion (also voltage and temperature);
4. **tamper response:** on detection, **destroy secrets** (zeroise memory).

**Logical security is the weak point:** the API is the only defined interface between host and HSM, and protocols are built from API calls. Economics favour supporting **many standards**, so APIs have hundreds of functions with many parameters, which leaves a huge space for mistakes. Attacks of interest here are physical, side-channel, and **attacks on and with the API** (not DoS).`,
    },
    {
      id: 'keys',
      title: 'Key hierarchies, typing, separation, control vectors',
      kind: 'concept',
      importance: 'must',
      body: md`**Key hierarchy:**
- **master (root) keys:** generated and stored inside the HSM, used and renewed rarely;
- **transport (session) keys:** encrypt operational keys; renewed per session;
- **operational (data) keys:** encrypt user data; renewed frequently.

**Why:** keys that are used often give the attacker more ciphertext, so their exposure is limited; HSM memory is limited; and usage limits apply to sensitive keys.

- **Implicit key typing:** the type follows from a mechanism (e.g. which register or which master-key variant decrypts it); using the wrong one gives garbage.
- **Rigorous key typing:** all metadata (usage) is bound to the key.
- **Key separation:** two keys that look alike (e.g. both 3DES) but serve different purposes must **not be usable in place of each other**, otherwise commands meant for one type compromise another.

**Control vectors (IBM CCA):** a 64-bit CV encodes the allowed usage. The key is stored encrypted under $KM\oplus CV$, and an import must present the correct CV in plaintext. A wrong CV decrypts to a different, useless key, so the type is cryptographically bound.`,
    },
    {
      id: 'api1',
      title: 'API attacks I: integrity of keys',
      kind: 'concept',
      importance: 'must',
      body: md`**Known-key attack (Visa Security Module):** a terminal master key is entered in parts under **dual control**: $\text{CombineKeyParts}(E_{KM}(K_1),E_{KM}(K_2))=E_{KM}(K_1\oplus K_2)$. **Flaw:** nothing stops entering the same part twice → $E_{KM}(K_1\oplus K_1)=E_{KM}(0)$, a **known terminal key**. With it, an insider exports the PIN derivation key and can compute the PIN for any account number (PAN).

**"Two-time type" attack (VSM):** types are separated by different master keys, but the **PIN derivation key and terminal keys share one type**. InsertKey(PAN) gives $E_{KM_C}(\text{PAN})$; ReEncrypt to "terminal key" $KPD$ gives $E_{KPD}(\text{PAN})$ = **the PIN**. Lesson: **encrypted data can still be sensitive**, and key types must be separated.

**Meet-in-the-middle key search:** HSMs generate keys quickly and without limits, and single DES keys are short. Generate $2^{16}$ keys, have each encrypt the same test vector, then brute-force: each trial key is compared against **all** $2^{16}$ ciphertexts, so the expected work is $2^{56}/2^{16}=2^{40}$ to hit one of them. Due to poor type separation, 8 of 9 VSM key types were attackable. On the Prism HSM even the master key fell (a test vector is returned after each key-part load, with no limit on attempts).

**Conjuring keys from nowhere:** feed a random "encrypted key"; it decrypts to a random key, which passes the parity check with probability $2^{-8}$ (DES) or $2^{-16}$ (2-key 3DES). The attacker now has an unknown but valid key, a building block for further attacks. Fix: key formats with checksums or MACs and timestamps.

**3DES key binding (IBM 4758 CCA):** the halves of 2-key 3DES keys were not bound together. Generate many keys with equal halves (effectively single DES), crack one with MITM ($2^{41}$), then **swap halves** to build new keys: an export key you know (to export everything), or a key with one known half (search space $2^{112}\to2^{56}$).`,
    },
    {
      id: 'api2',
      title: 'API attacks II: PIN processing and parameters',
      kind: 'concept',
      importance: 'must',
      body: md`**IBM 3624 PIN derivation:** encrypt the validation data (PAN) under the PIN derivation key, take 4 hex digits, **decimalise** with a table (e.g. 0123456789012345, mapping A–F to digits) → natural PIN (IPIN). With **offset**: customer PIN = IPIN + offset (digit-wise mod 10), and the offset is public (stored on the card). Verification computes the PIN inside the HSM and compares it with the decrypted encrypted PIN block (EPB). The clear PIN is never a parameter.

**Decimalisation table attack:** the **table is an unchecked parameter** of the verify function.
- With a known EPB for PIN 0000: use tables $D_i$ that map only digit $i$ to 1 and everything else to 0. Verification against 0000 **succeeds iff digit $i$ is not in the PIN**. Ten calls reveal **which digits occur** (worst case: the PIN space drops from $10^4$ to 36).
- Without a known PIN, on a real customer EPB: tables $D_i$ change digit $i$ to $i-1$; adjusting the offset one position at a time shows where each digit sits. About **6 calls** per 4-digit PIN with distinct digits (≈ 15 on average).

**PIN block formats and code-book attacks:** the PIN is padded before 3DES ECB encryption: ECI-2 (PIN + random), Visa-3 (PIN, F, fill), **ANSI X9.8**: $P_1\oplus P_2$ with $P_1$ = 0, length, PIN, F…F and $P_2$ = 0000 + PAN digits.
- **ANSI X9.8 attack:** the PAN is an attacker-supplied parameter. Changing a PAN digit by $x$ XORs $x$ into the extracted PIN digit, and extraction **fails if a digit exceeds 9**. Pass/fail patterns over $x=0..15$ narrow each attacked digit to a pair $\{p,p\oplus1\}$. Only the last 2 digits are directly reachable: $10^4\to400$; with format tricks, all digits.

**EMV secure messaging (CCA):** key export into a message template at an **offset pointer that need not be block-aligned**; ECB/CBC ciphertexts can be **truncated**. Place a key so that one unknown key byte falls into an otherwise known block, compare with 256 encrypted guesses → one byte per 256 queries, the whole $k$-byte key in $k\cdot256$ queries.

**PKCS#11 (policy not enforced; designed for single-user tokens):**
- **key separation:** one key with both "wrap" and "decrypt" attributes → wrap a sensitive key, then decrypt the wrapped blob → the clear key;
- **weaker algorithm:** wrap a strong key under a 40-bit RC2 or 56-bit DES key and brute-force;
- **3DES key binding:** halves exported separately;
- **related keys:** $K_2=(K_A\oplus\Delta,K_B,K_C)$, so the 3DES layers cancel down to a single DES-like problem;
- **reduced key space:** C_DeriveKey extracts a 40-bit sub-key → brute force, then the rest of the DES key;
- **public-key:** small exponent without padding, Trojan public key / wrapped key attacks, private key modification.
- Formal verification finds pure API attacks (Graham Steel).`,
      formulas: [
        { id: 'mitm-hsm', name: 'Parallel key search against many targets', tex: md`\text{work}\approx\frac{2^{k}}{t}`, symbols: [{ sym: 'k', meaning: 'key length (56 for DES)' }, { sym: 't', meaning: 'number of target ciphertexts of the same plaintext (2^16)' }], intuition: 'Each trial key is checked against all t stored ciphertexts at once, so hitting any one of the t keys is t times easier.', pitfalls: md`$2^{56}/2^{16}=2^{40}$: feasible. Defence: limit key generation, longer keys, real type separation.` },
      ],
    },
    {
      id: 'fips',
      title: 'New challenges; FIPS 140',
      kind: 'concept',
      importance: 'understand',
      body: md`**New challenges:** multi-party web and cloud APIs (Cashier-as-a-Service: logic flaws between shopper, merchant and payment provider let attackers shop for free, because each party has only a partial view); cloud HSMs; smartphone security APIs (apps misuse crypto primitives even with a correct CryptoAPI); portable HSMs (YubiHSM 0.9.8 API attacks leaked keys from AEAD blobs via ECB encrypt and AEAD generation commands).

**FIPS 140-1 (1994) / 140-2 (2001):** 11 requirement areas (module specification, ports and interfaces, roles and authentication, physical security, operational environment, key management, mitigation of other attacks…), rated to **4 levels**:
1. **Level 1:** no physical security required (e.g. software crypto);
2. **Level 2:** **tamper evidence**, role-based authentication, OS evaluated under Common Criteria;
3. **Level 3:** **tamper detection and response**, identity-based authentication;
4. **Level 4:** protection against **environmental failures** (voltage, temperature), complete envelope (e.g. IBM 4758).

**FIPS 140-3** (approved 2019): references **ISO/IEC 19790** (requirements) and **ISO/IEC 24759** (testing). Changes: **non-invasive attack mitigation** (SPA/DPA, timing), stronger self-tests (including continuous RNG and fault tests), degraded mode, control-output interface, lifecycle assurance. The software-module level is limited.

**Conclusions:** dedicated hardware has limited functionality, so it is easier to verify and faster, but anything can be reverse-engineered; the goal is to **raise the attack cost**. Banking APIs were very weak against insiders, and many standards cause errors. Certification takes time and its results need careful interpretation.`,
    },
  ],
  flashcards: [
    { id: 'l10-c1', front: 'Why are keys on a general-purpose computer vulnerable?', back: 'Privileged users can read memory, memory is paged to disk, disks get backed up insecurely, secure deletion is hard.' },
    { id: 'l10-c2', front: 'Four categories of HSM security?', back: 'Physical, logical (access control, algorithms, API), environmental (guards, cameras), operational (procedures).' },
    { id: 'l10-c3', front: 'Tamper evidence vs resistance vs detection vs response?', back: 'Evidence: visible traces. Resistance: hard to penetrate. Detection: sensors notice intrusion. Response: zeroise secrets on detection.' },
    { id: 'l10-c4', front: 'Key hierarchy in an HSM and why?', back: 'Master keys (inside, rarely used) → transport/session keys → operational/data keys (frequent). Limits ciphertext exposure of valuable keys and needs little HSM memory.' },
    { id: 'l10-c5', front: 'What is key separation?', back: 'Keys that look alike but have different purposes must not be usable in place of each other, so commands for one key type cannot compromise another.' },
    { id: 'l10-c6', front: 'How do IBM CCA control vectors bind key type?', back: md`The key is encrypted under $KM\oplus CV$; using a wrong CV decrypts to a different key, so usage restrictions are cryptographically enforced.` },
    { id: 'l10-c7', front: 'VSM known-key attack?', back: md`CombineKeyParts with the same part twice: $E_{KM}(K_1\oplus K_1)=E_{KM}(0)$, a known terminal key → export the PIN derivation key → compute any PIN.` },
    { id: 'l10-c8', front: 'VSM "two-time type" attack?', back: md`The PIN derivation key and terminal keys share a type: InsertKey(PAN) = $E_{KM_C}$(PAN), ReEncrypt under KPD → $E_{KPD}$(PAN) = PIN.` },
    { id: 'l10-c9', front: 'Meet-in-the-middle attack on HSM key generation?', back: md`Generate $2^{16}$ keys encrypting the same test vector; brute-force DES comparing against all of them → about $2^{40}$ work to recover one key (usable due to poor type separation).` },
    { id: 'l10-c10', front: 'Conjuring keys from nowhere?', back: md`Submit a random "encrypted key"; it decrypts to a random key with valid parity with probability $2^{-8}$ (DES) / $2^{-16}$ (3DES-2): an unknown but valid key for further attacks. Fix: integrity-protected key formats.` },
    { id: 'l10-c11', front: '3DES key binding attack?', back: 'The halves of 2-key 3DES are not bound: crack keys with equal halves (single-DES strength) and swap halves to build known export keys or keys with one known half (2^112 → 2^56).' },
    { id: 'l10-c12', front: 'IBM 3624 offset PIN verification?', back: 'Encrypt the PAN under the PIN derivation key, truncate to 4 hex digits, decimalise with a table → IPIN; customer PIN = IPIN + public offset (mod 10 per digit); compare with the decrypted PIN block.' },
    { id: 'l10-c13', front: 'Decimalisation table attack (with known PIN 0000 EPB)?', back: 'Use tables mapping only digit i to 1: verification against 0000 succeeds iff i is not in the PIN. 10 calls reveal the PIN digits (space 10^4 → ≤ 36).' },
    { id: 'l10-c14', front: 'ANSI X9.8 PIN block and its attack?', back: md`CPB = $P_1\oplus P_2$ (PIN block XOR PAN block). The PAN is an attacker parameter: changing a PAN digit XORs into a PIN digit; extraction fails for digits > 9 → pass/fail patterns leak digits ($10^4\to400$ for the last two).` },
    { id: 'l10-c15', front: 'Three major classes of crypto API problems?', back: 'Insufficient integrity of keys (key parts, MITM, conjuring keys, 3DES binding), insufficient checking of function parameters (decimalisation tables, PIN block formats, EMV), insufficient policy enforcement (PKCS#11).' },
    { id: 'l10-c16', front: 'PKCS#11 key separation attack?', back: 'A key with both wrap and decrypt attributes: wrap a sensitive key, then decrypt the wrapped blob as data → clear key.' },
    { id: 'l10-c17', front: 'FIPS 140-2 levels 1–4?', back: '1: no physical security. 2: tamper evidence, role-based authentication. 3: tamper detection/response, identity-based authentication. 4: environmental failure protection, complete envelope.' },
    { id: 'l10-c18', front: 'What did FIPS 140-3 change?', back: 'It references ISO/IEC 19790 / 24759; adds non-invasive attack (SPA/DPA, timing) requirements, stronger self-tests, degraded mode, lifecycle assurance.' },
    { id: 'l10-c19', front: 'Why are HSM APIs so error-prone?', back: 'Economics: many supported standards and backward compatibility (DES, RC2) → hundreds of functions with many parameters; attacks combine harmless-looking calls.' },
  ],
  quiz: [
    { id: 'l10-q1', type: 'numeric', prompt: md`An attacker makes an HSM generate $2^{16}$ DES keys that encrypt the same test vector. Expected brute-force work exponent ($\log_2$) to recover one of them?`, answer: 40, explanation: '2^56 / 2^16 = 2^40.' },
    { id: 'l10-q2', type: 'mcq', prompt: 'Entering the same key part twice into CombineKeyParts yields…', options: ['a random key', md`$E_{KM}(0)$, a known key`, 'an error', 'the master key'], answer: 1, explanation: 'K ⊕ K = 0.' },
    { id: 'l10-q3', type: 'mcq', prompt: 'Which FIPS 140-2 level first requires tamper detection and response?', options: ['Level 1', 'Level 2', 'Level 3', 'Level 4'], answer: 2, explanation: 'Level 2 = evidence, Level 3 = detection/response.' },
    { id: 'l10-q4', type: 'numeric', prompt: 'A random 8-byte value is decrypted as a DES key with odd parity per byte. Probability it passes the parity check: 1/2^x. x = ?', answer: 8, explanation: 'Each of the 8 bytes has correct parity with probability ½.' },
    { id: 'l10-q5', type: 'mcq', prompt: 'The decimalisation table attack exploits…', options: ['weak DES keys', 'an unchecked function parameter of PIN verification', 'a timing leak', 'a hash collision'], answer: 1, explanation: 'The table is supplied by the caller.' },
    { id: 'l10-q6', type: 'truefalse', prompt: 'Data encrypted under an HSM key is never sensitive, so re-encryption functions need no restrictions.', answer: false, explanation: 'Two-time type attack: E_KPD(PAN) is the PIN.' },
    { id: 'l10-q7', type: 'mcq', prompt: 'Which item is NOT a tamper-protection category?', options: ['evidence', 'resistance', 'response', 'repudiation'], answer: 3, explanation: 'Evidence, resistance, detection, response.' },
    { id: 'l10-q8', type: 'numeric', prompt: 'Worst-case size of the remaining 4-digit PIN space after the decimalisation-table digit-discovery attack (three distinct digits)?', answer: 36, explanation: 'Slide value: 10^4 → 36.' },
  ],
  notes: md`**Why HSM:** keys on PCs leak (memory, paging, backups, deletion). Banking (ATM, PINs; insiders), CAs, cloud KMS. Architecture: shielding, sensors, TRNG, crypto coprocessors, battery NVRAM, minimal I/O. **Top-level keys never leave.**
**Security:** physical · logical (API!) · environmental · operational. **Tamper:** evidence → resistance → detection → response (zeroise). APIs: many standards → hundreds of functions → errors.
**Hierarchy:** master (inside, rare) → transport/session → operational/data. **Typing:** implicit vs rigorous; **separation** (same form, different purpose ≠ interchangeable). **Control vector**: key under $KM\oplus CV$.
**API attacks — key integrity:** VSM **known key** (part twice → $E_{KM}(0)$ → export PIN key). **Two-time type** (InsertKey(PAN), ReEncrypt → $E_{KPD}$(PAN) = PIN; encrypted data still sensitive). **MITM search** $2^{16}$ keys → $2^{56-16}=2^{40}$. **Conjuring keys** (random blob; parity $2^{-8}$ / $2^{-16}$). **3DES binding** (swap halves; $2^{112}\to2^{56}$; $2^{41}$ MITM).
**Parameters:** IBM 3624: $E_{KPD}$(PAN) → 4 hex → decimalise → IPIN; PIN = IPIN + offset. **Dec. table attack**: $D_i$ (only digit $i$→1) vs EPB(0000) → digits present ($10^4\to36$); without known PIN ~6 calls. PIN blocks ECI-2, Visa-3, **ANSI X9.8** = $P_1\oplus P_2$ (PAN) → modify a PAN digit, digit > 9 fails → $10^4\to400$. **EMV** non-aligned offset + truncation → $k\cdot256$ queries.
**Policy (PKCS#11):** wrap + decrypt on one key; weak RC2/DES wrapping; related 3DES keys; C_DeriveKey 40-bit; small $e$ no padding, Trojan key. Formal verification.
**New:** CaaS logic flaws, cloud HSM, mobile APIs, YubiHSM. **FIPS 140-2:** L1 none · L2 tamper evidence + role auth · L3 detection/response + identity auth · L4 environmental failure protection. **140-3** (2019): ISO 19790/24759, non-invasive (SPA/DPA) requirements, self-tests, degraded mode. HW raises attack cost; not absolute security.`,
};
