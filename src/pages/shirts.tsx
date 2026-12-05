import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, isLang } from '../i18n/languages';
import { api, ApiError, type ErrorCode, type Shirt } from '../auth/api';
import { useAuth } from '../auth/auth-context';
import { useReveal } from '../motion/use-reveal';
import { RevealTitle } from '../components/reveal-title';
import { Vault } from '../shirts/vault';
import { Viewer } from '../shirts/viewer';
import { Account } from '../shirts/account';
import './pages.css';
import './auth.css';
import './shirts.css';

/* "My T-shirt collection" (FR-18, DEC-41, DEC-42), only for signed-in visitors: the server hands out the list and
   every photo only with a valid JWT, so nothing of it is in the build or in git.
   The parts live in src/shirts/: the vault (room and grid), the viewer (one photo large) and the account. */

type Load = { state: 'loading' } | { state: 'ready'; items: Shirt[] } | { state: 'error'; code: ErrorCode };

export function ShirtsPage() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, status, signedIn, signedOut } = useAuth();
  const root = useRef<HTMLElement>(null);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [open, setOpen] = useState<number | null>(null);
  useReveal(root, [load.state]);

  const fetchAll = useCallback(() => {
    const toLogin = () => void navigate(`/${l}/login?next=${encodeURIComponent(pathname)}`, { replace: true });
    // nobody has signed in on this device (auth.tsx knows it without a request): straight to sign-in, no request
    // that can only end in 401 (agentic review AR-07). Everyone else is checked by the server, as before.
    if (status === 'known' && !user) {
      toLogin();
      return;
    }
    let live = true;
    api
      .shirts()
      .then(async (items) => {
        if (!live) return;
        setLoad({ state: 'ready', items });
        if (!user) {
          const u = await api.me().catch(() => null);
          if (live && u) signedIn(u);
        }
      })
      .catch((e: unknown) => {
        if (!live) return;
        const code = e instanceof ApiError ? e.code : 'network';
        if (code === 'unauthorized') {
          signedOut();
          toLogin();
        } else setLoad({ state: 'error', code });
      });
    return () => {
      live = false;
    };
    // the list is asked for once per visit; the user only fills in the name shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(fetchAll, [fetchAll]);

  const items = load.state === 'ready' ? load.items : [];

  return (
    <section className="page shirts" data-page="shirts" ref={root}>
      <div className="inner shirts-head">
        <RevealTitle text={t('shirts.title')} />
        <p className="lede fx">{t('shirts.lede')}</p>
      </div>

      {load.state === 'loading' && (
        <p className="inner shirts-status" role="status">
          {t('shirts.loading')}
        </p>
      )}
      {load.state === 'error' && (
        <p className="inner shirts-status aerr" role="alert">
          {t(`auth.errors.${load.code}`, { minutes: 15 })}
        </p>
      )}
      {load.state === 'ready' && (
        <>
          <Vault items={items} onOpen={setOpen} />
          {items.length === 0 && <p className="inner shirts-status">{t('shirts.empty')}</p>}
          <Viewer items={items} index={open} onIndex={setOpen} />
          <Account />
        </>
      )}
    </section>
  );
}
