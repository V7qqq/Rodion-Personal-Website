import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { RevealTitle } from '../components/reveal-title';
import { InkFigure } from '../components/ink-figure';
import { ScrambleName } from '../components/scramble-name';
import { TypeTerminal } from '../components/type-terminal';
import { CURRENT_SEMESTER } from '../components/subjects-data';
import { BEEBO_URL } from '../components/links';
import { StageLight } from '../components/stage-light';
import { CodeExpo } from './code-expo';
import './pages.css';

/** Code (FR-07, AC-10): opens with the expo room (CodeExpo, the page's h1 is on its back wall), then the
 *  "Russian with Rodion" platform (what it does, features, stack, his role; no link, the
 *  platform is login-only — DEC-29), Beebo Board as a contribution (C-10a), and this semester's subjects. */
export function CodePage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  const nowSubjects = CURRENT_SEMESTER.subjects.map((id) => t(`education.subjects.${id}`));

  return (
    <section className="page" data-page="code" ref={root}>
      <StageLight />
      <CodeExpo title={t('common.nav.code')} />
      <div className="inner after-expo">
        <article aria-labelledby="c-project">
          <p className="kicker fx">{t('code.projectKicker')}</p>
          <ScrambleName name={t('code.projectName')} id="c-project" />
          <div className="two pj fx">
            <div>
              <p className="lede">{t('code.lede')}</p>
              <p>{t('code.p1')}</p>
              <p>{t('code.p2')}</p>
            </div>
            <InkFigure
              src="platform-lesson.webp"
              width={1400}
              height={570}
              alt={t('code.shotAlt')}
              caption={t('code.shotCaption')}
            />
          </div>
        </article>

        <article className="two pj contrib fx" aria-labelledby="c-beebo">
          <div>
            <p className="kicker">{t('code.beebo.kicker')}</p>
            <h2 id="c-beebo">{t('code.beebo.title')}</h2>
            <p>{t('code.beebo.p1')}</p>
            <p>{t('code.beebo.p2')}</p>
            <p>
              <ExternalLink href={BEEBO_URL}>{t('code.beebo.link')}</ExternalLink>
            </p>
          </div>
          <InkFigure
            src="beebo-board.webp"
            width={1280}
            height={800}
            alt={t('code.beebo.alt')}
            caption={t('code.beebo.caption')}
          />
        </article>

        <section className="learning" aria-labelledby="c-now">
          <RevealTitle as="h2" size="sub" id="c-now" text={t('code.learningTitle')} />
          <TypeTerminal lines={nowSubjects} labelledBy="c-now" />
        </section>
      </div>
    </section>
  );
}
