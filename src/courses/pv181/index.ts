import type { Course } from '../../platform/types';
import { examGroups, exerciseCategories, schedule, examInfo } from './meta';
import { topics } from './topics';
import { exercises } from './exercises';

const course: Course = {
  id: 'pv181',
  code: 'PV181',
  title: 'Practical Security & Applied Cryptography (seminar)',
  university: 'Faculty of Informatics, Masaryk University',
  term: 'Autumn 2026',
  description: 'Hands-on seminar: crypto libraries in C (OpenSSL 3, libsodium, libgcrypt) — RNG, hashes, HMAC, PBKDF, symmetric and authenticated encryption, BIO, TLS, keys — plus RNG, ASN.1, asymmetric crypto, standards and supply-chain security.',
  examGroups,
  exerciseCategories,
  exerciseUnits: 'topic',
  topics,
  exercises,
  schedule,
  examInfo,
  mockExam: {
    minutes: [60, 90],
    autoPerGroup: 1,
    writtenPerGroup: 0,
    instructions:
      'Simulates the crypto-libraries midterm: API/semantics questions first, then one bug hunt, one program to write and one short explanation. Work **offline**: write the program in a real file and compile it with `gcc -Wall -Wextra … -lcrypto` (or `-lsodium`), then grade yourself against the rubric. The real midterm is graded out of 10 points.',
    blueprint: [
      { kind: 'auto', id: 'A', title: 'API & semantics', count: 10, points: 1 },
      { kind: 'written', id: 'B', title: 'Find the bugs', count: 1, points: 10, category: 'bugs' },
      { kind: 'written', id: 'C', title: 'Write the program', count: 1, points: 15, category: 'code' },
      { kind: 'written', id: 'D', title: 'Explain', count: 1, points: 5, category: 'explain' },
    ],
  },
};

export default course;
