/** Static diagrams: block-cipher structure, modes of operation, stream ciphers, RNG architecture. */
import { Fragment } from 'react';
import { A, B, Dg, Dot, L, T, X } from './kit';

const idx = ['1', '2', '3'];

export function EcbDiagram() {
  const xs = [45, 120, 195];
  return (
    <Dg w={240} h={72}>
      {xs.map((x, i) => (
        <Fragment key={i}>
          <T x={x} y={9} t={`P_${idx[i]}`} />
          <A p={[[x, 13], [x, 24]]} />
          <B x={x} y={32} w={40} t="E_K" />
          <A p={[[x, 40], [x, 54]]} />
          <T x={x} y={64} t={`C_${idx[i]}`} />
        </Fragment>
      ))}
      <T x={120} y={71} t="equal Pᵢ → equal Cᵢ (patterns leak)" fs={6.5} i c="#555" />
    </Dg>
  );
}

export function CbcEncDiagram() {
  const xs = [70, 135, 200];
  return (
    <Dg w={240} h={98}>
      <T x={20} y={38} t="IV" b />
      <A p={[[28, 35], [xs[0] - 5, 35]]} />
      {xs.map((x, i) => (
        <Fragment key={i}>
          <T x={x} y={9} t={`P_${idx[i]}`} />
          <A p={[[x, 13], [x, 30]]} />
          <X x={x} y={35} />
          <A p={[[x, 40], [x, 52]]} />
          <B x={x} y={60} w={38} t="E_K" />
          <A p={[[x, 68], [x, 84]]} />
          <T x={x} y={94} t={`C_${idx[i]}`} />
          {i < 2 && (
            <>
              <Dot x={x} y={76} />
              <A p={[[x, 76], [x + 32, 76], [x + 32, 35], [xs[i + 1] - 5, 35]]} />
            </>
          )}
        </Fragment>
      ))}
    </Dg>
  );
}

export function CbcDecDiagram() {
  const xs = [70, 135, 200];
  return (
    <Dg w={240} h={98}>
      <T x={20} y={66} t="IV" b />
      <A p={[[28, 63], [xs[0] - 5, 63]]} />
      {xs.map((x, i) => (
        <Fragment key={i}>
          <T x={x} y={9} t={`C_${idx[i]}`} />
          <A p={[[x, 13], [x, 26]]} />
          <B x={x} y={34} w={38} t="D_K" />
          <A p={[[x, 42], [x, 58]]} />
          <X x={x} y={63} />
          <A p={[[x, 68], [x, 84]]} />
          <T x={x} y={94} t={`P_${idx[i]}`} />
          {i < 2 && (
            <>
              <Dot x={x} y={19} />
              <A p={[[x, 19], [x + 32, 19], [x + 32, 63], [xs[i + 1] - 5, 63]]} />
            </>
          )}
        </Fragment>
      ))}
    </Dg>
  );
}

export function CtrDiagram() {
  const xs = [60, 135, 210];
  return (
    <Dg w={240} h={92}>
      {xs.map((x, i) => (
        <Fragment key={i}>
          <T x={x} y={9} t={`N ‖ ${i + 1}`} />
          <A p={[[x, 13], [x, 22]]} />
          <B x={x} y={30} w={38} t="E_K" />
          <A p={[[x, 38], [x, 55]]} />
          <X x={x} y={60} />
          <T x={x - 30} y={63} t={`P_${idx[i]}`} />
          <A p={[[x - 22, 60], [x - 5, 60]]} />
          <A p={[[x, 65], [x, 78]]} />
          <T x={x} y={88} t={`C_${idx[i]}`} />
        </Fragment>
      ))}
    </Dg>
  );
}

export function OfbDiagram() {
  const xs = [70, 140, 210];
  return (
    <Dg w={240} h={92}>
      <T x={16} y={33} t="IV" b />
      <A p={[[24, 30], [xs[0] - 17, 30]]} />
      {xs.map((x, i) => (
        <Fragment key={i}>
          <B x={x} y={30} w={34} t="E_K" />
          {i < 2 && <A p={[[x + 17, 30], [xs[i + 1] - 17, 30]]} />}
          {i < 2 && <T x={x + 35} y={26} t={`O_${idx[i]}`} fs={7} />}
          <A p={[[x, 38], [x, 55]]} />
          <X x={x} y={60} />
          <T x={x - 30} y={63} t={`P_${idx[i]}`} />
          <A p={[[x - 22, 60], [x - 5, 60]]} />
          <A p={[[x, 65], [x, 78]]} />
          <T x={x} y={88} t={`C_${idx[i]}`} />
        </Fragment>
      ))}
    </Dg>
  );
}

