import { useTranslation } from 'react-i18next';
import { AppLink } from '../shell/app-link';

/** Unknown route inside a language: translated 404 with a link home (FR-12, AC-17), in the draft's type and colour. */
export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <section className="page nf" data-page="notFound">
      <div className="inner">
        <h1 className="ptitle">{t('notFound.title')}</h1>
        <p className="lede">{t('notFound.text')}</p>
        <AppLink to="home" className="back">
          <b aria-hidden="true">←</b>
          <span className="u">{t('notFound.back')}</span>
        </AppLink>
      </div>
    </section>
  );
}
