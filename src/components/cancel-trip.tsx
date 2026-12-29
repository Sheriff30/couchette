'use client';

import { cancelTrip } from '@/actions/trips';
import { useLanguage } from '@/lib/words-context';
import { ActionForm, Button, Dialog, SubmitButton } from '@/ui';

export function CancelTrip({ trip }: { trip: string }) {
  const { t, lang } = useLanguage();
  return (
    <Dialog
      trigger={<Button variant="ghost">{t('trips.cancel')}</Button>}
      title={t('trips.cancelTitle')}
      text={t('trips.cancelText')}
    >
      <ActionForm action={cancelTrip} className="flex flex-col gap-4">
        <input type="hidden" name="trip" value={trip} />
        <input type="hidden" name="lang" value={lang} />
        <SubmitButton variant="danger" className="self-end">
          {t('trips.cancelYes')}
        </SubmitButton>
      </ActionForm>
    </Dialog>
  );
}
