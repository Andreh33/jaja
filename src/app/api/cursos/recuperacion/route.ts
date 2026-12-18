import { NextResponse } from 'next/server';
import { z } from 'zod';
import { activeCourseAdmin } from '@/lib/curso-admin';
import { rateLimit } from '@/lib/rate-limit';
import { grantRecovery, coursePostAllowed } from '@/lib/curso-access';
import { normalizePhone } from '@/lib/curso-auth';

export const runtime = 'nodejs';
const shape = z
  .object({
    phone: z
      .string()
      .trim()
      .min(7)
      .max(30)
      .regex(/^\+?[\d ().-]+$/)
      .transform(normalizePhone),
    verified: z.literal(true),
  })
  .strict();
export async function POST(req: Request) {
  if (!coursePostAllowed(req)) return new Response(null, { status: 403 });
  const admin = await activeCourseAdmin();
  if (!admin) return new Response(null, { status: 403 });
  const limit = rateLimit('course-recovery:' + admin.id, { max: 8, windowMs: 60_000 });
  if (!limit.allowed)
    return NextResponse.json({ error: 'Espera un minuto para generar más códigos.' }, { status: 429 });
  const parsed = shape.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: 'Confirma la identidad y revisa el teléfono.' }, { status: 400 });
  try {
    const issued = await grantRecovery(parsed.data.phone, admin.id);
    if (!issued)
      return NextResponse.json({ error: 'No se puede emitir un código para ese número.' }, { status: 404 });
    return NextResponse.json(issued, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch {
    return NextResponse.json(
      { error: 'No se pudo generar el código. Inténtalo más tarde.' },
      { status: 500 },
    );
  }
}
