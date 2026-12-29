import { cn } from '@/lib/cn';
import type { Lang } from '@/lib/lang';
import { clock, type Stop } from '@/lib/trains';
import { languageOf } from '@/server/words';

type Props = { lang: Lang; stops: Stop[]; from?: string; to?: string };

/** The stops of a night, with the part of it that is somebody's drawn thicker. */
export async function RouteLine({ lang, stops, from = stops[0]?.city, to = stops.at(-1)?.city }: Props) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  const start = stops.findIndex(({ city }) => city === from);
  const end = stops.findIndex(({ city }) => city === to);
  return (
    <ol className="flex flex-col sm:flex-row">
      {stops.map(({ city, at }, index) => {
        const isOn = index >= start && index <= end;
        return (
          <li
            key={city}
            className={cn(
              'relative flex grow basis-0 gap-3 pb-5 last:grow-0 last:pb-0 sm:flex-col sm:gap-2 sm:pe-3 sm:pb-0 sm:last:basis-auto',
              !isOn && 'text-fg-muted',
            )}
          >
            {index < stops.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute start-[0.4375rem] top-2 h-full w-0.5 sm:start-2 sm:top-[0.4375rem] sm:h-0.5 sm:w-full',
                  isOn && index < end ? 'bg-accent' : 'bg-border',
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                'relative mt-1 size-4 shrink-0 rounded-full border-[3px] sm:mt-0',
                isOn ? 'border-accent bg-surface' : 'border-border-strong bg-canvas',
              )}
            />
            <span className="flex flex-col max-sm:flex-row max-sm:gap-3">
              <span className="font-display text-xl leading-none font-bold tabular-nums">{clock(at)}</span>
              <span className={cn('text-base', isOn && 'font-medium')}>{t(`city.${city}`)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
