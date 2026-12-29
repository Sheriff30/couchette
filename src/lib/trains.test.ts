import { describe, expect, it } from 'vitest';

import {
  berthOf,
  between,
  clock,
  findRides,
  isBookable,
  levelOf,
  type Line,
  nightsLater,
  priceOf,
  reachable,
  readBerth,
} from './trains';

const line: Line = {
  id: '1',
  slug: 'x',
  name: 'X',
  number: 1,
  stops: [
    { city: 'berlin', at: 1150 },
    { city: 'verona', at: 1805 },
    { city: 'venice', at: 1895 },
  ],
};

describe('the timetable', () => {
  it('writes a time after midnight as the next day’s', () => {
    expect([clock(1150), clock(1805), nightsLater(1150), nightsLater(1805)]).toEqual(['19:10', '06:05', 0, 1]);
  });
  it('only goes forward', () => {
    expect(findRides([line], 'berlin', 'venice')[0]?.minutes).toBe(745);
    expect(findRides([line], 'venice', 'berlin')).toEqual([]);
    expect(reachable([line], 'verona')).toEqual(['venice']);
    expect(reachable([line], 'paris')).toEqual([]);
  });
  it('knows what is behind and what is ahead', () => {
    expect(between(line.stops, 1500)).toEqual({ last: line.stops[0], next: line.stops[1] });
    expect(between(line.stops, 1000).last).toBeUndefined();
    expect(between(line.stops, 2000).next).toBeUndefined();
  });
  it('sells from tomorrow', () => {
    expect(isBookable('2027-01-02', '2027-01-01')).toBe(true);
    expect([
      isBookable('2027-01-01', '2027-01-01'),
      isBookable('2027-09-01', '2027-01-01'),
      isBookable('nope', '2027-01-01'),
      isBookable(undefined, '2027-01-01'),
    ]).toEqual([false, false, false, false]);
  });
});

describe('a bed', () => {
  it('has an address that can be read back', () => {
    expect(berthOf('six', 5, 6)).toBe('3-05-6');
    expect(readBerth('3-05-6')).toEqual({ coach: 3, compartment: 5, level: 'upper' });
    expect([1, 2, 3, 4].map((bed) => levelOf('four', bed))).toEqual(['lower', 'upper', 'lower', 'upper']);
    expect(levelOf('six', 5)).toBe('middle');
  });
  it('costs more with fewer people in the room', () => {
    expect([priceOf(745, 'six'), priceOf(745, 'four'), priceOf(745, 'cabin')]).toEqual([4600, 6500, 9500]);
  });
});
