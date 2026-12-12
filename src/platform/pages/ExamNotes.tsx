import { useState } from 'react';
import { Link } from 'react-router';
import { useCourse } from '../CourseContext';
import { topicLabel } from '../quiz';
import { Markdown } from '../components/Markdown';

/** Condensed per-topic notes (`Topic.notes`), laid out to be printed — e.g. for open-book exams. */
export function ExamNotes() {
  const course = useCourse();
  const withNotes = course.topics.filter((t) => t.notes);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('all');
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const matches = withNotes.filter(
    (t) => (group === 'all' || t.examGroup === group) && (!q || `${t.title} ${t.notes}`.toLowerCase().includes(q.toLowerCase())),
  );
  const shown = matches.filter((t) => !hidden.has(t.id));
  const toggle = (id: string) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Exam notes</h1>
          <p className="page-sub">
            Condensed notes for {withNotes.length} topics. Printing uses two columns and small type, so the whole set fits on a few sheets. Untick
            topics you don't want to print.
          </p>
        </div>
        <div className="row no-print">
          <button className="btn" onClick={() => window.print()}>
            Print
          </button>
        </div>
      </div>
      <div className="row no-print" style={{ marginBottom: 8 }}>
        <input type="search" placeholder="Search the notes…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="all">All topics</option>
          {course.examGroups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}: {g.title}
            </option>
          ))}
        </select>
      </div>
      <div className="row no-print small" style={{ marginBottom: 14, flexWrap: 'wrap', gap: '4px 14px' }}>
        {matches.map((t) => (
          <label key={t.id} className="nowrap">
            <input type="checkbox" checked={!hidden.has(t.id)} onChange={() => toggle(t.id)} /> {topicLabel(t)}
          </label>
        ))}
      </div>
      <div className="notes-print">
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
  );
}
