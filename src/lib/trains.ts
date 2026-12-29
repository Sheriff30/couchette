export type Stop = { city: string; at: number };
export type Line = { id: string; slug: string; name: string; number: number; stops: Stop[] };
export const KINDS = ['six', 'four', 'cabin'] as const;
export type Kind = (typeof KINDS)[number];
export const BEDS: Record<Kind, number> = { six: 6, four: 4, cabin: 2 };
export const COMPARTMENTS = 9;
export const BREAKFASTS = ['warm', 'cold', 'none'] as const;
export type Breakfast = (typeof BREAKFASTS)[number];
export const BREAKFAST_PRICE: Record<Breakfast, number> = { warm: 900, cold: 600, none: 0 };
export const MAX_BEDS = 6;
const COACH: Record<Kind, number> = { cabin: 1, four: 2, six: 3 };
const RATE: Record<Kind, number> = { six: 5, four: 7.5, cabin: 11.5 };

/** In cents. The database works it out again when a bed is sold (`price_of`). */
export const priceOf = (minutes: number, kind: Kind) => Math.round((900 + minutes * RATE[kind]) / 100) * 100;

/** 1510 minutes after midnight is 01:10 the next day. */
export const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export const nightsLater = (minutes: number) => Math.floor(minutes / 1440);
export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * 86_400_000).toISOString().slice(0, 10);

export type Ride = { line: Line; from: Stop; to: Stop; minutes: number };
/** The trains that go from one city to another without getting off. */
export const findRides = (lines: Line[], from: string, to: string): Ride[] =>
  lines.flatMap((line) => {
    const start = line.stops.find(({ city }) => city === from);
    const end = line.stops.find(({ city }) => city === to);
    return start && end && end.at > start.at ? [{ line, from: start, to: end, minutes: end.at - start.at }] : [];
  });

export const citiesOf = (lines: Line[]) => [...new Set(lines.flatMap(({ stops }) => stops.map(({ city }) => city)))];
/** Where a night train can take you from a city. */
export const reachable = (lines: Line[], from: string) => [
  ...new Set(
    lines.flatMap(({ stops }) =>
      stops.slice(stops.findIndex(({ city }) => city === from) + 1 || stops.length).map(({ city }) => city),
    ),
  ),
];

export const berthOf = (kind: Kind, compartment: number, bed: number) =>
  `${COACH[kind]}-${String(compartment).padStart(2, '0')}-${bed}`;
export type Level = 'lower' | 'middle' | 'upper';
/** Beds are counted from the floor up, first on the left of the window, then on the right. */
export const levelOf = (kind: Kind, bed: number): Level => {
  const perSide = kind === 'six' ? 3 : 2;
  const level = (bed - 1) % perSide;
  return level === 0 ? 'lower' : level === perSide - 1 ? 'upper' : 'middle';
};
export const readBerth = (berth: string) => {
  const [coach = 0, compartment = 0, bed = 0] = berth.split('-').map(Number);
  const kind = KINDS.find((each) => COACH[each] === coach) ?? 'six';
  return { coach, compartment, level: levelOf(kind, bed) };
};

/** Which stop is behind the train and which is next, at a time of the night. */
export const between = (stops: Stop[], at: number) => {
  const next = stops.findIndex((stop) => stop.at > at);
  return next < 0 ? { last: stops.at(-1), next: undefined } : { last: stops[next - 1], next: stops[next] };
};

/** The days that can be booked: from tomorrow, two months ahead. */
export const isBookable = (day: string | undefined, today: string): day is string =>
  !!day && /^\d{4}-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(day)) && day > today && day <= addDays(today, 60);
