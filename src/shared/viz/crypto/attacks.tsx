/** Attack labs: CBC padding oracle, LFSR + Berlekamp–Massey, Hellman/rainbow tables, ECDSA nonce leaks. */
import { useMemo, useState } from 'react';
import { KV, Seg, Slider, VizFrame } from '../kit';
import { Bits, Bytes, hex, randomBytes } from './ckit';
import { aesCipher, cbcEncrypt } from '../../math/crypto/aes';
import { pkcs7, utf8 } from '../../math/crypto/bytes';
import { makePaddingOracle, paddingOracleAttack } from '../../math/crypto/paddingOracle';
import { berlekampMassey, lfsrPeriod, lfsrSequence, polyString, PRIMITIVE_TAPS } from '../../math/crypto/lfsr';
import { buildTmto, chainPoints, lookupTmto, type TmtoParams } from '../../math/crypto/tmto';
import { bruteForcePartialNonce, ECDSA_CURVE, ECDSA_G, ECDSA_N, ecdsaSign, ecdsaVerify, hashToZn, publicKey, recoverFromKnownNonce, recoverFromReuse } from '../../math/crypto/ecdsa';
import { makeRng } from '../../math/random';

const ptStr = (p: { x: number; y: number } | null) => (p === null ? 'O' : `(${p.x}, ${p.y})`);

// ================================================================== padding oracle

