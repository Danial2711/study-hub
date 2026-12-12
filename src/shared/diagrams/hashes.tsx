/** Static diagrams: hash constructions, MACs, authenticated encryption, hash-based signatures, padding oracle. */
import { Fragment } from 'react';
import { A, B, Dg, Dot, L, O, T, X } from './kit';

export function MdDiagram() {
  const xs = [70, 150, 230, 310];
  const ms = ['M_1', 'M_2', '…', 'M_n ‖ pad ‖ len'];
  return (
    <Dg w={490} h={74} span={2}>
      <T x={16} y={39} t="IV" b />
      <A p={[[24, 36], [xs[0] - 14, 36]]} />
      {xs.map((x, i) => (
        <Fragment key={i}>
          <T x={x} y={9} t={ms[i]} fs={i === 3 ? 7.5 : 8.5} />
          <A p={[[x, 13], [x, 25]]} />
          <B x={x} y={36} w={28} h={22} t="f" f="k" />
          {i < 3 && <A p={[[x + 14, 36], [xs[i + 1] - 14, 36]]} />}
          {i < 3 && <T x={x + 40} y={32} t={`h_${i + 1}`} fs={7} />}
        </Fragment>
      ))}
      <A p={[[324, 36], [366, 36]]} />
      <T x={372} y={39} t="H(M)" b a="s" />
      <L p={[[345, 36], [345, 56], [400, 56]]} dash />
      <B x={414} y={56} w={28} h={16} t="f" f="r" dash />
      <T x={414} y={43} t="M′" fs={7.5} />
      <A p={[[414, 45], [414, 48]]} />
      <A p={[[428, 56], [440, 56]]} dash />
      <T x={443} y={59} t="H(M‖pad‖M′)" fs={7} a="s" c="#a33" />
      <T x={190} y={68} t="MD strengthening: length in the last block · f collision-resistant ⇒ H collision-resistant" fs={6.8} c="#444" />
      <T x={430} y={72} t="length extension" fs={6.8} c="#a33" />
    </Dg>
  );
}

export function SpongeDiagram() {
  const fx = [100, 175, 250, 340, 415];
  const yr = 28;
  const yc = 62;
  return (
    <Dg w={490} h={100} span={2}>
      <T x={12} y={yr + 3} t="r" b />
      <T x={12} y={yc + 3} t="c" b />
      <T x={30} y={yr + 3} t="0" />
      <T x={30} y={yc + 3} t="0" />
      {fx.map((x, i) => (
        <Fragment key={i}>
          <B x={x} y={45} w={24} h={56} t="f" f="k" />
          {i < 3 && (
            <>
              <X x={x - 30} y={yr} />
              <T x={x - 30} y={8} t={`M_${i + 1}`} fs={8} />
              <A p={[[x - 30, 11], [x - 30, yr - 5]]} />
              <L p={[[i === 0 ? 38 : fx[i - 1] + 12, yr], [x - 35, yr]]} />
              <A p={[[x - 25, yr], [x - 12, yr]]} />
              <A p={[[i === 0 ? 38 : fx[i - 1] + 12, yc], [x - 12, yc]]} />
            </>
          )}
          {i >= 3 && (
            <>
              <A p={[[fx[i - 1] + 12, yr], [x - 12, yr]]} />
              <A p={[[fx[i - 1] + 12, yc], [x - 12, yc]]} />
              <Dot x={x - 22} y={yr} />
              <A p={[[x - 22, yr], [x - 22, 10]]} />
              <T x={x - 34} y={9} t={`Z_${i - 3}`} fs={8} />
            </>
          )}
        </Fragment>
      ))}
      <A p={[[427, yr], [452, yr], [452, 10]]} />
      <T x={466} y={9} t="Z_2 …" fs={8} />
      <L p={[[40, 84], [262, 84]]} />
      <T x={150} y={94} t="absorbing: XOR r-bit blocks into the rate" fs={7} />
      <L p={[[290, 84], [440, 84]]} />
      <T x={365} y={94} t="squeezing: output r bits per f" fs={7} />
      <T x={295} y={yc + 18} t="b = r + c = 1600 · security ≈ c/2 · capacity never output → no length extension" fs={6.6} c="#444" />
    </Dg>
  );
}

