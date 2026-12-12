/** CBC padding-oracle attack (Vaudenay 2002) on PKCS#7, step by step. */
import type { BlockCipher } from './aes';
import { cbcDecrypt } from './aes';

/** Is the last block correctly PKCS#7 padded? */
export function pkcs7Valid(b: Uint8Array, size = 16): boolean {
  if (b.length === 0 || b.length % size) return false;
  const p = b[b.length - 1];
  if (p < 1 || p > size) return false;
  for (let i = b.length - p; i < b.length; i++) if (b[i] !== p) return false;
  return true;
}

/** The server: decrypts (prev, block) in CBC and only says whether the padding is valid. Counts queries. */
export function makePaddingOracle(E: BlockCipher) {
  const o = (prev: Uint8Array, block: Uint8Array): boolean => {
    o.queries++;
    return pkcs7Valid(cbcDecrypt(E, prev, [block])[0], E.size);
  };
  o.queries = 0;
  return o as typeof o & { queries: number };
}

export interface ByteStep {
  block: number; // index of the attacked ciphertext block (0 = first after the IV)
  pos: number; // byte position 0..size-1
  pad: number; // the padding value we aim for
  tries: number; // oracle queries spent on this byte
  forged: Uint8Array; // the forged previous block that produced valid padding
  inter: number; // recovered intermediate byte D_K(C_i)[pos]
  plain: number; // recovered plaintext byte
  falsePositive: number; // guesses rejected by the false-positive check
}

/** Recover one block's plaintext. `prev` is the real previous block (or the IV). */
export function attackBlock(oracle: (p: Uint8Array, c: Uint8Array) => boolean, prev: Uint8Array, block: Uint8Array, blockIndex = 0): ByteStep[] {
  const size = block.length;
  const inter = new Uint8Array(size);
  const steps: ByteStep[] = [];
  for (let pos = size - 1; pos >= 0; pos--) {
    const pad = size - pos;
    const forged = new Uint8Array(size);
    for (let j = pos + 1; j < size; j++) forged[j] = inter[j] ^ pad;
    let tries = 0;
    let fp = 0;
    let found = -1;
    for (let g = 0; g < 256; g++) {
      forged[pos] = g;
      tries++;
      if (!oracle(forged, block)) continue;
      if (pos === size - 1) {
        // valid could also mean ...02 02 etc.: change the byte before and ask again
        const check = forged.slice();
        check[pos - 1] ^= 0xff;
        tries++;
        if (!oracle(check, block)) {
          fp++;
          continue;
        }
      }
      found = g;
      break;
    }
    if (found < 0) throw new Error('padding oracle attack failed');
    inter[pos] = found ^ pad;
    steps.push({ block: blockIndex, pos, pad, tries, forged: forged.slice(), inter: inter[pos], plain: inter[pos] ^ prev[pos], falsePositive: fp });
  }
  return steps;
}

/** Decrypt a whole CBC ciphertext (IV ‖ C1 ‖ … ‖ Cn) through the oracle. */
export function paddingOracleAttack(oracle: (p: Uint8Array, c: Uint8Array) => boolean, iv: Uint8Array, cts: Uint8Array[]): { steps: ByteStep[]; plaintext: Uint8Array } {
  const steps: ByteStep[] = [];
  const size = iv.length;
  const plaintext = new Uint8Array(cts.length * size);
  cts.forEach((c, i) => {
    const st = attackBlock(oracle, i === 0 ? iv : cts[i - 1], c, i);
    for (const s of st) plaintext[i * size + s.pos] = s.plain;
    steps.push(...st);
  });
  return { steps, plaintext };
}
