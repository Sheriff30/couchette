'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';

import { to } from '@/lib/lang';
import { addDays, citiesOf, type Line, reachable } from '@/lib/trains';
import { useLanguage } from '@/lib/words-context';
import { Button } from '@/ui';

type Props = {
  lines: Pick<Line, 'id' | 'slug' | 'name' | 'number' | 'stops'>[];
  today: string;
  from?: string;
  to?: string;
  on?: string;
};
const BOX =
  'focus-ring-input h-12 w-full rounded-md border border-border-strong bg-surface px-3 text-md font-medium text-fg';

/** From where, to where, which night. Only places that a train goes to are offered. It is a plain form, so it works without scripts. */
export function RideSearch({ lines, today, from: givenFrom, to: givenTo, on }: Props) {
  const { t, lang } = useLanguage();
  const cities = citiesOf(lines).sort((a, b) => t(`city.${a}`).localeCompare(t(`city.${b}`), lang));
  const [from, setFrom] = useState(givenFrom ?? 'berlin');
  const goals = reachable(lines, from);
  const [goal, setGoal] = useState(givenTo ?? 'venice');
  const shown = goals.includes(goal) ? goal : (goals.at(-1) ?? '');
  const handleSwap = () => {
    setFrom(shown);
    setGoal(from);
  };
  return (
    <form
      action={to(lang, '/trains')}
      className="grid items-end gap-3 rounded-lg bg-surface-raised p-4 shadow-raised sm:grid-cols-2 sm:p-5 lg:grid-cols-[1fr_auto_1fr_1fr_auto]"
    >
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('search.from')}
        <select name="from" value={from} onChange={(event) => setFrom(event.target.value)} className={BOX}>
          {cities.map((city) => (
            <option key={city} value={city}>
              {t(`city.${city}`)}
            </option>
          ))}
        </select>
      </label>
      <Button
        variant="ghost"
        size="icon"
        className="h-12 max-lg:hidden"
        aria-label={t('search.swap')}
        title={t('search.swap')}
        onClick={handleSwap}
      >
        <ArrowLeftRight aria-hidden="true" />
      </Button>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('search.to')}
        <select name="to" value={shown} onChange={(event) => setGoal(event.target.value)} className={BOX}>
          {goals.map((city) => (
            <option key={city} value={city}>
              {t(`city.${city}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('search.on')}
        <input
          type="date"
          name="on"
          required
          defaultValue={on ?? addDays(today, 7)}
          min={addDays(today, 1)}
          max={addDays(today, 60)}
          className={BOX}
        />
      </label>
      <Button type="submit" size="lg">
        {t('search.go')}
      </Button>
    </form>
  );
}
