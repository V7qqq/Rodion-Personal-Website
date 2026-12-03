import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { RMark } from '../shell/r-mark';
import { RevealTitle } from '../components/reveal-title';
import { EmailReveal } from '../components/email-reveal';
import { calm, clamp, onScrollFrame, touchTier, whenShown } from '../components/motion-kit';
import { GITHUB, PREPLY_URL } from '../components/links';
import './pages.css';
import './contact.css';

/** The time and date in Kazakhstan (one time zone, UTC+5, since 2024; DEC-34), ticking. */
function useKzTime(lang: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const parts = new Intl.DateTimeFormat(lang, {
    timeZone: 'Asia/Almaty',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now);
  const v = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { hh: v('hour'), mm: v('minute'), date: `${v('day')}.${v('month')}.${v('year')}` };
}

/** The postmark: the time in Kazakhstan as a round stamp with wavy cancel lines over the postage stamps. The drawing
 *  is decorative; the same sentence as before is there for screen readers (DEC-34). */
function Postmark({ lang }: { lang: string }) {
  const { t } = useTranslation();
  const { hh, mm, date } = useKzTime(lang);
  const id = `pm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const ring = `${t('contact.postmark')} ✦ `;
  return (
    <div className="pmark">
      <svg viewBox="0 0 420 200" aria-hidden="true" focusable="false">
        <defs>
          <path id={id} d="M100 100m-72 0a72 72 0 1 1 144 0a72 72 0 1 1-144 0" />
          <filter id={`${id}f`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="3.5" />
          </filter>
        </defs>
        <g className="pm-ink" filter={`url(#${id}f)`}>
          <circle cx="100" cy="100" r="94" />
          <circle cx="100" cy="100" r="58" />
          <text className="pm-ring">
            <textPath href={`#${id}`} textLength="446" lengthAdjust="spacing">
              {ring.repeat(Math.max(1, Math.floor(56 / ring.length)))}
            </textPath>
          </text>
          <text className="pm-time" x="100" y="106" textAnchor="middle">
            {hh}:{mm}
          </text>
          <text className="pm-date" x="100" y="134" textAnchor="middle">
            {date}
          </text>
          {[40, 58, 76].map((y) => (
            <path key={y} className="pm-wave" d={`M198 ${y}q13-10 26 0t26 0t26 0t26 0t26 0t26 0t26 0t26 0`} />
          ))}
        </g>
      </svg>
      <p className="sr">{t('contact.time', { time: `${hh}:${mm}` })}</p>
    </div>
  );
}

/** Contact (FR-11, AC-16), redone after Rodion's feedback (log 011: smaller, no Telegram, email first, "very
 *  beautiful and wow" from award-winning sites). An airmail envelope in the four colours of the R lies on the night:
 *  the address on it is the email (still put together only on click, DEC-21), GitHub and Preply are postage stamps,
 *  and the postmark is the time in Kazakhstan. When the page opens the envelope slides in, the stamps are slapped on
 *  one by one and the postmark lands with a thud; the envelope then leans towards the mouse, and the privacy
 *  statement comes out of it as a letter while you scroll. Transform and opacity only. Reduced motion: it all just
 *  lies there. */
export function ContactPage() {
  const { t, i18n: inst } = useTranslation();
  const root = useRef<HTMLElement>(null);
  const fly = useRef<HTMLDivElement>(null);
  const env = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLElement>(null);
  useReveal(root);

  // the arrival: envelope, stamps one by one, then the postmark with a thud
  useEffect(() => {
    const f = fly.current;
    const e = env.current;
    if (!f || !e || calm()) return;
    const stamps = [...e.querySelectorAll<HTMLElement>('.stamp')];
    const mark = e.querySelector<HTMLElement>('.pmark');
    const to = [...e.querySelectorAll<HTMLElement>('.env-to > *')];
    gsap.set(f, { y: '30vh', rotation: 7, opacity: 0 });
    gsap.set(stamps, { scale: 1.9, opacity: 0, rotation: (i) => (i % 2 ? 24 : -20) });
    if (mark) gsap.set(mark, { scale: 2.4, opacity: 0 });
    gsap.set(to, { y: 24, opacity: 0 });
    let tl: gsap.core.Timeline | null = null;
    const stop = whenShown(f, () => {
      tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
      tl.to(f, { y: 0, rotation: 0, opacity: 1, duration: 1.1, ease: 'expo.out' });
      tl.to(to, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'expo.out' }, 0.45);
      stamps.forEach((s, i) => {
        const at = 0.75 + i * 0.22;
        tl?.to(s, { scale: 1, opacity: 1, rotation: 0, duration: 0.32, ease: 'power4.in' }, at);
        tl?.fromTo(f, { y: 0 }, { y: 5, duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.out' }, at + 0.32);
      });
      if (mark) {
        const at = 0.75 + stamps.length * 0.22 + 0.15;
        tl.to(mark, { scale: 1, opacity: 1, duration: 0.26, ease: 'power4.in' }, at);
        tl.fromTo(
          f,
          { y: 0, rotation: 0 },
          { y: 9, rotation: -0.6, duration: 0.09, yoyo: true, repeat: 1, ease: 'power2.out' },
          at + 0.26,
        );
      }
      tl.set([f, ...stamps, ...to, ...(mark ? [mark] : [])], { clearProps: 'transform,opacity' });
    });
    return () => {
      stop();
      tl?.kill();
      gsap.set([f, ...stamps, ...to, ...(mark ? [mark] : [])], { clearProps: 'transform,opacity' });
    };
  }, []);

  // the envelope leans towards the mouse, and a soft light follows it over the paper (desktop, full motion)
  useEffect(() => {
    const e = env.current;
    if (!e || calm() || touchTier()) return;
    const glare = e.querySelector<HTMLElement>('.env-glare');
    const rx = gsap.quickTo(e, 'rotationX', { duration: 0.9, ease: 'power3' });
    const ry = gsap.quickTo(e, 'rotationY', { duration: 0.9, ease: 'power3' });
    const gx = glare ? gsap.quickTo(glare, 'xPercent', { duration: 0.9, ease: 'power3' }) : null;
    const gy = glare ? gsap.quickTo(glare, 'yPercent', { duration: 0.9, ease: 'power3' }) : null;
    let raf = 0;
    let ev: PointerEvent | null = null;
    const move = (p: PointerEvent) => {
      if (p.pointerType !== 'mouse') return;
      ev = p;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!ev) return;
        const r = e.getBoundingClientRect();
        const x = clamp((ev.clientX - r.left) / r.width - 0.5, -0.8, 0.8);
        const y = clamp((ev.clientY - r.top) / r.height - 0.5, -0.8, 0.8);
        ry(x * 9);
        rx(-y * 7);
        gx?.(x * 100);
        gy?.(y * 100);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
      gsap.killTweensOf(e);
      gsap.set(e, { clearProps: 'transform' });
    };
  }, []);

  // the letter comes up out of the envelope as the page scrolls
  useEffect(() => {
    const l = letter.current;
    if (!l || calm()) return;
    const stop = onScrollFrame(() => {
      const r = l.getBoundingClientRect();
      const p = clamp((window.innerHeight - r.top) / (window.innerHeight * 0.9), 0, 1);
      l.style.transform = `translate3d(0, ${((1 - p) * -18).toFixed(2)}vh, 0) rotate(${((1 - p) * -3 + 0.6).toFixed(2)}deg)`;
    });
    return () => {
      stop();
      l.style.transform = '';
    };
  }, []);

  return (
    <section className="page" data-page="contact" ref={root}>
      <div className="inner contact">
        <header className="chero">
          <RevealTitle text={t('common.nav.contact')} />
          <p className="clead fx">{t('contact.lead')}</p>
        </header>

        <div className="env-stage">
          <div className="env-fly" ref={fly}>
            <div className="env" ref={env}>
              <div className="env-paper">
                {/* first, as Rodion asked: the email */}
                <div className="env-to">
                  <p className="env-k">{t('contact.to')}</p>
                  <p className="env-name">{t('contact.toName')}</p>
                  <EmailReveal show={t('contact.show')} copy={t('contact.copy')} copied={t('contact.copied')} />
                  <p className="env-country">{t('contact.country')}</p>
                </div>
                <ul className="stamps" aria-label={t('contact.stampsLabel')}>
                  <li className="stamp gh" style={{ '--sc': 'var(--c-code)', '--tilt': '-3deg' } as CSSProperties}>
                    <ExternalLink href={GITHUB.url} className="stamp-a">
                      <span className="stamp-in">
                        <span className="stamp-g" aria-hidden="true">
                          {'</>'}
                        </span>
                        <b>GitHub</b>
                        <span className="stamp-s">{GITHUB.handle}</span>
                        <span className="stamp-n">{t('contact.ghNote')}</span>
                      </span>
                    </ExternalLink>
                  </li>
                  <li className="stamp pr" style={{ '--sc': 'var(--c-teach)', '--tilt': '2.5deg' } as CSSProperties}>
                    <ExternalLink href={PREPLY_URL} className="stamp-a">
                      <span className="stamp-in">
                        <span className="stamp-g" aria-hidden="true">
                          ★
                        </span>
                        <b>Preply</b>
                        <span className="stamp-s">{t('contact.rating')}</span>
                        <span className="stamp-n">{t('contact.preplyNote')}</span>
                      </span>
                    </ExternalLink>
                  </li>
                  <li
                    className="stamp rr"
                    aria-hidden="true"
                    style={{ '--sc': '#f1ece0', '--tilt': '-1.5deg' } as CSSProperties}
                  >
                    <span className="stamp-in">
                      <RMark className="stamp-r" />
                      <span className="stamp-n">KZ</span>
                    </span>
                  </li>
                </ul>
                <Postmark lang={inst.language} />
                <p className="env-air" aria-hidden="true">
                  {t('contact.airmail')}
                </p>
              </div>
              <div className="env-glare" aria-hidden="true" />
            </div>
          </div>
        </div>
        <p className="mailnote fx">{t('contact.mailNote')}</p>

        <section className="letter" id="privacy" aria-labelledby="privacy-title" ref={letter}>
          <h2 className="letter-t" id="privacy-title">
            {t('contact.privacyTitle')}
          </h2>
          <p>{t('contact.privacy1')}</p>
          <p>{t('contact.privacy2')}</p>
          <p>{t('contact.privacy3')}</p>
          <p>{t('contact.privacy4')}</p>
          <p className="letter-sign" aria-hidden="true">
            R.
          </p>
        </section>
      </div>
    </section>
  );
}
