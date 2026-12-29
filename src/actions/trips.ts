'use server';

import { refresh, revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { type FormAction, readForm, typedIn } from '@/lib/form';
import { DEFAULT_LANG, isLang, to } from '@/lib/lang';
import { BREAKFASTS, KINDS } from '@/lib/trains';
import { supabase } from '@/server/supabase';
import { ensureUser } from '@/server/user';

const REFUSED: Record<string, string> = {
  taken: 'errors.taken',
  too_many: 'errors.tooMany',
  no_train: 'errors.noTrain',
  enough: 'errors.enough',
};
const langOf = (value: string) => (isLang(value) ? value : DEFAULT_LANG);

export const bookTrip: FormAction = async (_state, form) => {
  const schema = z.object({
    line: z.uuid(),
    day: z.iso.date(),
    from: z.string().max(40),
    to: z.string().max(40),
    kind: z.enum(KINDS),
    beds: z
      .string()
      .min(1, 'errors.noBed')
      .regex(/^\d-\d\d-\d(,\d-\d\d-\d){0,5}$/, 'errors.noBed'),
    name: z.string().trim().min(1, 'errors.required').max(80, 'errors.long'),
    breakfast: z.enum(BREAKFASTS),
    wake: z.literal('on').optional(),
    lang: z.string(),
  });
  const { data, failed } = readForm(schema, form);
  if (failed) return failed.errors?.beds ? { ...failed, problem: 'errors.noBed' } : failed;
  await ensureUser();
  const { data: code, error } = await (
    await supabase()
  ).rpc('book', {
    line: data.line,
    day: data.day,
    from_city: data.from,
    to_city: data.to,
    kind: data.kind,
    beds: data.beds.split(','),
    name: data.name,
    breakfast: data.breakfast,
    wake_up: !!data.wake,
  });
  if (error) {
    // Show the beds as they are now.
    refresh();
    return { problem: REFUSED[error.message] ?? 'errors.connection', values: typedIn(form) };
  }
  revalidatePath('/', 'layout');
  redirect(to(langOf(data.lang), `/trips/${code}?new=1`));
};

export const cancelTrip: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ trip: z.uuid(), lang: z.string() }), form);
  if (!data) return { problem: 'errors.connection' };
  const { data: isGone, error } = await (await supabase()).rpc('cancel', { trip: data.trip });
  if (error) return { problem: 'errors.connection' };
  if (!isGone) return { problem: 'errors.tooLate' };
  revalidatePath('/', 'layout');
  redirect(to(langOf(data.lang), '/trips'));
};
