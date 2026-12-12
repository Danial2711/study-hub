/** Static diagrams: public-key use, protocols (message charts), PKI, generic attacks, hardware, sensor networks. */
import { Fragment } from 'react';
import { A, B, Dg, L, Proto, T } from './kit';

export function HybridEncDiagram() {
  return (
    <Dg w={240} h={82}>
      <B x={120} y={11} w={88} h={15} t="random session key k" f="k" fs={7.5} />
      <A p={[[100, 19], [64, 33]]} />
      <A p={[[140, 19], [176, 33]]} />
      <B x={60} y={42} w={100} h={18} t="KEM / RSA-OAEP_{pkB}(k)" fs={7.4} />
      <B x={180} y={42} w={92} h={18} t="AEAD_k(M) (AES-GCM)" fs={7.4} />
      <T x={232} y={30} t="M" fs={7.5} />
      <A p={[[230, 32], [222, 37]]} />
      <A p={[[60, 51], [60, 60]]} />
      <A p={[[180, 51], [180, 60]]} />
      <T x={60} y={68} t="c_1 (small)" fs={7.5} />
      <T x={180} y={68} t="c_2 (bulk)" fs={7.5} />
      <T x={120} y={79} t="PKC: key distribution, slow · symmetric: fast bulk data" fs={6.7} c="#444" />
    </Dg>
  );
}

export const DhMitmDiagram = () => (
  <Proto
    parties={['A', 'Eve', 'B']}
    msgs={[
      { f: 0, t: 1, l: 'α^x' },
      { f: 1, t: 2, l: 'α^{x′}' },
      { f: 2, t: 1, l: 'α^y' },
      { f: 1, t: 0, l: 'α^{y′}' },
      { at: 0, n: 'K_1 = α^{xy′}' },
      { at: 2, n: 'K_2 = α^{x′y}', side: 'l' },
      { at: 1, n: 'knows both, relays', side: 'r' },
    ]}
  />
);

export const StsDiagram = () => (
  <Proto
    parties={['A', 'B']}
    msgs={[
      { f: 0, t: 1, l: 'α^x' },
      { f: 1, t: 0, l: 'α^y, cert_B, E_k(S_B(α^y, α^x))' },
      { f: 0, t: 1, l: 'cert_A, E_k(S_A(α^x, α^y))' },
      { at: 0, n: 'k = α^{xy}: mutual auth + key confirmation + PFS' },
    ]}
  />
);

export const Iso9798_2Diagram = () => (
  <Proto
    parties={['A', 'B']}
    msgs={[
      { f: 1, t: 0, l: 'r_B' },
      { f: 0, t: 1, l: 'E_K(r_A, r_B, B)' },
      { f: 1, t: 0, l: 'E_K(r_B, r_A)' },
      { at: 0, n: '1-pass: E_K(t_A, B) · 2-pass: r_B; E_K(r_B, B)' },
      { at: 0, n: '"B" inside ⇒ no reflection · MAC variants' },
    ]}
  />
);

export const Iso9798_3Diagram = () => (
  <Proto
    parties={['A', 'B']}
    msgs={[
      { f: 1, t: 0, l: 'r_B' },
      { f: 0, t: 1, l: 'cert_A, r_A, B, S_A(r_A, r_B, B)' },
      { f: 1, t: 0, l: 'cert_B, A, S_B(r_B, r_A, A)' },
      { at: 0, n: 'own r_A ⇒ A never signs data chosen by others' },
    ]}
  />
);

export const NsSymDiagram = () => (
  <Proto
    parties={['A', 'T (KDC)', 'B']}
    msgs={[
      { f: 0, t: 1, l: 'A, B, n_A' },
      { f: 1, t: 0, l: 'E_{KAT}(n_A, B, k, E_{KBT}(k, A))' },
      { f: 0, t: 2, l: 'E_{KBT}(k, A)' },
      { f: 2, t: 0, l: 'E_k(n_B)' },
      { f: 0, t: 2, l: 'E_k(n_B − 1)' },
    ]}
  />
);

