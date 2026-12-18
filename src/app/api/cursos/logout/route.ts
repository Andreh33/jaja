import { NextResponse } from 'next/server';
import { coursePostAllowed } from '@/lib/curso-access';
import { CURSO_COOKIE, LEGACY_COOKIE, cursoCookieOptions } from '@/lib/curso-auth';

/** Cierra la sesión del comercial (borra la cookie). Útil en dispositivos compartidos. */
export async function POST(req: Request) {
  if (!coursePostAllowed(req))
    return NextResponse.json({ error: 'Comprueba el origen de la solicitud.' }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CURSO_COOKIE, '', cursoCookieOptions(0));
  res.cookies.set(LEGACY_COOKIE, '', cursoCookieOptions(0));
  return res;
}
