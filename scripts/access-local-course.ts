/** Functional authentication, role and migration checks. Strictly limited to the QA fixture on H. */
import assert from 'node:assert/strict';
import { config } from 'dotenv';
import { createClient } from '@libsql/client';
import { resolve } from 'node:path';
import bcrypt from 'bcryptjs';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
config({ path: '.env.local', quiet: true });
const origin = 'http://127.0.0.1:3028';
const url = 'file:' + resolve('.local/qa.db');
assert.equal(process.env.TURSO_DATABASE_URL, url);
assert.ok(!process.env.VERCEL);
const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
assert.ok(secret);
const database = createClient({ url });
const now = Date.now();
const phone = '992' + String(now);
const legacyPhone = '993' + String(now);
const otherPhone = '994' + String(now);
const alias = 'QA Comercio ' + now;
const ownerId = 'qa-course-' + randomUUID();
const otherId = 'qa-course-' + randomUUID();
const examId = 'qa-vintage-' + randomUUID();
const adminId = 'qa-admin-' + randomUUID();
const adminEmail = adminId + '@example.invalid';
const adminPassword = randomUUID();
const password = randomUUID();
const newPassword = randomUUID();
let stamp: (profile: string, moduleId: string) => string;
const request = (path: string, data: unknown, cookie = '', profile = cookie.split('=')[1]?.split('.')[0]) =>
  fetch(origin + '/api/cursos/' + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      Cookie: cookie,
      ...(path === 'progress' && profile
        ? { 'X-Latech-Lesson': stamp(profile, (data as { moduleId: string }).moduleId) }
        : {}),
    },
    body: JSON.stringify(data),
  });
const login = (data: unknown, cookie = '') => request('login', data, cookie);
const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((row) => row.split(';')[0])
    .find((s) => s.startsWith('curso_acceso=')) ?? '';
const submit = (session: string) =>
  request('progress', { moduleId: 'modulo-0', draft: { choices: { 0: 1 }, checks: [2] } }, session);
const recovery = (session: string, verified = true) =>
  request('recuperacion', { phone: legacyPhone, verified }, session);

