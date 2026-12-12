/** Linear feedback shift registers and the Berlekamp–Massey algorithm (bits as 0/1 numbers). */

/**
 * Output sequence of the LFSR s_j = c_1 s_{j-1} ⊕ … ⊕ c_L s_{j-L}.
 * `taps` lists the k with c_k = 1 (so the connection polynomial is 1 + Σ x^k); `init` = s_0 … s_{L-1}.
 */
export function lfsrSequence(taps: number[], init: number[], n: number): number[] {
  const s = init.slice(0, n);
  for (let j = init.length; j < n; j++) {
    let b = 0;
    for (const k of taps) b ^= s[j - k];
    s.push(b);
  }
  return s;
}

/** Period of the state sequence starting from `init` (state = last L bits). L ≤ 20. */
export function lfsrPeriod(taps: number[], init: number[]): number {
  const L = init.length;
  const mask = (1 << L) - 1;
  // state as integer: bit i = s_{j-L+i} (oldest bit is bit 0)
  let st = 0;
  init.forEach((b, i) => (st |= b << i));
  const start = st;
  if (start === 0) return 1;
  for (let i = 1; i <= 1 << L; i++) {
    let b = 0;
    for (const k of taps) b ^= (st >> (L - k)) & 1;
    st = ((st >> 1) | (b << (L - 1))) & mask;
    if (st === start) return i;
  }
  return Infinity; // not purely periodic (c_L = 0)
}

/** Berlekamp–Massey over GF(2): shortest LFSR generating `s`. Returns its length L and taps. */
export function berlekampMassey(s: number[]): { L: number; taps: number[] } {
  const n = s.length;
  let C = new Array(n + 1).fill(0);
  let B = new Array(n + 1).fill(0);
  C[0] = B[0] = 1;
  let L = 0;
  let m = -1;
  for (let N = 0; N < n; N++) {
    let d = s[N];
    for (let i = 1; i <= L; i++) d ^= C[i] & s[N - i];
    if (d === 0) continue;
    const T = C.slice();
    const shift = N - m;
    for (let i = 0; i + shift <= n; i++) C[i + shift] ^= B[i];
    if (2 * L <= N) {
      L = N + 1 - L;
      m = N;
      B = T;
    }
  }
  const taps: number[] = [];
  for (let k = 1; k <= L; k++) if (C[k]) taps.push(k);
  return { L, taps };
}

/** Primitive connection polynomials (period 2^L − 1), verified in the tests. */
export const PRIMITIVE_TAPS: Record<number, number[]> = {
  3: [1, 3], 4: [1, 4], 5: [2, 5], 6: [1, 6], 7: [1, 7], 8: [2, 3, 4, 8], 9: [4, 9], 10: [3, 10],
  11: [2, 11], 12: [1, 4, 6, 12], 13: [1, 3, 4, 13], 14: [1, 6, 10, 14], 15: [1, 15], 16: [4, 13, 15, 16],
};

export const polyString = (taps: number[]): string =>
  ['1', ...taps.map((k) => (k === 1 ? 'x' : `x^${k}`))].join(' + ');
