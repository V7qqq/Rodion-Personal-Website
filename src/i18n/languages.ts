/** Supported languages, in the order of the switcher. kk, ru, en are required by TSIS; es was added by Rodion (DEC-19). */
export const LANGS = ['kk', 'ru', 'en', 'es'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en';
export const STORAGE_KEY = 'lang';

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);

/** Root "/" (FR-04): the saved choice, then the first supported browser language, else English. */
export function pickLanguage(saved: string | null, browser: readonly string[]): Lang {
  if (isLang(saved)) return saved;
  for (const tag of browser) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLang(base)) return base;
  }
  return DEFAULT_LANG;
}

/** The same page in another language: /en/music → /kk/music (FR-03). */
export function swapLang(pathname: string, to: Lang): string {
  const parts = pathname.split('/');
  if (isLang(parts[1])) parts[1] = to;
  else parts.splice(1, 0, to);
  const out = parts.join('/');
  return out.endsWith(`/${to}`) ? `${out}/` : out;
}

/** Pages in navigation order; the slug is the path after the language ("" = home). */
export const PAGES = ['home', 'education', 'teaching', 'code', 'music', 'future', 'contact'] as const;
export type Page = (typeof PAGES)[number];
/** Pages outside the main navigation (DEC-41): the T-shirt collection, for signed-in visitors, and the account forms. */
export const EXTRAS = ['shirts', 'login', 'register'] as const;
export type Extra = (typeof EXTRAS)[number];
export type Route = Page | Extra;
export const slugOf = (p: Route) => (p === 'home' ? '' : p);
export const pageOf = (pathname: string): Route | 'notFound' => {
  const seg = pathname.split('/')[2] ?? '';
  if (seg === '') return 'home';
  if (seg === 'home') return 'notFound';
  return (PAGES as readonly string[]).includes(seg) || (EXTRAS as readonly string[]).includes(seg)
    ? (seg as Route)
    : 'notFound';
};

/** Where to go back after signing in: only a page of this site in one of its languages (no open redirect). */
export const safeNext = (next: string | null): string | null =>
  next && /^\/(kk|ru|en|es)\/[a-z-]*$/.test(next) ? next : null;
