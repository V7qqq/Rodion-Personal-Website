import { isLang, pageOf, pickLanguage, swapLang } from '../../src/i18n/languages';

describe('language rules', () => {
  it('FR-04: saved language wins', () => expect(pickLanguage('ru', ['en-US'])).toBe('ru'));
  it('FR-04: then the first supported browser language', () =>
    expect(pickLanguage(null, ['de-DE', 'kk-KZ', 'en'])).toBe('kk'));
  it('FR-04: an unsupported saved value is ignored', () => expect(pickLanguage('fr', ['es-ES'])).toBe('es'));
  it('FR-04: otherwise English', () => expect(pickLanguage(null, ['de', 'fr'])).toBe('en'));
  it('FR-03: switching keeps the page', () => {
    expect(swapLang('/en/music', 'kk')).toBe('/kk/music');
    expect(swapLang('/ru/', 'es')).toBe('/es/');
    expect(swapLang('/en', 'ru')).toBe('/ru/');
  });
  it('a path without a language gets one', () => expect(swapLang('/education', 'en')).toBe('/en/education'));
  it('only the four languages are valid', () => {
    expect(['kk', 'ru', 'en', 'es'].every(isLang)).toBe(true);
    expect(isLang('de')).toBe(false);
    expect(isLang(undefined)).toBe(false);
  });
  it('maps paths to pages', () => {
    expect(pageOf('/en/')).toBe('home');
    expect(pageOf('/kk/teaching')).toBe('teaching');
    expect(pageOf('/en/nope')).toBe('notFound');
    expect(pageOf('/en/home')).toBe('notFound');
  });
});
