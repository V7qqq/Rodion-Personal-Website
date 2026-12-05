import type { TFunction } from 'i18next';
import type { Shirt } from '../auth/api';

/** A shirt's name for buttons and the viewer: its title in the page language, else in English, else "Shirt 3 of 5". */
export const shirtName = (s: Shirt, i: number, total: number, lang: string, t: TFunction) =>
  s.title?.[lang] ?? s.title?.en ?? t('shirts.item', { n: i + 1, total });
