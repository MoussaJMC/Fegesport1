import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { hasEnMirror, isEnPath, stripEnPrefix, toEnPath } from '../../utils/langPath';

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  type?: 'website' | 'article' | 'profile' | 'video.other';
  noindex?: boolean;
  /** Optional additional Schema.org JSON-LD object */
  schema?: Record<string, any>;
  /** Optional breadcrumb trail for BreadcrumbList Schema (homepage auto-prepended) */
  breadcrumbs?: BreadcrumbItem[];
  /** Article publication date (ISO 8601) */
  publishedTime?: string;
  /** Article last modified date (ISO 8601) */
  modifiedTime?: string;
  /** Article author */
  author?: string;
  /** Article section (category) */
  section?: string;
  /**
   * Gate for the `prerender-ready` dispatch at build-time. Pages that
   * fetch their contents from Supabase should pass
   * `prerenderReady={!loading && items.length > 0}` so Puppeteer waits
   * for the real list before snapshotting the DOM. Omit the prop (or
   * pass `undefined`) to signal readiness as soon as SEO is wired —
   * fine for statically-authored pages.
   */
  prerenderReady?: boolean;
}

const DEFAULT_TITLE = "FEGESPORT — Fédération Guinéenne du Sport Électronique (FEGeS)";
const DEFAULT_DESCRIPTION = "La Fédération Guinéenne du Sport Électronique (FEGeS), appellation d'usage FEGESPORT, est membre de l'IESF, de l'ACES, de WESCO et de la GEF. Disciplines, compétitions et communauté esport en Guinée.";
// Wave 2.6: brand asset served locally from Netlify (absolute URL required by SEO crawlers).
// Legacy Supabase URL kept here as a documented fallback only:
//   https://geozovninpeqsgtzwchu.supabase.co/storage/v1/object/public/static-files/uploads/d5b2ehmnrec.jpg
const DEFAULT_IMAGE = "https://fegesport224.org/assets/brand/og-image.jpg";
const SITE_URL = "https://fegesport224.org";

/**
 * Set or update a meta tag (also creates if missing).
 */
const setMeta = (selector: string, attr: string, value: string) => {
  let el = document.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    const match = selector.match(/\[(name|property|http-equiv)="([^"]+)"\]/);
    if (match) {
      el.setAttribute(match[1], match[2]);
    }
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
};

const setLink = (rel: string, href: string, hreflang?: string) => {
  const sel = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.querySelector(sel) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

const setSchemaScript = (id: string, schema: Record<string, any>) => {
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(schema);
};

const removeSchemaScript = (id: string) => {
  const el = document.getElementById(id);
  if (el) el.remove();
};

/**
 * Build the BreadcrumbList Schema.org JSON-LD
 */
const buildBreadcrumbSchema = (breadcrumbs: BreadcrumbItem[], lang: string) => {
  const items = [
    {
      '@type': 'ListItem',
      position: 1,
      name: lang === 'fr' ? 'Accueil' : 'Home',
      item: SITE_URL,
    },
    ...breadcrumbs.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 2,
      name: b.name,
      item: b.url.startsWith('http') ? b.url : `${SITE_URL}${b.url}`,
    })),
  ];

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
};

/**
 * SEO component — handles all per-page SEO concerns:
 * - <title> (with brand suffix)
 * - meta description, keywords, robots
 * - canonical URL
 * - Open Graph + Twitter cards (with dimensions, alt, author, dates)
 * - hreflang fr / en / x-default
 * - <html lang> attribute
 * - JSON-LD Schema.org (custom + auto BreadcrumbList)
 */
