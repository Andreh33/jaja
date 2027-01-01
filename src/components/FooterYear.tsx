'use client';

import { useSyncExternalStore } from 'react';

// The HTML may have been built in the previous year.
const subscribe = () => () => {};
const currentYear = () =>
  new Intl.DateTimeFormat('es-ES', { year: 'numeric', timeZone: 'Europe/Madrid' }).format(new Date());

export default function FooterYear({ initial }: { initial: string }) {
  return useSyncExternalStore(subscribe, currentYear, () => initial);
}
