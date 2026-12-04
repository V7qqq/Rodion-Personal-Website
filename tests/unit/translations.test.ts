import en from '../../src/locales/en/translation.json';
import ru from '../../src/locales/ru/translation.json';
import kk from '../../src/locales/kk/translation.json';
import es from '../../src/locales/es/translation.json';

// AC-05 / NFR-08: every key exists, is a non-empty string, in all four languages; no TODO ships (AGENTS.md §2.5).
type Tree = { [k: string]: string | Tree };
const flat = (t: Tree, pre = ''): Record<string, string> =>
  Object.entries(t).reduce<Record<string, string>>((acc, [k, v]) => {
    if (typeof v === 'string') acc[pre + k] = v;
    else Object.assign(acc, flat(v, `${pre}${k}.`));
    return acc;
  }, {});
const LOCALES = { en, ru, kk, es } as Record<string, Tree>;
const base = Object.keys(flat(LOCALES.en!)).sort();

describe('translations', () => {
  it.each(['ru', 'kk', 'es'])('%s has exactly the English keys', (l) => {
    expect(Object.keys(flat(LOCALES[l]!)).sort()).toEqual(base);
  });

  it.each(['en', 'ru', 'kk', 'es'])('%s has no empty strings and no TODO', (l) => {
    for (const [k, v] of Object.entries(flat(LOCALES[l]!))) {
      expect(v.trim(), `${l}:${k}`).not.toBe('');
      expect(v, `${l}:${k}`).not.toMatch(/TODO/);
    }
  });

  it('Kazakh text really uses Kazakh letters', () => {
    expect(Object.values(flat(LOCALES.kk!)).join(' ')).toMatch(/[әғқңөұүһі]/);
  });

  it('every page has a translated title and description', () => {
    for (const p of ['home', 'education', 'teaching', 'code', 'music', 'future', 'contact', 'shirts', 'login', 'register', 'notFound'])
      for (const l of ['en', 'ru', 'kk', 'es']) {
        const f = flat(LOCALES[l]!);
        expect(f[`meta.${p}.title`], `${l} ${p}`).toBeTruthy();
        expect(f[`meta.${p}.description`], `${l} ${p}`).toBeTruthy();
      }
  });
});
