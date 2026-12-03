import { useTranslation } from 'react-i18next';

/** Placeholder from the scaffold; the shell agent builds the home page from the approved draft. */
export function HomePage() {
  const { t } = useTranslation();
  return (
    <section className="page" data-page="home">
      <h1 className="name">{t('home.name')}</h1>
      <p className="tag">{t('home.tagline')}</p>
    </section>
  );
}
