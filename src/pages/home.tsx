import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { AppLink } from '../shell/app-link';
import { ScrambleText } from '../shell/scramble-text';
import { onIntroReplay } from '../shell/intro-bus';
import { Hero, type HeroHandle } from '../home/hero';
import { Intro, type IntroHandle } from '../home/intro';
import { InkFooter } from '../home/ink-footer';
import { KeywordPile } from '../home/pile';
import { useHomeReveal } from '../home/use-home-reveal';
import { cancelIntroMark, introWanted, markIntroPlayed, markIntroPlayedSoon } from '../home/intro-state';
import '../home/home.css';

/** Home (FR-05): intro on the first visit, hero with the name and tagline, then Rodion in eleven keywords: round
 *  stickers that rain onto four big keys, the ways into the site, once you scroll down to them (log 010); a teaser
 *  of the plans, and the ink footer that leads to Contact. */
export function HomePage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  const hero = useRef<HeroHandle>(null);
  const intro = useRef<IntroHandle>(null);
  const [first] = useState(() => introWanted(false));
  useHomeReveal(root);

  // runs before the first paint, so the site never flashes before the intro covers it
  useLayoutEffect(() => {
    const h = hero.current;
    const i = intro.current;
    if (!h || !i) return;
    cancelIntroMark();
    const hdr = document.getElementById('hdr');
    let stop: () => void = () => {};
    const unlock = () => document.body.classList.remove('locked');
    const finish = (instant: boolean) => {
      markIntroPlayed();
      unlock();
      if (hdr) {
        gsap.killTweensOf(hdr);
        if (instant) gsap.set(hdr, { clearProps: 'transform,opacity' });
        else
          gsap.to(hdr, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            delay: 0.35,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
      }
      h.show(instant);
    };
    const begin = (replay: boolean, wanted: boolean) => {
      stop();
      if (!wanted) {
        finish(true);
        return;
      }
      document.body.classList.add('locked');
      if (hdr) gsap.set(hdr, { opacity: 0, y: -16 }); // the site waits hidden, so nothing blinks when the intro fades
      h.hide();
      stop = i.play({ preloader: !replay, target: () => h.target(), onDone: () => finish(false) });
    };
    begin(false, first);
    const off = onIntroReplay(() => {
      window.scrollTo(0, 0);
      begin(true, introWanted(true));
    });
    return () => {
      off();
      stop();
      unlock();
      if (hdr) {
        gsap.killTweensOf(hdr);
        gsap.set(hdr, { clearProps: 'transform,opacity' });
      }
      markIntroPlayedSoon();
    };
  }, [first]);

  return (
    <section className="page home" data-page="home" ref={root}>
      <Hero ref={hero} />
      <KeywordPile />
      <div className="teaser rv">
        <AppLink to="future">
          <span className="ln">
            <span>
              <ScrambleText className="u" text={t('home.teaser1')} />
            </span>
          </span>{' '}
          <span className="ln">
            <span>
              <ScrambleText className="u" text={t('home.teaser2')} />
            </span>
          </span>
        </AppLink>
      </div>
      <InkFooter />
      <Intro ref={intro} shown={first} />
    </section>
  );
}
