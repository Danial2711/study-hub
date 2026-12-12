import type { ExamGroup, ExerciseCategory, ScheduleItem } from '../../platform/types';
import { md } from './md';

/** Exam groups follow the course topics listed on the official exam slides (lectures 1–12 + assignments). */
export const examGroups: ExamGroup[] = [
  { id: 'RNG', label: 'RNG', title: 'Random number generation', description: 'TRNG, entropy, conditioning, entropy pools, (CS)PRNGs, Fortuna, DRBGs, RNG failures, statistical testing.' },
  { id: 'SYM', label: 'Sym', title: 'Block & stream ciphers, modes, padding', description: 'Confusion/diffusion, SPN vs Feistel, DES/3DES, AES vs Rijndael, key sizes, modes of operation, IV/nonce rules, padding, LFSRs, ChaCha20.' },
  { id: 'HASH', label: 'Hash', title: 'Hash functions, MACs, AEAD', description: 'Preimage/second-preimage/collision resistance, birthday bound, Merkle–Damgård vs sponge, length extension, CBC-MAC/CMAC, HMAC, EtM/MtE/E&M, AEAD.' },
  { id: 'PKC', label: 'PKC', title: 'Public-key crypto & signatures', description: 'RSA (keygen, CRT, padding, attacks), primality, key sizes, ECC, DSA/ECDSA, signature types.' },
  { id: 'PROT', label: 'Prot', title: 'Protocols, key establishment, PKI', description: 'Entity authentication, nonces/timestamps, key transport vs agreement, DH + MITM, PFS, key confirmation, non-repudiation, EKE, certificates, CRL/OCSP, Kerberos.' },
  { id: 'ATT', label: 'Attacks', title: 'Cryptanalysis & side channels', description: 'Attack models, brute force, pre-computation, Hellman/rainbow tables, TMTO, meet-in-the-middle, linear/differential and slide attacks; timing, SPA, DPA, CPA, EM.' },
  { id: 'HW', label: 'HW', title: 'HSMs, security APIs & smartcards', description: 'Tamper protection, key hierarchies and typing, API attacks (key parts, decimalisation table, PIN blocks), FIPS 140, secure elements, trusted vs trustworthy, threshold signatures.' },
  { id: 'WSN', label: 'WSN', title: 'Wireless sensor networks & privacy', description: 'Constraints and attacker models, why classical key distribution fails, SPINS (SNEP, µTESLA), probabilistic key pre-distribution, key infection, secrecy amplification, IDS vs privacy.' },
  { id: 'ASG', label: 'HW1–5', title: 'Assignments', description: 'Concepts behind the assignments (exam questions may be based on them): Keccak with zero capacity, Merkle/Lamport signatures, ECDSA timing leak, CBC padding oracle.' },
];

/** The question types listed on the official exam slides, merged into five categories. */
export const exerciseCategories: ExerciseCategory[] = [
  { id: 'principles', label: 'Principles & definitions', description: 'Why a design choice exists (e.g. session keys, hybrid encryption), definitions, security properties and what they are needed for.' },
  { id: 'compare', label: 'Compare / contrast', description: 'Explain the difference between two concepts, schemes or modes (e.g. key transport vs key agreement).' },
  { id: 'protocol', label: 'Protocol & attack assessment', description: 'Find the applicable attack (replay, MITM, reflection, oracle…) on a protocol or construction and fix it; attacker models and assumptions.' },
  { id: 'calc', label: 'Calculations & formulas', description: 'Security levels, entropy, attack complexity, birthday bounds, toy RSA, mode equations, error propagation.' },
  { id: 'apply', label: 'Practical choice', description: 'Choose a suitable construction for a scenario and justify it.' },
];

export const schedule: ScheduleItem[] = [{ date: '2026-12-14', label: 'PV079 final exam (written, open book)', kind: 'exam' }];

export const examInfo = md`**Final exam: Monday 14 Dec, written, 55 minutes, 50 points** (half of the course grade, the five assignments are the other half; A ≥ 90 %, B ≥ 80 %, C ≥ 70 %, D ≥ 60 %, E ≥ 50 %).

- **4–5 questions**, each split into sub-questions: **10–15 sub-questions in total**, points according to complexity (≈ 4 min per sub-question!).
- **All topics** may appear. The questions are based on the **lectures, the Handbook of Applied Cryptography and the assignments**.
- **Open book:** books, slides, your own notes, as long as they are on **paper** (printouts are fine). **Devices are not allowed.** → print the **Exam notes** page (two columns, small type) and the slides you want.
- Question types: reasons behind design choices (session keys, hybrid encryption), definitions, **compare/contrast**, security properties and why they are needed, **protocol assessment** (replay, MITM + fixes), attacker models, **calculations** (security level, entropy, attack complexity), mode formulas, choosing a suitable construction.
- Questions are in English; answers in English, Czech or Slovak.

**How answers are graded:** short and straight to the point; **answer exactly what is asked** (no points for other true facts; "difference between AES and Rijndael" is graded on the block size, not on the key sizes they share); specific, not vague; readable.

**2-day plan:**
1. **Today (Sat):** read the lessons in this order: Protocols (L06, L07) → Hash/MAC/AEAD (L04) → Block ciphers & modes (L02) → PKC (L05). After each one, do its flashcards and 2–3 exercises **in writing**, with a 4-minute limit per sub-question.
2. **Sun morning:** RNG (L01), Cryptanalysis (L11), Side channels (L08), Assignments recap. **Sun afternoon:** HSM (L10), Smartcards (L12), WSN (L09), Stream ciphers (L03). Then **print the Exam notes**, check them and add handwritten margin notes.
3. **Sun evening:** one full **mock exam** (55 min), graded strictly against the rubric. Then redo the weakest group's exercises.
4. **Mon morning:** flashcards "due" + skim the notes. Don't learn anything new.

The stream-cipher lesson (L03) is written from HAC ch. 6 and general knowledge, because the uploaded "stream ciphers" slides are a copy of the block-cipher deck.`;
