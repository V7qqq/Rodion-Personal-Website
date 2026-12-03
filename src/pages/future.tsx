import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../motion/use-reveal';
import { RevealTitle } from '../components/reveal-title';
import { ReadingLines } from '../components/reading-lines';
import './pages.css';

/** Future (FR-10): three statements (content-inventory C-18); words light up as they pass the reading line. */
export function FuturePage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  return (
    <section className="page" data-page="future" ref={root}>
      <div className="inner">
        <RevealTitle text={t('common.nav.future')} />
        <ReadingLines statements={[t('future.s1'), t('future.s2'), t('future.s3')]} />
      </div>
    </section>
  );
}
