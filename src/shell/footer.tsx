import { useTranslation } from 'react-i18next';
import { AppLink } from './app-link';
import { ExternalLink } from './external-link';

export const REPO_URL = 'https://github.com/V7qqq/Rodion-Personal-Website';

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="foot">
      <span>{t('common.footerNote')}</span>
      <span>
        <AppLink to="contact">{t('common.privacy')}</AppLink> &nbsp;{' '}
        <ExternalLink href={REPO_URL}>{t('common.repo')}</ExternalLink>
      </span>
    </footer>
  );
}
