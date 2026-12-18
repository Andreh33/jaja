'use client';

import { Analytics } from '@vercel/analytics/next';
import { sanitizeMeasurementUrl } from '@/lib/measurement';

export default function PublicAnalytics() {
  if (process.env.NEXT_PUBLIC_LATECH_PREVIEW === '1') return null;
  return <Analytics beforeSend={(event) => {
    const url = sanitizeMeasurementUrl(event.url);
    return url ? { ...event, url } : null;
  }} />;
}
