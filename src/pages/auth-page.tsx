import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { gsap } from 'gsap';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, isLang, LANGS, safeNext } from '../i18n/languages';
import { api, ApiError, passwordProblem, USERNAME_RE, type ErrorCode } from '../auth/api';
import { useAuth } from '../auth/auth-context';
import { AppLink } from '../shell/app-link';
import { useNavGo } from '../shell/nav-context';
import { useReveal } from '../motion/use-reveal';
import { RevealTitle } from '../components/reveal-title';
import { reducedMotion } from '../shell/env';
import './pages.css';
import './auth.css';

type Mode = 'login' | 'register';
type Field = 'username' | 'password' | 'confirm';

/** Sign-in and sign-up (FR-16, FR-17, DEC-41, DEC-43). Plain labelled fields, the rules shown before typing, errors next
 *  to the field they are about and announced; the server checks everything again. After success: back to the page that
 *  sent you here (?next=, only pages of this site), else the T-shirt collection.
 *  The look (DEC-43, in the site's own night colours since log 018): the form is an access pass on a lanyard. It hangs
 *  still; only typing on it moves it a little (each key nudges it, a spring settles it straight again, Rodion: "only
 *  when typing on it"). Your name appears on it as you type; a right password stamps it before the collection opens.
 *  Tilted tags with the page's name in the four languages. Transform only; reduced motion: it never moves. */
