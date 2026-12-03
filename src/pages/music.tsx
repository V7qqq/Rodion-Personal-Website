import { useTranslation } from 'react-i18next';

/** Placeholder from the scaffold; the pages agent fills it from the approved draft and src/locales. */
export function MusicPage() {
  const { t } = useTranslation();
  return (
    <section className="page" data-page="music">
      <div className="inner">
        <h1 className="ptitle">{t('common.nav.music')}</h1>
      </div>
    </section>
  );
}
