import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { encode } from 'uqr';

import { CancelTrip } from '@/components/cancel-trip';
import { RouteLine } from '@/components/route-line';
import { to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import { BREAKFASTS, clock, readBerth } from '@/lib/trains';
import { metadataOf } from '@/server/metadata';
import { getLines, getTrip } from '@/server/railway';
import { requireUser } from '@/server/user';
import { languageOf } from '@/server/words';
import { Alert } from '@/ui';

type Props = { params: Promise<{ lang: string; code: string }>; searchParams: Promise<{ new?: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/trips', title: t('trips.title'), isPrivate: true });
};

export default async function TripPage({ params, searchParams }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const { code } = await params;
  await requireUser(lang, `/trips/${code}`);
  const [trip, lines] = await Promise.all([getTrip(code), getLines(lang)]);
  const line = lines.find(({ id }) => id === trip?.line_id);
  if (!trip || !line) notFound();
  const { size, data } = encode(`${SITE_URL}${to(lang, `/trips/${code}`)}`, { border: 2 });
  const dots = data.flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : []))).join('');
  const arrives = line.stops.find(({ city }) => city === trip.to_city)?.at ?? 0;
  const facts: [string, string][] = [
    ['trips.night', formats.date(trip.on_date, 'weekday')],
    ['trips.name', trip.name],
    ['trips.breakfast', t(`breakfast.${BREAKFASTS.find((each) => each === trip.breakfast) ?? 'none'}`)],
    ['trips.wake', trip.has_wake_up ? t('trips.wakeAt', { time: clock(arrives - 30) }) : t('trips.wakeNo')],
  ];
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 pt-8 pb-20 sm:px-6">
      {(await searchParams).new && <Alert tone="success">{t('trips.done')}</Alert>}
      <article className="overflow-hidden rounded-lg bg-surface-raised shadow-raised">
        <header className="flex flex-wrap items-end justify-between gap-4 bg-[#10243f] p-6 text-[#e6f0f5] sm:p-8">
          <h1 className="font-display text-5xl leading-none font-bold text-balance sm:text-6xl">
            {t('trains.heading', { from: t(`city.${trip.from_city}`), to: t(`city.${trip.to_city}`) })}
          </h1>
          <p className="text-md">
            {line.name} {line.number}
          </p>
        </header>
        <div className="flex flex-col gap-8 p-6 sm:p-8">
          <RouteLine lang={lang} stops={line.stops} from={trip.from_city} to={trip.to_city} />
          <div className="grid gap-8 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <div className="flex flex-col gap-6">
              <ul aria-label={t('trips.yourBeds')} className="flex flex-wrap gap-2">
                {trip.berths.map(({ berth }) => {
                  const { coach, compartment, level } = readBerth(berth);
                  return (
                    <li key={berth} className="rounded-md bg-accent px-3 py-2 text-md font-semibold text-accent-fg">
                      {t('berth.name', { coach, room: compartment, level: t(`berth.${level}`) })}
                    </li>
                  );
                })}
              </ul>
              <dl className="grid grid-cols-2 gap-4">
                {facts.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-fg-muted">{t(label)}</dt>
                    <dd className="text-md font-semibold break-words">
                      <bdi>{value}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex flex-col items-center gap-2">
              <svg
                viewBox={`0 0 ${size} ${size}`}
                role="img"
                aria-label={t('trips.qr')}
                className="w-40 rounded-md bg-[white]"
                shapeRendering="crispEdges"
              >
                <path d={dots} fill="#10243f" />
              </svg>
              <p className="font-mono text-md">{trip.code}</p>
            </div>
          </div>
        </div>
      </article>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-md text-fg-muted">{t('trips.paid', { money: formats.money(trip.total) })}</p>
        {trip.on_date > new Date().toISOString().slice(0, 10) && <CancelTrip trip={trip.id} />}
      </div>
    </div>
  );
}
