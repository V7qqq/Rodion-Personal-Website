import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type User } from './api';
import { AuthContext, type Status } from './auth-context';

/* Who is signed in, for the menu and the account pages. The server decides every time (the collection and its photos
   ask for a valid JWT); this state only shapes the interface. A visitor who never signed in on this device makes no
   request at all: a flag in localStorage ("rt_auth", no personal data) says whether asking /api/me.php is worth it,
   which keeps the free host's daily hit limit for real use. */

const HINT = 'rt_auth';
const hint = (on: boolean) => {
  try {
    if (on) localStorage.setItem(HINT, '1');
    else localStorage.removeItem(HINT);
  } catch {
    /* private mode */
  }
};
const hinted = () => {
  try {
    return localStorage.getItem(HINT) === '1';
  } catch {
    return false;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>(() => (hinted() ? 'checking' : 'known'));

  useEffect(() => {
    if (!hinted()) return;
    let live = true;
    api
      .me()
      .then((u) => {
        if (!live) return;
        setUser(u);
        hint(!!u);
      })
      .catch(() => {
        /* offline or the API is not set up: stay signed out in the interface */
      })
      .finally(() => live && setStatus('known'));
    return () => {
      live = false;
    };
  }, []);

  const signedIn = useCallback((u: User) => {
    hint(true);
    setUser(u);
    setStatus('known');
  }, []);
  const signedOut = useCallback(() => {
    hint(false);
    setUser(null);
    setStatus('known');
  }, []);
  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      signedOut();
    }
  }, [signedOut]);

  const value = useMemo(
    () => ({ user, status, signedIn, signedOut, logout }),
    [user, status, signedIn, signedOut, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
