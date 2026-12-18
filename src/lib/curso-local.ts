import { resolve } from 'node:path';

import { DEMO_NAME, DEMO_PHONE } from './curso-fixture';
export const DEMO_PROFILE = { id: 'latech-local-course-review', name: DEMO_NAME, phone: DEMO_PHONE };
/** Disable the fixture in any environment except this workstation's file database. */
export function isLocalCourse() {
  return Boolean(
    !process.env.VERCEL &&
      process.env.TURSO_DATABASE_URL?.startsWith('file:') &&
      resolve(process.env.TURSO_DATABASE_URL.slice(5)).toLowerCase() ===
        resolve(process.cwd(), '.local', 'qa.db').toLowerCase() &&
      /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(process.env.NEXT_PUBLIC_APP_URL || ''),
  );
}