export function CompressionDiagram() {
  return (
    <Dg w={240} h={80}>
      <T x={60} y={8} t="Davies–Meyer" b fs={7.5} />
      <T x={58} y={19} t="M_i (key)" fs={7} />
      <A p={[[58, 22], [58, 30]]} />
      <T x={8} y={41} t="h_{i−1}" fs={7.5} a="s" />
      <A p={[[24, 46], [41, 46]]} />
      <Dot x={30} y={46} />
      <B x={58} y={46} w={32} t="E" />
      <A p={[[74, 46], [90, 46]]} />
      <X x={95} y={46} />
      <A p={[[30, 46], [30, 64], [95, 64], [95, 51]]} />
      <A p={[[100, 46], [108, 46], [108, 30]]} />
      <T x={108} y={26} t="h_i" fs={7.5} />
      <T x={180} y={8} t="Miyaguchi–Preneel" b fs={7.5} />
      <T x={180} y={19} t="g(h_{i−1}) (key)" fs={7} />
      <A p={[[180, 22], [180, 30]]} />
      <T x={130} y={41} t="M_i" fs={7.5} a="s" />
      <A p={[[140, 46], [163, 46]]} />
      <Dot x={150} y={46} />
      <B x={180} y={46} w={32} t="E" />
      <A p={[[196, 46], [212, 46]]} />
      <X x={217} y={46} />
      <A p={[[150, 46], [150, 64], [217, 64], [217, 51]]} />
      <T x={237} y={74} t="+ h_{i−1} also XORed in → h_i" fs={6.5} a="e" />
      <T x={8} y={76} t="(SHA-2 compression)" fs={6.5} a="s" c="#444" />
    </Dg>
  );
}

export function HmacDiagram() {
  return (
    <Dg w={240} h={110}>
      <B x={50} y={12} w={66} t="K^{+} ⊕ ipad" f="k" fs={7.5} />
      <B x={106} y={12} w={46} t="M" f="y" />
      <A p={[[82, 20], [82, 32]]} />
      <B x={82} y={40} w={28} t="H" />
      <A p={[[82, 48], [82, 52], [106, 52], [106, 62]]} />
      <B x={50} y={70} w={66} t="K^{+} ⊕ opad" f="k" fs={7.5} />
      <B x={106} y={70} w={46} t="inner" f="y" fs={7.5} />
      <A p={[[82, 78], [82, 88]]} />
      <B x={82} y={96} w={28} t="H" />
      <A p={[[96, 96], [128, 96]]} />
      <T x={132} y={99} t="tag" a="s" b />
      <T x={150} y={14} t={'K^{+} = K padded to the\nblock size (hashed if long)\nipad = 0x36 36 …\nopad = 0x5c 5c …\n\nouter hash hides the\ninner state ⇒ no length\nextension; PRF'} fs={6.8} a="s" lh={1.2} />
    </Dg>
  );
}

export function CbcMacDiagram() {
  const xs = [55, 125, 195];
  return (
    <Dg w={240} h={96}>
      {xs.map((x, i) => (
        <Fragment key={i}>
          <T x={x} y={9} t={i === 2 ? 'M_n' : `M_${i + 1}`} />
          <A p={[[x, 13], [x, i === 0 ? 46 : 30]]} />
          {i > 0 && <X x={x} y={35} />}
          {i > 0 && <A p={[[x, 40], [x, 46]]} />}
          <B x={x} y={54} w={36} t="E_K" />
          {i < 2 && <A p={[[x, 62], [x, 70], [x + 35, 70], [x + 35, 35], [xs[i + 1] - 5, 35]]} />}
        </Fragment>
      ))}
      <X x={195} y={22} r={4} />
      <T x={218} y={20} t="K_1/K_2" fs={6.8} />
      <A p={[[208, 22], [199, 22]]} />
      <A p={[[195, 62], [195, 80]]} />
      <T x={195} y={89} t="tag" b />
      <T x={8} y={88} t={'IV = 0 · fixed length only\nforgery: M_1‖(M_2⊕t_1) → t_2'} fs={6.6} a="s" lh={1.15} c="#444" />
      <T x={236} y={13} t="CMAC" fs={6.5} a="e" c="#a33" />
    </Dg>
  );
}

export function AeCompositionDiagram() {
  const cols = [
    { x: 80, t: 'Encrypt-then-MAC', s: ['C = E_{K1}(P)', 'T = MAC_{K2}(IV‖C)', 'send IV, C, T'], v: '✓ verify T before decrypting', ok: true },
    { x: 245, t: 'MAC-then-Encrypt', s: ['T = MAC_{K2}(P)', 'C = E_{K1}(P ‖ T)', 'send C'], v: '✗ decrypt first → padding/MAC\noracle (Lucky 13, POODLE)', ok: false },
    { x: 410, t: 'Encrypt-and-MAC', s: ['C = E_{K1}(P)', 'T = MAC_{K2}(P)', 'send C, T'], v: '✗ MAC of plaintext may leak\nequality; C not authenticated', ok: false },
  ];
  return (
    <Dg w={490} h={92} span={2}>
      {cols.map((c, i) => (
        <Fragment key={i}>
          <T x={c.x} y={9} t={c.t} b fs={8} />
          {c.s.map((s, j) => (
            <Fragment key={j}>
              <B x={c.x} y={22 + j * 18} w={120} h={13} t={s} f={j === 2 ? 'y' : 'b'} fs={7.4} />
              {j < 2 && <A p={[[c.x, 28.5 + j * 18], [c.x, 33.5 + j * 18]]} />}
            </Fragment>
          ))}
          <T x={c.x} y={77} t={c.v} fs={6.8} c={c.ok ? '#176b3a' : '#a33'} lh={1.15} />
        </Fragment>
      ))}
    </Dg>
  );
}

