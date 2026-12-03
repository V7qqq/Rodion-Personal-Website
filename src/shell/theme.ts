import type { Page } from '../i18n/languages';

/** Branch colours from the approved motion draft: each page tints the accent and the glow at the bottom of the sky. */
export const THEME: Record<Page | 'notFound', { accent: string; glow: string }> = {
  home: { accent: '#E6E0FF', glow: '#141A44' },
  education: { accent: '#5B97FF', glow: '#0B2B6E' },
  teaching: { accent: '#FF7AAC', glow: '#5C1838' },
  code: { accent: '#2BD9C8', glow: '#06403C' },
  music: { accent: '#FFB13B', glow: '#4D2806' },
  future: { accent: '#B9A7FF', glow: '#2B1E62' },
  contact: { accent: '#F1ECDF', glow: '#1E2033' },
  notFound: { accent: '#E6E0FF', glow: '#141A44' },
};
