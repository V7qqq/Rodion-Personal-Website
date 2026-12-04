import { useEffect, useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { whenVisible } from './motion-kit';
import { reducedMotion } from '../shell/env';
import { UNT, UNT_TOTAL } from './subjects-data';
import './components.css';

/** School average and the UNT result (DEC-31, DEC-46), drawn like the UNT answer sheet: one bubble for each point a
 *  part of the test can give, the points scored filled in. When the sheet comes onto the screen the bubbles are
 *  filled one after another, as with a pencil (scale only). The numbers are text, the bubbles only show them. With
 *  reduced motion they are filled at once. */
export function UntScore() {
  const { t } = useTranslation();
  const sheet = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = sheet.current;
    if (!el || reducedMotion()) return;
    el.classList.add('wait');
    const stop = whenVisible(el, () => el.classList.remove('wait'));
    return () => {
      stop();
      el.classList.remove('wait');
    };
  }, []);

  let k = 0; // the order in which the filled bubbles are pencilled in, across the whole sheet
  return (
    <section className="unt fx" aria-labelledby="e-unt">
      <h2 className="sub2" id="e-unt">
        {t('education.ent.title')}
      </h2>
      <p className="unt-school">{t('education.ent.school')}</p>
      <p className="unt-school">{t('education.ent.total', { score: UNT_TOTAL.score, max: UNT_TOTAL.max })}</p>
      <ul className="unt-sheet" ref={sheet} aria-label={t('education.ent.listLabel')}>
        {UNT.map((s) => (
          <li key={s.id}>
            <span className="unt-name">{t(`education.ent.subjects.${s.id}`)}</span>
            <span className="unt-dots" aria-hidden="true">
              {Array.from({ length: s.max }, (_, i) =>
                i < s.score ? <i key={i} className="f" style={{ '--k': k++ } as CSSProperties} /> : <i key={i} />,
              )}
            </span>
            <span className="unt-pts">
              {s.score} / {s.max}
            </span>
          </li>
        ))}
        <li className="unt-sum">
          <span className="unt-name">{t('education.ent.sum')}</span>
          <span className="unt-pts">
            {UNT_TOTAL.score} / {UNT_TOTAL.max}
          </span>
        </li>
      </ul>
    </section>
  );
}
