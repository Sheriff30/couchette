import type { MetadataRoute } from 'next';

import { LANGS, to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/on-board'].flatMap((path) =>
    LANGS.map((lang) => ({
      url: SITE_URL + to(lang, path),
      alternates: { languages: Object.fromEntries(LANGS.map((each) => [each, SITE_URL + to(each, path)])) },
    })),
  );
}
