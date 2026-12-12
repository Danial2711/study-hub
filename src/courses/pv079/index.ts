import type { Course } from '../../platform/types';
import { examGroups, exerciseCategories, schedule, examInfo } from './meta';
import { topics } from './topics';
import { exercises } from './exercises';
import { APPENDIX } from './notes';

const course: Course = {
  id: 'pv079',
  code: 'PV079',
  title: 'Applied Cryptography',
  university: 'Faculty of Informatics, Masaryk University',
  term: 'Autumn 2026',
  description:
    'RNGs, block and stream ciphers, modes and padding, hash functions, MACs and AEAD, RSA/ECC/DSA, protocols and key establishment, PKI and Kerberos, side channels, generic cryptanalysis, HSMs and security APIs, smartcards, wireless sensor networks; exam-focused with printable open-book notes.',
  examGroups,
  exerciseCategories,
  exerciseUnits: 'topic',
  topics,
  exercises,
  schedule,
  examInfo,
  printDiagrams: () => import('./diagrams').then((m) => m.printDiagrams),
  notesAppendix: APPENDIX,
  mockExam: {
    minutes: [55, 90],
    autoPerGroup: 1,
    writtenPerGroup: 0,
    instructions:
      'Simulates the PV079 written exam: **open questions only**, 50 points in **55 minutes**, split into sub-questions (≈ 4 minutes each). Write your answers **on paper** with your printed notes allowed but no devices, then grade yourself strictly against the rubric: answer **exactly what is asked**, briefly and specifically. Extra true facts earn nothing. The real exam has 4–5 questions; here there are five 10-point questions, one of each type (principles, compare, protocol/attack, calculation, practical choice), drawn across the topics. The grade estimate uses the course scale (A ≥ 90 % … E ≥ 50 %) applied to the exam alone.',
    blueprint: [
      { kind: 'written', id: 'Q1', title: 'Principles & definitions', count: 1, points: 10, category: 'principles' },
      { kind: 'written', id: 'Q2', title: 'Compare / contrast', count: 1, points: 10, category: 'compare' },
      { kind: 'written', id: 'Q3', title: 'Protocol & attack assessment', count: 1, points: 10, category: 'protocol' },
      { kind: 'written', id: 'Q4', title: 'Calculation', count: 1, points: 10, category: 'calc' },
      { kind: 'written', id: 'Q5', title: 'Practical choice', count: 1, points: 10, category: 'apply' },
    ],
    gradeScale: [
      { label: 'A', minPercent: 90 },
      { label: 'B', minPercent: 80 },
      { label: 'C', minPercent: 70 },
      { label: 'D', minPercent: 60 },
      { label: 'E', minPercent: 50 },
    ],
  },
};

export default course;
