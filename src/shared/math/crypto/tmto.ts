/**
 * Hellman tables and rainbow tables on a toy n-bit one-way function
 * f(k) = "encrypt a fixed plaintext under key k", modelled as a keyed random function.
 */

/** Cheap 32-bit mixer (murmur3 finaliser); truncated to n bits it behaves like a random function. */
function mix(x: number): number {
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

export interface TmtoParams {
  bits: number; // key space N = 2^bits
  m: number; // chains per table
  t: number; // chain length
  tables: number; // Hellman: number of tables (each with its own reduction); rainbow: 1
  kind: 'hellman' | 'rainbow';
  seed?: number;
}

export interface Table {
  /** endpoint → start points */
  ends: Map<number, number[]>;
  starts: number[];
}

export interface TmtoBuild {
  p: TmtoParams;
  f: (k: number) => number;
  /** reduction for table `tab`, column `col` */
  R: (y: number, tab: number, col: number) => number;
  tables: Table[];
  coverage: number; // fraction of the key space visited by some chain
  merged: number; // chains whose endpoint duplicates another chain's endpoint
  evals: number; // f evaluations during precomputation
}

export function buildTmto(p: TmtoParams): TmtoBuild {
  const N = 2 ** p.bits;
  const mask = N - 1;
  const salt = (p.seed ?? 1) * 0x9e3779b1;
  const f = (k: number) => mix((k ^ salt) >>> 0) & mask;
  const R =
    p.kind === 'rainbow'
      ? (y: number, _tab: number, col: number) => (y ^ mix(col + 0x1234)) & mask
      : (y: number, tab: number) => (y ^ mix(tab * 7919 + 0x4321)) & mask;
  const visited = new Uint8Array(N);
  const tables: Table[] = [];
  let merged = 0;
  let evals = 0;
  const nTab = p.kind === 'rainbow' ? 1 : p.tables;
  let s = (p.seed ?? 1) >>> 0;
  for (let tab = 0; tab < nTab; tab++) {
    const ends = new Map<number, number[]>();
    const starts: number[] = [];
    for (let i = 0; i < p.m; i++) {
      s = mix(s + 0x6d2b79f5);
      const x0 = s & mask;
      let x = x0;
      for (let col = 0; col < p.t; col++) {
        visited[x] = 1;
        x = R(f(x), tab, col);
        evals++;
      }
      starts.push(x0);
      const e = ends.get(x);
      if (e) {
        e.push(x0);
        merged++;
      } else ends.set(x, [x0]);
    }
    tables.push({ ends, starts });
  }
  let cov = 0;
  for (let i = 0; i < N; i++) cov += visited[i];
  return { p, f, R, tables, coverage: cov / N, merged, evals };
}

export interface LookupResult {
  key: number | null;
  evals: number; // online f evaluations
  falseAlarms: number;
}

/** Online phase: given y = f(k), find some k' with f(k') = y. */
export function lookupTmto(b: TmtoBuild, y: number): LookupResult {
  const { p, f, R } = b;
  let evals = 0;
  let falseAlarms = 0;
  const regenerate = (tab: number, start: number, upto: number): number | null => {
    let x = start;
    for (let col = 0; col <= upto; col++) {
      const fx = f(x);
      evals++;
      if (fx === y) return x;
      x = R(fx, tab, col);
    }
    return null;
  };
  for (let tab = 0; tab < b.tables.length; tab++) {
    const { ends } = b.tables[tab];
    if (p.kind === 'hellman') {
      let x = R(y, tab, 0);
      for (let j = 0; j < p.t; j++) {
        const starts = ends.get(x);
        if (starts) {
          for (const st of starts) {
            const k = regenerate(tab, st, p.t - 1 - j);
            if (k !== null) return { key: k, evals, falseAlarms };
            falseAlarms++;
          }
        }
        x = R(f(x), tab, 0);
        evals++;
      }
    } else {
      // guess that y sits in column i, i = t-1 … 0
      for (let i = p.t - 1; i >= 0; i--) {
        let x = R(y, tab, i);
        for (let col = i + 1; col < p.t; col++) {
          x = R(f(x), tab, col);
          evals++;
        }
        const starts = ends.get(x);
        if (starts) {
          for (const st of starts) {
            const k = regenerate(tab, st, i);
            if (k !== null) return { key: k, evals, falseAlarms };
            falseAlarms++;
          }
        }
      }
    }
  }
  return { key: null, evals, falseAlarms };
}

/** Walk one chain, returning its points (for display). */
export function chainPoints(b: TmtoBuild, tab: number, start: number): number[] {
  const pts = [start];
  let x = start;
  for (let col = 0; col < b.p.t; col++) {
    x = b.R(b.f(x), tab, col);
    pts.push(x);
  }
  return pts;
}
