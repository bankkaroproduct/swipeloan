/** The site's one public address, used for canonical URLs on every deployment. Set NEXT_PUBLIC_APP_URL per deployment. */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '');

export const isWhitelabelDomain = (): boolean => {
  if (typeof window === 'undefined') return false;
  const hostname = window.location.hostname;
  if (hostname === 'great.cards' || hostname === 'www.great.cards') return false;
  if (hostname === 'localhost' || hostname.includes('127.0.0.1')) return false;
  return true;
};

export const getCanonicalUrl = (path: string): string => {
  const cleanPath = path.replace(/\/$/, '') || '/';
  const base = SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  return `${base}${cleanPath}`;
};

export const isHomePage = (path: string): boolean => {
  return path === '/' || path === '';
};
