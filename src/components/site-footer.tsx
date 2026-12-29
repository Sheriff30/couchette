import Link from 'next/link';

import { type Lang, to } from '@/lib/lang';
import { languageOf } from '@/server/words';

export async function SiteFooter({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  return (
    <footer className="mt-auto bg-[#10243f] text-[#e6f0f5]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-8 px-4 py-14 sm:px-6">
        <p className="max-w-xl font-display text-5xl font-bold text-balance">{t('footer.last')}</p>
        <div className="flex max-w-sm flex-col items-start gap-2 text-md">
          <Link href={to(lang, '/on-board')} className="rounded-sm underline underline-offset-4 focus-ring">
            {t('nav.board')}
          </Link>
          <p className="text-base text-[#9db2ca]">{t('footer.sample')}</p>
        </div>
      </div>
      <p lang="en" dir="ltr" className="mx-auto max-w-7xl px-4 pb-6 text-center text-base">
        Made with love by Sherif Fouad
      </p>
    </footer>
  );
}
