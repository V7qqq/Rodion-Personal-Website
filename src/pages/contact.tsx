import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { LANGS } from '../i18n/languages';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { RevealTitle } from '../components/reveal-title';
import { EmailReveal } from '../components/email-reveal';
import { onScrollFrame, whenShown } from '../components/motion-kit';
import { reducedMotion } from '../shell/env';
import { GITHUB, PREPLY_URL } from '../components/links';
import './pages.css';
import './contact.css';

const COLORS = ['var(--c-study)', 'var(--c-teach)', 'var(--c-code)', 'var(--c-play)'];

/** Time in Kazakhstan (one time zone, UTC+5, since 2024; DEC-34), ticking. */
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
    <>
      {before}
      <time className="ctime">
        {hh}
        <span className="colon">:</span>
        {mm}
      </time>
      {after}
    </>
  );
}

/** Text running round a circle (decorative: the same words are on the page as real text). Each piece gets its own
 *  colour; the pieces are spread evenly over the whole ring so it closes on itself. */
function Ring({ parts, r, size, className }: { parts: string[]; r: number; size: number; className: string }) {
  const id = `rg${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const c = 500;
  return (
    <svg className={className} viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">
      <defs>
        <path id={id} d={`M${c} ${c}m-${r} 0a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1-${2 * r} 0`} />
      </defs>
      <text style={{ fontSize: size }}>
        <textPath href={`#${id}`} textLength={(2 * Math.PI * r - size * 0.2).toFixed(0)} lengthAdjust="spacing">
          {parts.map((p, i) => (
            <tspan key={i}>
              <tspan style={{ fill: COLORS[i % COLORS.length] } as CSSProperties}>{p}</tspan>
              <tspan className="sep">{'  ✦  '}</tspan>
            </tspan>
          ))}
        </textPath>
      </text>
    </svg>
  );
}

/** Contact (FR-11, AC-16) after the reference Rodion picked (log 012: 5scontent.com, "fit it to our style"): a calm
 *  column of text with hairline rules, and around it a giant ring of "write me" in the four languages of the site, in
 *  the four colours of the R, turning slowly and faster while the page scrolls. The email comes first, inside the
 *  main sentence ("…write to me here"): the address is put together only on click (DEC-21). A small ring invites to
 *  Russian lessons on Preply, like 5S's "want to join the crew?". No Telegram (log 011). Transform only; reduced
 *  motion: the rings stand still. */
