import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { BerthPicker } from '@/components/berth-picker';
import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { addDays, clock, findRides, isBookable, KINDS, nightsLater, priceOf } from '@/lib/trains';
import { metadataOf } from '@/server/metadata';
import { getLines, getTaken } from '@/server/railway';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ train?: string; from?: string; to?: string; on?: string; kind?: string }>;
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/book', title: t('berth.title'), isPrivate: true });
};

export default async function BookPage({ params, searchParams }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const { train, from = '', to: goal = '', on, kind: asked } = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const [lines, user] = await Promise.all([getLines(lang), getUser()]);
  const [ride] = findRides(
    lines.filter(({ slug }) => slug === train),
    from,
    goal,
  );
  if (!ride || !isBookable(on, today)) redirect(to(lang, '/'));
  const kind = KINDS.find((each) => each === asked) ?? 'six';
  const taken = await getTaken(ride.line.id, on, kind);
  const price = priceOf(ride.minutes, kind);
  const facts = [
    [t(`city.${from}`), clock(ride.from.at), formats.date(addDays(on, nightsLater(ride.from.at)), 'weekday')],
    [t(`city.${goal}`), clock(ride.to.at), formats.date(addDays(on, nightsLater(ride.to.at)), 'weekday')],
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6">
      <h1 className="font-display text-5xl font-bold">{t('berth.title')}</h1>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-5">
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {facts.map(([city, time, day]) => (
            <div key={city}>
              <dt className="text-md font-semibold">{city}</dt>
              <dd className="text-fg-muted">
                <span className="font-semibold text-fg tabular-nums">{time}</span> {day}
              </dd>
            </div>
          ))}
        </dl>
        <nav aria-label={t('berth.kinds')} className="flex flex-wrap gap-2">
          {KINDS.map((each) => (
            <Link
              key={each}
              href={`?train=${ride.line.slug}&from=${from}&to=${goal}&on=${on}&kind=${each}`}
              aria-current={each === kind ? 'true' : undefined}
              className={cn(
                'rounded-md border px-3 py-1.5 text-base font-medium focus-ring',
                each === kind ? 'border-fg bg-fg text-fg-inverse' : 'border-border-strong hover:bg-hover',
              )}
            >
              {t(`kind.${each}.name`)} {formats.money(priceOf(ride.minutes, each))}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-8">
        <BerthPicker
          key={kind}
          line={ride.line.id}
          day={on}
          from={from}
          to={goal}
          kind={kind}
          price={price}
          taken={taken}
          name={user?.name ?? ''}
          wakeAt={clock(ride.to.at - 30)}
        />
      </div>
    </div>
  );
}
