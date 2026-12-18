import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { activeIdentity, canUpgrade } from './curso-access';
import { isLocalCourse } from './curso-local';

export const CURSO_COOKIE = 'curso_acceso';
export const LEGACY_COOKIE = 'curso_cid';
const MAX_AGE = 60 * 60 * 24 * 30;
const PROFILE_ID = /^[a-zA-Z0-9_-]{1,90}$/;
function secret() {
  const value = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!value || value === 'latech-curso-dev-secret') throw Error('Falta el secreto de sesión del curso.');
  return value;
}
export function normalizePhone(raw: string) {
  return (raw || '').replace(/\D/g, '');
}
function hmac(value: string) {
  return crypto.createHmac('sha256', secret()).update(value).digest('base64url');
}
function macMatches(encoded: string, actual: string) {
  const a = Buffer.from(encoded);
  const b = Buffer.from(actual);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
/** Prevent a retiring tab from saving its lesson under a newly signed-in learner. */
export function lessonStamp(id: string, moduleId: string) {
  return hmac(JSON.stringify(['curso-progress-r4', id, moduleId]));
}
export function acceptsLessonStamp(id: string, moduleId: string, value: string | null) {
  if (!value || !/^[a-zA-Z0-9_-]{43}$/.test(value)) return false;
  return macMatches(lessonStamp(id, moduleId), value);
}
export function signCommercialToken(id: string, epoch: number) {
  if (!PROFILE_ID.test(id) || !Number.isSafeInteger(epoch) || epoch < 0 || (!isLocalCourse() && epoch === 0))
    throw Error('Perfil no válido.');
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = [id, epoch, expires].join('.');
  return payload + '.' + hmac('curso-session-r4:' + payload);
}
export function verifyCommercialToken(token: string | undefined) {
  if (!token || token.length > 190) return null;
  const [id, revision, deadline, signature, ...extra] = token.split('.');
  if (!PROFILE_ID.test(id) || !signature || extra.length) return null;
  if (!macMatches(hmac('curso-session-r4:' + id + '.' + revision + '.' + deadline), signature)) return null;
  const epoch = Number(revision);
  const expiry = Number(deadline);
  const now = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(epoch) ||
    epoch < 0 ||
    (!isLocalCourse() && epoch === 0) ||
    !Number.isSafeInteger(expiry) ||
    expiry <= now ||
    expiry > now + MAX_AGE
  )
    return null;
  return { id, epoch };
}
export function cursoCookieOptions(maxAge = MAX_AGE) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}
export async function getCommercialId(): Promise<string | null> {
  const token = (await cookies()).get(CURSO_COOKIE)?.value;
  const identity = verifyCommercialToken(token);
  if (!identity) return null;
  if (!identity.epoch && isLocalCourse()) return identity.id;
  return activeIdentity(identity.id, identity.epoch);
}
export async function priorCourseSession() {
  const token = (await cookies()).get(LEGACY_COOKIE)?.value;
  if (!token || token.length > 150) return null;
  const [id, sig, ...extra] = token.split('.');
  if (!PROFILE_ID.test(id) || !sig || extra.length || !macMatches(hmac(id), sig)) return null;
  return (await canUpgrade(id)) ? id : null;
}
