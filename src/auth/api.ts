/* Client of the accounts API in public/api (DEC-41). The JWT lives in an httpOnly cookie that this code never
   sees: the browser sends it to /api by itself, so a script injected into the page could not steal it. Errors come
   back as short codes that the pages translate (auth.errors.*). */

export type User = { name: string };
export type Shirt = { src: string; w: number | null; h: number | null; title: Record<string, string> | null };

export const ERROR_CODES = [
  'bad_request',
  'invalid_username',
  'weak_password',
  'mismatch',
  'taken',
  'bad_credentials',
  'too_many',
  'unauthorized',
  'not_configured',
  'network',
  'server_error',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export class ApiError extends Error {
  constructor(
    public code: ErrorCode,
    public status: number,
    /** seconds, for too_many */
    public retryAfter = 0,
  ) {
    super(code);
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: body === undefined ? { Accept: 'application/json' } : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('network', 0);
  }
  let data: unknown = null;
  try {
    data = await r.json();
  } catch {
    /* not JSON: an HTML error page of the host */
  }
  if (r.ok && data && typeof data === 'object') return data as T;
  const raw = data && typeof data === 'object' ? (data as { error?: unknown }).error : null;
  const code = (ERROR_CODES as readonly unknown[]).includes(raw)
    ? (raw as ErrorCode)
    : r.ok
      ? 'server_error'
      : 'network';
  throw new ApiError(code, r.status, Number(r.headers.get('Retry-After')) || 0);
}

export const api = {
  me: () => call<{ user: User | null }>('me.php').then((d) => d.user),
  login: (username: string, password: string) =>
    call<{ user: User }>('login.php', { username, password }).then((d) => d.user),
  register: (username: string, password: string) =>
    call<{ user: User }>('register.php', { username, password }).then((d) => d.user),
  logout: () => call<{ ok: true }>('logout.php', {}),
  deleteAccount: (password: string) => call<{ ok: true }>('account-delete.php', { password }),
  shirts: () => call<{ items: Shirt[] }>('shirts.php').then((d) => d.items),
};

/** The same rules as the server (public/api/_inc/bootstrap.php), checked before sending. */
export const USERNAME_RE = /^[A-Za-z0-9_.-]{3,24}$/;
export const passwordProblem = (username: string, password: string): ErrorCode | null => {
  const bytes = new TextEncoder().encode(password).length;
  if (bytes < 8 || bytes > 72 || password.toLowerCase() === username.toLowerCase()) return 'weak_password';
  return null;
};
