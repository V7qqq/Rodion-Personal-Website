import { useEffect, useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Odometer } from './odometer';
import { calm, whenVisible } from './motion-kit';
import { UNT, UNT_TOTAL } from './subjects-data';
import './components.css';

/** School average and the UNT result (DEC-31): the total rolls like an odometer, and each subject's bar fills to its
 *  share of the maximum when the list comes onto the screen (scaleX only). With reduced motion the bars are full. */
export function UntScore() {
  const { t } = useTranslation();
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el || calm()) return;
    el.classList.add('wait');
    const stop = whenVisible(el, () => el.classList.remove('wait'));
    return () => {
      stop();
      el.classList.remove('wait');
    };
  }, []);

  return (
    <section className="unt fx" aria-labelledby="e-unt">
      <h2 className="sub2" id="e-unt">
        {t('education.ent.title')}
      </h2>
      <p className="unt-school">{t('education.ent.school')}</p>
      <div className="unt-grid">
        <p className="unt-total">
          <span className="unt-num">
            <Odometer value={String(UNT_TOTAL.score)} />
            <span className="unt-max">/{UNT_TOTAL.max}</span>
          </span>
          <span className="unt-label">{t('education.ent.total')}</span>
        </p>
        <ul className="unt-list" ref={list} aria-label={t('education.ent.listLabel')}>
          {UNT.map((s, i) => (
            <li key={s.id} style={{ '--p': s.score / s.max, '--i': i } as CSSProperties}>
              <span className="unt-name">{t(`education.ent.subjects.${s.id}`)}</span>
              <span className="unt-pts">
                {s.score} / {s.max}
              </span>
              <span className="unt-bar" aria-hidden="true">
                <i />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
