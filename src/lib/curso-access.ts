import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { db, schema } from './db';
import { courseAccess as access } from './curso-tables';
import { isLocalCourse } from './curso-local';
import { DEMO_PHONE, DEMO_NAME, SAMPLE_NAME, isSampleNumber } from './curso-fixture';

export const RECOVERY_LIFETIME = 15 * 60 * 1000;
const rounds = 12;
const codeHash = (code: string) =>
  crypto
    .createHash('sha256')
    .update('curso-recovery:' + code)
    .digest('hex');
const normalizeCode = (code: string) => code.replace(/[-\s]/g, '').toLowerCase();
type Profile = { id: string; epoch: number };
type Submission = {
  action: 'register' | 'login' | 'upgrade' | 'recover';
  phone: string;
  password: string;
  name?: string;
  code?: string;
};

export function coursePostAllowed(req: Request) {
  const type = req.headers.get('content-type')?.split(';')[0].trim();
  if (type !== 'application/json') return false;
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const origin = req.headers.get('origin');
  if (!origin || origin === 'null') return false;
  try {
    const source = new URL(origin);
    return (
      source.origin === origin &&
      source.host === (req.headers.get('host') ?? new URL(req.url).host) &&
      (source.protocol === 'https:' || isLocalCourse())
    );
  } catch {
    return false;
  }
}

export async function activeIdentity(id: string, epoch: number) {
  const [record] = await db
    .select({ id: access.commercialId })
    .from(access)
    .where(and(eq(access.commercialId, id), eq(access.sessionEpoch, epoch)))
    .limit(1);
  return record?.id ?? null;
}

/** Never issued by the production build. Uses reserved synthetic phone ranges in the isolated local QA DB. */
export async function openFixture(phone: string): Promise<Profile | null> {
  if (!isLocalCourse() || !(phone === DEMO_PHONE || isSampleNumber(phone))) return null;
  const name = phone === DEMO_PHONE ? DEMO_NAME : SAMPLE_NAME;
  const { commercials } = schema;
  await db.insert(commercials).values({ name, phone }).onConflictDoNothing();
  const [record] = await db
    .select({ id: commercials.id })
    .from(commercials)
    .where(and(eq(commercials.phone, phone), eq(commercials.name, name)))
    .limit(1);
  return record ? { id: record.id, epoch: 0 } : null;
}

export async function openCommercial(form: Submission, legacyId: string | null): Promise<Profile | null> {
  const { commercials } = schema;
  const { phone, password, action, name, code } = form;
  if (phone === DEMO_PHONE || isSampleNumber(phone)) return null;
  const updated = Date.now();
  if (action === 'register') {
    if (!name) return null;
    const passwordHash = await bcrypt.hash(password, rounds);
    // Duplicate identifiers never change the stored name, password or history.
    return db.transaction(async (tx) => {
      const [person] = await tx
        .insert(commercials)
        .values({ phone, name })
        .onConflictDoNothing()
        .returning({ id: commercials.id });
      if (!person) return null;
      await tx.insert(access).values({ commercialId: person.id, passwordHash, updated });
      return { id: person.id, epoch: 1 };
    });
  }
  if (action === 'upgrade') {
    // A prior cookie proves continuity only. It never authenticates the new API or exposes marks.
    if (!legacyId) return null;
    const passwordHash = await bcrypt.hash(password, rounds);
    return db.transaction(async (tx) => {
      const [matching] = await tx
        .select({ id: commercials.id })
        .from(commercials)
        .where(and(eq(commercials.id, legacyId), eq(commercials.phone, phone)))
        .limit(1);
      if (!matching) return null;
      const [account] = await tx
        .insert(access)
        .values({ commercialId: matching.id, passwordHash, updated })
        .onConflictDoNothing()
        .returning({ id: access.commercialId, epoch: access.sessionEpoch });
      return account ?? null;
    });
  }
  const [person] = await db
    .select({ id: commercials.id, secret: access.passwordHash, epoch: access.sessionEpoch })
    .from(commercials)
    .innerJoin(access, eq(access.commercialId, commercials.id))
    .where(eq(commercials.phone, phone))
    .limit(1);
  if (action === 'recover') {
    const raw = normalizeCode(code ?? '');
    if (!/^[a-f0-9]{32}$/.test(raw)) return null;
    const passwordHash = await bcrypt.hash(password, rounds);
    if (!person) return null;
    // The expiry, digest and one-time use all participate in the atomic conditional write.
    const [reset] = await db
      .update(access)
      .set({
        passwordHash,
        updated: Date.now(),
        recoveryHash: null,
        recoveryUntil: null,
        sessionEpoch: sql`${access.sessionEpoch}+1`,
      })
      .where(
        and(
          eq(access.commercialId, person.id),
          eq(access.recoveryHash, codeHash(raw)),
          gt(access.recoveryUntil, Date.now()),
        ),
      )
      .returning({ id: access.commercialId, epoch: access.sessionEpoch });
    return reset ?? null;
  }
  if (!person?.secret) {
    await bcrypt.hash(password, rounds);
    return null;
  }
  const ok = await bcrypt.compare(password, person.secret);
  return ok ? { id: person.id, epoch: person.epoch } : null;
}

export async function canUpgrade(id: string) {
  const { commercials } = schema;
  const [pending] = await db
    .select({ id: commercials.id })
    .from(commercials)
    .leftJoin(access, eq(commercials.id, access.commercialId))
    .where(and(eq(commercials.id, id), isNull(access.commercialId)))
    .limit(1);
  return !!pending;
}

/** Caller must verify the live admin role and manually verify identity before issuing this code. */
export async function grantRecovery(phone: string, admin: string) {
  const { commercials } = schema;
  const [person] = await db
    .select({ id: commercials.id })
    .from(commercials)
    .where(eq(commercials.phone, phone))
    .limit(1);
  if (!person || phone === DEMO_PHONE || isSampleNumber(phone)) return null;
  const token = crypto.randomBytes(16).toString('hex');
  const now = Date.now();
  const fields = {
    recoveryHash: codeHash(token),
    recoveryUntil: now + RECOVERY_LIFETIME,
    recoveryAdmin: admin,
    updated: now,
  };
  await db
    .insert(access)
    .values({ commercialId: person.id, ...fields })
    .onConflictDoUpdate({ target: access.commercialId, set: fields });
  return { code: token.match(/.{4}/g)!.join('-'), expires: fields.recoveryUntil };
}
