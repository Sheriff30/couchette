import type { Metadata } from 'next';

import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };
const HOURS = ['h19', 'h20', 'h22', 'h03', 'h06', 'h07'];

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/on-board', title: t('nav.board'), description: t('board.text') });
};

export default async function OnBoardPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  return (
    <div key={lang} className="mx-auto max-w-5xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="sm:text-8xl font-display text-6xl leading-[0.92] font-extrabold text-balance">
        {t('board.title')}
      </h1>
      <p className="mt-5 max-w-xl text-xl text-fg-muted">{t('board.text')}</p>
      <ol className="mt-14 flex flex-col">
        {HOURS.map((hour) => (
          <li
            key={hour}
            className="grid gap-x-10 gap-y-1 border-t border-border py-7 sm:grid-cols-[9rem_minmax(0,1fr)]"
          >
            <span className="font-display text-5xl leading-none font-bold tabular-nums">{t(`board.${hour}.time`)}</span>
            <div>
              <h2 className="text-xl font-semibold">{t(`board.${hour}.title`)}</h2>
              <p className="mt-1 max-w-xl text-lg text-fg-muted">{t(`board.${hour}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
