import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCourse } from '../CourseContext';
import { topicLabel } from '../quiz';
import { Markdown, Tex } from '../components/Markdown';
import type { PrintDiagram } from '../types';

type Tab = 'notes' | 'sheet';
type Density = 'compact' | 'readable';

/**
 * Printable exam material: condensed per-topic notes (`Topic.notes`) and a separate sheet with the
 * course's static diagrams (`Course.printDiagrams`), every formula and reference tables (`Course.notesAppendix`).
 */
export function ExamNotes() {
  const course = useCourse();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'sheet' ? 'sheet' : 'notes';
  const density: Density = params.get('density') === 'readable' ? 'readable' : 'compact';
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(params);
    n.set(k, v);
    setParams(n, { replace: true });
  };
  const withNotes = course.topics.filter((t) => t.notes);
  const hasSheet = !!course.printDiagrams || !!course.notesAppendix;
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('all');
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [diagrams, setDiagrams] = useState<PrintDiagram[] | null>(null);
  useEffect(() => {
    let live = true;
    if (tab === 'sheet' && course.printDiagrams && !diagrams) course.printDiagrams().then((d) => live && setDiagrams(d));
    return () => {
      live = false;
    };
  }, [tab, course, diagrams]);

  const inGroup = (g?: string) => group === 'all' || g === group;
  const matches = withNotes.filter((t) => inGroup(t.examGroup) && (!q || `${t.title} ${t.notes}`.toLowerCase().includes(q.toLowerCase())));
  const shown = matches.filter((t) => !hidden.has(t.id));
  const toggle = (id: string) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const dg = (diagrams ?? []).filter((d) => inGroup(d.examGroup) && (!q || `${d.title} ${d.note ?? ''}`.toLowerCase().includes(q.toLowerCase())));
  const showAppendix = !!course.notesAppendix && group === 'all' && !q;
  const formulaTopics = course.topics
    .filter((t) => inGroup(t.examGroup))
    .map((t) => ({ t, fs: t.sections.flatMap((s) => s.formulas ?? []) }))
    .filter((x) => x.fs.length > 0);

  return (
    <>
      <div className="page-head no-print">
        <div>
          <h1>Exam notes</h1>
          <p className="page-sub">
            Printable material for an open-book exam: condensed notes for {withNotes.length} topics{hasSheet ? ', and a separate sheet with diagrams, formulas and reference tables' : ''}. Print each tab
            separately (A4; “compact” = three columns of small type, “readable” = two columns).
          </p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => window.print()}>
            Print this sheet
          </button>
        </div>
      </div>
      <div className="row no-print" style={{ marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
        {hasSheet && (
          <div className="btn-group" role="group">
            <button className={tab === 'notes' ? 'on' : ''} onClick={() => set('tab', 'notes')}>
              Notes
            </button>
            <button className={tab === 'sheet' ? 'on' : ''} onClick={() => set('tab', 'sheet')}>
              Diagrams & formulas
            </button>
          </div>
        )}
        <div className="btn-group" role="group">
          <button className={density === 'compact' ? 'on' : ''} onClick={() => set('density', 'compact')}>
            Compact
          </button>
          <button className={density === 'readable' ? 'on' : ''} onClick={() => set('density', 'readable')}>
            Readable
          </button>
        </div>
        <input type="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="all">All topics</option>
          {course.examGroups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}: {g.title}
            </option>
          ))}
        </select>
      </div>

      <div className="print-only print-title">
        {course.code} {course.title} · {tab === 'notes' ? 'exam notes' : 'diagrams, formulas & reference'}
      </div>

      {tab === 'notes' ? (
        <>
          <div className="row no-print small" style={{ marginBottom: 14, flexWrap: 'wrap', gap: '4px 14px' }}>
            {matches.map((t) => (
              <label key={t.id} className="nowrap">
                <input type="checkbox" checked={!hidden.has(t.id)} onChange={() => toggle(t.id)} /> {topicLabel(t)}
              </label>
            ))}
          </div>
          <div className={`notes-print paper d-${density}`}>
            {shown.map((t) => (
              <section key={t.id} className="notes-topic">
                <h2>
                  <Link to={`/c/${course.id}/learn/${t.id}`} style={{ color: 'inherit' }}>
                    {topicLabel(t)} · {t.title}
                  </Link>
                </h2>
                <Markdown className="notes-body">{t.notes!}</Markdown>
              </section>
            ))}
          </div>
          {shown.length === 0 && <div className="card empty">No notes to show.</div>}
        </>
      ) : (
        <div className={`sheet-print paper d-${density}`}>
          {course.printDiagrams && !diagrams && <div className="muted small">Loading diagrams…</div>}
          {dg.length > 0 && (
            <div className="dg-grid">
              {dg.map((d) => (
                <figure key={d.id} className={`dg-card span-${d.span ?? 1}`}>
                  <figcaption>{d.title}</figcaption>
                  <d.component />
                  {d.note && <Markdown className="dg-note">{d.note}</Markdown>}
                </figure>
              ))}
            </div>
          )}
          {(formulaTopics.length > 0 || showAppendix) && (
            <section className="sheet-formulas">
              <h2>Formulas{showAppendix ? ' & reference' : ''}</h2>
              <div className="formula-cols">
                {formulaTopics.map(({ t, fs }) => (
                  <div key={t.id} className="f-topic">
                    <div className="f-topic-title">{topicLabel(t)}</div>
                    {fs.map((f) => (
                      <div key={f.id} className={f.tex.includes('\\begin{aligned}') ? 'f-row f-flow' : 'f-row'}>
                        <span className="f-name">{f.name}</span>{' '}
                        <Tex>{f.tex}</Tex>
                      </div>
                    ))}
                  </div>
                ))}
                {showAppendix &&
                  course
                    .notesAppendix!.split(/\n(?=#### )/)
                    .map((part, i) => (
                      <Markdown key={i} className="notes-body f-appendix">
                        {part}
                      </Markdown>
                    ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
