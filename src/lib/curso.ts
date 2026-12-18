/**
 * Los módulos completados siguen accesibles. Una clase pendiente requiere que
 * las anteriores se hayan completado. El examen exige las seis clases.
 */

import { db, schema } from '@/lib/db';
import { DEMO_ATTEMPT } from './curso-fixture';
import { LESSONS, COURSE_VERSION } from './curso-content';
import { eq, asc, desc, and, isNotNull, inArray, sql } from 'drizzle-orm';
import type { CourseModule } from '../../drizzle/schema';

import { courseLessonDrafts, courseCases, type LessonDraft } from './curso-tables';

export type ModuleWithState = Pick<CourseModule, 'id' | 'order' | 'title' | 'description'> & {
  completed: boolean;
  solved: boolean;
  draft: LessonDraft;
  watchedSeconds: number;
  unlocked: boolean;
};

export type CourseState = {
  modules: ModuleWithState[];
  examUnlocked: boolean;
  completedCount: number;
};

export async function getCourseState(commercialId: string): Promise<CourseState> {
  const [mods, prog, drafts] = await Promise.all([
    db
      .select({ id: schema.courseModules.id, order: schema.courseModules.order })
      .from(schema.courseModules)
      .orderBy(asc(schema.courseModules.order)),
    db
      .select({ moduleId: schema.courseProgress.moduleId, completed: schema.courseProgress.completed })
      .from(schema.courseProgress)
      .where(eq(schema.courseProgress.commercialId, commercialId)),
    db
      .select()
      .from(courseLessonDrafts)
      .where(
        and(
          eq(courseLessonDrafts.commercialId, commercialId),
          eq(courseLessonDrafts.version, COURSE_VERSION),
        ),
      ),
  ]);
  const progMap = new Map(prog.map((p) => [p.moduleId, p]));
  const byModule = new Map(drafts.map((d) => [d.moduleId, d]));
  let prevCompleted = true; // el primer módulo siempre está desbloqueado
  const modules: ModuleWithState[] = mods.map((m) => {
    const p = progMap.get(m.id);
    const v = byModule.get(m.id);
    const completed = !!p?.completed;
    // Historical completed modules remain available; a gap never unlocks a later unfinished one.
    const unlocked = prevCompleted || completed;
    prevCompleted = prevCompleted && completed;
    const lesson = LESSONS[m.order];
    return {
      ...m,
      title: lesson?.title ?? 'Clase no disponible',
      description: lesson?.description ?? null,
      completed,
      watchedSeconds: v?.watched ?? 0,
      solved: !!v?.solved,
      draft: v?.data ?? { choices: {}, checks: [] },
      unlocked,
    };
  });

  const completedCount = modules.filter((m) => m.completed).length;
  const examUnlocked =
    modules.length === LESSONS.length &&
    modules.every((m, i) => m.order === i) &&
    completedCount === modules.length;

  return { modules, examUnlocked, completedCount };
}

/** A media request needs only the public module order and this person's access, not lesson drafts. */
export async function materialOrder(commercialId: string, moduleId: string) {
  const { courseModules: modules, courseProgress: progress } = schema;
  const rows = await db
    .select({ id: modules.id, order: modules.order, completed: progress.completed })
    .from(modules)
    .leftJoin(progress, and(eq(progress.moduleId, modules.id), eq(progress.commercialId, commercialId)))
    .orderBy(asc(modules.order));
  const index = rows.findIndex((row) => row.id === moduleId);
  if (index < 0 || rows[index].order !== index || !LESSONS[index]) return null;
  return rows[index].completed || rows.slice(0, index).every((row, i) => row.order === i && row.completed)
    ? index
    : null;
}

export async function getCourseHistory(commercialId: string) {
  const { examAttempts: attempts, examAnswers: answers, courseQuestions: questions } = schema;
  const records = await db
    .select({
      id: attempts.id,
      score: attempts.score,
      total: attempts.total,
      passed: attempts.passed,
      finished: attempts.finishedAt,
      started: attempts.startedAt,
      practice: courseCases.total,
      practicePassed: courseCases.passed,
      version: courseCases.version,
    })
    .from(attempts)
    .innerJoin(courseCases, eq(courseCases.attemptId, attempts.id))
    .where(
      and(
        eq(attempts.commercialId, commercialId),
        eq(courseCases.version, COURSE_VERSION),
        isNotNull(attempts.finishedAt),
      ),
    )
    .orderBy(desc(attempts.finishedAt), desc(attempts.startedAt), desc(sql`exam_attempts.rowid`))
    .limit(50);
  const sessions = records.filter(
    (a) => !a.id.startsWith('ensayo-formacion-comercial-') || a.id === DEMO_ATTEMPT,
  );
  const recent = sessions
    .filter((a) => a.version === COURSE_VERSION && a.id !== DEMO_ATTEMPT)
    .map((a) => a.id);
  const marks = recent.length
    ? await db
        .select({
          attemptId: answers.attemptId,
          questionId: questions.id,
          moduleId: questions.moduleId,
          isCorrect: answers.isCorrect,
        })
        .from(answers)
        .innerJoin(questions, eq(questions.id, answers.questionId))
        .where(inArray(answers.attemptId, recent))
    : [];
  return { sessions, marks };
}

export async function getReview(commercialId: string, attemptId: string) {
  const { examAttempts: attempts, examAnswers: answers, courseQuestions: questions } = schema;
  const [attempt] = await db
    .select({
      score: attempts.score,
      total: attempts.total,
      passed: attempts.passed,
      started: attempts.startedAt,
      finished: attempts.finishedAt,
      version: courseCases.version,
      practice: courseCases.total,
      practicePassed: courseCases.passed,
      practiceReview: courseCases.review,
    })
    .from(attempts)
    .innerJoin(courseCases, eq(courseCases.attemptId, attempts.id))
    .where(
      and(
        eq(attempts.commercialId, commercialId),
        eq(courseCases.version, COURSE_VERSION),
        eq(attempts.id, attemptId),
        isNotNull(attempts.finishedAt),
      ),
    )
    .limit(1);
  if (!attempt) return null;
  const rows = await db
    .select({
      questionId: questions.id,
      moduleId: questions.moduleId,
      prompt: questions.prompt,
      chosenIndex: answers.chosenIndex,
      options: questions.options,
      correctIndex: questions.correctIndex,
      isCorrect: answers.isCorrect,
      explanation: questions.explanation,
    })
    .from(answers)
    .innerJoin(questions, eq(questions.id, answers.questionId))
    .where(eq(answers.attemptId, attemptId))
    .orderBy(asc(questions.moduleId), asc(questions.order));
  const review = rows.map((r) => ({ ...r, options: r.options as string[] }));
  return { ...attempt, review };
}

/** Estado de un módulo concreto (para la página de módulo + check de acceso). */
export async function getModuleState(
  commercialId: string,
  moduleId: string,
): Promise<{ state: CourseState; current: ModuleWithState | undefined; index: number }> {
  const state = await getCourseState(commercialId);
  const index = state.modules.findIndex((m) => m.id === moduleId);
  return { state, current: state.modules[index], index };
}

/** Nombre del comercial (para cabecera). */
export async function getCommercialName(commercialId: string): Promise<string | null> {
  const rows = await db
    .select({ name: schema.commercials.name })
    .from(schema.commercials)
    .where(eq(schema.commercials.id, commercialId))
    .limit(1);
  return rows[0]?.name ?? null;
}
