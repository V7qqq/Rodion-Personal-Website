import { createContext, useContext } from 'react';

/** How internal links move between pages. The default navigates at once; the shell can provide a version that
 *  plays the page transition first (curtain) and then navigates. */
export type NavGo = (path: string) => void;
export const NavContext = createContext<NavGo | null>(null);
export const useNavGo = () => useContext(NavContext);
