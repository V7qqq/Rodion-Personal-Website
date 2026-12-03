import { useTranslation } from 'react-i18next';

/** Placeholder from the scaffold; the pages agent fills it from the approved draft and src/locales. */
export function CodePage() {
  const { t } = useTranslation();
  return (
    <section className="page" data-page="code">
      <div className="inner">
        <h1 className="ptitle">{t('common.nav.code')}</h1>
      </div>
    </section>
  );
}
