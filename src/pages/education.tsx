import { useTranslation } from 'react-i18next';

/** Placeholder from the scaffold; the pages agent fills it from the approved draft and src/locales. */
export function EducationPage() {
  const { t } = useTranslation();
  return (
    <section className="page" data-page="education">
      <div className="inner">
        <h1 className="ptitle">{t('common.nav.education')}</h1>
      </div>
    </section>
  );
}
