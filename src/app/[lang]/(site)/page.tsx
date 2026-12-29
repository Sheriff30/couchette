import type { Metadata } from 'next';
import Link from 'next/link';

import { NightWindow } from '@/components/night-window';
import { RideSearch } from '@/components/ride-search';
import { RouteLine } from '@/components/route-line';
import { to } from '@/lib/lang';
import { addDays, KINDS, priceOf } from '@/lib/trains';
import { metadataOf } from '@/server/metadata';
import { getLines } from '@/server/railway';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/', title: t('home.title'), description: t('site.description') });
};

export default async function HomePage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const lines = await getLines(lang);
  const today = new Date().toISOString().slice(0, 10);
  const [first] = lines;
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        <h1 className="font-display text-6xl leading-[0.9] font-extrabold text-balance sm:text-[7.5rem]">
          {t('home.title')}
        </h1>
        <p className="mt-4 mb-8 max-w-xl text-lg text-fg-muted">{t('home.text')}</p>
        {first && <NightWindow stops={first.stops} name={first.name} number={first.number} />}
        <div className="mt-8">
          <RideSearch lines={lines} today={today} />
        </div>
      </section>

      <section id="lines" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-20 sm:px-6">
        <h2 className="font-display text-5xl font-bold">{t('home.lines')}</h2>
        <ul className="mt-6 border-t-2 border-fg">
          {lines
            .filter(({ slug }) => !slug.endsWith('-back'))
            .map(({ id, name, number, stops }) => {
              const [start, end] = [stops[0], stops.at(-1)];
              return (
                start &&
                end && (
                  <li
                    key={id}
                    className="grid gap-5 border-b border-border py-7 lg:grid-cols-[13rem_minmax(0,1fr)_9rem] lg:items-center"
                  >
                    <div>
                      <h3 className="font-display text-3xl leading-none font-bold">{name}</h3>
                      <p className="text-fg-muted">{t('home.pair', { a: number, b: number + 1 })}</p>
                    </div>
                    <RouteLine lang={lang} stops={stops} />
                    <Link
                      href={to(lang, `/trains?from=${start.city}&to=${end.city}&on=${addDays(today, 7)}`)}
                      className="w-fit rounded-sm text-md font-semibold text-accent underline-offset-4 focus-ring hover:underline lg:justify-self-end"
                    >
                      {t('home.from', { money: formats.money(priceOf(end.at - start.at, 'six')) })}
                    </Link>
                  </li>
                )
              );
            })}
        </ul>
      </section>

      <section className="bg-[#10243f] text-[#e6f0f5]">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-2xl font-display text-5xl font-bold text-balance">{t('home.rooms')}</h2>
          <ul className="mt-10 grid gap-10 md:grid-cols-3">
            {KINDS.map((kind) => (
              <li key={kind} className="flex flex-col gap-3">
                <Beds count={kind === 'six' ? 3 : 2} isDouble={kind !== 'cabin'} />
                <h3 className="font-display text-3xl font-bold">{t(`kind.${kind}.name`)}</h3>
                <p className="text-md text-[#bcd0e2]">{t(`kind.${kind}.text`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

/** A compartment in a few lines: how many beds, and on which sides. */
const Beds = ({ count, isDouble }: { count: number; isDouble: boolean }) => (
  <svg viewBox="0 0 240 150" aria-hidden="true" className="w-full max-w-72">
    <rect x="3" y="3" width="234" height="144" rx="16" fill="none" stroke="#e6f0f5" strokeWidth="5" />
    <rect x="96" y="22" width="48" height="62" rx="8" fill="#ffb48a" />
    <circle cx="124" cy="46" r="10" fill="#fff3d6" />
    {Array.from({ length: count }, (_, index) => {
      const y = 126 - index * (count === 3 ? 38 : 56);
      return (
        <g key={index}>
          <path d={`M14 ${y}h72`} stroke="#e6f0f5" strokeWidth="6" strokeLinecap="round" />
          <path d={`M40 ${y - 6}h44v-6q-20-12-44-4z`} fill="#ff8fa6" />
          <rect x="16" y={y - 14} width="20" height="9" rx="4" fill="#e6f0f5" />
          {isDouble && (
            <>
              <path d={`M154 ${y}h72`} stroke="#e6f0f5" strokeWidth="6" strokeLinecap="round" />
              <path d={`M156 ${y - 6}h44v-10q-24-8-44 4z`} fill="#79b8e8" />
              <rect x="204" y={y - 14} width="20" height="9" rx="4" fill="#e6f0f5" />
            </>
          )}
        </g>
      );
    })}
  </svg>
);
