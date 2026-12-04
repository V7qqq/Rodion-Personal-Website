import type { AnchorHTMLAttributes, MouseEvent, Ref } from 'react';
import { Link, useParams } from 'react-router';
import { DEFAULT_LANG, isLang, slugOf, type Route } from '../i18n/languages';
import { useNavGo } from './nav-context';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: Route; ref?: Ref<HTMLAnchorElement> };

/** Internal link that keeps the current language: <AppLink to="music"> → /kk/music. */
export function AppLink({ to, onClick, ...rest }: Props) {
  const { lang } = useParams();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  const path = `/${l}/${slugOf(to)}`;
  const go = useNavGo();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || !go || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    go(path);
  };
  return <Link to={path} onClick={handle} {...rest} />;
}
