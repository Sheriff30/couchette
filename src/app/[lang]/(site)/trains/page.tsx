import type { Metadata } from 'next';
import Link from 'next/link';

import { RideSearch } from '@/components/ride-search';
import { RouteLine } from '@/components/route-line';
import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { addDays, BEDS, COMPARTMENTS, findRides, isBookable, KINDS, priceOf } from '@/lib/trains';
import { metadataOf } from '@/server/metadata';
import { getLines, getTaken } from '@/server/railway';
import { languageOf } from '@/server/words';
import { Empty } from '@/ui';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ from?: string; to?: string; on?: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/trains', title: t('trains.title'), isPrivate: true });
};

export default async function TrainsPage({ params, searchParams }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const { from = '', to: goal = '', on } = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const day = isBookable(on, today) ? on : addDays(today, 7);
  const lines = await getLines(lang);
  const rides = await Promise.all(
    findRides(lines, from, goal).map(async (ride) => ({
      ...ride,
      kinds: await Promise.all(
        KINDS.map(async (kind) => ({
          kind,
          free: BEDS[kind] * COMPARTMENTS - (await getTaken(ride.line.id, day, kind)).length,
          price: priceOf(ride.minutes, kind),
        })),
      ),
    })),
  );
  const days = [-1, 0, 1, 2].map((shift) => addDays(day, shift)).filter((each) => isBookable(each, today));
  const isKnown = lines.some(({ stops }) => stops.some(({ city }) => city === from));
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-8 pb-20 sm:px-6">
      <RideSearch
        key={`${from}${goal}${day}`}
        lines={lines}
        today={today}
        from={isKnown ? from : undefined}
        to={goal || undefined}
        on={day}
      />
      {rides.length ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-5xl font-bold">
              {t('trains.heading', { from: t(`city.${from}`), to: t(`city.${goal}`) })}
            </h1>
            <nav aria-label={t('trains.days')} className="flex flex-wrap gap-2">
              {days.map((each) => (
                <Link
                  key={each}
                  href={`?from=${from}&to=${goal}&on=${each}`}
                  aria-current={each === day ? 'date' : undefined}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-base font-medium focus-ring',
                    each === day ? 'border-fg bg-fg text-fg-inverse' : 'border-border-strong hover:bg-hover',
                  )}
                >
                  {formats.date(each, 'day')}
                </Link>
              ))}
            </nav>
          </div>
          <ul className="flex flex-col gap-5">
            {rides.map(({ line, minutes, kinds }) => (
              <li key={line.id} className="rounded-lg bg-surface p-5 sm:p-7">
                <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-display text-3xl font-bold">
                    {line.name} <span className="font-medium text-fg-muted">{line.number}</span>
                  </h2>
                  <p className="text-md text-fg-muted">
                    {t('trains.asleep', { hours: Math.floor(minutes / 60), minutes: minutes % 60 })}
                  </p>
                </div>
                <RouteLine lang={lang} stops={line.stops} from={from} to={goal} />
                <ul className="mt-7 grid gap-3 md:grid-cols-3">
                  {kinds.map(({ kind, free, price }) => (
                    <li key={kind}>
                      <Link
                        href={to(lang, `/book?train=${line.slug}&from=${from}&to=${goal}&on=${day}&kind=${kind}`)}
                        className="group flex h-full flex-col gap-1 rounded-md border-2 border-border p-4 focus-ring transition-colors hover:border-accent"
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="text-lg font-semibold">{t(`kind.${kind}.name`)}</span>
                          <span className="font-display text-3xl leading-none font-bold tabular-nums">
                            {formats.money(price)}
                          </span>
                        </span>
                        <span className={free < 8 ? 'text-base font-medium text-danger' : 'text-base text-fg-muted'}>
                          {t('trains.free', { count: free })}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty title={t('trains.none')} text={t('trains.noneText')} />
      )}
    </div>
  );
}
