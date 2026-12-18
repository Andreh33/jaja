import { NextResponse } from 'next/server';
import { coursePostAllowed } from '@/lib/curso-access';
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getCommercialId } from '@/lib/curso-auth';
import { getCourseState } from '@/lib/curso';
import { readExamTicket, paperIsCurrent } from '@/lib/curso-exam';
import { practicalCase } from '@/lib/curso-practical';
import { courseExamDrafts as drafts } from '@/lib/curso-tables';

const request = z.object({
  ticket: z.string().min(1).max(10000),
  revision: z.number().int().min(0).max(1e9),
  data: z.object({
    step: z.number().int().min(0),
    flagged: z.array(z.number().int().min(0)).max(29).optional(),
    answers: z.record(z.string(), z.number().int().min(0).max(3)),
    decisions: z.record(z.string(), z.number().int().min(0).max(2)),
  }),
});
export async function POST(req: Request) {
  if (!coursePostAllowed(req))
    return NextResponse.json({ error: 'Comprueba el origen de la solicitud.' }, { status: 403 });
  const commercialId = await getCommercialId();
  if (!commercialId) return NextResponse.json({ error: 'Inicia sesión.' }, { status: 401 });
  const state = await getCourseState(commercialId);
  if (!state.examUnlocked) return NextResponse.json({ error: 'Completa el curso.' }, { status: 403 });
  const body = request.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'Borrador incompleto.' }, { status: 400 });
  const { data, ticket: token, revision } = body.data;
  const ticket = readExamTicket(token, commercialId);
  if (!ticket)
    return NextResponse.json(
      { error: 'Este intento ha caducado. Abre otro examen desde el curso.' },
      { status: 410 },
    );
  const record = practicalCase(ticket.caseId)!;
  const length = ticket.questionIds.length + record.decisions.length;
  if (
    data.step > length ||
    data.flagged?.some((i) => i >= length) ||
    (data.flagged && new Set(data.flagged).size !== data.flagged.length) ||
    Object.keys(data.answers).some((k) => !ticket.questionIds.includes(k)) ||
    Object.keys(data.decisions).some((k) => !record.decisions.some((d) => d.id === k))
  )
    return NextResponse.json(
      { error: 'El borrador contiene decisiones ajenas al intento.' },
      { status: 400 },
    );
  const updated = Date.now();
  const saved = await db.transaction(async (tx) => {
    const [done] = await tx
      .select({ id: schema.examAttempts.id })
      .from(schema.examAttempts)
      .where(eq(schema.examAttempts.id, ticket.id))
      .limit(1);
    if (done || !(await paperIsCurrent(tx, ticket))) return false;
    const [current] = await tx.select().from(drafts).where(eq(drafts.commercialId, commercialId)).limit(1);
    if (current) {
      const currentTicket = readExamTicket(current.ticket, commercialId);
      if (currentTicket && (current.ticket !== token || current.revision !== revision)) return false;
      const changed = await tx
        .update(drafts)
        .set({ ticket: token, data, updated, revision: revision + 1 })
        .where(and(eq(drafts.commercialId, commercialId), eq(drafts.revision, current.revision)))
        .returning({ id: drafts.commercialId });
      return !!changed.length;
    }
    if (revision !== 0) return false;
    await tx.insert(drafts).values({ commercialId, ticket: token, data, updated, revision: 1 });
    return true;
  });
  if (!saved)
    return NextResponse.json(
      { error: 'Hay otra versión guardada o el intento ya se entregó. Vuelve al curso para continuar.' },
      { status: 409 },
    );
  return NextResponse.json({ ok: true, revision: revision + 1 });
}
