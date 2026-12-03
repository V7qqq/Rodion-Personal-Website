import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { RevealTitle } from '../components/reveal-title';
import { VelocityMarquee } from '../components/velocity-marquee';
import { VideoFacade } from '../components/video-facade';
import { calm, touchTier } from '../components/motion-kit';
import { VIDEOS } from '../components/links';
import './pages.css';

const GENRES = ['rock', 'grunge', 'nineties', 'floyd'] as const;
const SONGS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'] as const;
/** Song titles and artists stay in their original language; Cyrillic ones are marked lang="ru" for screen readers. */
const langOf = (s: string) => (/[а-яё]/i.test(s) ? 'ru' : 'en');

/** Music (FR-09 adapted, AC-08/09): guitar and a little piano, taste, the 2026 top-10, and two YouTube videos that
 *  load only after a click. The songs Rodion covers are never named (DEC-24). */
export function MusicPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useReveal(root);

  // a soft stage light follows the mouse, once per frame (mouse only, not with reduced motion)
  useEffect(() => {
    const s = stage.current;
    if (!s || calm() || touchTier()) return;
    let ev: PointerEvent | null = null;
    let id = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      ev = e;
      if (!id)
        id = requestAnimationFrame(() => {
          id = 0;
          if (!ev) return;
          s.style.setProperty('--mx', `${ev.clientX}px`);
          s.style.setProperty('--my', `${ev.clientY}px`);
        });
    };
    s.addEventListener('pointermove', move);
    return () => {
      s.removeEventListener('pointermove', move);
      cancelAnimationFrame(id);
    };
  }, []);

  return (
    <section className="page" data-page="music" ref={root}>
      <div className="inner stage" ref={stage}>
        <RevealTitle text={t('common.nav.music')} />
        <p className="lede fx">{t('music.lede')}</p>
        <div className="fx">
          <VelocityMarquee items={GENRES.map((g) => t(`music.genres.${g}`))} label={t('music.genresLabel')} />
        </div>

        <section className="top fx" aria-labelledby="m-top">
          <h2 id="m-top">{t('music.topTitle')}</h2>
          <ol>
            {SONGS.map((s) => {
              const title = t(`music.songs.${s}.title`);
              const artist = t(`music.songs.${s}.artist`);
              return (
                <li key={s}>
                  <div>
                    <b lang={langOf(title)}>{title}</b>
                    <span className="artist" lang={langOf(artist)}>
                      {artist}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          <p>{t('music.topNote')}</p>
        </section>

        <section aria-labelledby="m-videos">
          <h2 className="sr" id="m-videos">
            {t('music.videos.title')}
          </h2>
          <div className="vids fx">
            <VideoFacade
              id={VIDEOS.short.id}
              shape="v"
              label={t('music.videos.short')}
              playLabel={t('music.videos.playShort')}
              frameTitle={t('music.videos.frameShort')}
              caption={
                <>
                  {t('music.videos.cover')} ·{' '}
                  <ExternalLink href={VIDEOS.short.url}>{t('music.videos.open')}</ExternalLink>
                </>
              }
            />
            <VideoFacade
              id={VIDEOS.full.id}
              shape="h"
              label={t('music.videos.full')}
              playLabel={t('music.videos.playFull')}
              frameTitle={t('music.videos.frameFull')}
              caption={
                <>
                  {t('music.videos.cover')} ·{' '}
                  <ExternalLink href={VIDEOS.full.url}>{t('music.videos.open')}</ExternalLink>
                </>
              }
            />
          </div>
          <p className="note fx">{t('music.videos.note')}</p>
        </section>
      </div>
    </section>
  );
}
