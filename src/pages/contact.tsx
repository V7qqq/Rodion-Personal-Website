import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { LANGS } from '../i18n/languages';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { RevealTitle } from '../components/reveal-title';
import { EmailReveal } from '../components/email-reveal';
import { RStickerArt } from '../components/r-sticker';
import { calm, touchTier } from '../components/motion-kit';
import { GITHUB, PREPLY_URL, TELEGRAM } from '../components/links';
import './pages.css';
import './contact.css';

/** The colour wipe of a row comes in from the side the mouse came from and leaves to the side it went. */
function wipeFrom(e: RPointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--o', e.clientY < r.top + r.height / 2 ? '0%' : '100%');
}

/** A label that rolls up to a second copy of itself on hover (the copy is for the eye only). */
function Roll({ text }: { text: string }) {
  return (
    <span className="roll">
      <span>{text}</span>
      <span aria-hidden="true">{text}</span>
    </span>
  );
}

/** Time in Kazakhstan (one time zone, UTC+5, since 2024), so a visitor knows whether it is day or night here. */
function LocalTime({ lang }: { lang: string }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const parts = new Intl.DateTimeFormat(lang, {
    timeZone: 'Asia/Almaty',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hh = parts.find((p) => p.type === 'hour')?.value ?? '';
  const mm = parts.find((p) => p.type === 'minute')?.value ?? '';
  const [before, after] = t('contact.time', { time: '%T%' }).split('%T%');
  return (
    <p className="ctime fx">
      {before}
      <time>
        {hh}
        <span className="colon">:</span>
        {mm}
      </time>
      {after}
    </p>
  );
}

/** Contact (FR-11, AC-16), "very beautiful and wow" (Rodion, log 008): four huge rows, one per way to reach him, in
 *  the four colours of the R (Telegram blue, GitHub teal, Preply pink, email orange); a colour wipe follows the mouse
 *  in and out. The round R sticker from Home spins beside the title and leans towards the cursor; a band says "write
 *  me" in all four languages of the site. The email is still put together only on click (DEC-21). No phone number
 *  and no address, on purpose; the privacy statement stays calm at the bottom. */
export function ContactPage() {
  const { t, i18n: inst } = useTranslation();
  const root = useRef<HTMLElement>(null);
  const sticker = useRef<HTMLDivElement>(null);
  useReveal(root);
  const writeMe = LANGS.map((l) => inst.getFixedT(l)('contact.writeMe'));
  const band = `${writeMe.join(' ✦ ')} ✦ `;

  // the sticker leans towards the cursor (desktop, full motion)
  useEffect(() => {
    const st = sticker.current;
    if (!st || calm() || touchTier()) return;
    const qx = gsap.quickTo(st, 'x', { duration: 0.9, ease: 'power3' });
    const qy = gsap.quickTo(st, 'y', { duration: 0.9, ease: 'power3' });
    const qr = gsap.quickTo(st, 'rotate', { duration: 0.9, ease: 'power3' });
    let raf = 0;
    let ev: PointerEvent | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!ev)
        raf = requestAnimationFrame(() => {
          if (!ev) return;
          const r = st.getBoundingClientRect();
          const dx = ev.clientX - (r.left + r.width / 2 - Number(gsap.getProperty(st, 'x')));
          const dy = ev.clientY - (r.top + r.height / 2 - Number(gsap.getProperty(st, 'y')));
          qx(Math.max(-80, Math.min(80, dx * 0.12)));
          qy(Math.max(-60, Math.min(60, dy * 0.12)));
          qr(Math.max(-14, Math.min(14, dx * 0.02)));
          ev = null;
        });
      ev = e;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
      gsap.killTweensOf(st);
    };
  }, []);

  const rows = [
    { key: 'tg', c: 'var(--c-study)', label: 'Telegram', side: TELEGRAM.handle, href: TELEGRAM.url },
    { key: 'gh', c: 'var(--c-code)', label: 'GitHub', side: GITHUB.handle, href: GITHUB.url },
    { key: 'pr', c: 'var(--c-teach)', label: 'Preply', side: t('contact.preply'), href: PREPLY_URL },
  ];

  return (
    <section className="page" data-page="contact" ref={root}>
      <div className="inner contact">
        <header className="chero">
          <RevealTitle text={t('common.nav.contact')} />
          <p className="clead fx">{t('contact.lead')}</p>
          <LocalTime lang={inst.language} />
          <div className="cstk" aria-hidden="true">
            <div className="cstk-in" ref={sticker}>
              <RStickerArt text={band} />
            </div>
          </div>
        </header>

        <ul className="crows fx">
          {rows.map((r) => (
            <li key={r.key} style={{ '--rc': r.c } as CSSProperties}>
              <ExternalLink
                className={`crow ${r.key}`}
                href={r.href}
                onPointerEnter={wipeFrom}
                onPointerLeave={wipeFrom}
              >
                <i className="dot" aria-hidden="true" />
                <Roll text={r.label} />
                <span className="side">{r.side}</span>
              </ExternalLink>
            </li>
          ))}
          <li style={{ '--rc': 'var(--c-play)' } as CSSProperties}>
            <div className="crow mail" onPointerEnter={wipeFrom} onPointerLeave={wipeFrom}>
              <i className="dot" aria-hidden="true" />
              <Roll text={t('contact.email')} />
              <EmailReveal show={t('contact.show')} copy={t('contact.copy')} copied={t('contact.copied')} />
            </div>
          </li>
        </ul>
        <p className="mailnote fx">{t('contact.mailNote')}</p>

        <div className="cband" aria-hidden="true">
          <div className="cband-tr">
            <span>{band}</span>
            <span>{band}</span>
          </div>
        </div>

        <section className="priv fx" id="privacy" aria-labelledby="privacy-title">
          <h2 className="sub2" id="privacy-title">
            {t('contact.privacyTitle')}
          </h2>
          <p>{t('contact.privacy1')}</p>
          <p>{t('contact.privacy2')}</p>
          <p>{t('contact.privacy3')}</p>
          <p>{t('contact.privacy4')}</p>
        </section>
      </div>
    </section>
  );
}
