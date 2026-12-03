import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { pageOf } from '../i18n/languages';
import { AppLink } from './app-link';
import { ExternalLink } from './external-link';
import { requestIntroReplay } from './intro-bus';

export const REPO_URL = 'https://github.com/V7qqq/Rodion-Personal-Website';

/** Footer on every page: a note on how the site was made, the privacy statement (on Contact) and the source code.
 *  On Home it also offers to replay the intro. */
export function Footer() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const home = pageOf(pathname) === 'home';
  return (
    <footer className="foot">
      <span>{t('common.footerNote')}</span>
      <span className="foot-links">
        {home && (
          <button type="button" onClick={() => requestIntroReplay()}>
            {t('home.replayIntro')}
          </button>
        )}
        <AppLink to="contact">{t('common.privacy')}</AppLink>
        <ExternalLink href={REPO_URL}>{t('common.repo')}</ExternalLink>
      </span>
    </footer>
  );
}