export function GcmDiagram() {
  const xs = [150, 240];
  return (
    <Dg w={490} h={118} span={2}>
      <B x={60} y={14} w={46} h={13} t="J_0" f="y" fs={7.5} />
      <A p={[[60, 21], [60, 29]]} />
      <B x={60} y={37} w={36} t="E_K" />
      <T x={60} y={60} t="E_K(J_0)" fs={7} />
      {xs.map((x, i) => (
        <Fragment key={i}>
          <B x={x} y={14} w={46} h={13} t={`J_0 + ${i + 1}`} f="y" fs={7.5} />
          <A p={[[x, 21], [x, 29]]} />
          <B x={x} y={37} w={36} t="E_K" />
          <A p={[[x, 45], [x, 55]]} />
          <X x={x} y={60} />
          <T x={x - 28} y={63} t={`P_${i + 1}`} />
          <A p={[[x - 20, 60], [x - 5, 60]]} />
          <A p={[[x, 65], [x, 79]]} />
          <T x={x + 9} y={75} t={`C_${i + 1}`} fs={7.5} a="s" />
        </Fragment>
      ))}
      <T x={20} y={98} t="A" b />
      <A p={[[26, 95], [50, 95]]} />
      {[60, 150, 240, 330].map((x, i, all) => (
        <Fragment key={i}>
          {i > 0 && <X x={x - 22} y={95} r={4.5} />}
          {i > 0 && <A p={[[x - 17.5, 95], [x - 8, 95]]} />}
          <O x={x} y={95} s="⊗H" r={8} f="k" />
          {i < 3 && <A p={[[x + 8, 95], [all[i + 1] - 26.5, 95]]} />}
        </Fragment>
      ))}
      <A p={[[150, 79], [128, 79], [128, 90.5]]} />
      <A p={[[240, 79], [218, 79], [218, 90.5]]} />
      <T x={300} y={82} t="len(A)‖len(C)" fs={6.5} a="e" />
      <A p={[[290, 84], [308, 84], [308, 90.5]]} />
      <A p={[[338, 95], [370, 95]]} />
      <X x={375} y={95} />
      <A p={[[60, 63], [60, 70], [375, 70], [375, 90]]} dash />
      <A p={[[380, 95], [405, 95]]} />
      <T x={410} y={98} t="tag T" a="s" b />
      <T x={300} y={20} t={'H = E_K(0^{128}) · GHASH over GF(2^{128})\nnonce reuse ⇒ keystream reuse + H\nrecoverable ⇒ universal forgery'} fs={6.8} a="s" lh={1.2} c="#444" />
      <T x={225} y={114} t="AEAD (K, N, A, P) → (C, T): P confidential + authentic, A authentic only" fs={6.8} c="#444" />
    </Dg>
  );
}

export function MerkleTreeDiagram() {
  const leafX = Array.from({ length: 8 }, (_, i) => 38 + i * 59);
  const l1 = [0, 1, 2, 3].map((i) => (leafX[2 * i] + leafX[2 * i + 1]) / 2);
  const l2 = [0, 1].map((i) => (l1[2 * i] + l1[2 * i + 1]) / 2);
  const root = (l2[0] + l2[1]) / 2;
  const signer = 2;
  const path = new Set(['L3', 'A0', 'B1']);
  const onRoute = new Set(['L2', 'A1', 'B0', 'R']);
  const fill = (k: string) => (path.has(k) ? 'k' : onRoute.has(k) ? 'g' : 'b');
  return (
    <Dg w={490} h={122} span={2}>
      <B x={root} y={12} w={120} h={15} t="root = public key" f={fill('R')} b fs={8} />
      {l2.map((x, i) => (
        <Fragment key={i}>
          <L p={[[x, 30], [root, 19.5]]} />
          <B x={x} y={37} w={70} h={14} t={i === 0 ? 'H(a_0 ‖ a_1)' : 'b_1'} f={fill(`B${i}`)} fs={7.5} />
        </Fragment>
      ))}
      {l1.map((x, i) => (
        <Fragment key={i}>
          <L p={[[x, 56], [l2[i >> 1], 44]]} />
          <B x={x} y={63} w={60} h={14} t={i === 1 ? 'H(L_2 ‖ L_3)' : `a_${i}`} f={fill(`A${i}`)} fs={7.5} />
        </Fragment>
      ))}
      {leafX.map((x, i) => (
        <Fragment key={i}>
          <L p={[[x, 82], [l1[i >> 1], 70]]} />
          <B x={x} y={89} w={48} h={14} t={`L_${i} = H(pk_${i})`} f={fill(`L${i}`)} fs={6.6} />
        </Fragment>
      ))}
      <T x={leafX[signer]} y={106} t="↑ signing with OTS key 2" fs={7} c="#176b3a" />
      <T x={245} y={118} t="signature = (i, OTS signature, pk_i, auth path = siblings L_3, a_0, b_1 in orange) · verifier hashes up and compares with the root · path = log_2 N hashes" fs={6.6} c="#444" />
    </Dg>
  );
}

