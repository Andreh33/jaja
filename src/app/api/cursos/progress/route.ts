import { NextResponse } from 'next/server';
import { coursePostAllowed } from '@/lib/curso-access';
import { z } from 'zod';
import { db, schema } from '@/lib/db';
import { sql } from 'drizzle-orm';
import { LESSONS, COURSE_VERSION } from '@/lib/curso-content';
import { getModuleState } from '@/lib/curso';
import { getCommercialId, acceptsLessonStamp } from '@/lib/curso-auth';
import { courseLessonDrafts as drafts } from '@/lib/curso-tables';
import { mediaMetadata } from '@/lib/curso-media';

const bodySchema = z.object({
  moduleId: z.string().min(1).max(64),
  watchedSeconds: z.number().int().min(0).max(3600).optional(),
  draft: z
    .object({
      choices: z.partialRecord(z.enum(['0', '1', '2', '3']), z.number().int().min(0).max(3)),
      checks: z.array(z.number().int().min(0).max(3)).max(4),
    })
    .optional(),
  bookmarks: z.array(z.number().int().min(0).max(98)).max(6).optional(),
  learningAnswers: z.array(z.number().int().min(0).max(3)).length(4).optional(),
});
export async function POST(req: Request) {
  if (!coursePostAllowed(req))
    return NextResponse.json({ error: 'Comprueba el origen de la solicitud.' }, { status: 403 });
  try {
    const commercialId = await getCommercialId();
    if (!commercialId) return NextResponse.json({ error: 'Inicia sesión.' }, { status: 401 });
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Revisa las respuestas.' }, { status: 400 });
    const { moduleId, watchedSeconds = 0, learningAnswers, draft, bookmarks } = parsed.data;
    if (!acceptsLessonStamp(commercialId, moduleId, req.headers.get('x-latech-lesson')))
      return NextResponse.json(
        { error: 'Ha cambiado el perfil o la clase. Vuelve a abrir la formación.' },
        { status: 409 },
      );
    const { current } = await getModuleState(commercialId, moduleId);
    if (!current?.unlocked) return NextResponse.json({ error: 'Módulo bloqueado.' }, { status: 403 });
    const lesson = LESSONS[current.order];
    if (!lesson) return NextResponse.json({ error: 'Módulo desconocido.' }, { status: 404 });
    const solved =
      !!learningAnswers && lesson.practice.every((q, i) => learningAnswers[i] === q.correctIndex);
    if (learningAnswers && !solved)
      return NextResponse.json(
        { error: 'Revisa los casos con la ayuda de cada explicación.' },
        { status: 400 },
      );
    const media = watchedSeconds || bookmarks ? await mediaMetadata(current.order) : null;
    const watched = Math.floor(Math.min(watchedSeconds, media?.duration ?? 0));
    if (
      bookmarks &&
      (!media ||
        new Set(bookmarks).size !== bookmarks.length ||
        bookmarks.some((n) => n >= media.lines.flat().length))
    )
      return NextResponse.json({ error: 'Comprueba las frases seleccionadas.' }, { status: 400 });
    const choices = learningAnswers
      ? Object.fromEntries(learningAnswers.map((answer, i) => [i, answer]))
      : draft?.choices;
    const checks = [...new Set(draft?.checks ?? [])];
    const data = { choices: choices ?? {}, checks, bookmarks: bookmarks ?? [] };
    // Update the two independent controls atomically even if requests overlap.
    // Replace complete arrays and choice records. A JSON merge patch would retain removed answers.
    const quizData = choices
      ? sql`json_set(${drafts.data}, '$.choices', json(${JSON.stringify(choices)}), '$.checks', json(${JSON.stringify(checks)}))`
      : drafts.data;
    const updated = bookmarks
      ? sql`json_set(${quizData}, '$.bookmarks', json(${JSON.stringify(bookmarks)}))`
      : quizData;
    // Old playback data is archived. Only four current decisions complete a new module.
    const result = await db.transaction(async (tx) => {
      const [saved] = await tx
        .insert(drafts)
        .values({ commercialId, moduleId, version: COURSE_VERSION, watched, data, solved })
        .onConflictDoUpdate({
          target: [drafts.commercialId, drafts.moduleId, drafts.version],
          set: {
            watched: sql`max(${drafts.watched}, ${watched})`,
            solved: sql`max(${drafts.solved}, ${solved ? 1 : 0})`,
            ...(choices || bookmarks ? { data: updated } : {}),
          },
        })
        .returning({ watched: drafts.watched, solved: drafts.solved });
      if (solved)
        await tx
          .insert(schema.courseProgress)
          .values({ commercialId, moduleId, completed: true, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [schema.courseProgress.commercialId, schema.courseProgress.moduleId],
            set: { completed: true, updatedAt: new Date() },
          });
      return saved;
    });
    return NextResponse.json({
      ok: true,
      watchedSeconds: result.watched,
      completed: result.solved || current.completed,
      solved: result.solved,
    });
  } catch {
    console.error('[cursos/progress] Fallo al guardar.');
    return NextResponse.json({ error: 'No se pudo guardar el progreso.' }, { status: 500 });
  }
}
