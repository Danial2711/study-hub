/**
 * The list of courses on the platform. To add a course:
 *   1. copy src/courses/_template → src/courses/<id>
 *   2. fill in its data
 *   3. add one entry below.
 * Each course is code-split and only downloaded when opened.
 */
import type { CourseManifest } from './types';

export const COURSES: CourseManifest[] = [
  {
    id: 'iv111',
    code: 'IV111',
    title: 'Probability in Computer Science',
    description: 'Probability spaces, tail bounds, laws of large numbers, Markov chains, MDPs, entropy, coding and channel capacity.',
    color: '#4f5bd5',
    load: () => import('../courses/iv111'),
  },
  {
    id: 'ia174',
    code: 'IA174',
    title: 'Fundaments of Cryptography',
    description: 'Perfect and semantic security, stream and block ciphers, modes, hashes, MACs, authenticated encryption, RSA, discrete log, ECC, signatures, zero knowledge.',
    color: '#0f8a6a',
    load: () => import('../courses/ia174'),
  },
  {
    id: 'pv181',
    code: 'PV181',
    title: 'Practical Security & Applied Cryptography',
    description: 'Crypto libraries in C (OpenSSL 3, libsodium, libgcrypt): RNG, hash, HMAC, PBKDF, symmetric and authenticated encryption, BIO, TLS, keys.',
    color: '#b5541c',
    load: () => import('../courses/pv181'),
  },
  {
    id: 'pv079',
    code: 'PV079',
    title: 'Applied Cryptography',
    description: 'RNGs, ciphers and modes, hashes/MAC/AEAD, RSA/ECC, protocols and PKI, side channels, cryptanalysis, HSMs, smartcards, sensor networks — exam prep with printable open-book notes.',
    color: '#7a3db8',
    load: () => import('../courses/pv079'),
  },
];

export const findCourse = (id: string) => COURSES.find((c) => c.id === id);
