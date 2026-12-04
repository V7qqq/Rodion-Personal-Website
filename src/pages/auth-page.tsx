import { useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, isLang, safeNext } from '../i18n/languages';
import { api, ApiError, passwordProblem, USERNAME_RE, type ErrorCode } from '../auth/api';
import { useAuth } from '../auth/auth-context';
import { AppLink } from '../shell/app-link';
import { useNavGo } from '../shell/nav-context';
import { useReveal } from '../motion/use-reveal';
import { RevealTitle } from '../components/reveal-title';
import './pages.css';
import './auth.css';

type Mode = 'login' | 'register';
type Field = 'username' | 'password' | 'confirm';

/** Sign-in and sign-up (FR-16, FR-17, DEC-41). Plain labelled fields, the rules shown before typing, errors next to
 *  the field they are about and announced; the server checks everything again. After success: back to the page that
 *  sent you here (?next=, only pages of this site), else the T-shirt collection. */
export function AuthPage({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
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
  const [errors, setErrors] = useState<Partial<Record<Field, ErrorCode>>>({});
  const [formError, setFormError] = useState<{ code: ErrorCode; wait: number } | null>(null);
  const reg = mode === 'register';
  const next = safeNext(params.get('next')) ?? `/${l}/shirts`;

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

  return (
    <section className="page auth" data-page={mode} ref={root}>
      <div className="inner">
        <div className="auth-grid">
          <div className="auth-head">
            <RevealTitle text={t(`auth.${mode}.title`)} />
            <p className="lede fx">{t(`auth.${mode}.lede`)}</p>
            {params.get('deleted') === '1' && !user && (
              <p className="anote" role="status">
                {t('auth.deleted')}
              </p>
            )}
          </div>

          {user ? (
            <div className="auth-form fx">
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
            <form className="auth-form fx" noValidate onSubmit={(e) => void submit(e)} aria-busy={busy}>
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
    </section>
  );
}