export function CfbDiagram() {
  const xs = [70, 140, 210];
  return (
    <Dg w={240} h={92}>
      <T x={16} y={33} t="IV" b />
      <A p={[[24, 30], [xs[0] - 17, 30]]} />
      {xs.map((x, i) => (
        <Fragment key={i}>
          <B x={x} y={30} w={34} t="E_K" />
          <A p={[[x, 38], [x, 55]]} />
          <X x={x} y={60} />
          <T x={x - 30} y={63} t={`P_${idx[i]}`} />
          <A p={[[x - 22, 60], [x - 5, 60]]} />
          <A p={[[x, 65], [x, 78]]} />
          <T x={x} y={88} t={`C_${idx[i]}`} />
          {i < 2 && (
            <>
              <Dot x={x} y={72} />
              <A p={[[x, 72], [x + 35, 72], [x + 35, 14], [xs[i + 1], 14], [xs[i + 1], 22]]} />
            </>
          )}
        </Fragment>
      ))}
    </Dg>
  );
}

export function FeistelDiagram() {
  return (
    <Dg w={240} h={104}>
      <B x={70} y={10} w={56} t="L_i" f="y" />
      <B x={170} y={10} w={56} t="R_i" f="y" />
      <A p={[[70, 18], [70, 37]]} />
      <L p={[[170, 18], [170, 55]]} />
      <Dot x={170} y={42} />
      <A p={[[170, 42], [136, 42]]} />
      <B x={120} y={42} w={30} t="F" f="k" />
      <T x={120} y={26} t="K_i" />
      <A p={[[120, 29], [120, 34]]} />
      <A p={[[105, 42], [75, 42]]} />
      <X x={70} y={42} />
      <L p={[[70, 47], [70, 55]]} />
      <A p={[[70, 55], [170, 80]]} />
      <A p={[[170, 55], [70, 80]]} />
      <B x={70} y={90} w={76} t="L_{i+1} = R_i" f="y" />
      <B x={170} y={90} w={96} t="R_{i+1} = L_i ⊕ F(R_i,K_i)" f="y" fs={7.5} />
    </Dg>
  );
}

export function AesRoundDiagram() {
  const ys = [22, 44, 66, 88];
  const boxes = ['SubBytes', 'ShiftRows', 'MixColumns', 'AddRoundKey'];
  const notes = ['S-box: x^{−1} in GF(2^8) + affine → confusion', 'rotate row r by r bytes → diffusion', 'column × MDS matrix → diffusion', '⊕ round key K_i (key schedule)'];
  return (
    <Dg w={240} h={112}>
      <T x={55} y={7} t="state 4×4 bytes" fs={7.5} />
      <A p={[[55, 9], [55, 15]]} />
      {ys.map((y, i) => (
        <Fragment key={i}>
          <B x={55} y={y} w={84} h={14} t={boxes[i]} f={i === 3 ? 'k' : 'b'} />
          {i < 3 && <A p={[[55, y + 7], [55, ys[i + 1] - 7]]} />}
          <T x={102} y={y + 3} t={notes[i]} fs={6.8} a="s" />
        </Fragment>
      ))}
      <A p={[[55, 95], [55, 104]]} />
      <T x={55} y={111} t="next round" fs={7.5} />
    </Dg>
  );
}

export function MitmDiagram() {
  return (
    <Dg w={240} h={98}>
      <T x={12} y={24} t="P" b />
      <A p={[[18, 21], [40, 21]]} />
      <B x={62} y={21} w={42} t="E_{K1}" />
      <A p={[[83, 21], [111, 21]]} />
      <circle cx={120} cy={21} r={8} fill="#fff1d0" stroke="currentColor" strokeWidth={0.8} />
      <T x={120} y={24} t="X" />
      <A p={[[156, 21], [129, 21]]} />
      <B x={178} y={21} w={42} t="D_{K2}" />
      <A p={[[220, 21], [199, 21]]} />
      <T x={228} y={24} t="C" b />
      <T x={62} y={40} t={'store E_{K1}(P)\nfor all 2^{56} K_1'} fs={7} />
      <T x={178} y={40} t={'compute D_{K2}(C)\nfor all K_2, look up'} fs={7} />
      <T x={120} y={62} t="match ⇒ candidate (K_1,K_2); 2nd pair filters · T ≈ 2^{57}, M ≈ 2^{56}" fs={7} />
      <T x={8} y={86} t="3DES EDE:" fs={7.5} a="s" b />
      <T x={52} y={86} t="P → E_{K1} → D_{K2} → E_{K3} → C   (3-key ≈ 112 b; K1=K2=K3 = DES)" fs={7} a="s" />
    </Dg>
  );
}

