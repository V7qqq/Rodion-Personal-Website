import type { AnchorHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';

/** Link to another site: new tab, rel="noopener noreferrer" (NFR-06, AC-07), and a hidden "opens in a new tab". */
export function ExternalLink({ children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { t } = useTranslation();
  return (
    <a target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      <span className="sr"> ({t('common.newTab')})</span>
    </a>
  );
}
