import { NextResponse } from 'next/server';
import { coursePostAllowed } from '@/lib/curso-access';
import { z } from 'zod';
import { db, schema } from '@/lib/db';
import { and, eq } from 'drizzle-orm';
import { getCommercialId } from '@/lib/curso-auth';
import { getCourseState } from '@/lib/curso';
import { PASS_MARK, currentExamBank, readExamTicket, optionOrder, paperIsCurrent } from '@/lib/curso-exam';

import { practicalCase, gradePractical } from '@/lib/curso-practical';
import { courseExamDrafts, courseCases } from '@/lib/curso-tables';

const bodySchema = z.object({
  ticket: z.string().min(1).max(20000),
  decisions: z.record(z.string(), z.number().int().min(0).max(2)),
  revision: z.number().int().min(0).max(1e9),
  answers: z
    .array(z.object({ questionId: z.string().min(1), chosenIndex: z.number().int().min(0).max(3) }))
    .min(1)
    .max(100),
});
export async function POST(req: Request) {
  if (!coursePostAllowed(req))
    return NextResponse.json({ error: 'Comprueba el origen de la solicitud.' }, { status: 403 });
  try {
    const commercialId = await getCommercialId();
    if (!commercialId) return NextResponse.json({ error: 'No identificado.' }, { status: 401 });
    const state = await getCourseState(commercialId);
    if (!state.examUnlocked)
      return NextResponse.json({ error: 'Completa todos los módulos.' }, { status: 403 });
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Respuestas inválidas.' }, { status: 400 });
    const ticket = readExamTicket(parsed.data.ticket, commercialId);
    if (!ticket)
      return NextResponse.json(
        { error: 'El examen ha caducado o no es válido. Abre un nuevo intento.' },
        { status: 400 },
      );
    const answers = new Map(parsed.data.answers.map((a) => [a.questionId, a.chosenIndex]));
    if (
      answers.size !== parsed.data.answers.length ||
      answers.size !== ticket.questionIds.length ||
      ticket.questionIds.some((id) => !answers.has(id))
    )
      return NextResponse.json(
        { error: 'Debes responder exactamente todas las preguntas del intento.' },
        { status: 400 },
      );
    const bank = await currentExamBank();
    const byId = new Map(bank.map((q) => [q.id, q]));
    if (ticket.questionIds.some((id) => !byId.has(id)))
      return NextResponse.json(
        { error: 'La formación se ha actualizado. Abre otro examen.' },
        { status: 409 },
      );
    const review = ticket.questionIds.map((questionId) => {
      const q = byId.get(questionId)!;
      const chosenIndex = optionOrder(ticket, questionId, q.options.length)[answers.get(questionId)!];
      return {
        questionId,
        moduleId: q.moduleId,
        prompt: q.prompt,
        options: q.options,
        chosenIndex,
        correctIndex: q.correctIndex,
        isCorrect: chosenIndex === q.correctIndex,
        explanation: q.explanation,
      };
    });
    const score = review.filter((r) => r.isCorrect).length;
    const total = review.length;
    const decisions = parsed.data.decisions;
    const steps = practicalCase(ticket.caseId)!.decisions;
    if (Object.keys(decisions).length !== steps.length || steps.some((d) => !Object.hasOwn(decisions, d.id)))
      return NextResponse.json({ error: 'Completa las cinco decisiones de la simulación.' }, { status: 400 });
    const practice = gradePractical(
      Object.fromEntries(
        steps.map((d) => [d.id, optionOrder(ticket, d.id, d.options.length)[decisions[d.id]]]),
      ),
      ticket.caseId,
    );
    if (!practice) return NextResponse.json({ error: 'Revisa la simulación.' }, { status: 400 });
    const passed = score / total >= PASS_MARK && practice.passed;
    const commercial = (
      await db.select().from(schema.commercials).where(eq(schema.commercials.id, commercialId)).limit(1)
    )[0];
    // Un único commit: banco versionado append-only + intento de ID único + respuestas.
    // Reenviar o enviar simultáneamente el mismo ticket no crea un segundo intento.
    const saved = await db.transaction(async (tx) => {
      const previous = await tx
        .select({ id: schema.examAttempts.id })
        .from(schema.examAttempts)
        .where(eq(schema.examAttempts.id, ticket.id))
        .limit(1);
      if (previous.length || !(await paperIsCurrent(tx, ticket))) return false;
      const [draft] = await tx
        .select()
        .from(courseExamDrafts)
        .where(eq(courseExamDrafts.commercialId, commercialId))
        .limit(1);
      if (
        draft &&
        readExamTicket(draft.ticket, commercialId) &&
        (draft.ticket !== parsed.data.ticket || draft.revision !== parsed.data.revision)
      )
        return false;
      await tx
        .insert(schema.courseQuestions)
        .values(
          bank
            .filter((q) => answers.has(q.id))
            .map((q) => ({
              id: q.id,
              moduleId: q.moduleId,
              order: q.order,
              prompt: q.prompt,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            })),
        )
        .onConflictDoNothing();
      await tx.insert(schema.examAttempts).values({
        id: ticket.id,
        commercialId,
        commercialName: commercial?.name ?? null,
        commercialPhone: commercial?.phone ?? null,
        startedAt: new Date(ticket.issued),
        finishedAt: new Date(),
        score,
        total,
        passed,
      });
      await tx.insert(schema.examAnswers).values(
        review.map((r) => ({
          attemptId: ticket.id,
          questionId: r.questionId,
          chosenIndex: r.chosenIndex,
          isCorrect: r.isCorrect,
        })),
      );
      await tx.insert(courseCases).values({ attemptId: ticket.id, version: ticket.version, ...practice });
      await tx
        .delete(courseExamDrafts)
        .where(
          and(
            eq(courseExamDrafts.commercialId, commercialId),
            eq(courseExamDrafts.ticket, parsed.data.ticket),
          ),
        );
      return true;
    });
    if (!saved)
      return NextResponse.json(
        { error: 'Este intento ya se guardó o existe otra versión. Vuelve al curso y revisa el historial.' },
        { status: 409 },
      );
    return NextResponse.json({
      ok: true,
      attemptId: ticket.id,
      score,
      total,
      passed,
      passMark: PASS_MARK,
      review,
      practice,
    });
  } catch {
    console.error('[cursos/examen] Fallo al guardar.');
    return NextResponse.json({ error: 'No se pudo guardar el examen. Inténtalo de nuevo.' }, { status: 500 });
  }
}
