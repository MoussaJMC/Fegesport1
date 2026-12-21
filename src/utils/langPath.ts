/**
 * Helpers for the /en/* ↔ /* URL pair that carries the public bilingual
 * site. Centralised so SEO, routing and the sitemap builder share the
 * single source of truth — change EN_MIRRORED_PATHS here and everything
 * downstream follows.
 *
 * Only FR-canonical paths are listed. A path is "mirrored" when there
 * is a matching prerendered English page at /en<path> (with the special
 * case `/` ↔ `/en`).
 */
export const EN_MIRRORED_PATHS = [
  '/',
  '/about',
  '/press-kit',
  '/contact',
  '/esport-guinee',
] as const;

export type MirroredFrPath = (typeof EN_MIRRORED_PATHS)[number];

/** Strip the /en prefix from a URL path, giving the FR canonical. */
export const stripEnPrefix = (pathname: string): string => {
  if (pathname === '/en' || pathname === '/en/') return '/';
  if (pathname.startsWith('/en/')) return pathname.slice(3);
  return pathname;
};

/** Prefix a FR path with /en to give the EN mirror URL. */
export const toEnPath = (frPath: string): string => {
  if (frPath === '/') return '/en';
  return `/en${frPath}`;
};

/** Does the current URL live under the /en/* subtree? */
export const isEnPath = (pathname: string): boolean => {
  return pathname === '/en' || pathname.startsWith('/en/');
};

/** Does the FR canonical have a matching EN mirror? */
export const hasEnMirror = (frPath: string): boolean => {
  return (EN_MIRRORED_PATHS as readonly string[]).includes(frPath);
};

/**
 * Pick the i18next language code from a URL path (and optional search),
 * used by the lang bootstrapper and the prerender pre-mount hook.
 * Precedence: /en/* > /?lang=en override on the home only > 'fr'.
 */
export const pathLangFromLocation = (pathname: string, search = ''): 'en' | 'fr' => {
  if (isEnPath(pathname)) return 'en';
  if (pathname === '/' && /[?&]lang=en(&|$)/.test(search)) return 'en';
  return 'fr';
};
