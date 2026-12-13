import type { Topic } from '../../../platform/types';
import { l01 } from './l01';
import { l02 } from './l02';
import { l03 } from './l03';
import { l04 } from './l04';
import { l05 } from './l05';
import { l06 } from './l06';
import { l07 } from './l07';
import { l08 } from './l08';
import { l09 } from './l09';
import { l10 } from './l10';
import { l11 } from './l11';
import { l12 } from './l12';
import { asg } from './asg';
import { NOTES } from '../notes';
import { PROTOCOL_FORMULAS } from '../protocols';

/**
 * Printable notes live in ../notes.ts so the whole exam sheet can be edited in one place;
 * protocol message flows (L06/L07) live in ../protocols.ts and are added to their sections' formulas.
 */
export const topics: Topic[] = [l01, l02, l03, l04, l05, l06, l07, l08, l09, l10, l11, l12, asg].map((t) => {
  const extra = PROTOCOL_FORMULAS[t.id];
  const sections = extra
    ? t.sections.map((s) => (extra[s.id] ? { ...s, formulas: [...(s.formulas ?? []), ...extra[s.id]] } : s))
    : t.sections;
  return { ...t, sections, notes: NOTES[t.id] };
});