export function AuthPage({ mode }: { mode: Mode }) {
  const { t, i18n } = useTranslation();
  const { lang } = useParams();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const go = useNavGo();
  const { user, signedIn, logout } = useAuth();
  const root = useRef<HTMLElement>(null);
  useReveal(root, [mode, !!user]);
  const id = useId();
  const [name, setName] = useState('');
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false); // signed in, the stamp is on, the curtain is coming
  const [errors, setErrors] = useState<Partial<Record<Field, ErrorCode>>>({});
  const [formError, setFormError] = useState<{ code: ErrorCode; wait: number } | null>(null);
  const reg = mode === 'register';
  const next = safeNext(params.get('next')) ?? `/${l}/shirts`;
  const hang = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);
  const kick = useRef<(f: number) => void>(() => {});
  const signed = !!user;
  const tags = LANGS.map((x) => ({ lang: x, word: i18n.getFixedT(x)(`common.nav.${mode}`) }));

  // the pass swings on a spring round the top of its lanyard, only when a key is typed on it; at rest it hangs straight
  useEffect(() => {
    const h = hang.current;
    if (!h || reducedMotion()) return;
    let a = 0;
    let v = 0;
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      v += (-30 * a - 6 * v) * dt;
      a = Math.max(-2, Math.min(2, a + v * dt));
      const moving = Math.abs(a) > 0.01 || Math.abs(v) > 0.02;
      if (!moving) a = v = 0;
      h.style.rotate = a ? `${a.toFixed(3)}deg` : '';
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    // each key a small push the way it already leans, like a finger tapping a hanging card; the clamp keeps it small
    kick.current = (f) => {
      v += (a < 0 ? -1 : 1) * f * Math.max(0, 1 - Math.abs(a) / 2); // weaker the further it leans
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => {};
      h.style.rotate = '';
    };
  }, [mode, signed]);

  /** A right password: "access granted" is stamped on the pass, then the collection opens. */
  const granted = () =>
    new Promise<void>((done) => {
      const st = stamp.current;
      if (reducedMotion() || !st) return done();
      gsap
        .timeline({ onComplete: done })
        .set(st, { visibility: 'visible' })
        .fromTo(
          st,
          { scale: 2.6, opacity: 0, rotate: -4 },
          { scale: 1, opacity: 1, rotate: -12, duration: 0.32, ease: 'power4.in' },
        )
        .to({}, { duration: 0.5 });
    });

  const check = (): Partial<Record<Field, ErrorCode>> => {
    const e: Partial<Record<Field, ErrorCode>> = {};
    if (reg) {
      if (!USERNAME_RE.test(name.trim())) e.username = 'invalid_username';
      const p = passwordProblem(name.trim(), pass);
      if (p) e.password = p;
      else if (confirm !== pass) e.confirm = 'mismatch';
    } else {
      if (!name.trim()) e.username = 'bad_request';
      if (!pass) e.password = 'bad_request';
    }
    return e;
  };

  const submit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (busy) return;
    setFormError(null);
    const e = check();
    setErrors(e);
    const first = (['username', 'password', 'confirm'] as Field[]).find((f) => e[f]);
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const u = reg ? await api.register(name.trim(), pass) : await api.login(name.trim(), pass);
      await granted();
      setLeaving(true);
      signedIn(u);
      if (go) go(next);
      else void navigate(next);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'network';
      if (code === 'invalid_username' || code === 'taken') {
        setErrors({ username: code });
        document.getElementById(`${id}-username`)?.focus();
      } else if (code === 'weak_password') {
        setErrors({ password: code });
        document.getElementById(`${id}-password`)?.focus();
      } else setFormError({ code, wait: err instanceof ApiError ? Math.ceil(err.retryAfter / 60) : 0 });
      setBusy(false);
    }
  };

  const msg = (f: Field) => {
    const c = errors[f];
    if (!c) return null;
    const key = c === 'bad_request' ? 'auth.errors.required' : (`auth.errors.${c}` as const);
    return (
      <p className="ferr" id={`${id}-${f}-err`}>
        {t(key)}
      </p>
    );
  };
  const described = (f: Field, hint: boolean) =>
    [hint ? `${id}-${f}-hint` : '', errors[f] ? `${id}-${f}-err` : ''].filter(Boolean).join(' ') || undefined;

  const shown = user && !leaving ? user.name : name.trim();
  return (
    <section className="page auth" data-page={mode} ref={root}>
      <div className="inner">
        <div className="auth-grid">
          <div className="auth-head">
            <RevealTitle text={t(`auth.${mode}.title`)} />
            <p className="atags" aria-hidden="true">
              {tags.map((g) => (
                <span key={g.lang} className={g.lang === l ? 'atag on' : 'atag'} lang={g.lang}>
                  {g.word}
                </span>
              ))}
            </p>
            <p className="lede fx">{t(`auth.${mode}.lede`)}</p>
            {params.get('deleted') === '1' && !user && (
              <p className="anote" role="status">
                {t('auth.deleted')}
              </p>
            )}
          </div>

          <div className="pass-hang" ref={hang}>
            <span className="lanyard" aria-hidden="true" />
            <div className="pass">
              <div className="pass-top" aria-hidden="true">
                <span className="pass-hole" />
                <span className="pass-kind">{t('auth.pass.label')}</span>
                <span className="pass-to">{t('common.nav.shirts')}</span>
                <b className="pass-name">{shown || t('auth.pass.guest')}</b>
              </div>
              <span className="pass-stamp" ref={stamp} aria-hidden="true">
                {t('auth.pass.granted')}
              </span>
              {user && !leaving ? (
                <div className="auth-form">
                  <p className="auth-already">{t('auth.already', { name: user.name })}</p>
                  <p className="auth-actions">
                    <AppLink to="shirts" className="abtn">
                      {t('auth.toCollection')}
                    </AppLink>
                    <button type="button" className="alink" onClick={() => void logout()}>
                      {t('auth.logout')}
                    </button>
                  </p>
                </div>
              ) : (
                <form
                  className="auth-form"
                  noValidate
                  onSubmit={(e) => void submit(e)}
                  onInput={() => kick.current(7)}
                  aria-busy={busy}
                >
                  <div className="afield">
                    <label htmlFor={`${id}-username`}>{t('auth.username')}</label>
                    <input
                      id={`${id}-username`}
                      name="username"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={24}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      aria-invalid={!!errors.username}
                      aria-describedby={described('username', reg)}
                    />
                    {reg && (
                      <p className="fhint" id={`${id}-username-hint`}>
                        {t('auth.usernameHint')}
                      </p>
                    )}
                    {msg('username')}
                  </div>
                  <div className="afield">
                    <label htmlFor={`${id}-password`}>{t('auth.password')}</label>
                    <span className="apass">
                      <input
                        id={`${id}-password`}
                        name="password"
                        type={show ? 'text' : 'password'}
                        autoComplete={reg ? 'new-password' : 'current-password'}
                        value={pass}
                        onChange={(e) => setPass(e.target.value)}
                        aria-invalid={!!errors.password}
                        aria-describedby={described('password', reg)}
                      />
                      <button type="button" className="ashow" aria-pressed={show} onClick={() => setShow((s) => !s)}>
                        {t(show ? 'auth.hide' : 'auth.show')}
                      </button>
                    </span>
                    {reg && (
                      <p className="fhint" id={`${id}-password-hint`}>
                        {t('auth.passwordHint')}
                      </p>
                    )}
                    {msg('password')}
                  </div>
                  {reg && (
                    <div className="afield">
                      <label htmlFor={`${id}-confirm`}>{t('auth.confirm')}</label>
                      <input
                        id={`${id}-confirm`}
                        name="confirm"
                        type={show ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        aria-invalid={!!errors.confirm}
                        aria-describedby={described('confirm', false)}
                      />
                      {msg('confirm')}
                    </div>
                  )}

                  <div className="aerr" role="alert">
                    {formError && t(`auth.errors.${formError.code}`, { minutes: Math.max(1, formError.wait) })}
                  </div>

                  <button type="submit" className="abtn" disabled={busy}>
                    {t(busy ? 'auth.wait' : `auth.${mode}.submit`)}
                  </button>

                  {reg && <p className="anote">{t('auth.dataNote')}</p>}

                  <p className="aswitch">
                    {t(`auth.${mode}.switchText`)}{' '}
                    <AppLink to={reg ? 'login' : 'register'} className="alink">
                      {t(`auth.${mode}.switchLink`)}
                    </AppLink>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