async function main() {
  const { isLocalCourse } = await import('../src/lib/curso-local');
  assert.equal(isLocalCourse(), true);
  const { getCourseHistory, getReview } = await import('../src/lib/curso');
  const { openCommercial, grantRecovery } = await import('../src/lib/curso-access');
  const { verifyCommercialToken, lessonStamp } = await import('../src/lib/curso-auth');
  stamp = lessonStamp;
  const { commercials, users, examAttempts, courseProgress } = await import('../drizzle/schema');
  const { drizzle } = await import('drizzle-orm/libsql');
  const db = drizzle(database);
  const { eq, and } = await import('drizzle-orm');
  try {
    await db.insert(commercials).values([
      { id: ownerId, name: alias, phone: legacyPhone },
      { id: otherId, name: 'QA anterior', phone: otherPhone },
    ]);
    await db.insert(courseProgress).values({ commercialId: ownerId, moduleId: 'modulo-0', completed: true });
    await db.insert(examAttempts).values({
      id: examId,
      commercialId: ownerId,
      commercialName: alias,
      commercialPhone: legacyPhone,
      score: 17,
      total: 20,
      passed: true,
      finishedAt: new Date(),
    });
    const migration = readFileSync(resolve('docs/curso-r4.sql'), 'utf8');
    assert.equal((migration.match(/CREATE TABLE IF NOT EXISTS/gi) ?? []).length, 4);
    assert.ok(!/\b(DROP|ALTER|DELETE FROM|TRUNCATE|UPDATE|INSERT|REPLACE)\b/i.test(migration));
    await database.executeMultiple(migration);
    await database.executeMultiple(migration);
    const previous = await db
      .select({ id: examAttempts.id })
      .from(examAttempts)
      .where(eq(examAttempts.id, examId));
    assert.deepEqual(previous, [{ id: examId }]);
    assert.deepEqual((await getCourseHistory(ownerId)).sessions, []);
    assert.equal(await getReview(ownerId, examId), null);

    const legacyMac = createHmac('sha256', secret!).update(ownerId).digest('base64url');
    const old = 'curso_cid=' + ownerId + '.' + legacyMac;
    assert.equal((await submit(old)).status, 401);
    const noOrigin = await fetch(origin + '/api/cursos/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(noOrigin.status, 401);
    const page = await fetch(origin + '/cursos', { headers: { Cookie: old } });
    const content = await page.text();
    assert.ok(
      content.includes('Proteger mi perfil') && !content.includes(alias) && !content.includes(examId),
    );
    assert.equal((await login({ action: 'upgrade', phone: otherPhone, password }, old)).status, 401);
    const upgrade = await login({ action: 'upgrade', phone: legacyPhone, password }, old);
    assert.equal(upgrade.status, 200);
    const cookie = cookieOf(upgrade);
    assert.equal(verifyCommercialToken(cookie.split('=')[1])?.id, ownerId);
    assert.equal((await submit(cookie)).status, 200);
    for (const action of ['progress', 'borrador', 'examen', 'logout', 'recuperacion']) {
      const offsite = await fetch(origin + '/api/cursos/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://example.invalid', Cookie: cookie },
        body: '{}',
      });
      assert.equal(offsite.status, 403);
    }
    const details = await fetch(origin + '/cursos', { headers: { Cookie: cookie } });
    const home = await details.text();
    assert.ok(home.includes('/cursos/modulo-1') && !home.includes(examId));
    assert.equal(
      (await login({ action: 'upgrade', phone: legacyPhone, password: newPassword }, old)).status,
      401,
    );
    assert.equal(
      (await login({ action: 'register', phone: legacyPhone, name: 'QA Prueba', password })).status,
      401,
    );
    const original = await db
      .select({ name: commercials.name })
      .from(commercials)
      .where(eq(commercials.id, ownerId));
    assert.equal(original[0].name, alias);
    const signup = await login({ action: 'register', phone, password, name: 'QA Registro' });
    assert.equal(signup.status, 200);
    const another = cookieOf(signup);
    assert.notEqual(another, cookie);
    const lateTab = { moduleId: 'modulo-0', draft: { choices: { 0: 3 }, checks: [2] } };
    assert.equal((await request('progress', lateTab, another, ownerId)).status, 409);
    assert.equal((await request('progress', lateTab, another, '')).status, 409);
    assert.equal((await request('progress', lateTab, cookie, ownerId)).status, 200);
    assert.equal(
      (await request('progress', { moduleId: 'modulo-1', watchedSeconds: 1 }, another)).status,
      403,
    );
    assert.equal((await login({ action: 'login', phone, password })).status, 200);
    assert.equal((await login({ name: alias, phone })).status, 401);
    assert.equal((await recovery(cookie)).status, 403);

    // Authenticate a throwaway local employee through the same provider as the admin panel.
    await db.insert(users).values({
      id: adminId,
      email: adminEmail,
      password: await bcrypt.hash(adminPassword, 10),
      role: 'ADMIN',
      name: 'QA Curso Temporal',
    });
    const csrf = await fetch(origin + '/api/auth/csrf');
    const csrfToken = (await csrf.json()).csrfToken;
    const session = await fetch(origin + '/api/auth/callback/credentials', {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: origin,
        Cookie: csrf.headers
          .getSetCookie()
          .map((c) => c.split(';')[0])
          .join('; '),
        'X-Auth-Return-Redirect': '1',
      },
      body: new URLSearchParams({
        email: adminEmail,
        password: adminPassword,
        csrfToken,
        callbackUrl: origin + '/admin/notas',
      }),
    });
    const admin = session.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    assert.ok(admin.includes('session-token'), 'QA admin sign-in was not completed');
    const privatePage = async (path: string) => {
      const response = await fetch(origin + path, { headers: { Cookie: admin }, redirect: 'manual' });
      const html = await response.text();
      return { status: response.status, html };
    };
    const recent = await privatePage('/admin/notas');
    assert.equal(recent.status, 200);
    assert.ok(recent.html.includes('Puntos obtenidos sobre el máximo de cada decisión'));
    assert.ok(!recent.html.includes(alias) && !recent.html.includes(examId));
    const prior = await privatePage('/admin/notas?edicion=anterior');
    assert.equal(prior.status, 200);
    assert.ok(prior.html.includes(alias) && prior.html.includes(examId));
    const vintage = await privatePage('/admin/notas/' + examId);
    assert.equal(vintage.status, 200);
    assert.ok(vintage.html.includes(alias) && vintage.html.includes('Histórico'));
    assert.ok(!vintage.html.includes('Certificado interno'));
    assert.equal((await recovery(admin, false)).status, 400);
    const generated = await recovery(admin);
    assert.equal(generated.status, 200);
    const code = (await generated.json()).code;
    const restored = await login({ action: 'recover', phone: legacyPhone, password: newPassword, code });
    assert.equal(restored.status, 200);
    assert.equal((await submit(cookie)).status, 401);
    assert.equal((await submit(cookieOf(restored))).status, 200);
    assert.equal((await login({ action: 'recover', phone: legacyPhone, password, code })).status, 401);
    assert.equal(await openCommercial({ action: 'login', phone: legacyPhone, password }, null), null);
    assert.equal(
      (await openCommercial({ action: 'login', phone: legacyPhone, password: newPassword }, null))?.id,
      ownerId,
    );
    const next = await grantRecovery(legacyPhone, adminId);
    assert.ok(next);
    await database.execute({
      sql: 'UPDATE course_access SET recovery_until=1 WHERE commercial_id=?',
      args: [ownerId],
    });
    assert.equal(
      await openCommercial({ action: 'recover', phone: legacyPhone, password, code: next.code }, null),
      null,
    );
    await db
      .update(users)
      .set({ role: 'CLIENT' })
      .where(and(eq(users.id, adminId), eq(users.email, adminEmail)));
    assert.equal((await recovery(admin)).status, 403, 'Session claims cannot bypass a revoked admin role');
    for (const path of ['/admin/notas?edicion=anterior', '/admin/notas/' + examId]) {
      const denied = await privatePage(path);
      assert.ok(
        !denied.html.includes(alias) && !denied.html.includes(legacyPhone),
        'Revoked role still reads notes',
      );
    }
    console.log(
      'PASS separated notes, revoked role, additive migration twice, old session upgrade, profile isolation, older history hidden, fresh login, duplicate rejection, ADMIN checks, recovery expiry and session revocation.',
    );
  } finally {
    await db.delete(users).where(and(eq(users.id, adminId), eq(users.email, adminEmail)));
    database.close();
  }
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'QA access failure');
  process.exitCode = 1;
});
