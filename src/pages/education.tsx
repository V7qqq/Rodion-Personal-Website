import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../motion/use-reveal';
import { RevealTitle } from '../components/reveal-title';
import { InkFigure } from '../components/ink-figure';
import { KbtuFill } from '../components/kbtu-fill';
import { SubjectsWheel, type Semester } from '../components/subjects-wheel';
import { SEMESTERS } from '../components/subjects-data';
import { UntScore } from '../components/unt-score';
import { StageLight } from '../components/stage-light';
import './pages.css';

/** Education (FR-06, AC-02): KBTU, SITE, Information Systems, 3rd year; school No. 76 with its average and the UNT
 *  result (DEC-31); subjects. */
export function EducationPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  const semesters: Semester[] = SEMESTERS.map((s) => ({
    id: s.id,
    now: s.now,
    label: t(`education.semesters.${s.id}`),
    subjects: s.subjects.map((id) => ({ id, name: t(`education.subjects.${id}`) })),
  }));

  return (
    <section className="page" data-page="education" ref={root}>
      <StageLight />
      <div className="inner">
        <RevealTitle text={t('common.nav.education')} />
        <div className="two fx">
          <p className="lede">{t('education.lede')}</p>
          <dl className="facts">
            <dt>{t('education.facts.kbtuTerm')}</dt>
            <dd>{t('education.facts.kbtu')}</dd>
            <dt>{t('education.facts.yearTerm')}</dt>
            <dd>{t('education.facts.year')}</dd>
            <dt>{t('education.facts.schoolTerm')}</dt>
            <dd>{t('education.facts.school')}</dd>
          </dl>
        </div>
        <div className="path fx">
          <InkFigure
            src="school-76.webp"
            width={500}
            height={374}
            alt={t('education.photos.schoolAlt')}
            caption={t('education.photos.schoolCaption')}
            tilt
          />
          <InkFigure
            className="now"
            src="kbtu-building.webp"
            width={678}
            height={452}
            alt={t('education.photos.kbtuAlt')}
            caption={t('education.photos.kbtuCaption')}
            tilt
          />
        </div>
        <UntScore />
        <KbtuFill word={t('education.kbtuWord')} />
        <SubjectsWheel
          title={t('education.subjectsTitle')}
          semesters={semesters}
          labels={{
            view: t('education.view.label'),
            wheel: t('education.view.wheel'),
            grid: t('education.view.grid'),
            now: t('education.now'),
          }}
        />
      </div>
    </section>
  );
}
