import 'server-only';

import { cache } from 'react';
import { z } from 'zod';

import type { Lang } from '@/lib/lang';
import type { Kind, Line } from '@/lib/trains';

import { supabase } from './supabase';
import { getUser } from './user';

const stops = z.array(z.object({ city: z.string(), at: z.number() }));

export const getLines = cache(async (lang: Lang): Promise<Line[]> => {
  const { data, error } = await (await supabase()).from('lines').select('*').order('place');
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row[`name_${lang}`],
    number: row.number,
    stops: stops.parse(row.stops),
  }));
});

export const getTaken = async (line: string, day: string, kind: Kind) => {
  const { data, error } = await (await supabase()).rpc('taken_berths', { line, day, kind });
  if (error) throw error;
  return data ?? [];
};

const TRIP = '*, berths(berth)' as const;
export const getTrips = cache(async () => {
  if (!(await getUser())) return [];
  const { data, error } = await (await supabase()).from('trips').select(TRIP).order('on_date');
  if (error) throw error;
  return data;
});
export const getTrip = cache(async (code: string) => {
  const { data, error } = await (await supabase()).from('trips').select(TRIP).eq('code', code).maybeSingle();
  if (error) throw error;
  return data;
});
