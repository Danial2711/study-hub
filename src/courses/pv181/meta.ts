import type { ExamGroup, ExerciseCategory, ScheduleItem } from '../../platform/types';
import { md } from './md';

export const examGroups: ExamGroup[] = [
  { id: 'SC', label: 'Safe C', title: 'Writing crypto code in C safely', description: 'Return values, partial reads, wiping secrets, constant-time compare, compiler and analyzer checks, library landscape.' },
  { id: 'PRIM', label: 'Prims', title: 'RNG, hash, HMAC, PBKDF', description: 'The same primitives in libgcrypt, OpenSSL 3 (EVP, EVP_MAC, EVP_KDF, OSSL_PARAM) and libsodium.' },
  { id: 'ENC', label: 'Enc', title: 'Symmetric encryption & mode failures', description: 'EVP cipher API, length accounting, padding, key/IV sizes; ECB, CBC, XTS and CTR misuse.' },
  { id: 'AEAD', label: 'AEAD+', title: 'AEAD, BIO, TLS & keys', description: 'AES-GCM tag handling, libsodium AEAD, BIO chains, the TLS client, EC/Ed25519 keys and signatures.' },
  { id: 'EARLY', label: 'Earlier', title: 'Earlier seminars (not in this midterm)', description: 'RNG testing, ASN.1/DER, asymmetric crypto, supply chain, standards and key lengths, biometrics.', examinable: false },
];

export const exerciseCategories: ExerciseCategory[] = [
  { id: 'code', label: 'Write code', description: 'Write a small C program with OpenSSL 3 / libsodium / libgcrypt — the midterm format.' },
  { id: 'bugs', label: 'Find the bugs', description: 'Find and fix the bugs in a C snippet that uses a crypto library.' },
  { id: 'explain', label: 'Explain', description: 'Short written answer: why an API behaves as it does, what an attack exploits.' },
];

const S = (date: string, label: string): ScheduleItem => ({ date, label, kind: 'tutorial' });

/** Preliminary seminar schedule from the course organization slides (numbers in brackets = assignment). */
export const schedule: ScheduleItem[] = [
  S('2026-09-16', 'Basic crypto'),
  S('2026-09-23', 'RNG (assignment 1)'),
  S('2026-09-30', 'ASN.1'),
  S('2026-10-07', 'Asymmetric crypto (assignment 2)'),
  S('2026-10-14', 'Supply chain attacks'),
  S('2026-10-21', 'Standards (assignment 3)'),
  S('2026-11-04', 'Biometrics (assignment 4)'),
  S('2026-11-11', 'Crypto libs in C, part 1 (assignment 5)'),
  { date: '2026-11-18', label: 'Crypto libs in C, part 2 — MIDTERM (assignment 6)', kind: 'exam' },
  S('2026-11-25', 'Binary exploitation (assignment 7)'),
  S('2026-12-02', 'Crypto libs vs hardware attacks (assignment 8)'),
  S('2026-12-09', 'Post-quantum libraries'),
  S('2026-12-16', 'Java (assignment 9, date tentative)'),
];

export const examInfo = md`**Midterm on 18 Nov (crypto libraries in C).** Hint given in class: expect something **similar to seminar 1 Task 10** — AES-GCM file encryption with the nonce and AAD stored in the file, an error on AAD mismatch, and streaming for files larger than RAM — but in C with OpenSSL EVP. That is exercise **P0** here: do it first. It runs on the lab computers with access to IS only (no GitLab/web). Midterms are worth 10 points, are written *during* the seminar after a short intro (deadline = end of the seminar) and are submitted to IS as code + a short write-up. Expect **no Internet** and individual work only — so the API has to be in your head, or findable offline:

- OpenSSL man pages (if installed): \`man EVP_EncryptInit\`, \`man EVP_MAC\`, \`man EVP_KDF-PBKDF2\`, \`man EVP_CIPHER-AES\`, \`apropos EVP_\` — the EXAMPLES section of each page is gold
- the headers: \`grep -n "EVP_CIPHER_get" /usr/include/openssl/evp.h\`, \`/usr/include/sodium/*.h\`
- your seminar examples (\`make clean; make\`) — know where each one is.

**Plan for today (≈ 5 h):**
1. **Primitives** lesson + flashcards (API names, return conventions) — 45 min.
2. **Symmetric encryption** lesson: length accounting, padding, mode failures — 60 min.
3. **AEAD/BIO/TLS/keys** lesson — 45 min.
4. **Safe C** lesson (error handling, wiping, constant-time) — 30 min.
5. Write **P0** (GCM file encryption) **on your machine without looking**, then P9, P5 and P2; compile with \`-Wall -Wextra\` and compare with the solutions — 90 min.
6. One **mock midterm** (60 min) + a final flashcard pass.

**Course grading:** 3 graded homeworks (30) + 3 midterms (30) + exam (35) + seminar preparation/activity (0.5 per seminar, max 5) = 100. Credit (Z) ≥ 50, colloquium ≥ 65; at most 2 absences.

Everything here targets OpenSSL **3.x** (what the seminar uses); where OpenSSL 4 behaves differently it is noted.`;
