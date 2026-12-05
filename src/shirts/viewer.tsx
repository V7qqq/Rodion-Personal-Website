import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Shirt } from '../auth/api';
import { shirtName } from './shirt-name';

/** The photo large, in a modal dialog: arrows go through the collection, Esc closes, focus comes back to the shirt. */
export function Viewer({
  items,
  index,
  onIndex,
}: {
  items: Shirt[];
  index: number | null;
  onIndex: (i: number | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = index !== null;
  const s = open ? items[index] : undefined;

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement as HTMLElement | null;
      d.showModal?.();
    } else if (!open && d.open) d.close();
  }, [open]);

  const close = () => {
    onIndex(null);
    opener.current?.focus({ preventScroll: true });
  };
  const move = (k: number) => index !== null && onIndex((index + k + items.length) % items.length);
  const name = s && index !== null ? shirtName(s, index, items.length, i18n.language, t) : '';

  return (
    <dialog
      ref={dlg}
      className="viewer"
      aria-label={name}
      onClose={() => open && close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') move(1);
        if (e.key === 'ArrowLeft') move(-1);
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      {s && index !== null && (
        <>
          <figure>
            <img src={s.src} alt={name} width={s.w ?? undefined} height={s.h ?? undefined} />
            <figcaption>
              <b>{`${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`}</b> {name}
            </figcaption>
          </figure>
          <div className="viewer-nav">
            {items.length > 1 && (
              <>
                <button type="button" onClick={() => move(-1)}>
                  {t('shirts.prev')}
                </button>
                <button type="button" onClick={() => move(1)}>
                  {t('shirts.next')}
                </button>
              </>
            )}
            <button type="button" onClick={close} autoFocus>
              {t('common.close')}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
