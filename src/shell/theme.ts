import type { Route } from '../i18n/languages';

/** Branch colours from the approved motion draft: each page tints the accent and the glow at the bottom of the sky.
 *  `deep` and `ink` colour the curtain of the page transition (its columns and the page title on them). */
export const THEME: Record<Route | 'notFound', { accent: string; glow: string; deep: string; ink: string }> = {
  home: { accent: '#E6E0FF', glow: '#141A44', deep: '#1A1E44', ink: '#ECE8F6' },
  education: { accent: '#5B97FF', glow: '#0B2B6E', deep: '#0D6EFD', ink: '#FFFFFF' },
  teaching: { accent: '#FF7AAC', glow: '#5C1838', deep: '#FF7AAC', ink: '#03040A' },
  code: { accent: '#2BD9C8', glow: '#06403C', deep: '#2BD9C8', ink: '#03040A' },
  music: { accent: '#FFB13B', glow: '#4D2806', deep: '#FFB13B', ink: '#03040A' },
  future: { accent: '#B9A7FF', glow: '#2B1E62', deep: '#6C55E8', ink: '#FFFFFF' },
  contact: { accent: '#F1ECDF', glow: '#1E2033', deep: '#F1ECDF', ink: '#03040A' },
  // the T-shirt collection: a dyed-cotton red (DEC-41); the account forms: the site's own night and lilac (DEC-43,
  // amended in log 018: the plum and yellow stood out too much)
  shirts: { accent: '#FF6A55', glow: '#4A1712', deep: '#E8473A', ink: '#FFFFFF' },
  login: { accent: '#E6E0FF', glow: '#141A44', deep: '#1A1E44', ink: '#ECE8F6' },
  register: { accent: '#E6E0FF', glow: '#141A44', deep: '#1A1E44', ink: '#ECE8F6' },
  notFound: { accent: '#E6E0FF', glow: '#141A44', deep: '#1A1E44', ink: '#ECE8F6' },
};