export function PaddingOracleLab() {
  const [msg, setMsg] = useState('user=bob;role=guest;secret=7319');
  const [seed, setSeed] = useState(7);
  const [shown, setShown] = useState(0);
  const text = msg.slice(0, 48);
  const run = useMemo(() => {
    const E = aesCipher(randomBytes(16, seed));
    const iv = randomBytes(16, seed + 101);
    const pt = pkcs7(utf8(text), 16);
    const cts = cbcEncrypt(E, iv, pt);
    const oracle = makePaddingOracle(E);
    const { steps } = paddingOracleAttack(oracle, iv, cts);
    let acc = 0;
    const cum = steps.map((s) => (acc += s.tries));
    return { iv, pt, cts, steps, cum };
  }, [text, seed]);
  const { iv, pt, cts, steps, cum } = run;
  const n = Math.min(shown, steps.length);
  const known = new Map<number, number>();
  steps.slice(0, n).forEach((s) => known.set(s.block * 16 + s.pos, s.plain));
  const cur = n > 0 ? steps[n - 1] : null;
  const reset = (f: () => void) => {
    f();
    setShown(0);
  };
  const blockEnd = (i: number) => {
    // index just after the last step of the block that step i belongs to
    const b = steps[Math.min(i, steps.length - 1)]?.block ?? 0;
    let j = i;
    while (j < steps.length && steps[j].block === b) j++;
    return j;
  };
  return (
    <VizFrame
      title="CBC padding-oracle attack"
      caption="The server never reveals the key or the plaintext, only whether the padding was valid (an error code, a different message, or a timing difference). That single bit is enough to decrypt everything: an adaptive chosen-ciphertext attack. Countermeasure: authenticate before decrypting (Encrypt-then-MAC) or use an AEAD."
    >
      <div className="viz-controls">
        <label className="field" style={{ gridColumn: 'span 2' }}>
          secret message (on the server, max 48 chars)
          <input type="text" value={msg} onChange={(e) => reset(() => setMsg(e.target.value))} />
        </label>
        <button className="btn sm" style={{ alignSelf: 'end', justifySelf: 'start' }} onClick={() => reset(() => setSeed(seed + 1))}>
          new key & IV
        </button>
      </div>
      <p className="small">
        The attacker intercepted <b>IV ‖ C1 … C{cts.length}</b> (AES-128-CBC, PKCS#7). To attack block Cᵢ, send the two-block ciphertext (C′, Cᵢ) with a forged “previous block” C′. The server computes P′ = D<sub>K</sub>(Cᵢ) ⊕ C′. If the oracle says the padding is valid, P′ ends with 01, so D<sub>K</sub>(Cᵢ)[15] = C′[15] ⊕ 01 and Pᵢ[15] = D<sub>K</sub>(Cᵢ)[15] ⊕ Cᵢ₋₁[15]. Then aim for 02 02, 03 03 03, and so on.
      </p>
      <Bytes label="IV" data={iv} />
      {cts.map((c, i) => (
        <Bytes key={i} label={`C${i + 1}`} data={c} highlight={(j) => cur !== null && cur.block === i && j === cur.pos} />
      ))}
      <div className="row" style={{ gap: 6, margin: '8px 0', flexWrap: 'wrap' }}>
        <button className="btn sm" disabled={n >= steps.length} onClick={() => setShown(n + 1)}>
          next byte
        </button>
        <button className="btn sm" disabled={n >= steps.length} onClick={() => setShown(blockEnd(n))}>
          finish block
        </button>
        <button className="btn sm" disabled={n >= steps.length} onClick={() => setShown(steps.length)}>
          run all
        </button>
        <button className="btn sm" disabled={n === 0} onClick={() => setShown(0)}>
          reset
        </button>
      </div>
      <div className="small muted">recovered plaintext (· = not yet known; the padding bytes are part of the plaintext too)</div>
      {cts.map((_, b) => (
        <div key={b} className="bytes-row">
          <span className="bytes-label">P{b + 1}</span>
          <span className="bytes">
            {Array.from({ length: 16 }, (_, j) => {
              const v = known.get(b * 16 + j);
              const isCur = cur !== null && cur.block === b && cur.pos === j;
              return (
                <span key={j} className={`byte ${isCur ? 'hl' : ''}`} title={v === undefined ? 'unknown' : `0x${hex(v)}`}>
                  {v === undefined ? '·' : v >= 32 && v < 127 ? String.fromCharCode(v) : hex(v)}
                </span>
              );
            })}
          </span>
        </div>
      ))}
      {cur && (
        <div className="card tight" style={{ marginTop: 8 }}>
          <div className="small">
            Block {cur.block + 1}, byte {cur.pos}: target padding <b>{Array(cur.pad).fill(hex(cur.pad)).join(' ')}</b>. Forged previous block (bytes after position {cur.pos} are set to D<sub>K</sub>(C)⊕{hex(cur.pad)} from earlier steps):
          </div>
          <Bytes label="C′" data={cur.forged} highlight={(j) => j === cur.pos} />
          <div className="small mono">
            valid after {cur.tries} quer{cur.tries === 1 ? 'y' : 'ies'} → D(C)[{cur.pos}] = {hex(cur.forged[cur.pos])} ⊕ {hex(cur.pad)} = {hex(cur.inter)}; P[{cur.pos}] = {hex(cur.inter)} ⊕ C<sub>prev</sub>[{cur.pos}] = {hex(cur.plain)}
            {cur.plain >= 32 && cur.plain < 127 ? ` ('${String.fromCharCode(cur.plain)}')` : ''}
          </div>
          {cur.falsePositive > 0 && <div className="small">⚠ rejected {cur.falsePositive} false positive(s): the forged block happened to end in 02 02 (or longer); flipping byte {cur.pos - 1} exposed it.</div>}
        </div>
      )}
      <KV
        items={[
          { k: 'oracle queries so far', v: n === 0 ? 0 : cum[n - 1] },
          { k: 'bytes recovered', v: `${n} / ${pt.length}` },
          { k: 'worst case (256 per byte)', v: pt.length * 256 },
          { k: 'brute force on the key', v: '2¹²⁸' },
        ]}
      />
      {n === steps.length && <div className="callout good small">Done: the whole plaintext, including the padding, recovered with {cum[n - 1]} queries (≈ {Math.round(cum[n - 1] / pt.length)} per byte, ~128 expected) and without ever touching the key.</div>}
    </VizFrame>
  );
}

// ================================================================== LFSR

export function LfsrLab() {
  const [L, setL0] = useState(8);
  const [taps, setTaps] = useState<number[]>(PRIMITIVE_TAPS[8]);
  const [seed, setSeed] = useState(1);
  const [known, setKnown] = useState(16);
  const setL = (l: number) => {
    setL0(l);
    setTaps(PRIMITIVE_TAPS[l]);
    setKnown(2 * l);
  };
  const toggle = (k: number) => setTaps((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k].sort((a, b) => a - b)));
  const init = useMemo(() => {
    const r = makeRng(seed);
    const b: number[] = Array.from({ length: L }, () => r.int(0, 1));
    if (!b.includes(1)) b[0] = 1;
    return b;
  }, [L, seed]);
  const total = 200;
  const s = useMemo(() => lfsrSequence(taps, init, total), [taps, init]);
  const period = useMemo(() => lfsrPeriod(taps, init), [taps, init]);
  const max = 2 ** L - 1;
  const bm = berlekampMassey(s.slice(0, known));
  const predicted = lfsrSequence(bm.taps, s.slice(0, bm.L), total);
  const errors = s.slice(known).reduce((acc, b, i) => acc + (b !== predicted[known + i] ? 1 : 0), 0);
  const cL = taps.includes(L);
  return (
    <VizFrame
      title="LFSR: period and the Berlekamp–Massey attack"
      caption="An LFSR has excellent statistics and a huge period if its connection polynomial is primitive, but it is linear: 2L consecutive output bits (from known plaintext ⊕ ciphertext) let Berlekamp–Massey rebuild the register and predict the rest. Real designs add non-linearity (combiners, filters, irregular clocking) and must then resist correlation attacks."
    >
      <div className="viz-controls">
        <Slider label="register length L" value={L} min={3} max={16} step={1} onChange={setL} />
        <div className="row" style={{ gap: 6, alignSelf: 'end' }}>
          <button className="btn sm" onClick={() => setSeed(seed + 1)}>
            new seed
          </button>
          <button className="btn sm" onClick={() => setTaps(PRIMITIVE_TAPS[L])}>
            primitive preset
          </button>
        </div>
      </div>
      <div className="small">
        feedback taps c<sub>k</sub> (s<sub>j</sub> = ⊕ c<sub>k</sub>·s<sub>j−k</sub>):{' '}
        {Array.from({ length: L }, (_, i) => i + 1).map((k) => (
          <label key={k} className="small" style={{ marginRight: 8, whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={taps.includes(k)} onChange={() => toggle(k)} /> c{k}
          </label>
        ))}
      </div>
      <div className="small mono" style={{ margin: '6px 0' }}>
        connection polynomial C(x) = {polyString(taps)}
      </div>
      <div className="small muted">seed s₀…s<sub>{L - 1}</sub> and output (first 96 bits; seed highlighted)</div>
      <Bits bits={s.slice(0, 96).join('')} highlight={(i) => i < L} group={8} />
      <KV
        items={[
          { k: 'period from this seed', v: period === Infinity ? '— (c_L = 0)' : period.toLocaleString() },
          { k: 'maximum 2^L − 1', v: max.toLocaleString() },
          { k: 'state bits', v: L },
        ]}
      />
      {!cL ? (
        <div className="callout warn small">c{L} = 0: the oldest bit never feeds back, so this is really a shorter register (plus a delay).</div>
      ) : period === max ? (
        <div className="callout good small">Maximal period: C(x) is primitive, so every non-zero state is visited.</div>
      ) : (
        <div className="callout bad small">Period {period} &lt; {max}: C(x) is not primitive, so the state space splits into several short cycles.</div>
      )}
      <h4 style={{ margin: '14px 0 4px' }}>Attack: Berlekamp–Massey from known keystream</h4>
      <Slider label="known keystream bits" value={known} min={1} max={Math.min(64, total - 64)} step={1} onChange={setKnown} />
      <KV
        items={[
          { k: 'linear complexity found', v: bm.L },
          { k: 'recovered C(x)', v: <span className="mono small">{polyString(bm.taps)}</span> },
          { k: 'wrong predictions (next bits)', v: `${errors} / ${total - known}` },
        ]}
      />
      {errors === 0 ? (
        <div className="callout bad small">
          Broken: from {known} bits the attacker rebuilt the LFSR and predicts the whole remaining keystream{known >= 2 * L ? '' : ' (lucky, fewer than 2L bits happened to suffice here)'}. 2L = {2 * L} bits always suffice.
        </div>
      ) : (
        <div className="callout good small">Not enough data yet: with fewer than 2L = {2 * L} bits BM may find a shorter, wrong LFSR. Move the slider to 2L.</div>
      )}
    </VizFrame>
  );
}

// ================================================================== Hellman / rainbow tables

export function TmtoLab({ kind: k0 = 'hellman' }: Record<string, unknown>) {
  const [kind, setKind] = useState<'hellman' | 'rainbow'>(k0 === 'rainbow' ? 'rainbow' : 'hellman');
  const [bits, setBits] = useState(14);
  const [m, setM] = useState(256);
  const [t, setT] = useState(16);
  const [tables, setTables] = useState(4);
  const [trial, setTrial] = useState<{ key: string; ok: number; n: number; evals: number; fa: number } | null>(null);
  const params: TmtoParams = { bits, m, t, tables: kind === 'rainbow' ? 1 : tables, kind, seed: 11 };
  const key = JSON.stringify(params);
  const b = useMemo(() => buildTmto(JSON.parse(key) as TmtoParams), [key]);
  const N = 2 ** bits;
  const attack = () => {
    const r = makeRng(trial ? trial.n + 99 : 99);
    let ok = 0;
    let evals = 0;
    let fa = 0;
    const n = 200;
    for (let i = 0; i < n; i++) {
      const secret = r.int(0, N - 1);
      const res = lookupTmto(b, b.f(secret));
      if (res.key !== null) ok++;
      evals += res.evals;
      fa += res.falseAlarms;
    }
    setTrial({ key, ok, n, evals: evals / n, fa: fa / n });
  };
  const tr = trial && trial.key === key ? trial : null;
  const chains = b.tables[0].starts.slice(0, 4).map((s) => chainPoints(b, 0, s));
  const stored = m * b.tables.length;
  return (
    <VizFrame
      title="Time–memory trade-off: Hellman and rainbow tables"
      caption="Precompute chains key → f(key) → reduce → … and store only (start, end). Online, walk from the target until an endpoint matches, then rebuild that chain. Chains merge because f is a random function (not a permutation): merged chains waste coverage. Hellman uses many tables with different reductions; rainbow tables change the reduction in every column, so chains only merge if they collide in the same column. Salting defeats both (one table per salt)."
    >
      <Seg value={kind} onChange={(v) => setKind(v)} options={[{ v: 'hellman', label: 'Hellman tables' }, { v: 'rainbow', label: 'Rainbow table' }]} />
      <div className="viz-controls" style={{ marginTop: 8 }}>
        <Slider label="key bits (N = 2^n)" value={bits} min={10} max={16} step={1} onChange={setBits} />
        <Slider label="chains m" value={m} min={16} max={2048} step={16} onChange={setM} />
        <Slider label="chain length t" value={t} min={4} max={256} step={4} onChange={setT} />
        {kind === 'hellman' && <Slider label="tables ℓ" value={tables} min={1} max={16} step={1} onChange={setTables} />}
      </div>
      <p className="small">
        Toy one-way function f(k) = “encryption of a fixed plaintext under key k”, an n-bit random function. Chain: x₀ → R(f(x₀)) → …, length t; {kind === 'hellman' ? 'each table has its own reduction R_ℓ' : 'column i uses its own reduction R_i'}.
      </p>
      <KV
        items={[
          { k: 'key space N', v: N.toLocaleString() },
          { k: 'precomputation (f evals)', v: `${b.evals.toLocaleString()} (${((b.evals / N) * 100).toFixed(0)} % of N)` },
          { k: 'memory: stored (start, end)', v: stored.toLocaleString() },
          { k: 'coverage of key space', v: `${(b.coverage * 100).toFixed(1)} %` },
          { k: 'chains merged (same end)', v: b.merged },
          { k: 'm·t² / N per table (Hellman: ≈ 1 is the sweet spot)', v: ((m * t * t) / N).toFixed(2) },
        ]}
      />
      <div className="row" style={{ gap: 8, margin: '8px 0' }}>
        <button className="btn sm" onClick={attack}>
          attack 200 random keys
        </button>
        {tr && (
          <span className="small">
            success <b>{((tr.ok / tr.n) * 100).toFixed(0)} %</b> · online f-evals ≈ {Math.round(tr.evals)} per key (vs {Math.round(N / 2).toLocaleString()} for brute force) · false alarms ≈ {tr.fa.toFixed(1)}
          </span>
        )}
      </div>
      <div className="small muted">first chains of table 1 (hex, start … end; only start and end are stored)</div>
      <div className="mono small" style={{ overflowX: 'auto' }}>
        {chains.map((c, i) => (
          <div key={i} style={{ whiteSpace: 'nowrap' }}>
            <b>{hex(c[0], 4)}</b> → {c.slice(1, 7).map((x) => hex(x, 4)).join(' → ')} → … → <b>{hex(c[c.length - 1], 4)}</b>
          </div>
        ))}
      </div>
      <div className="callout small" style={{ marginTop: 8 }}>
        Trade-off curve TM² = N² (Hellman), e.g. T = M = N<sup>2/3</sup>. Things to try: raise t with m fixed (coverage grows but merges and false alarms grow too); in Hellman mode add tables to cover more; switch to rainbow with m·t equal to Hellman's total and compare merges and online cost.
      </div>
    </VizFrame>
  );
}

// ================================================================== ECDSA nonce leaks

export function EcdsaLab({ tab: t0 = 'reuse' }: Record<string, unknown>) {
  const [tab, setTab] = useState<'reuse' | 'known' | 'partial'>(t0 === 'known' ? 'known' : t0 === 'partial' ? 'partial' : 'reuse');
  const [d, setD] = useState(777);
  const Q = publicKey(d);
  return (
    <VizFrame
      title="ECDSA: how nonce leaks reveal the private key"
      caption="Every ECDSA signature satisfies s·k ≡ h + r·d (mod n): one linear equation in the secret nonce k and the key d. Revealing k, reusing it, or leaking a few bits of it across many signatures (biased RNG, timing of the scalar multiplication) gives away d. Defences: a CSPRNG or deterministic nonces (RFC 6979) and constant-time scalar multiplication."
    >
      <p className="small">
        Toy curve y² = x³ + x + {ECDSA_CURVE.b} over 𝔽<sub>{ECDSA_CURVE.p}</sub>, prime group order n = {ECDSA_N}, G = {ptStr(ECDSA_G)}. Sign: R = kG, r = x(R) mod n, s = k⁻¹(h + r·d) mod n.
      </p>
      <div className="viz-controls">
        <Slider label="private key d" value={d} min={1} max={ECDSA_N - 1} step={1} onChange={setD} />
      </div>
      <KV items={[{ k: 'public key Q = dG', v: ptStr(Q) }]} />
      <Seg
        value={tab}
        onChange={setTab}
        options={[
          { v: 'reuse', label: 'Reused nonce' },
          { v: 'known', label: 'Leaked nonce' },
          { v: 'partial', label: 'Partially leaked nonce' },
        ]}
      />
      <div style={{ marginTop: 10 }}>{tab === 'reuse' ? <EcdsaReuse d={d} /> : tab === 'known' ? <EcdsaKnown d={d} /> : <EcdsaPartial d={d} />}</div>
    </VizFrame>
  );
}

/** Nearest nonce ≥ k that gives a valid signature (r, s ≠ 0). */
function signNear(d: number, h: number, k: number) {
  for (let i = 0; i < ECDSA_N; i++) {
    const kk = ((k - 1 + i) % (ECDSA_N - 1)) + 1;
    const s = ecdsaSign(d, h, kk);
    if (s) return { k: kk, sig: s };
  }
  throw new Error('no valid nonce');
}

function EcdsaReuse({ d }: { d: number }) {
  const [m1, setM1] = useState('transfer 10 EUR to Alice');
  const [m2, setM2] = useState('transfer 20 EUR to Bob');
  const [k1, setK1] = useState(345);
  const [k2, setK2] = useState(678);
  const [reuse, setReuse] = useState(true);
  const Q = publicKey(d);
  const h1 = hashToZn(m1);
  const h2 = hashToZn(m2);
  const a = signNear(d, h1, k1);
  const b = signNear(d, h2, reuse ? a.k : k2);
  const rec = recoverFromReuse(h1, a.sig, h2, b.sig);
  return (
    <>
      <div className="viz-controls">
        <Slider label="nonce k₁" value={k1} min={1} max={ECDSA_N - 1} step={1} onChange={setK1} />
        <label className="row small" style={{ gap: 6 }}>
          <input type="checkbox" checked={reuse} onChange={(e) => setReuse(e.target.checked)} /> buggy RNG: reuse k₁ for the second signature
        </label>
        {!reuse && <Slider label="nonce k₂" value={k2} min={1} max={ECDSA_N - 1} step={1} onChange={setK2} />}
      </div>
      <div className="grid cols-2" style={{ gap: 8 }}>
        {[
          { m: m1, set: setM1, h: h1, x: a },
          { m: m2, set: setM2, h: h2, x: b },
        ].map((v, i) => (
          <div key={i} className="card tight">
            <label className="field">
              message {i + 1}
              <input type="text" value={v.m} onChange={(e) => v.set(e.target.value)} />
            </label>
            <div className="small mono">
              h = {v.h}, r = {v.x.sig.r}, s = {v.x.sig.s}
            </div>
            <span className={`verdict ${ecdsaVerify(Q, v.h, v.x.sig) ? 'good' : 'bad'}`}>{ecdsaVerify(Q, v.h, v.x.sig) ? 'valid' : 'invalid'}</span>
          </div>
        ))}
      </div>
      {rec ? (
        <div className="callout bad small">
          Same r ⇒ same nonce. s₁ − s₂ = k⁻¹(h₁ − h₂), so k = (h₁ − h₂)(s₁ − s₂)⁻¹ mod n = <b>{rec.k}</b>, then d = (s₁k − h₁)·r⁻¹ mod n = <b>{rec.d}</b>
          {rec.d === d ? ': the private key, from two public signatures.' : '.'} (The PlayStation 3 signing key fell this way.)
        </div>
      ) : (
        <div className="callout good small">Different r values: two equations, but with the unknowns k₁, k₂ and d. Not enough to solve.</div>
      )}
    </>
  );
}

function EcdsaKnown({ d }: { d: number }) {
  const [m, setM] = useState('firmware v2.1');
  const [k, setK] = useState(500);
  const h = hashToZn(m);
  const x = signNear(d, h, k);
  const rec = recoverFromKnownNonce(h, x.sig, x.k);
  return (
    <>
      <div className="viz-controls">
        <label className="field">
          message
          <input type="text" value={m} onChange={(e) => setM(e.target.value)} />
        </label>
        <Slider label="nonce k (leaked: debug log, weak RNG, a time-based seed…)" value={k} min={1} max={ECDSA_N - 1} step={1} onChange={setK} />
      </div>
      <div className="small mono">
        signature (r, s) = ({x.sig.r}, {x.sig.s}), h = {h}
      </div>
      <div className="callout bad small">
        One signature and its nonce: d = (s·k − h)·r⁻¹ mod n = <b>{rec}</b>
        {rec === d ? ' = the private key.' : '.'} The nonce is as secret as the key itself, and must never be predictable or reused.
      </div>
    </>
  );
}

function EcdsaPartial({ d }: { d: number }) {
  const [k, setK] = useState(0b1011001110);
  const [unknown, setUnknown] = useState(4);
  const h = hashToZn('login challenge 42');
  const x = signNear(d, h, k);
  const knownPart = x.k >> unknown;
  const res = bruteForcePartialNonce(x.sig, knownPart, unknown);
  const rec = res.k !== null ? recoverFromKnownNonce(h, x.sig, res.k) : null;
  const kb = x.k.toString(2).padStart(10, '0');
  return (
    <>
      <div className="viz-controls">
        <Slider label="nonce k" value={k} min={1} max={ECDSA_N - 1} step={1} onChange={setK} />
        <Slider label="secret low bits of k (the rest leaked)" value={unknown} min={1} max={10} step={1} onChange={setUnknown} />
      </div>
      <div className="small mono">
        k = {kb.slice(0, 10 - unknown)}
        <span className="faint">{'?'.repeat(unknown)}</span> (binary) · signature (r, s) = ({x.sig.r}, {x.sig.s})
      </div>
      <div className="callout bad small">
        Try all 2^{unknown} = {2 ** unknown} completions and check which one gives x(kG) = r: found k = <b>{res.k ?? '—'}</b> after {res.tries} tries, so d = <b>{rec ?? '—'}</b>
        {rec === d ? ' (correct)' : ''}.
      </div>
      <div className="callout small">
        At real size (256-bit n) brute force over the unknown part is hopeless, but each signature with a few leaked or biased nonce bits gives an inequality “k<sub>i</sub> = a<sub>i</sub> + b<sub>i</sub>d is small”: a hidden number problem. Collecting enough such signatures (e.g. selected by fast signing times) and running lattice reduction (LLL/BKZ) recovers d: Minerva, TPM-FAIL.
      </div>
    </>
  );
}
