/**
 * A tiny SVG kit for static, print-friendly diagrams (black on white, small text).
 * Coordinates are in viewBox units; one print column is ~245 units wide, so text size 8–9 stays legible.
 * Labels support a mini markup: `_x` / `_{xy}` subscript (one character without braces), `^x` / `^{xy}` superscript, `**bold**`.
 */
import { createContext, Fragment, useContext, useId, type ReactNode } from 'react';

const ArrowId = createContext('');
export const COL = 245;

type Pt = [number, number];

export function Dg({ w, h, span = 1, children }: { w: number; h: number; span?: number; children: ReactNode }) {
  const id = `ah${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className="dg" viewBox={`0 0 ${w} ${h}`} style={{ width: `${Math.min(100, (w / (span * COL)) * 100)}%` }} role="img">
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M0,1 L10,5 L0,9 z" fill="currentColor" />
        </marker>
      </defs>
      <ArrowId.Provider value={id}>{children}</ArrowId.Provider>
    </svg>
  );
}

/** Parse the label markup into tspans. */
function rich(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|([_^])\{([^}]*)\}|([_^])([^\s{}])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1] !== undefined) out.push(<tspan key={k++} fontWeight={700}>{m[1]}</tspan>);
    else {
      const kind = m[2] ?? m[4];
      const txt = m[3] ?? m[5];
      out.push(
        <tspan key={k++} baselineShift={kind === '_' ? 'sub' : 'super'} fontSize="72%">
          {txt}
        </tspan>,
      );
    }
    last = re.lastIndex;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

export type Fill = 'none' | 'w' | 'b' | 'k' | 'r' | 'g' | 'y';
const FILL: Record<Fill, string> = { none: 'none', w: '#fff', b: '#e6ebff', k: '#fff1d0', r: '#fde0e0', g: '#ddf3e4', y: '#f3f3f3' };

/** Multi-line text. `a` = anchor (m/s/e). */
export function T({ x, y, t, fs = 8.5, a = 'm', b, i, c, lh = 1.2 }: { x: number; y: number; t: string; fs?: number; a?: 'm' | 's' | 'e'; b?: boolean; i?: boolean; c?: string; lh?: number }) {
  const lines = t.split('\n');
  const anchor = a === 'm' ? 'middle' : a === 's' ? 'start' : 'end';
  return (
    <text x={x} y={y} fontSize={fs} textAnchor={anchor} fontWeight={b ? 700 : 400} fontStyle={i ? 'italic' : undefined} fill={c ?? 'currentColor'}>
      {lines.map((l, j) => (
        <tspan key={j} x={x} dy={j === 0 ? 0 : fs * lh}>
          {rich(l)}
        </tspan>
      ))}
    </text>
  );
}

/** Box centred at (x, y) with an optional (multi-line) label. */
export function B({ x, y, w, h = 16, t, f = 'b', fs = 8.5, dash, r = 2, b }: { x: number; y: number; w: number; h?: number; t?: string; f?: Fill; fs?: number; dash?: boolean; r?: number; b?: boolean }) {
  const n = t ? t.split('\n').length : 0;
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={FILL[f]} stroke="currentColor" strokeWidth={0.8} strokeDasharray={dash ? '3 2' : undefined} />
      {t && <T x={x} y={y + fs * 0.35 - ((n - 1) * fs * 1.15) / 2} t={t} fs={fs} b={b} lh={1.15} />}
    </g>
  );
}

/** Polyline arrow through the points. `h`: which ends get a head. */
export function A({ p, h = 'e', dash, c, sw = 0.8 }: { p: Pt[]; h?: 'e' | 's' | 'b' | 'n'; dash?: boolean; c?: string; sw?: number }) {
  const id = useContext(ArrowId);
  const m = `url(#${id})`;
  return (
    <polyline
      points={p.map((q) => q.join(',')).join(' ')}
      fill="none"
      stroke={c ?? 'currentColor'}
      strokeWidth={sw}
      strokeDasharray={dash ? '3 2' : undefined}
      markerEnd={h === 'e' || h === 'b' ? m : undefined}
      markerStart={h === 's' || h === 'b' ? m : undefined}
    />
  );
}
export const L = (props: { p: Pt[]; dash?: boolean; c?: string; sw?: number }) => <A {...props} h="n" />;

/** XOR node. */
export function X({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  return (
    <g stroke="currentColor" strokeWidth={0.8} fill="#fff">
      <circle cx={x} cy={y} r={r} />
      <line x1={x - r} y1={y} x2={x + r} y2={y} />
      <line x1={x} y1={y - r} x2={x} y2={y + r} />
    </g>
  );
}

/** Circle node with a symbol (⊗, +, ‖ …). */
export function O({ x, y, s, r = 5.5, f = 'w' }: { x: number; y: number; s: string; r?: number; f?: Fill }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={FILL[f]} stroke="currentColor" strokeWidth={0.8} />
      <T x={x} y={y + 3} t={s} fs={8} />
    </g>
  );
}

export const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={1.6} fill="currentColor" />;

/** Message-sequence chart: parties on top, one arrow per message, optional notes at a party. */
export type Msg = { f: number; t: number; l: string; dash?: boolean } | { at: number; n: string; side?: 'l' | 'r' };
export function Proto({ parties, msgs, w = 240, span = 1, fs = 7.6, row = 16, pad = 26 }: { parties: string[]; msgs: Msg[]; w?: number; span?: number; fs?: number; row?: number; pad?: number }) {
  const xs = parties.map((_, i) => (parties.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (parties.length - 1)));
  const top = 16;
  const h = top + 10 + msgs.length * row + 4;
  return (
    <Dg w={w} h={h} span={span}>
      {parties.map((p, i) => (
        <Fragment key={i}>
          <B x={xs[i]} y={9} w={Math.max(22, p.length * 5.2 + 8)} h={13} t={p} fs={8} f="y" b />
          <L p={[[xs[i], 15.5], [xs[i], h - 2]]} dash c="#888" sw={0.6} />
        </Fragment>
      ))}
      {msgs.map((m, j) => {
        const y = top + 10 + j * row + row - 3;
        const num = msgs.slice(0, j + 1).filter((q) => !('at' in q)).length;
        if ('at' in m) {
          const right = m.side !== 'l';
          return <T key={j} x={xs[m.at] + (right ? 4 : -4)} y={y - 2} t={m.n} fs={fs - 0.4} a={right ? 's' : 'e'} i c="#444" />;
        }
        const x1 = xs[m.f];
        const x2 = xs[m.t];
        const lx = (x1 + x2) / 2;
        return (
          <Fragment key={j}>
            <A p={[[x1, y], [x2 + (x2 > x1 ? -1 : 1), y]]} dash={m.dash} />
            <T x={lx} y={y - 4} t={m.l} fs={fs} />
            <T x={x1 + (x2 > x1 ? -3 : 3)} y={y + 2.5} t={String(num)} fs={5.5} a={x2 > x1 ? 'e' : 's'} c="#999" />
          </Fragment>
        );
      })}
    </Dg>
  );
}
