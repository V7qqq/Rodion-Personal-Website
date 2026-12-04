import { createContext, useContext } from 'react';
import type { User } from './api';

/* The sign-in state shared by the menu and the account pages (AuthProvider in auth.tsx fills it). */
export type Status = 'unknown' | 'checking' | 'known';
export type Auth = {
  user: User | null;
  status: Status;
  /** after sign-in or sign-up */
  signedIn: (u: User) => void;
  /** after logout, account deletion or a 401 */
  signedOut: () => void;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<Auth | null>(null);

/** Outside the provider (unit tests of single components) everybody is a signed-out visitor. */
const NOBODY: Auth = {
  user: null,
  status: 'known',
  signedIn: () => {},
  signedOut: () => {},
  logout: async () => {},
};
export const useAuth = () => useContext(AuthContext) ?? NOBODY;
