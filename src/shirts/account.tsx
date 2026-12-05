import { useId, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, isLang } from '../i18n/languages';
import { api, ApiError, type ErrorCode } from '../auth/api';
import { useAuth } from '../auth/auth-context';

/** Under the collection: signed in as…, sign out (FR-17), delete the account (FR-19) with the password, so a borrowed
 *  screen cannot do it. */
export function Account() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  const navigate = useNavigate();
  const { user, logout, signedOut } = useAuth();
  const id = useId();
  const [pass, setPass] = useState('');
  const [err, setErr] = useState<ErrorCode | null>(null);
  const [busy, setBusy] = useState(false);

  const out = async () => {
    await logout();
    void navigate(`/${l}/login`, { replace: true });
  };
  const remove = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await api.deleteAccount(pass);
      signedOut();
      void navigate(`/${l}/register?deleted=1`, { replace: true });
    } catch (x) {
      setErr(x instanceof ApiError ? x.code : 'network');
      setBusy(false);
    }
  };

  return (
    <div className="inner shirts-acc">
      <p className="acc-who">{user ? t('shirts.signedAs', { name: user.name }) : ''}</p>
      <button type="button" className="alink" onClick={() => void out()}>
        {t('auth.logout')}
      </button>
      <details className="acc-del">
        <summary>{t('shirts.delete.summary')}</summary>
        <form onSubmit={(e) => void remove(e)} noValidate>
          <p className="fhint">{t('shirts.delete.text')}</p>
          <div className="afield">
            <label htmlFor={`${id}-pw`}>{t('auth.password')}</label>
            <input
              id={`${id}-pw`}
              type="password"
              autoComplete="current-password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              aria-invalid={!!err}
              aria-describedby={err ? `${id}-err` : undefined}
            />
          </div>
          <p className="ferr" id={`${id}-err`} role="alert">
            {err ? t(`auth.errors.${err}`, { minutes: 15 }) : ''}
          </p>
          <button type="submit" className="abtn danger" disabled={busy || !pass}>
            {t('shirts.delete.submit')}
          </button>
        </form>
      </details>
    </div>
  );
}
