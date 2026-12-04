import { Fragment, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { RevealTitle } from '../components/reveal-title';
import { InkFigure } from '../components/ink-figure';
import { Odometer } from '../components/odometer';
import { ReviewQuote } from '../components/review-quote';
import { PREPLY_URL } from '../components/links';
import { StageLight } from '../components/stage-light';
import { ExpoRoom } from '../components/expo-room';
import { reducedMotion } from '../shell/env';
import './pages.css';

const STATS = ['rating', 'reviews', 'lessons', 'years'] as const;
const REVIEWS = ['sue', 'sydney', 'hugo', 'alaya', 'sehwan', 'nicki'] as const;

/** Teaching (FR-08, AC-06, AC-07): Preply numbers with the snapshot date and a live link, where and how Rodion
 *  teaches, and six short review quotes (first names only, original English). The quotes ride through the expo room
 *  as the page scrolls (Rodion, log 009); with reduced motion they are a plain grid. */
export function TeachingPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  const [still] = useState(reducedMotion); // reduced motion: the reviews as a plain grid instead of the room
  const title = t('teaching.reviewsTitle');

  return (
    <section className="page" data-page="teaching" ref={root}>
      <StageLight />
      <div className="inner">
        <RevealTitle text={t('common.nav.teaching')} />
        <p className="lede fx">{t('teaching.lede')}</p>
        <div className="two fx">
          <InkFigure
            src="preply-banner.webp"
            width={1280}
            height={720}
            alt={t('teaching.banner.alt')}
            caption={t('teaching.banner.caption')}
            tilt
          />
          <div>
            <dl className="facts">
              {STATS.map((s) => (
                <Fragment key={s}>
                  <dt>
                    <Odometer value={t(`teaching.stats.${s}Term`)} />
                  </dt>
                  <dd>{t(`teaching.stats.${s}`)}</dd>
                </Fragment>
              ))}
            </dl>
            <p className="asof">
              {t('teaching.stats.asOf')} <ExternalLink href={PREPLY_URL}>{t('teaching.stats.profile')}</ExternalLink>
            </p>
          </div>
        </div>

        <div className="two tinfo fx">
          <section aria-labelledby="t-work">
            <h2 className="sub2" id="t-work">
              {t('teaching.work.title')}
            </h2>
            <ul className="jobs">
              <li>
                <b>{t('teaching.work.preply')}</b>
                <span>{t('teaching.work.preplyRole')}</span>
              </li>
              <li>
                <b>{t('teaching.work.okb')}</b>
                <span>{t('teaching.work.okbTutor')}</span>
                <span>{t('teaching.work.okbPro')}</span>
              </li>
            </ul>
          </section>
          <section aria-labelledby="t-method">
            <h2 className="sub2" id="t-method">
              {t('teaching.method.title')}
            </h2>
            <p className="method">{t('teaching.method.text')}</p>
          </section>
        </div>
      </div>

      {still ? (
        <div className="inner after-room">
          <section className="reviews" aria-labelledby="t-reviews">
            <RevealTitle as="h2" size="sub" id="t-reviews" text={title} />
            <div className="quotes fx">
              {REVIEWS.map((r) => (
                <ReviewQuote
                  key={r}
                  quote={t(`teaching.reviews.${r}.quote`)}
                  caption={t(`teaching.reviews.${r}.caption`)}
                />
              ))}
            </div>
          </section>
        </div>
      ) : (
        <section className="reviews-room" aria-labelledby="t-reviews">
          <ExpoRoom
            title={
              <h2 className="ex-title" id="t-reviews">
                <span>
                  <span className="pa" aria-hidden="true">
                    (
                  </span>
                  {title}
                  <span className="pa" aria-hidden="true">
                    )
                  </span>
                </span>
              </h2>
            }
            left="Preply"
            right={`${t('teaching.stats.ratingTerm')} — ${t('teaching.stats.rating')}`}
            hint={t('teaching.reviewsHint')}
          >
            {REVIEWS.map((r) => (
              <figure className="ex-card" key={r}>
                <blockquote lang="en">
                  <p>{t(`teaching.reviews.${r}.quote`)}</p>
                </blockquote>
                <figcaption>{t(`teaching.reviews.${r}.caption`)}</figcaption>
              </figure>
            ))}
          </ExpoRoom>
        </section>
      )}

      <div className="inner after-room">
        <p className="qsrc fx">{t('teaching.source')}</p>
      </div>
    </section>
  );
}
