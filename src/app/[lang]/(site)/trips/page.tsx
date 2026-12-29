import type { Metadata } from 'next';
import Link from 'next/link';
import { Moon } from 'lucide-react';

import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { clock } from '@/lib/trains';
import { metadataOf } from '@/server/metadata';
import { getLines, getTrips } from '@/server/railway';
import { languageOf } from '@/server/words';
import { buttonLook, Empty } from '@/ui';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/trips', title: t('trips.title'), isPrivate: true });
};

export default async function TripsPage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [trips, lines] = await Promise.all([getTrips(), getLines(lang)]);
  const today = new Date().toISOString().slice(0, 10);
  if (!trips.length)
    return (
      <Empty icon={<Moon />} title={t('trips.empty')} text={t('trips.emptyText')} className="py-28">
        <Link href={to(lang, '/')} className={buttonLook({ size: 'lg' })}>
          {t('trips.start')}
        </Link>
      </Empty>
    );
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 pb-20 sm:px-6">
      <h1 className="font-display text-5xl font-bold">{t('trips.title')}</h1>
      <ul className="mt-6 flex flex-col gap-3">
        {trips.map((trip) => {
          const line = lines.find(({ id }) => id === trip.line_id);
          return (
            <li key={trip.id} className={cn(trip.on_date < today && 'opacity-60')}>
              <Link
                href={to(lang, `/trips/${trip.code}`)}
                className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-lg bg-surface p-5 focus-ring transition-shadow hover:shadow-raised"
              >
                <span className="font-display text-3xl font-bold">
                  {t('trains.heading', { from: t(`city.${trip.from_city}`), to: t(`city.${trip.to_city}`) })}
                </span>
                <span className="text-md text-fg-muted">
                  {formats.date(trip.on_date, 'weekday')}{' '}
                  {clock(line?.stops.find(({ city }) => city === trip.from_city)?.at ?? 0)}
                </span>
                <span className="text-md font-medium sm:ms-auto">{t('trips.beds', { count: trip.berths.length })}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
