/** Diagrams for the printable "Diagrams & formulas" sheet, in exam-topic order. */
import type { PrintDiagram } from '../../platform/types';
import * as S from '../../shared/diagrams/symmetric';
import * as H from '../../shared/diagrams/hashes';
import * as P from '../../shared/diagrams/protocols';

export const printDiagrams: PrintDiagram[] = [
  // RNG
  { id: 'rng', title: 'OS random number generator (hybrid)', examGroup: 'RNG', span: 2, component: S.HybridRngDiagram },
  { id: 'fortuna', title: 'Fortuna', examGroup: 'RNG', component: S.FortunaDiagram },
  // block ciphers & modes
  { id: 'feistel', title: 'Feistel round (DES)', examGroup: 'SYM', component: S.FeistelDiagram, note: 'Invertible for any F: $L=R\'\\oplus F(L\',K)$, $R=L\'$. DES: 16 rounds, 64-bit block, 56-bit key.' },
  { id: 'aes', title: 'AES round (SPN)', examGroup: 'SYM', component: S.AesRoundDiagram, note: '10/12/14 rounds (128/192/256-bit key); initial AddRoundKey; last round without MixColumns.' },
  { id: 'mitm', title: 'Meet-in-the-middle on 2DES · 3DES', examGroup: 'SYM', component: S.MitmDiagram },
  { id: 'ecb', title: 'ECB', examGroup: 'SYM', component: S.EcbDiagram },
  { id: 'cbc-enc', title: 'CBC encryption', examGroup: 'SYM', component: S.CbcEncDiagram, note: 'IV unpredictable · sequential · padding · bit error in $C_i$: $P_i$ garbled, same bit flipped in $P_{i+1}$.' },
  { id: 'cbc-dec', title: 'CBC decryption', examGroup: 'SYM', component: S.CbcDecDiagram, note: 'Parallel decryption · flipping a bit of $C_{i-1}$ flips the same bit of $P_i$ (padding oracle).' },
  { id: 'ctr', title: 'CTR', examGroup: 'SYM', component: S.CtrDiagram, note: 'Unique nonce · parallel + random access · no padding · bit error → same bit only.' },
  { id: 'ofb', title: 'OFB', examGroup: 'SYM', component: S.OfbDiagram, note: 'Keystream independent of the message (precomputable) · unique IV · lost bit → desync.' },
  { id: 'cfb', title: 'CFB', examGroup: 'SYM', component: S.CfbDiagram, note: 'Self-synchronising · error: same bit in $P_i$ + next block garbled · enc sequential.' },
  { id: 'lfsr', title: 'LFSR (Fibonacci)', examGroup: 'SYM', component: S.LfsrDiagram },
  { id: 'combiner', title: 'Combination generator', examGroup: 'SYM', component: S.CombinerDiagram },
  // hashes & MACs
  { id: 'md', title: 'Merkle–Damgård (MD5, SHA-1, SHA-2) and length extension', examGroup: 'HASH', span: 2, component: H.MdDiagram },
  { id: 'compression', title: 'Compression from a block cipher', examGroup: 'HASH', component: H.CompressionDiagram, note: 'DM: $h_i=E_{M_i}(h_{i-1})\\oplus h_{i-1}$ · MP: $h_i=E_{g(h_{i-1})}(M_i)\\oplus M_i\\oplus h_{i-1}$ (Whirlpool).' },
  { id: 'sponge', title: 'Sponge (SHA-3 / Keccak, SHAKE)', examGroup: 'HASH', span: 2, component: H.SpongeDiagram },
  { id: 'hmac', title: 'HMAC', examGroup: 'HASH', component: H.HmacDiagram },
  { id: 'cbcmac', title: 'CBC-MAC / CMAC', examGroup: 'HASH', component: H.CbcMacDiagram },
  { id: 'ae', title: 'Combining encryption and MAC', examGroup: 'HASH', span: 2, component: H.AeCompositionDiagram },
  { id: 'gcm', title: 'AES-GCM (AEAD)', examGroup: 'HASH', span: 2, component: H.GcmDiagram },
  // public key
  { id: 'hybrid', title: 'Hybrid encryption (KEM/DEM)', examGroup: 'PKC', component: P.HybridEncDiagram },
  // protocols
  { id: 'dh-mitm', title: 'Diffie–Hellman man-in-the-middle', examGroup: 'PROT', component: P.DhMitmDiagram, note: 'Fix: authenticate the DH values (signatures/STS, PSK MAC, password EKE) + key confirmation.' },
  { id: 'sts', title: 'Station-to-Station (authenticated DH)', examGroup: 'PROT', component: P.StsDiagram },
  { id: 'iso2', title: 'ISO/IEC 9798-2: symmetric challenge–response', examGroup: 'PROT', component: P.Iso9798_2Diagram },
  { id: 'iso3', title: 'ISO/IEC 9798-3: signature-based', examGroup: 'PROT', component: P.Iso9798_3Diagram },
  { id: 'ns', title: 'Needham–Schroeder (symmetric, KDC)', examGroup: 'PROT', component: P.NsSymDiagram, note: 'Denning–Sacco: B cannot tell that message 3 is fresh, so an old compromised $k$ can be replayed. Fix: timestamps (Kerberos) or B’s nonce in the ticket.' },
  { id: 'shamir', title: 'Shamir three-pass', examGroup: 'PROT', component: P.ShamirDiagram },
  { id: 'eke', title: 'EKE (password-authenticated key exchange)', examGroup: 'PROT', component: P.EkeDiagram },
  { id: 'kerberos', title: 'Kerberos v5 (simplified)', examGroup: 'PROT', span: 2, component: P.KerberosDiagram },
  { id: 'pki', title: 'PKI certificate chain and X.509', examGroup: 'PROT', component: P.PkiDiagram },
  // attacks
  { id: 'tmto', title: 'Hellman tables and rainbow tables', examGroup: 'ATT', span: 2, component: P.TmtoDiagram },
  { id: 'slide', title: 'Slide attack', examGroup: 'ATT', component: P.SlideDiagram },
  { id: 'cpa', title: 'Correlation power analysis (CPA)', examGroup: 'ATT', component: P.CpaDiagram },
  // hardware
  { id: 'keyhier', title: 'HSM key hierarchy and control vectors', examGroup: 'HW', component: P.KeyHierarchyDiagram },
  { id: 'se', title: 'Secure element usage modes', examGroup: 'HW', component: P.SeModesDiagram },
  { id: 'fido', title: 'FIDO2 / WebAuthn authentication', examGroup: 'HW', component: P.Fido2Diagram },
  { id: '3624', title: 'IBM 3624 PIN derivation and the decimalisation-table attack', examGroup: 'HW', span: 2, component: P.Ibm3624Diagram },
  // WSN
  { id: 'eg', title: 'Eschenauer–Gligor key pre-distribution', examGroup: 'WSN', component: P.EgDiagram },
  { id: 'amp', title: 'Secrecy amplification (PUSH)', examGroup: 'WSN', component: P.AmplificationDiagram },
  { id: 'tesla', title: 'µTESLA authenticated broadcast', examGroup: 'WSN', span: 2, component: P.TeslaDiagram },
  // assignments
  { id: 'merkle', title: 'Merkle tree signature (HW3)', examGroup: 'ASG', span: 2, component: H.MerkleTreeDiagram },
  { id: 'lamport', title: 'Lamport one-time signature (HW3)', examGroup: 'ASG', component: H.LamportDiagram },
  { id: 'keccak0', title: 'Sponge with capacity 0 (HW2)', examGroup: 'ASG', component: H.KeccakC0Diagram },
  { id: 'po', title: 'CBC padding oracle (HW5)', examGroup: 'ASG', component: H.PaddingOracleDiagram },
];