export const KerberosDiagram = () => (
  <Proto
    w={490}
    span={2}
    fs={7.4}
    parties={['A (client)', 'AS', 'TGS', 'B (service)']}
    msgs={[
      { f: 0, t: 1, l: 'A, TGS, n_1' },
      { f: 1, t: 0, l: 'TGT, E_{KA}(k_{A,TGS}, n_1, L_1)' },
      { at: 1, n: 'TGT = E_{KTGS}(k_{A,TGS}, A, L_1)   (K_A from the password)' },
      { f: 0, t: 2, l: 'TGT, E_{kA,TGS}(A, t_A), B, n_2' },
      { f: 2, t: 0, l: 'tkt, E_{kA,TGS}(k, n_2, L_2, B)' },
      { at: 2, n: 'tkt = E_{KB}(k, A, L_2)' },
      { f: 0, t: 3, l: 'tkt, authenticator E_k(A, t_A′)' },
      { f: 3, t: 0, l: 'E_k(t_A′)  (mutual authentication)' },
      { at: 0, n: 'n_i: freshness for A · t_A + replay cache: freshness for B · L: ticket lifetime' },
    ]}
  />
);

export const EkeDiagram = () => (
  <Proto
    parties={['A', 'B']}
    msgs={[
      { f: 0, t: 1, l: 'A, E_P(V_A)   (fresh public key)' },
      { f: 1, t: 0, l: 'E_P(E_{VA}(K))' },
      { f: 0, t: 1, l: 'E_K(r_A)' },
      { f: 1, t: 0, l: 'E_K(r_A, r_B)' },
      { f: 0, t: 1, l: 'E_K(r_B)' },
      { at: 0, n: 'guessing P only yields random-looking V_A:' },
      { at: 0, n: 'no offline dictionary attack, only online guessing' },
    ]}
  />
);

export const ShamirDiagram = () => (
  <Proto
    parties={['A', 'B']}
    msgs={[
      { f: 0, t: 1, l: 'm_1 = E_A(X)' },
      { f: 1, t: 0, l: 'm_2 = E_B(E_A(X))' },
      { f: 0, t: 1, l: 'm_3 = D_A(m_2) = E_B(X)' },
      { at: 0, n: 'needs commutative E (e.g. X^a mod p)' },
      { at: 0, n: 'XOR version: m_1 ⊕ m_2 ⊕ m_3 = X · no auth ⇒ MITM' },
    ]}
  />
);

export const Fido2Diagram = () => (
  <Proto
    parties={['authenticator', 'browser', 'server (RP)']}
    msgs={[
      { at: 0, n: 'registration: new key pair per site; RP stores pk, cred ID' },
      { f: 2, t: 1, l: 'challenge c, rpId' },
      { f: 1, t: 0, l: 'c, origin (by browser)' },
      { at: 0, n: 'user presence / PIN / biometric' },
      { f: 0, t: 1, l: 'S_{sk}(origin, c, counter)' },
      { f: 1, t: 2, l: 'signature, cred ID' },
      { at: 0, n: 'phishing site = other origin ⇒ no valid signature' },
    ]}
  />
);

export function PkiDiagram() {
  const chain = [
    { y: 16, t: 'Root CA\n(self-signed, trust store)', f: 'k' as const },
    { y: 52, t: 'Intermediate CA\nissuer = Root', f: 'b' as const },
    { y: 88, t: 'End entity (server)\nissuer = Intermediate', f: 'g' as const },
  ];
  return (
    <Dg w={240} h={124}>
      {chain.map((c, i) => (
        <Fragment key={i}>
          <B x={52} y={c.y} w={96} h={24} t={c.t} f={c.f} fs={7} />
          {i < 2 && <A p={[[52, c.y + 12], [52, chain[i + 1].y - 12]]} />}
          {i < 2 && <T x={56} y={c.y + 21} t="signs" fs={6.5} a="s" c="#444" />}
        </Fragment>
      ))}
      <T x={110} y={10} t={'X.509 v3 certificate:\n· version, serial number\n· signature algorithm\n· issuer, subject\n· validity (not before/after)\n· subject public key\n· extensions (critical flag!):\n   key usage, basic constraints,\n   SAN, CRL DP, AIA (OCSP)\n· CA signature over all'} fs={6.7} a="s" lh={1.18} />
      <T x={120} y={113} t="verify: signatures up to a trust anchor, validity, revocation, constraints, usage, name" fs={6.3} />
      <T x={120} y={121} t="revocation: CRL (periodic signed list) · OCSP (online: good / revoked / unknown)" fs={6.3} />
    </Dg>
  );
}