export function LfsrDiagram() {
  const xs = [50, 78, 106, 134, 162, 190];
  const lab = ['s_{j−1}', 's_{j−2}', 's_{j−3}', '…', 's_{j−L+1}', 's_{j−L}'];
  return (
    <Dg w={240} h={84}>
      {xs.map((x, i) => (
        <Fragment key={i}>
          <B x={x} y={30} w={28} t={lab[i]} f="y" fs={7} r={0} />
          {i !== 3 && (
            <>
              <A p={[[x, 38], [x, 58]]} />
              <T x={x + 3} y={50} t={`c_{${i === 4 ? 'L−1' : i === 5 ? 'L' : String(i + 1)}}`} fs={6.5} a="s" />
              <X x={x} y={63} r={4.5} />
            </>
          )}
        </Fragment>
      ))}
      <L p={[[185.5, 63], [24, 63]]} />
      <A p={[[24, 63], [24, 30], [36, 30]]} />
      <T x={20} y={24} t="s_j" fs={7.5} />
      <A p={[[204, 30], [230, 30]]} />
      <T x={218} y={24} t="out" fs={7.5} />
      <T x={120} y={10} t="shift →" fs={7.5} />
      <T x={120} y={80} t="s_j = c_1·s_{j−1} ⊕ … ⊕ c_L·s_{j−L} · primitive C(x) ⇒ period 2^L − 1 · BM: 2L bits" fs={6.6} />
    </Dg>
  );
}

export function CombinerDiagram() {
  return (
    <Dg w={240} h={78}>
      {[14, 34, 54].map((y, i) => (
        <Fragment key={i}>
          <B x={40} y={y} w={52} h={14} t={`LFSR ${i + 1}`} f="y" />
          <A p={[[66, y], [98, i === 0 ? 24 : i === 1 ? 34 : 44]]} />
        </Fragment>
      ))}
      <B x={118} y={34} w={40} h={40} t={'f\nnon-\nlinear'} f="k" fs={7.5} />
      <A p={[[138, 34], [179, 34]]} />
      <T x={160} y={30} t="z_j" fs={7.5} />
      <X x={185} y={34} />
      <T x={185} y={9} t="p_j" />
      <A p={[[185, 13], [185, 29]]} />
      <A p={[[190, 34], [222, 34]]} />
      <T x={230} y={37} t="c_j" />
      <T x={120} y={72} t={'f must be correlation-immune (else attack LFSRs one by one);\nalternatives: filter generator, clock control (A5/1, shrinking)'} fs={6.4} lh={1.15} />
    </Dg>
  );
}

export function HybridRngDiagram() {
  const ys = 26;
  return (
    <Dg w={490} h={66} span={2}>
      <B x={40} y={ys} w={66} h={24} t={'noise source\n(jitter, thermal)'} f="y" fs={7.2} />
      <A p={[[73, ys], [86, ys]]} />
      <B x={122} y={ys} w={70} h={24} t={'digitise +\nhealth tests'} fs={7.2} />
      <A p={[[157, ys], [170, ys]]} />
      <B x={207} y={ys} w={72} h={24} t={'conditioning\n(VN, hash, AES)'} fs={7.2} />
      <A p={[[243, ys], [256, ys]]} />
      <B x={296} y={ys} w={76} h={24} t={'entropy pool\nS ← H(S ‖ x)'} f="k" fs={7.2} />
      <A p={[[334, ys], [354, ys]]} />
      <T x={344} y={ys - 17} t="(re)seed" fs={6.5} />
      <B x={405} y={ys} w={98} h={24} t={'CSPRNG state\nupdate U, output G'} f="g" fs={7.2} />
      <A p={[[454, ys], [480, ys]]} />
      <T x={40} y={52} t="other sources →" fs={6.5} c="#444" />
      <A p={[[60, 49], [290, 40]]} dash c="#777" />
      <T x={207} y={52} t="removes bias, never adds entropy" fs={6.5} c="#444" />
      <T x={405} y={50} t={'one-way U ⇒ backtracking resistance\nreseed ⇒ prediction resistance'} fs={6.5} c="#444" lh={1.15} />
    </Dg>
  );
}

export function FortunaDiagram() {
  const pools = ['P_0', 'P_1', 'P_2', '…', 'P_{31}'];
  return (
    <Dg w={240} h={96}>
      <B x={26} y={30} w={40} h={44} t={'entropy\nsources\n(round-\nrobin)'} f="y" fs={6.8} />
      {pools.map((p, i) => (
        <Fragment key={i}>
          <B x={82} y={12 + i * 16} w={30} h={13} t={p} f="k" fs={7.5} />
          <A p={[[46, 30], [67, 12 + i * 16]]} c="#777" />
          <A p={[[97, 12 + i * 16], [118, 44]]} c="#777" />
        </Fragment>
      ))}
      <B x={147} y={44} w={56} h={36} t={'reseed n:\nuse P_i if\n2^i | n'} fs={7} />
      <A p={[[175, 44], [186, 44]]} />
      <B x={210} y={44} w={46} h={36} t={'AES-CTR\ngenerator\n(rekey after\nrequest)'} f="g" fs={6.5} />
      <A p={[[210, 62], [210, 76]]} />
      <T x={210} y={84} t="output" fs={7.5} />
      <T x={110} y={93} t="no entropy estimator; some pool always gathers enough" fs={6.5} c="#444" />
    </Dg>
  );
}