const SEO: React.FC<SEOProps> = ({
  title,
  description,
  keywords,
  image,
  imageWidth = 1200,
  imageHeight = 630,
  type = 'website',
  noindex = false,
  schema,
  breadcrumbs,
  publishedTime,
  modifiedTime,
  author,
  section,
  prerenderReady,
}) => {
  const location = useLocation();
  const { i18n } = useTranslation();
  // Path-based lang wins: on /en/* we always claim English, even if i18n
  // has not yet switched for the current render. This guarantees the
  // prerendered <html lang="en"> and EN meta tags are correct the first
  // time Puppeteer serialises the page.
  const onEnPath = isEnPath(location.pathname);
  const lang: 'fr' | 'en' = onEnPath ? 'en' : (i18n.language === 'en' ? 'en' : 'fr');
  const fullUrl = `${SITE_URL}${location.pathname}`;
  const frPath = onEnPath ? stripEnPrefix(location.pathname) : location.pathname;
  const enPath = toEnPath(frPath);
  const hasBilingualMirror = hasEnMirror(frPath);
  const finalTitle = title ? `${title} | FEGESPORT` : DEFAULT_TITLE;
  const finalDescription = description || DEFAULT_DESCRIPTION;
  const finalImage = image || DEFAULT_IMAGE;
  const ogLocale = lang === 'fr' ? 'fr_FR' : 'en_US';
  const ogLocaleAlt = lang === 'fr' ? 'en_US' : 'fr_FR';

  useEffect(() => {
    // <html lang>
    document.documentElement.lang = lang;

    // Title
    document.title = finalTitle;

    // Standard meta tags
    setMeta('meta[name="title"]', 'content', finalTitle);
    setMeta('meta[name="description"]', 'content', finalDescription);
    if (keywords) setMeta('meta[name="keywords"]', 'content', keywords);
    setMeta('meta[name="robots"]', 'content',
      noindex
        ? 'noindex, follow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );

    // Canonical — self-referential to the current URL (FR or /en/* mirror).
    // Each language has its own canonical; the hreflang pair below ties
    // them together so Google clusters them rather than seeing duplicates.
    setLink('canonical', fullUrl);

    // hreflang alternates — emitted only for pages that actually have a
    // bilingual mirror (see EN_MIRRORED_PATHS in src/utils/langPath.ts).
    // Writing an alternate to a URL that is not prerendered would tell
    // Google about a page that never renders in English, so we stay
    // silent for FR-only routes (news articles, events, legal, etc.).
    if (hasBilingualMirror) {
      setLink('alternate', `${SITE_URL}${frPath}`, 'fr');
      setLink('alternate', `${SITE_URL}${enPath}`, 'en');
      setLink('alternate', `${SITE_URL}${frPath}`, 'x-default');
    } else {
      // Clean up any stale alternates that may have been injected by a
      // previous route on the same page.
      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    }

    // Open Graph
    setMeta('meta[property="og:title"]', 'content', finalTitle);
    setMeta('meta[property="og:description"]', 'content', finalDescription);
    setMeta('meta[property="og:image"]', 'content', finalImage);
    setMeta('meta[property="og:image:width"]', 'content', String(imageWidth));
    setMeta('meta[property="og:image:height"]', 'content', String(imageHeight));
    setMeta('meta[property="og:image:alt"]', 'content', `${finalTitle} — Logo FEGESPORT`);
    setMeta('meta[property="og:url"]', 'content', fullUrl);
    setMeta('meta[property="og:type"]', 'content', type);
    setMeta('meta[property="og:site_name"]', 'content', 'FEGESPORT');
    setMeta('meta[property="og:locale"]', 'content', ogLocale);
    setMeta('meta[property="og:locale:alternate"]', 'content', ogLocaleAlt);

    // Article-specific Open Graph
    if (type === 'article') {
      if (publishedTime) setMeta('meta[property="article:published_time"]', 'content', publishedTime);
      if (modifiedTime) setMeta('meta[property="article:modified_time"]', 'content', modifiedTime);
      if (author) setMeta('meta[property="article:author"]', 'content', author);
      if (section) setMeta('meta[property="article:section"]', 'content', section);
      setMeta('meta[property="article:publisher"]', 'content', 'https://fegesport224.org');
    }

    // Twitter / X Cards
    setMeta('meta[property="twitter:card"]', 'content', 'summary_large_image');
    setMeta('meta[property="twitter:title"]', 'content', finalTitle);
    setMeta('meta[property="twitter:description"]', 'content', finalDescription);
    setMeta('meta[property="twitter:image"]', 'content', finalImage);
    setMeta('meta[property="twitter:image:alt"]', 'content', `Logo officiel FEGESPORT`);
    setMeta('meta[property="twitter:url"]', 'content', fullUrl);
    setMeta('meta[name="twitter:domain"]', 'content', 'fegesport224.org');

    // Page-specific schema
    if (schema) {
      setSchemaScript('page-schema', schema);
    } else {
      removeSchemaScript('page-schema');
    }

    // Breadcrumb schema (auto)
    if (breadcrumbs && breadcrumbs.length > 0) {
      setSchemaScript('breadcrumb-schema', buildBreadcrumbSchema(breadcrumbs, lang));
    } else {
      removeSchemaScript('breadcrumb-schema');
    }

    // Signal the prerender runner that this route is ready to be
    // snapshotted. Fires only at build-time (window.__PRERENDER__ is
    // set then). If the caller passes `prerenderReady` explicitly,
    // honour it — pages that fetch Supabase data pass `false` until
    // the list is populated so Puppeteer does not capture a spinner.
    // Pages that render statically can omit the prop (undefined) and
    // the SEO wire-up itself is treated as the ready signal.
    const canFireReady = prerenderReady === undefined || prerenderReady === true;
    if (
      canFireReady &&
      typeof window !== 'undefined' &&
      (window as unknown as { __PRERENDER__?: unknown }).__PRERENDER__
    ) {
      // Defer one frame so React has flushed title/meta/canonical to the
      // DOM before Puppeteer serialises it.
      requestAnimationFrame(() => {
        document.dispatchEvent(new Event('prerender-ready'));
      });
    }

    // Cleanup on unmount
    return () => {
      removeSchemaScript('page-schema');
      removeSchemaScript('breadcrumb-schema');
    };
  }, [
    finalTitle, finalDescription, finalImage, fullUrl, keywords, type, noindex,
    schema, breadcrumbs, lang, ogLocale, ogLocaleAlt, imageWidth, imageHeight,
    publishedTime, modifiedTime, author, section, prerenderReady,
    frPath, enPath, hasBilingualMirror,
  ]);

  return null;
};

export default SEO;
