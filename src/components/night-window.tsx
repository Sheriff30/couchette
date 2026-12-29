'use client';

import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { between, clock, type Stop } from '@/lib/trains';
import { useLanguage } from '@/lib/words-context';

/** The colours of the sky through the night: [minutes after midnight, top, bottom, hills, how dark (0 to 1)]. */
type Sky = [number, string, string, string, number];
const EVENING: Sky = [1140, '#3f5fa8', '#ffb48a', '#3b4a72', 0];
const SKIES: Sky[] = [
  EVENING,
  [1230, '#27376f', '#d9789a', '#273459', 0.45],
  [1320, '#121c46', '#3d3f7d', '#141d3d', 0.9],
  [1560, '#0a1130', '#1c2a5c', '#0b1230', 1],
  [1740, '#1c2a5c', '#6a5a9a', '#172248', 0.8],
  [1830, '#5a78c0', '#ffc7a0', '#33507a', 0.15],
  [1920, '#79b8e8', '#e6f4fb', '#3f7f86', 0],
];
const mix = (from: string, to: string, share: number) =>
  `rgb(${[1, 3, 5].map((at) => Math.round(parseInt(from.slice(at, at + 2), 16) * (1 - share) + parseInt(to.slice(at, at + 2), 16) * share)).join(' ')})`;
const skyAt = (at: number) => {
  const next = Math.max(
    1,
    SKIES.findIndex(([minute]) => minute >= at),
  );
  const [fromAt, top, bottom, hills, dark] = SKIES[next - 1] ?? EVENING;
  const [toAt, top2, bottom2, hills2, dark2] = SKIES[next] ?? EVENING;
  const share = Math.min(1, Math.max(0, (at - fromAt) / (toAt - fromAt)));
  return {
    top: mix(top, top2, share),
    bottom: mix(bottom, bottom2, share),
    hills: mix(hills, hills2, share),
    dark: dark + (dark2 - dark) * share,
  };
};

type Props = { stops: Stop[]; name: string; number: number };

/** The window of the train, and a night to pull through it: from the evening it leaves to the morning it arrives. */
export function NightWindow({ stops, name, number }: Props) {
  const { t } = useLanguage();
  const start = stops[0]?.at ?? 1150;
  const end = stops.at(-1)?.at ?? 1895;
  const [at, setAt] = useState(start + 55);
  const isHeld = useRef(false);

  // The night goes by on its own until someone takes hold of it.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (isHeld.current || document.hidden) return;
      setAt((now) => (now + 2 > end ? start : now + 2));
    }, 120);
    return () => clearInterval(timer);
  }, [start, end]);

  const { top, bottom, hills, dark } = skyAt(at);
  const { last, next } = between(stops, at);
  const place = next
    ? t('window.between', { last: t(`city.${last?.city}`), next: t(`city.${next.city}`) })
    : t('window.arrived', { city: t(`city.${last?.city}`) });
  const night = (at - start) / (end - start);
  return (
    <div className="flex flex-col gap-4">
      <div
        aria-hidden="true"
        className="window relative h-72 overflow-hidden rounded-[2rem] border-8 border-fg sm:h-[26rem] sm:rounded-[3rem] sm:border-[12px]"
        style={{ '--sky-top': top, '--sky-bottom': bottom, '--hills': hills, '--dark': dark } as CSSProperties}
      >
        <div className="stars" />
        <div
          className="moon"
          style={{ insetInlineStart: `${12 + night * 70}%`, top: `${46 - Math.sin(night * Math.PI) * 36}%` }}
        />
        <div className="land far" />
        <div className="land mid" />
        <div className="town" />
        <div className="land near" />
        <div className="poles" />
        <div className="glass" />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="font-display text-5xl font-bold tabular-nums sm:text-6xl">{clock(at)}</p>
        <div className="min-w-0 grow">
          <p className="text-md font-semibold">{place}</p>
          <p className="text-fg-muted">{t('window.train', { name, number })}</p>
        </div>
        <label className="w-full sm:w-80">
          <span className="sr-only">{t('window.pull')}</span>
          <input
            type="range"
            min={start}
            max={end}
            step={5}
            value={at}
            aria-valuetext={`${clock(at)}, ${place}`}
            className="night-range"
            onPointerDown={() => (isHeld.current = true)}
            onKeyDown={() => (isHeld.current = true)}
            onChange={(event) => setAt(Number(event.target.value))}
          />
        </label>
      </div>
    </div>
  );
}
