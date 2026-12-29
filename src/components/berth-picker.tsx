'use client';

import { useState } from 'react';

import { bookTrip } from '@/actions/trips';
import { HiddenFields } from '@/components/auth-heading';
import {
  BEDS,
  BREAKFAST_PRICE,
  BREAKFASTS,
  type Breakfast,
  berthOf,
  COMPARTMENTS,
  type Kind,
  levelOf,
  MAX_BEDS,
  readBerth,
} from '@/lib/trains';
import { useLanguage } from '@/lib/words-context';
import { ActionForm, Field, SubmitButton } from '@/ui';

type Props = {
  line: string;
  day: string;
  from: string;
  to: string;
  kind: Kind;
  price: number;
  taken: string[];
  name: string;
  wakeAt: string;
};

/** The coach, room by room, and what goes with the beds. */
export function BerthPicker({ line, day, from, to: goal, kind, price, taken, name, wakeAt }: Props) {
  const { t, lang, formats } = useLanguage();
  const [chosen, setChosen] = useState<string[]>([]);
  const [breakfast, setBreakfast] = useState<Breakfast>('warm');
  const [note, setNote] = useState('');
  const gone = new Set(taken);
  const beds = chosen.filter((berth) => !gone.has(berth)).sort();
  const total = beds.length * (price + BREAKFAST_PRICE[breakfast]);
  const perSide = kind === 'six' ? 3 : 2;
  // The upper beds are drawn above the lower ones.
  const order = Array.from(
    { length: BEDS[kind] },
    (_, index) => Math.floor(index / perSide) * perSide + (perSide - (index % perSide)),
  );

  const handleBed = (berth: string) => {
    setNote('');
    if (beds.includes(berth)) setChosen(beds.filter((each) => each !== berth));
    else if (beds.length === MAX_BEDS) setNote(t('errors.tooMany'));
    else setChosen([...beds, berth]);
  };
  const nameOf = (berth: string) => {
    const { coach, compartment, level } = readBerth(berth);
    return t('berth.name', { coach, room: compartment, level: t(`berth.${level}`) });
  };

  return (
    <ActionForm action={bookTrip} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <HiddenFields lang={lang} />
      <input type="hidden" name="line" value={line} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={goal} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="beds" value={beds.join(',')} />
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {Array.from({ length: COMPARTMENTS }, (_, index) => index + 1).map((room) => (
          <li key={room} className="flex flex-col gap-1.5">
            <div
              className="room"
              style={{
                gridTemplateRows: `repeat(${perSide}, auto)`,
                gridAutoColumns: 'minmax(0, 1fr)',
                paddingInlineEnd: kind === 'cabin' ? '55%' : undefined,
              }}
            >
              {order.map((bed) => {
                const berth = berthOf(kind, room, bed);
                const isGone = gone.has(berth);
                const label = t('berth.name', {
                  coach: readBerth(berth).coach,
                  room,
                  level: t(`berth.${levelOf(kind, bed)}`),
                });
                return (
                  <button
                    key={berth}
                    type="button"
                    className="bed"
                    disabled={isGone}
                    aria-pressed={beds.includes(berth)}
                    aria-label={isGone ? t('berth.gone', { bed: label }) : label}
                    title={isGone ? undefined : t(`berth.${levelOf(kind, bed)}`)}
                    onClick={() => handleBed(berth)}
                  />
                );
              })}
            </div>
            <span className="text-center text-sm text-fg-muted">{t('berth.room', { room })}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-6 rounded-lg bg-surface p-5 lg:sticky lg:top-20">
        <div aria-live="polite" className="flex flex-col gap-1.5 text-md">
          {beds.length ? (
            beds.map((berth) => <p key={berth}>{nameOf(berth)}</p>)
          ) : (
            <p className="text-fg-muted">{t('berth.choose')}</p>
          )}
          {note && <p className="text-base font-medium text-danger">{note}</p>}
        </div>
        <Field name="name" label={t('book.name')} autoComplete="name" dir="auto" required defaultValue={name} />
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1.5 text-sm font-medium">{t('book.breakfast')}</legend>
          {BREAKFASTS.map((each) => (
            <label key={each} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-md">
              <input
                type="radio"
                name="breakfast"
                value={each}
                checked={breakfast === each}
                onChange={() => setBreakfast(each)}
                className="size-4 accent-(--accent)"
              />
              {t(`breakfast.${each}`)}
              {BREAKFAST_PRICE[each] > 0 && (
                <span className="ms-auto text-fg-muted tabular-nums">{formats.money(BREAKFAST_PRICE[each])}</span>
              )}
            </label>
          ))}
        </fieldset>
        <label className="flex cursor-pointer items-start gap-2.5 text-md">
          <input type="checkbox" name="wake" defaultChecked className="mt-1 size-4 accent-(--accent)" />
          {t('book.wake', { time: wakeAt })}
        </label>
        <p className="flex items-baseline justify-between border-t border-border pt-4 text-md">
          {t('book.total')}
          <span className="font-display text-4xl font-bold tabular-nums">{formats.money(total)}</span>
        </p>
        <SubmitButton size="lg">{t('book.submit', { count: beds.length })}</SubmitButton>
        <p className="-mt-3 text-sm text-fg-muted">{t('book.pay')}</p>
      </div>
    </ActionForm>
  );
}