export function ContactPage() {
  const { t, i18n: inst } = useTranslation();
  const root = useRef<HTMLElement>(null);
  const big = useRef<HTMLDivElement>(null);
  const small = useRef<HTMLSpanElement>(null);
  useReveal(root);

  // "write me" in every language, the page's own language first
  const order = [inst.language, ...LANGS.filter((l) => l !== inst.language)];
  const ring = [...order, ...order].map((l) => inst.getFixedT(l)('contact.writeMe')); // twice round
  const [s1, s2] = t('contact.say', { hi: '%H%', mail: '%M%' }).split('%H%');
  const [s2a, s2b] = (s2 ?? '').split('%M%');

  // the rings: in on arrival (a fast turn that slows down), then a slow turn, faster while the page scrolls
  useEffect(() => {
    const b = big.current;
    const sm = small.current;
    if (!b || !sm || reducedMotion()) return;
    const wraps = [b.parentElement, sm.parentElement].filter((e): e is HTMLElement => !!e);
    let angle = 0;
    let boost = 0;
    let lastY = window.scrollY;
    let raf = 0;
    let last = 0;
    let on = true;
    const spin = { v: 0 };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      boost *= 1 - Math.min(1, 3 * dt);
      angle += (3 + boost + spin.v) * dt; // degrees per second
      b.style.transform = `rotate(${angle.toFixed(3)}deg)`;
      sm.style.transform = `rotate(${(-angle * 2.2).toFixed(3)}deg)`;
      raf = on ? requestAnimationFrame(tick) : 0;
    };
    const stopScroll = onScrollFrame(() => {
      const y = window.scrollY;
      boost = Math.min(160, boost + Math.abs(y - lastY) * 0.6);
      lastY = y;
    });
    // no turning while the tab is hidden
    const vis = () => {
      on = !document.hidden;
      if (on && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', vis);
    gsap.set(wraps, { opacity: 0, scale: 0.86 });
    let tw: gsap.core.Tween | null = null;
    const stopShown = whenShown(b, () => {
      gsap.to(wraps, {
        opacity: 1,
        scale: 1,
        duration: 1.6,
        ease: 'expo.out',
        stagger: 0.25,
        clearProps: 'transform,opacity',
      });
      spin.v = 260;
      tw = gsap.to(spin, { v: 0, duration: 2.2, ease: 'power3.out' });
    });
    raf = requestAnimationFrame(tick);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      stopScroll();
      stopShown();
      tw?.kill();
      document.removeEventListener('visibilitychange', vis);
      gsap.killTweensOf(wraps);
      gsap.set(wraps, { clearProps: 'transform,opacity' });
      b.style.transform = '';
      sm.style.transform = '';
    };
  }, []);

  return (
    <section className="page" data-page="contact" ref={root}>
      <div className="inner contact">
        <div className="cring" aria-hidden="true">
          <div className="cring-spin" ref={big}>
            <Ring className="cring-svg" parts={ring} r={440} size={66} />
          </div>
        </div>

        <div className="ccol">
          <RevealTitle text={t('common.nav.contact')} size="sub" className="ctitle" />
          {/* the email first (Rodion, log 011), inside the sentence, like 5S's "reach out here" */}
          <p className="csay fx">
            {s1}
            <i className="chi" lang="kk">
              {t('contact.hi')}
            </i>
            {s2a}
            <EmailReveal
              as="span"
              show={t('contact.show')}
              label={t('contact.showLabel')}
              copy={t('contact.copy')}
              copied={t('contact.copied')}
            />
            {s2b}
          </p>

          <div className="cinfo fx">
            <div>
              <h2 className="clabel">{t('contact.colMail')}</h2>
              <p>{t('contact.mailNote')}</p>
            </div>
            <div>
              <h2 className="clabel">{t('contact.country')}</h2>
              <p>
                <LocalTime lang={inst.language} />
              </p>
            </div>
            <div>
              <h2 className="clabel">{t('contact.elsewhere')}</h2>
              <ul className="clinks">
                <li>
                  <ExternalLink href={GITHUB.url}>GitHub {GITHUB.handle}</ExternalLink>
                </li>
                <li>
                  <ExternalLink href={PREPLY_URL}>{t('contact.preplyLink')}</ExternalLink>
                </li>
              </ul>
            </div>
          </div>

          {/* a round button, like 5S's "want to join the crew?": lessons on Preply */}
          <div className="clearn-box fx">
            <ExternalLink href={PREPLY_URL} className="clearn">
              <span className="clearn-ring" aria-hidden="true">
                <span className="clearn-spin" ref={small}>
                  <Ring
                    className="clearn-svg"
                    parts={[t('contact.learnRing'), t('contact.learnRing')]}
                    r={420}
                    size={70}
                  />
                </span>
              </span>
              <span className="clearn-t">
                {t('contact.learnText')} <u>{t('contact.preplyLink')}</u>
              </span>
            </ExternalLink>
          </div>

          <section className="priv fx" id="privacy" aria-labelledby="privacy-title">
            <h2 className="clabel" id="privacy-title">
              {t('contact.privacyTitle')}
            </h2>
            <p>{t('contact.privacy1')}</p>
            <p>{t('contact.privacy2')}</p>
            <p>{t('contact.privacy3')}</p>
            <p>{t('contact.privacy4')}</p>
            <p>{t('contact.privacy5')}</p>
          </section>
        </div>
      </div>
    </section>
  );
}