export function TmtoDiagram() {
  const rows = [20, 38, 56];
  const xs = [30, 85, 140, 195];
  return (
    <Dg w={490} h={98} span={2}>
      <T x={120} y={8} t="Hellman table (one reduction R per table)" b fs={7.5} />
      {rows.map((y, r) => (
        <Fragment key={r}>
          {xs.map((x, i) => (
            <Fragment key={i}>
              <T x={x} y={y + 3} t={i === 0 ? `SP_${r + 1}` : i === 3 ? `EP_${r + 1}` : `x_{${r + 1}${i}}`} fs={7.5} b={i === 0 || i === 3} />
              {i < 3 && <A p={[[x + 13, y], [xs[i + 1] - 13, y]]} />}
              {i < 3 && r === 0 && <T x={(x + xs[i + 1]) / 2} y={y - 4} t={i === 1 ? '…' : 'R∘f'} fs={6.5} />}
            </Fragment>
          ))}
        </Fragment>
      ))}
      <A p={[[140, 42], [180, 53]]} dash c="#a33" />
      <T x={158} y={67} t="merge" fs={6.5} c="#a33" />
      <B x={30} y={38} w={28} h={50} f="none" dash />
      <B x={195} y={38} w={28} h={50} f="none" dash />
      <T x={112} y={76} t="stored: (SP, EP) only — memory M = m·ℓ" fs={6.6} />
      <T x={370} y={8} t="rainbow table (R_i per column)" b fs={7.5} />
      {rows.map((y, r) => (
        <Fragment key={r}>
          {[270, 330, 390, 450].map((x, i, arr) => (
            <Fragment key={i}>
              <T x={x} y={y + 3} t={i === 0 ? `SP_${r + 1}` : i === 3 ? `EP_${r + 1}` : '•'} fs={7.5} b={i === 0 || i === 3} />
              {i < 3 && <A p={[[x + 13, y], [arr[i + 1] - 13, y]]} />}
              {i < 3 && r === 0 && <T x={(x + arr[i + 1]) / 2} y={y - 4} t={`R_${i + 1}∘f`} fs={6.5} />}
            </Fragment>
          ))}
        </Fragment>
      ))}
      <T x={360} y={76} t="chains merge only if they collide in the same column" fs={6.6} />
      <T x={245} y={93} t="lookup y = f(k): apply R, R∘f, … until an EP matches → rebuild that chain from its SP → predecessor of y is k (or a false alarm) · TM² = N²" fs={6.6} c="#444" />
    </Dg>
  );
}

export function SlideDiagram() {
  const xs = [20, 62, 104, 146, 188, 226];
  return (
    <Dg w={240} h={82}>
      {xs.map((x, i) => (
        <Fragment key={i}>
          {i === 0 ? <T x={x} y={23} t="P" b /> : i === 5 ? <T x={x} y={23} t="C" b /> : <B x={x} y={20} w={26} h={14} t={i === 3 ? '…' : 'F'} f="k" />}
          {i < 5 && <A p={[[x + (i === 0 ? 6 : 13), 20], [xs[i + 1] - (i === 4 ? 6 : 13), 20]]} />}
        </Fragment>
      ))}
      {xs.map((x, i) => {
        const xx = x + 42;
        if (xx > 240) return null;
        return (
          <Fragment key={i}>
            {i === 0 ? <T x={xx} y={57} t="P′" b /> : i === 4 ? <T x={xx - 8} y={57} t="C′" b /> : <B x={xx} y={54} w={26} h={14} t={i === 2 ? '…' : 'F'} f="b" />}
            {i < 4 && <A p={[[xx + (i === 0 ? 7 : 13), 54], [xs[i + 1] + 42 - (i === 3 ? 14 : 13), 54]]} />}
          </Fragment>
        );
      })}
      <L p={[[62, 28], [62, 46]]} dash c="#a33" />
      <L p={[[226, 28], [218, 47]]} dash c="#a33" />
      <T x={120} y={74} t="slid pair: P′ = F(P) ⇒ C′ = F(C) · 2^{n/2} known pairs" fs={6.8} />
      <T x={120} y={81} t="independent of the number of rounds" fs={6.5} c="#444" />
    </Dg>
  );
}

