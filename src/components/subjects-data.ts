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
