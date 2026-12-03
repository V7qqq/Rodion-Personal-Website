import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LANGS, PAGES, swapLang } from '../i18n/languages';
import { AppLink } from './app-link';

/** Placeholder header from the scaffold: skip link, home link, language switcher, plain nav.
 *  The shell agent replaces it with the draft's header, full-screen menu and photo previews. */
export function Header() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <header id="hdr">
      <a className="skip" href="#main">
        {t('common.skip')}
      </a>
      <AppLink to="home" aria-label={t('common.homeLink')}>
        Rodion
      </AppLink>
      <div className="langs" role="group" aria-label={t('common.language')}>
        {LANGS.map((l) => (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={i18n.language === l}
            onClick={() => navigate(swapLang(pathname, l))}
          >
            {t(`common.languages.${l}`)}
          </button>
        ))}
      </div>
      <nav aria-label={t('common.mainNav')}>
        <ul>
          {PAGES.map((p) => (
            <li key={p}>
              <AppLink to={p}>{t(`common.nav.${p}`)}</AppLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
