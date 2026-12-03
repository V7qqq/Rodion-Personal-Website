import { useTranslation } from 'react-i18next';

/** Placeholder from the scaffold; the pages agent fills it from the approved draft and src/locales. */
export function ContactPage() {
  const { t } = useTranslation();
  return (
    <section className="page" data-page="contact">
      <div className="inner">
        <h1 className="ptitle">{t('common.nav.contact')}</h1>
      </div>
    </section>
  );
}
