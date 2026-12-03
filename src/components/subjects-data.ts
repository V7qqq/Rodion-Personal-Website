/** KBTU subjects by semester (docs/content-inventory.md §1a): names only, no course codes, no grades.
 *  The ids are keys in education.subjects / education.semesters of src/locales; the last semester is in progress. */
export const SEMESTERS = [
  { id: 'f24', now: false, subjects: ['pp1', 'calc1', 'linalg', 'ict', 'history', 'english'] },
  { id: 's25', now: false, subjects: ['pp2', 'discrete', 'calc2', 'sociopol', 'english'] },
  { id: 'f25', now: false, subjects: ['algo', 'arch', 'db', 'stats', 'kaz1', 'pe'] },
  { id: 's26', now: false, subjects: ['web', 'oop', 'infra', 'blender', 'kaz2', 'pe'] },
  { id: 'f26', now: true, subjects: ['tools', 'openSource', 'fis', 'cyber', 'business', 'negotiations'] },
] as const;

export const CURRENT_SEMESTER = SEMESTERS[4];

/** UNT (ЕНТ) result, by Rodion's decision to publish it (DEC-31): points per subject and the maximum of each part.
 *  Names are keys in education.ent.subjects. 10 + 9 + 48 + 11 + 47 = 125 of 140. */
export const UNT = [
  { id: 'reading', score: 10, max: 10 },
  { id: 'mathLit', score: 9, max: 10 },
  { id: 'math', score: 48, max: 50 },
  { id: 'history', score: 11, max: 20 },
  { id: 'informatics', score: 47, max: 50 },
] as const;
export const UNT_TOTAL = { score: 125, max: 140 } as const;
