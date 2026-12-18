import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  CURSO_COOKIE,
  LEGACY_COOKIE,
  normalizePhone,
  signCommercialToken,
  cursoCookieOptions,
  priorCourseSession,
} from '@/lib/curso-auth';
import { openCommercial, openFixture, coursePostAllowed } from '@/lib/curso-access';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { isLocalCourse } from '@/lib/curso-local';
import { DEMO_PHONE, SAMPLE_COOKIE, isSampleNumber } from '@/lib/curso-fixture';

export const runtime = 'nodejs';
const schema = z
  .object({
    action: z.enum(['register', 'login', 'upgrade', 'recover']).optional(),
    phone: z
      .string()
      .trim()
      .min(7)
      .max(30)
      .regex(/^\+?[\d ().-]+$/)
      .transform(normalizePhone),
    name: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .refine((name) => !/^[=+@-]|[\u0000-\u001F]/.test(name))
      .optional(),
    password: z
      .string()
      .min(12)
      .max(72)
      .refine((value) => Buffer.byteLength(value, 'utf8') <= 72 && value.trim().length >= 12)
      .optional(),
    code: z.string().max(64).optional(),
  })
  .strict();
const denied = () =>
  NextResponse.json(
    { error: 'No se pudo abrir la formación. Revisa los datos o solicita un código al responsable.' },
    { status: 401 },
  );
export async function POST(req: Request) {
  try {
    if (!coursePostAllowed(req)) return denied();
    const rl = rateLimit('cursos-login:' + getClientIp(req), { max: 10, windowMs: 60_000 });
    if (!rl.allowed)
      return NextResponse.json({ error: 'Demasiados intentos. Espera un minuto.' }, { status: 429 });
    const body = schema.safeParse(await req.json().catch(() => null));
    if (!body.success)
      return NextResponse.json(
        { error: 'Revisa los datos. Usa una contraseña de 12 a 72 caracteres, hasta 72 bytes.' },
        { status: 400 },
      );
    const { name, action, phone, password, code } = body.data;
    const fixture = isLocalCourse() && (phone === DEMO_PHONE || isSampleNumber(phone));
    if (!fixture && (!action || !password || phone.length < 7 || phone.length > 16 || /^000/.test(phone)))
      return denied();
    let identity;
    if (fixture) identity = await openFixture(phone);
    else if (action && password) {
      const legacy = action === 'upgrade' ? await priorCourseSession() : null;
      identity = await openCommercial({ action, phone, password, name, code }, legacy);
    }
    if (!identity) return denied();
    const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
    res.cookies.set(CURSO_COOKIE, signCommercialToken(identity.id, identity.epoch), cursoCookieOptions());
    res.cookies.set(LEGACY_COOKIE, '', cursoCookieOptions(0));
    if (fixture && isSampleNumber(phone)) {
      res.cookies.set(SAMPLE_COOKIE, phone, { ...cursoCookieOptions(60 * 60 * 24 * 30), path: '/cursos' });
    }
    return res;
  } catch {
    console.error('[cursos/login] No se pudo comprobar el acceso.');
    return NextResponse.json(
      { error: 'No se pudo comprobar el acceso. Inténtalo más tarde.' },
      { status: 500 },
    );
  }
}