export function CpaDiagram() {
  const steps = ['N traces L_j(t), known inputs p_j', 'each guess k: v_j = Sbox(p_j ⊕ k)', 'leakage model: HW(v_j) (or HD)', 'ρ_k(t) = corr(HW(v_j), L_j(t))', 'max |ρ| ⇒ key byte · repeat 16× (16·256)'];
  return (
    <Dg w={240} h={98}>
      {steps.map((s, i) => (
        <Fragment key={i}>
          <B x={120} y={10 + i * 19} w={200} h={14} t={s} f={i === 4 ? 'g' : 'b'} fs={7.3} />
          {i < 4 && <A p={[[120, 17 + i * 19], [120, 22 + i * 19]]} />}
        </Fragment>
      ))}
    </Dg>
  );
}

export function KeyHierarchyDiagram() {
  return (
    <Dg w={240} h={100}>
      <rect x={6} y={4} width={92} height={26} rx={4} fill="none" stroke="currentColor" strokeDasharray="3 2" strokeWidth={0.8} />
      <T x={52} y={12} t="inside HSM" fs={6.5} c="#444" />
      <B x={52} y={21} w={70} h={13} t="master key KM" f="k" fs={7.5} />
      <A p={[[52, 28], [52, 40]]} />
      <B x={52} y={47} w={86} h={13} t="KEK / zone / transport" fs={7.3} />
      <A p={[[52, 53.5], [30, 66]]} />
      <A p={[[52, 53.5], [74, 66]]} />
      <B x={30} y={72} w={48} h={12} t="PIN key" f="g" fs={7} />
      <B x={80} y={72} w={48} h={12} t="MAC / data" f="g" fs={7} />
      <A p={[[52, 78], [52, 88]]} />
      <T x={52} y={96} t="data, PINs" fs={7} />
      <T x={108} y={12} t={'outside stored as E_{KM⊕CV}(K)\nCV = control vector (key type,\nallowed uses) ⇒ wrong CV\ndecrypts to a useless key\n\nkey separation: same form,\ndifferent purpose ⇒ never\ninterchangeable\n\ntop-level keys never leave'} fs={6.6} a="s" lh={1.2} />
    </Dg>
  );
}

export function Ibm3624Diagram() {
  const st = [
    { x: 30, t: 'PAN', w: 40 },
    { x: 100, t: 'E_{PDK}(PAN)', w: 66 },
    { x: 178, t: '4 hex digits', w: 62 },
    { x: 262, t: 'decimalise\n(table 0123456789012345)', w: 92 },
    { x: 350, t: 'IPIN', w: 40 },
    { x: 420, t: '+ offset (mod 10)\n= customer PIN', w: 74 },
  ];
  return (
    <Dg w={490} h={58} span={2}>
      {st.map((s, i) => (
        <Fragment key={i}>
          <B x={s.x} y={18} w={s.w} h={24} t={s.t} f={i === 3 ? 'k' : i === 5 ? 'g' : 'b'} fs={7.2} />
          {i < st.length - 1 && <A p={[[s.x + s.w / 2, 18], [st[i + 1].x - st[i + 1].w / 2, 18]]} />}
        </Fragment>
      ))}
      <T x={245} y={44} t="verify: recompute inside HSM, compare with the decrypted PIN block (EPB)" fs={6.8} />
      <T x={245} y={54} t="attack: table D_i (digit i → 1, rest → 0) vs EPB of 0000 ⇒ which digits occur (10 calls), 10^4 → ≤ 36" fs={6.8} c="#a33" />
    </Dg>
  );
}

export function SeModesDiagram() {
  return (
    <Dg w={240} h={84}>
      <T x={6} y={10} t="secure carrier" b fs={7.5} a="s" />
      <B x={40} y={24} w={44} h={14} t="card" f="k" fs={7.5} />
      <A p={[[62, 24], [118, 24]]} />
      <T x={90} y={20} t="key" fs={7} />
      <B x={140} y={24} w={44} h={14} t="PC" fs={7.5} />
      <T x={166} y={27} t="fast; malware steals the key" fs={6.5} a="s" c="#a33" />
      <T x={6} y={48} t="signing device" b fs={7.5} a="s" />
      <B x={140} y={62} w={44} h={14} t="PC" fs={7.5} />
      <A p={[[118, 59], [62, 59]]} />
      <T x={90} y={55} t="data / hash" fs={7} />
      <B x={40} y={62} w={44} h={14} t="card" f="k" fs={7.5} />
      <A p={[[62, 66], [118, 66]]} />
      <T x={90} y={75} t="signature" fs={7} />
      <T x={166} y={60} t={'key never leaves;\nslow; malware can\nmisuse it after PIN'} fs={6.5} a="s" c="#a33" lh={1.15} />
    </Dg>
  );
}

