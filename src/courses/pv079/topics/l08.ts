import type { Topic } from '../../../platform/types';
import { md } from '../md';

export const l08: Topic = {
  id: 'l08',
  lecture: 8,
  tag: 'L08',
  examGroup: 'ATT',
  title: 'Side-channel analysis: timing, SPA, DPA, CPA, EM',
  summary: md`Black-box vs grey-box attackers; timing attacks (early-exit PIN check, cache timing on AES tables, square-and-multiply); CMOS power leakage and the Hamming weight / distance models; SPA; DPA with difference of means; CPA with Pearson correlation; EM and exotic channels; countermeasures. *(The deck is from 2025; the content is the same as the 2026 lecture.)*`,
  sections: [
    {
      id: 'model',
      title: 'Black box vs grey box',
      kind: 'definition',
      importance: 'must',
      body: md`**Black box:** the attacker sees only inputs and outputs (plaintext/ciphertext) of the keyed function. This is classical cryptanalysis.
**Grey box:** the attacker also observes **leakage**, an unintended physical signal correlated with internal computations: execution time, power consumption, EM emission, sound, light, cache state.

> Security in the black-box model does **not** imply security in the grey-box model: side channels attack the **implementation**, not the algorithm.

Implementation attacks: **passive** (side channels) vs **active** (fault injection: glitches, lasers, EM pulses); invasive vs non-invasive. They are especially relevant for embedded devices and smartcards (the attacker holds the device). Real cases: TPM-FAIL, Minerva (2019), LadderLeak (2020), EUCLEAK (2024, Infineon ECDSA in YubiKeys), ROCA (2017, a key-generation flaw).`,
    },
    {
      id: 'timing',
      title: 'Timing attacks',
      kind: 'concept',
      importance: 'must',
      body: md`**Early-exit PIN comparison:** checking digit by digit and returning at the first mismatch makes the run time grow with the number of correct leading digits. The attacker finds the PIN **digit by digit**: at most $10\cdot4=40$ tries instead of $10^4$. The same happens with memcmp on MACs or passwords. **Fix:** constant-time comparison (always compare all bytes, accumulate differences with OR, no early return).

**Cache timing on AES:** table-based AES looks up $T[x\oplus k]$. Which cache line is accessed depends on the key, and hits and misses take different time. Attacks: Bernstein 2005 (remote), Prime+Probe, Flush+Reload. **Fix:** AES-NI, bitslicing, constant-time code without secret-dependent memory access.

**Square-and-multiply (RSA, Kocher 1996):** a multiply only for 1-bits of the exponent → the total time (and the timing of each step) reveals $d$. **Fix:** Montgomery ladder / always-multiply, blinding.

Timing attacks are easy to measure, **work remotely**, and apply to symmetric and asymmetric crypto. Speculative-execution attacks (Spectre, Meltdown, Foreshadow, RIDL, ZombieLoad) leak data through cache timing after transient execution.`,
      formulas: [
        { id: 'pin-timing', name: 'Guessing cost: brute force vs leaking comparison', tex: md`\text{brute force: }b^{n}\qquad\text{early-exit leak: }\le b\cdot n`, symbols: [{ sym: 'b', meaning: 'alphabet size (10 for digits, 256 for bytes)' }, { sym: 'n', meaning: 'length (digits/bytes)' }], intuition: 'The leak turns one big search into n small independent searches (divide and conquer), as in DPA key-byte recovery.', pitfalls: 'Noise means that each guess has to be measured many times, but the complexity stays linear in n.' },
      ],
    },
    {
      id: 'power',
      title: 'Power consumption: leakage models, SPA',
      kind: 'concept',
      importance: 'must',
      body: md`CMOS circuits draw **dynamic power** when bits switch: $P_{dyn}=C\,V_{DD}^2\,P_{0\to1}\,f$. The consumption depends on the data and instructions processed.

**Leakage models:**
- **Hamming distance** $HD(v_0,v_1)=HW(v_0\oplus v_1)$: the number of bit flips when a register is overwritten. Typical for **hardware** (FPGA, ASIC).
- **Hamming weight** $HW(v)$: e.g. a value moved over a bus that was precharged to 0. Typical for **software** on microcontrollers (AVR, ARM).

Measurement: a shunt resistor or current probe and an oscilloscope; physical proximity is needed.

**SPA (simple power analysis):** one or a few traces, read by eye or with simple processing. It reveals instruction-dependent behaviour: the number of rounds (key length), memory accesses, **the RSA/ECC key in a naive square-and-multiply or double-and-add** (a "multiply" or "add" is visible as a different pattern), and whether CRT is used.`,
    },
    {
      id: 'dpa',
      title: 'DPA and CPA',
      kind: 'concept',
      importance: 'must',
      body: md`**DPA assumption:** there is a **sensitive intermediate value** that depends on something **known** (the plaintext) and a **small part of the key** (e.g. 8 bits, so it can be enumerated). Divide and conquer: recover the key byte by byte ($16\cdot2^8$ guesses instead of $2^{128}$).

**Steps (common to DPA and CPA):**
1. choose the intermediate value, e.g. $v=\text{Sbox}(p\oplus k)$ for one key byte;
2. measure many traces (thousands to millions) with random **known** inputs and a **fixed** key;
3. for each key guess $k\in\{0..255\}$, predict $v$ for every trace;
4. map the predictions to hypothetical leakage with a model (one bit, HW or HD);
5. compare with the real traces statistically. The correct guess stands out.

**DPA with difference of means (Kocher 1999):** split the traces by the predicted LSB of $\text{Sbox}(p\oplus k)$ into two groups, compute $\text{mean}_1-\text{mean}_0$ for each time sample. A peak appears only for the correct key guess (for wrong guesses the split is random).

**CPA (Brier et al. 2004):** use the HW of the whole predicted byte and compute the **Pearson correlation** between the predicted leakage and the measured power at each time sample:
$$\rho=\frac{\operatorname{cov}(L,HW(V_g))}{\sqrt{\operatorname{Var}(L)\operatorname{Var}(HW(V_g))}}$$
The key guess with the highest $|\rho|$ wins. CPA needs fewer traces than 1-bit DPA.

Further: higher-order attacks (against masking), template / profiled attacks and deep learning, combining channels, fault attacks (DFA).

**Countermeasures:** **hiding** (constant-time code, dual-rail logic, noise, shuffling, random delays) and **masking** (split secrets into random shares, so that every intermediate value is independent of the key). At the algorithm level: key updating / re-keying, blinding. Certification: FIPS 140-3 / Common Criteria include non-invasive attack testing.`,
      formulas: [
        { id: 'pearson', name: 'CPA distinguisher (Pearson correlation)', tex: md`\rho_{k}=\frac{\operatorname{cov}[L,\,HW(V_k)]}{\sqrt{\operatorname{Var}[L]\cdot\operatorname{Var}[HW(V_k)]}},\quad V_k=\text{Sbox}(p\oplus k)`, symbols: [{ sym: 'L', meaning: 'measured leakage (power) at one time sample over all traces' }, { sym: 'V_k', meaning: 'predicted intermediate value for key guess k' }], intuition: 'Only for the right key do the predicted Hamming weights move up and down together with the real power consumption.', pitfalls: 'It needs a correct leakage model and a fixed key with varying known inputs.' },
      ],
    },
    {
      id: 'em',
      title: 'EM and other channels',
      kind: 'concept',
      importance: 'understand',
      body: md`**Electromagnetic emanation:** a probe near the chip gives localised measurements (less interference than the global power trace), even through countermeasures that flatten the power signal. Micro-probes and **decapsulation** improve spatial resolution. It is the main channel for SoCs, FPGAs and contactless cards, and works up close or at a distance (TEMPEST).

**Exotic channels:** acoustic (the sound of CPUs or keyboards), **optical / photonic emission** (SRAM accesses emit photons; seeing which S-box table entry is accessed reveals $\text{Sbox}(p\oplus k)$ → the key), thermal, and the "melting snow" analogy (heat from hidden cannabis farms seen on roofs).

**Lesson:** a strong algorithm is worthless if its implementation leaks. Design for constant time and leakage resistance, and evaluate in the grey-box model.`,
    },
  ],
  flashcards: [
    { id: 'l08-c1', front: 'What is a side channel?', back: 'An unintended physical signal (time, power, EM, sound, light, cache state) that gives a blurry view of the internal computation of a device.' },
    { id: 'l08-c2', front: 'Black-box vs grey-box security?', back: 'Black box: only input/output (classical cryptanalysis). Grey box: plus leakage. Black-box security does not imply grey-box security.' },
    { id: 'l08-c3', front: 'Timing attack on an early-exit 4-digit PIN check: how many tries?', back: 'At most 10 per digit → ≤ 40 (vs 10^4), because each correct digit makes the check run longer.' },
    { id: 'l08-c4', front: 'Why does table-based AES leak through cache timing?', back: 'Lookups T[p ⊕ k] access cache lines depending on the key; hits and misses differ in time (Bernstein, Prime+Probe, Flush+Reload). Fix: AES-NI, bitslicing.' },
    { id: 'l08-c5', front: 'Why does square-and-multiply leak the exponent?', back: 'The multiply happens only for 1-bits, so the time and the power trace shape (SPA) reveal the bits. Fix: Montgomery ladder / always-multiply, blinding.' },
    { id: 'l08-c6', front: 'Hamming weight vs Hamming distance model?', back: md`HW($v$): leakage ∝ number of 1-bits (software, precharged bus). HD($v_0,v_1$) = HW($v_0\oplus v_1$): number of bit flips when a register is overwritten (hardware).` },
    { id: 'l08-c7', front: 'SPA vs DPA?', back: 'SPA: one or a few traces, visual or simple analysis of operation sequences. DPA: many traces + statistics on a predicted intermediate value; it works even when single traces are noisy.' },
    { id: 'l08-c8', front: 'The DPA assumption?', back: 'A sensitive intermediate value depends on known data (plaintext) and a small, enumerable part of the key (e.g. Sbox(p ⊕ k) for one key byte).' },
    { id: 'l08-c9', front: 'Steps of a CPA attack?', back: 'Choose the intermediate value → record traces with random known inputs and a fixed key → predict the value for all key guesses → leakage model (HW) → Pearson correlation with the traces → the highest correlation gives the key.' },
    { id: 'l08-c10', front: 'Difference-of-means DPA?', back: 'Partition the traces by the predicted bit (e.g. LSB of Sbox(p ⊕ k)) and subtract the mean traces. A peak appears only for the correct key guess.' },
    { id: 'l08-c11', front: 'Why does DPA reduce AES-128 key search from 2^128?', back: 'Divide and conquer: each key byte is attacked independently, 16 × 256 hypotheses.' },
    { id: 'l08-c12', front: 'Hiding vs masking countermeasures?', back: 'Hiding: make the leakage independent of the data or hard to align (constant time, dual-rail, noise, shuffling, random delays). Masking: split secrets into random shares so that intermediate values do not depend on the key (defeated only by higher-order attacks).' },
    { id: 'l08-c13', front: 'Advantage of EM over power measurements?', back: 'Localised probing of a specific chip area, less interference from other components, works on complex SoCs and contactless devices, can bypass power-flattening countermeasures.' },
    { id: 'l08-c14', front: 'Name four real-world side-channel / implementation attacks of recent years.', back: 'TPM-FAIL and Minerva (ECDSA nonce timing, 2019), LadderLeak (2020), EUCLEAK (Infineon ECDSA, 2024); ROCA (key generation, 2017).' },
  ],
  quiz: [
    { id: 'l08-q1', type: 'numeric', prompt: 'Maximum number of guesses to find a 4-digit PIN via an early-exit timing leak?', answer: 40, explanation: '10 per position × 4 positions.' },
    { id: 'l08-q2', type: 'mcq', prompt: 'Which leakage model is typical for software implementations on microcontrollers?', options: ['Hamming distance', 'Hamming weight', 'switching distance', 'temperature'], answer: 1, explanation: 'Values on a precharged bus → HW.' },
    { id: 'l08-q3', type: 'mcq', prompt: 'Which attack uses Pearson correlation between predicted Hamming weights and measured traces?', options: ['SPA', 'DPA (difference of means)', 'CPA', 'Fault attack'], answer: 2, explanation: 'Correlation Power Analysis (Brier et al. 2004).' },
    { id: 'l08-q4', type: 'truefalse', prompt: 'A cipher secure against linear and differential cryptanalysis is automatically secure against power analysis.', answer: false, explanation: 'Side channels target the implementation (grey box).' },
    { id: 'l08-q5', type: 'numeric', prompt: 'Number of key hypotheses tested in a byte-wise DPA on all of AES-128 (16 bytes × candidates)?', answer: 4096, explanation: '16 × 256 = 4096.' },
    { id: 'l08-q6', type: 'mcq', prompt: 'Which countermeasure splits every sensitive value into random shares?', options: ['shuffling', 'masking', 'constant-time comparison', 'noise generator'], answer: 1, explanation: 'Masking.' },
    { id: 'l08-q7', type: 'mcq', prompt: 'What can SPA typically reveal from a single trace?', options: ['the AES key byte by byte', 'the exponent bits of a naive square-and-multiply RSA', 'the plaintext of a TLS session', 'hash collisions'], answer: 1, explanation: 'Distinct square vs multiply patterns.' },
  ],
  notes: md`**Side channel**: unintended leakage (time, power, EM, sound, light, cache). **Black box** (I/O) vs **grey box** (+ leakage); black-box security ⇏ grey-box. Passive SCA vs active fault injection. Cases: TPM-FAIL, Minerva, LadderLeak, EUCLEAK, ROCA.
**Timing:** early-exit PIN/MAC compare → $\le b\cdot n$ guesses (4-digit PIN ≤ 40) → constant-time compare. Cache timing on AES T-tables (Bernstein, Prime+Probe, Flush+Reload) → AES-NI, bitslice. Square-and-multiply → ladder, blinding. Remote! Spectre/Meltdown.
**Power:** $P_{dyn}=CV_{DD}^2P_{0\to1}f$. Models: **HW** (SW, precharged bus), **HD** $=HW(v_0\oplus v_1)$ (HW register updates). **SPA**: 1–few traces → rounds, key length, RSA/ECC exponent bits, CRT use.
**DPA assumption:** intermediate value depends on known data + small enumerable key part ($\text{Sbox}(p\oplus k)$). Steps: choose $v$ → many traces (random known $p$, fixed $k$) → predict for all $k$ → model → statistics. **DoM** (Kocher 1999): split by predicted bit, mean difference peak. **CPA** (Brier 2004): Pearson $\rho=\text{cov}(L,HW)/\sqrt{\text{Var}\,\text{Var}}$, max $|\rho|$. Divide and conquer: $16\cdot256$.
**Countermeasures:** hiding (constant time, dual rail, noise, shuffling, delays), masking (shares; higher-order attacks), blinding, re-keying. **EM**: localised probe, decapsulation; SoCs, contactless. Optical emission (SRAM photons → S-box index), acoustic, thermal.`,
};