export function LamportDiagram() {
  const cols = [40, 82, 124, 166, 214];
  const lab = ['1', '2', '3', '…', 'n'];
  const bits = ['1', '0', '1', '', '0'];
  return (
    <Dg w={240} h={98}>
      <T x={6} y={24} t="b=0" fs={7} a="s" />
      <T x={6} y={44} t="b=1" fs={7} a="s" />
      {cols.map((x, i) => (
        <Fragment key={i}>
          <T x={x} y={9} t={i === 3 ? '' : `m_${lab[i]} = ${bits[i]}`} fs={7} />
          {i === 3 ? (
            <T x={x} y={34} t="…" />
          ) : (
            <>
              <B x={x} y={21} w={36} h={14} t={`x_{${lab[i]},0}`} f={bits[i] === '0' ? 'k' : 'w'} fs={7.4} />
              <B x={x} y={41} w={36} h={14} t={`x_{${lab[i]},1}`} f={bits[i] === '1' ? 'k' : 'w'} fs={7.4} />
            </>
          )}
        </Fragment>
      ))}
      <T x={120} y={64} t="private key: 2n random x_{i,b}; public key: all y_{i,b} = H(x_{i,b})" fs={6.8} />
      <T x={120} y={75} t="sign digest m: reveal x_{i,mi} (orange); verify H(x) = y_{i,mi}" fs={6.8} />
      <T x={120} y={86} t="n = 256, 32-B values: sk = pk = 16 KiB, signature 8 KiB" fs={6.8} />
      <T x={120} y={96} t="ONE-TIME: two signatures reveal both halves where digests differ" fs={6.8} c="#a33" />
    </Dg>
  );
}

export function KeccakC0Diagram() {
  return (
    <Dg w={240} h={66}>
      <B x={26} y={22} w={36} t="S" f="y" />
      <A p={[[44, 22], [79, 22]]} />
      <X x={84} y={22} />
      <T x={84} y={6} t="M" />
      <A p={[[84, 9], [84, 17]]} />
      <A p={[[89, 22], [112, 22]]} />
      <B x={128} y={22} w={30} t="f" f="k" />
      <A p={[[143, 22], [180, 22]]} />
      <B x={200} y={22} w={40} t="T (any)" f="g" fs={7.5} />
      <T x={120} y={46} t="c = 0: whole state is rate (visible + controllable), f invertible" fs={6.8} />
      <T x={120} y={58} t="choose M = f^{−1}(T) ⊕ S ⇒ reach any T ⇒ 2nd preimages, collisions" fs={6.8} b />
    </Dg>
  );
}

export function PaddingOracleDiagram() {
  return (
    <Dg w={240} h={108}>
      <B x={52} y={12} w={84} h={15} t="C′ (forged prev.)" f="r" fs={7.5} />
      <B x={160} y={12} w={70} h={15} t="C_i (target)" f="y" fs={7.5} />
      <A p={[[160, 20], [160, 30]]} />
      <B x={160} y={38} w={36} t="D_K" />
      <A p={[[160, 46], [160, 56]]} />
      <X x={160} y={61} />
      <A p={[[52, 20], [52, 61], [155, 61]]} />
      <A p={[[160, 66], [160, 74]]} />
      <B x={160} y={82} w={86} h={15} t="P′ padding valid?" f="k" fs={7.5} />
      <A p={[[117, 82], [80, 82]]} dash />
      <T x={46} y={85} t="yes / no" fs={7.5} b />
      <T x={120} y={101} t="valid ⇒ P′[15] = 01 ⇒ P_i[15] = C′[15] ⊕ 01 ⊕ C_{i−1}[15]" fs={6.7} />
      <T x={8} y={40} t={'≤ 256 tries / byte,\nthen aim for\n02 02, 03 03 03 …'} fs={6.5} a="s" c="#444" lh={1.15} />
    </Dg>
  );
}