export function EgDiagram() {
  return (
    <Dg w={240} h={86}>
      <B x={40} y={40} w={64} h={60} t={'key pool\nP keys\nk_1 … k_P'} f="y" fs={7.5} />
      <A p={[[72, 28], [108, 18]]} />
      <A p={[[72, 52], [108, 62]]} />
      <B x={150} y={16} w={84} h={16} t="A: {k_3, k_7, k_{19}, …}" fs={7.2} />
      <B x={150} y={64} w={84} h={16} t="B: {k_7, k_{12}, k_{40}, …}" fs={7.2} />
      <L p={[[150, 24], [150, 56]]} dash c="#176b3a" />
      <T x={156} y={43} t="share k_7 ⇒ link key" fs={6.8} a="s" c="#176b3a" />
      <T x={120} y={83} t="ring of k random keys per node · P(share) ≈ 1 − (1 − k/P)^k" fs={6.6} />
    </Dg>
  );
}

export function AmplificationDiagram() {
  const A_ = { x: 40, y: 50 };
  const Bn = { x: 200, y: 50 };
  const C = { x: 120, y: 14 };
  const node = (p: { x: number; y: number }, t: string) => (
    <>
      <circle cx={p.x} cy={p.y} r={9} fill="#e6ebff" stroke="currentColor" strokeWidth={0.8} />
      <T x={p.x} y={p.y + 3} t={t} b />
    </>
  );
  return (
    <Dg w={240} h={84}>
      <L p={[[A_.x + 9, A_.y], [Bn.x - 9, Bn.y]]} dash c="#a33" />
      <T x={120} y={60} t="old link key K (maybe overheard)" fs={6.7} c="#a33" />
      <A p={[[A_.x + 7, A_.y - 6], [C.x - 8, C.y + 4]]} c="#176b3a" />
      <A p={[[C.x + 8, C.y + 4], [Bn.x - 7, Bn.y - 6]]} c="#176b3a" />
      <T x={66} y={24} t="N" fs={7.5} c="#176b3a" />
      <T x={174} y={24} t="N" fs={7.5} c="#176b3a" />
      {node(A_, 'A')}
      {node(Bn, 'B')}
      {node(C, 'C')}
      <T x={120} y={74} t="PUSH: fresh N via neighbour C · new K′ = H(K ‖ N)" fs={6.8} />
      <T x={120} y={83} t="secure if either path is secure (preventive, local)" fs={6.5} c="#444" />
    </Dg>
  );
}

export function TeslaDiagram() {
  const ks = ['K_n', '…', 'K_2', 'K_1', 'K_0'];
  return (
    <Dg w={490} h={86} span={2}>
      {ks.map((k, i) => (
        <Fragment key={i}>
          <B x={40 + i * 60} y={14} w={34} h={14} t={k} f={i === 4 ? 'k' : 'b'} fs={7.5} />
          {i < 4 && <A p={[[57 + i * 60, 14], [83 + i * 60, 14]]} />}
          {i < 4 && <T x={70 + i * 60} y={10} t="F" fs={6.5} />}
        </Fragment>
      ))}
      <T x={300} y={17} t="K_0 = commitment, preloaded (authentic)" fs={6.8} a="s" />
      {[1, 2, 3, 4, 5].map((i) => (
        <Fragment key={i}>
          <L p={[[30 + (i - 1) * 90, 42], [30 + (i - 1) * 90, 50]]} />
          <T x={75 + (i - 1) * 90} y={40} t={`interval ${i}`} fs={6.8} />
          <B x={75 + (i - 1) * 90} y={56} w={70} h={13} t={`P_${i}, MAC_{K${i}}(P_${i})`} fs={7} />
        </Fragment>
      ))}
      <L p={[[30, 46], [480, 46]]} />
      {[1, 2, 3].map((i) => (
        <A key={i} p={[[75 + (i - 1) * 90, 63], [75 + (i - 1) * 90 + 20, 72], [75 + (i + 1) * 90 - 20, 72], [75 + (i + 1) * 90 - 10, 63]]} dash c="#176b3a" />
      ))}
      <T x={245} y={83} t="K_i disclosed d = 2 intervals later · receiver buffers, checks F(K_i) = K_{i−1}, then the MACs · needs loose time sync" fs={6.8} c="#444" />
    </Dg>
  );
}
