import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { pathLangFromLocation } from '../../utils/langPath';

/**
 * Syncs i18n.language with the URL: /en and /en/* force English, any
 * other path forces French. Mounted once near the top of the tree so a
 * client-side navigation from /about to /en/about updates copy right
 * away, and a direct hit on /en/press-kit boots in English.
 *
 * The homepage also respects ?lang=en as a soft override for shared
 * links, but path-prefixed URLs are the canonical signal to Google.
 */
const LangBootstrap = () => {
  const location = useLocation();
  const { i18n } = useTranslation();

  useEffect(() => {
    const target = pathLangFromLocation(location.pathname, location.search);
    if (i18n.language !== target) {
      i18n.changeLanguage(target);
    }
  }, [location.pathname, location.search, i18n]);

  return null;
};

export default LangBootstrap;
