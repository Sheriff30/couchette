import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Line } from '@/lib/trains';
import { renderWith } from '@/testing/render';

import { BerthPicker } from './berth-picker';
import { NightWindow } from './night-window';
import { RideSearch } from './ride-search';

const actions = vi.hoisted(() => ({
  bookTrip: vi.fn(async (_state: unknown, _form: FormData) => ({ problem: 'errors.taken' })),
}));
vi.mock('@/actions/trips', () => actions);

const line: Line = {
  id: '1',
  slug: 'alpine',
  name: 'The Alpine',
  number: 201,
  stops: [
    { city: 'berlin', at: 1150 },
    { city: 'verona', at: 1805 },
    { city: 'venice', at: 1895 },
  ],
};

describe('choosing a bed', () => {
  it('adds up beds and breakfast, and says when someone was quicker', async () => {
    const { person } = renderWith(
      <BerthPicker
        line="1"
        day="2027-01-08"
        from="berlin"
        to="venice"
        kind="four"
        price={6500}
        taken={['2-01-1']}
        name="Sam"
        wakeAt="07:05"
      />,
    );
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Coach 2, room 1, lower bed, taken' }).disabled).toBe(
      true,
    );
    await person.click(screen.getAllByRole('button', { name: 'Coach 2, room 2, lower bed' })[0] ?? document.body);
    await person.click(screen.getByRole('radio', { name: /Cold/ }));
    await person.click(screen.getByRole('button', { name: /Book/ }));
    const sent = actions.bookTrip.mock.calls[0]?.[1];
    expect(sent?.get('breakfast')).toBe('cold');
    expect(String(sent?.get('beds'))).toContain('2-02-1');
    expect((await screen.findByRole('alert')).textContent).toContain('just gone');
  });
});

it('only offers places a train goes to', async () => {
  const { person } = renderWith(<RideSearch lines={[line]} today="2027-01-01" />);
  await person.selectOptions(screen.getByLabelText('From'), 'verona');
  expect([...screen.getByLabelText<HTMLSelectElement>('To').options].map(({ value }) => value)).toEqual(['venice']);
});

it('says where the train is at any time of the night', () => {
  renderWith(<NightWindow stops={line.stops} name="The Alpine" number={201} />, 'en');
  const night = screen.getByRole('slider');
  fireEvent.change(night, { target: { value: '1850' } });
  expect(night.getAttribute('aria-valuetext')).toBe('06:50, Between Verona and Venice');
});
