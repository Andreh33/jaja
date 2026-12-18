import { auth } from '@/lib/auth';
import { and, eq } from 'drizzle-orm';
import { db, schema } from './db';

/** The session may outlive a role change. Validate the current role for all training reports. */
export async function activeCourseAdmin() {
  const session = await auth();
  const user = session?.user;
  if (!user?.id || user.role !== 'ADMIN') return null;
  const { users } = schema;
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, user.id), eq(users.role, 'ADMIN')))
    .limit(1);
  return admin ?? null;
}
