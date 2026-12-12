/** Toy ECDSA on y² = x³ + x + 14 over F_1009, whose group has prime order n = 1013. */
import { add, eqPoint, mul, points, type Curve, type Point } from './ec';
import { modInvN } from './numberTheory';
import { truncHash } from './sha256';

export const ECDSA_CURVE: Curve = { a: 1, b: 14, p: 1009 };
export const ECDSA_N = 1013;
export const ECDSA_G: Point = points(ECDSA_CURVE)[0];

const md = (x: number, n = ECDSA_N) => ((x % n) + n) % n;
/** Product mod n of two numbers < n stays well inside 2^53. */
const mm = (a: number, b: number) => md(md(a) * md(b));

export const hashToZn = (msg: string): number => md(truncHash(msg, 30)) || 1;

export const publicKey = (d: number): Point => mul(ECDSA_CURVE, d, ECDSA_G);

export interface Sig {
  r: number;
  s: number;
}

/** Sign hash h with private key d and nonce k (null if r or s is 0: choose another k). */
export function ecdsaSign(d: number, h: number, k: number): Sig | null {
  const R = mul(ECDSA_CURVE, k, ECDSA_G);
  if (R === null) return null;
  const r = md(R.x);
  if (r === 0) return null;
  const kinv = modInvN(md(k), ECDSA_N);
  if (kinv === null) return null;
  const s = mm(kinv, h + mm(r, d));
  return s === 0 ? null : { r, s };
}

export function ecdsaVerify(Q: Point, h: number, sig: Sig): boolean {
  const { r, s } = sig;
  if (r <= 0 || r >= ECDSA_N || s <= 0 || s >= ECDSA_N) return false;
  const w = modInvN(s, ECDSA_N)!;
  const X = add(ECDSA_CURVE, mul(ECDSA_CURVE, mm(h, w), ECDSA_G), mul(ECDSA_CURVE, mm(r, w), Q));
  return X !== null && md(X.x) === r;
}

/** Two signatures with the same nonce (same r): recover k, then d. */
export function recoverFromReuse(h1: number, s1: Sig, h2: number, s2: Sig): { k: number; d: number } | null {
  if (s1.r !== s2.r) return null;
  const ds = modInvN(md(s1.s - s2.s), ECDSA_N);
  if (ds === null) return null;
  const k = mm(h1 - h2, ds);
  const d = recoverFromKnownNonce(h1, s1, k);
  return d === null ? null : { k, d };
}

/** A known nonce gives the key: d = (s·k − h)·r⁻¹ mod n. */
export function recoverFromKnownNonce(h: number, sig: Sig, k: number): number | null {
  const rinv = modInvN(sig.r, ECDSA_N);
  return rinv === null ? null : mm(mm(sig.s, k) - h, rinv);
}

/** Brute force a nonce of which only the low `unknownBits` bits are secret (the rest leaked as `known`). */
export function bruteForcePartialNonce(sig: Sig, known: number, unknownBits: number): { k: number | null; tries: number } {
  let tries = 0;
  for (let low = 0; low < 2 ** unknownBits; low++) {
    const k = known * 2 ** unknownBits + low;
    tries++;
    const R = mul(ECDSA_CURVE, k, ECDSA_G);
    if (R !== null && md(R.x) === sig.r) return { k, tries };
  }
  return { k: null, tries };
}

export const samePoint = eqPoint;
