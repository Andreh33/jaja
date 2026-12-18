/** Idempotent, additive local-only fixtures. Never loads remote credentials. */
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import {
  courseModules,
  commercials,
  courseProgress,
  courseQuestions,
  examAttempts,
  examAnswers,
} from '../drizzle/schema';
import { COURSE_VERSION, LESSONS } from '../src/lib/curso-content';
import { DEMO_PROFILE } from '../src/lib/curso-local';
import { DEMO_ATTEMPT } from '../src/lib/curso-fixture';
import { ASSESSMENT } from '../src/lib/curso-assessment';
import { CASEBOOK, gradePractical } from '../src/lib/curso-practical';
import { courseCases } from '../src/lib/curso-tables';

async function main() {
  const client = createClient({ url: 'file:' + resolve('.local/qa.db') });
  const database = drizzle(client);
  try {
    await client.executeMultiple(readFileSync(resolve('docs/curso-r4.sql'), 'utf8'));
    for (const [order, lesson] of LESSONS.entries()) {
      const id = 'modulo-' + order;
      await database
        .insert(courseModules)
        .values({ id, order, title: lesson.title, description: lesson.description })
        .onConflictDoNothing();
    }
    await database.insert(commercials).values(DEMO_PROFILE).onConflictDoNothing();
    for (const order of LESSONS.keys()) {
      await database
        .insert(courseProgress)
        .values({
          commercialId: DEMO_PROFILE.id,
          moduleId: 'modulo-' + order,
          completed: true,
          watchedSeconds: 0,
        })
        .onConflictDoNothing();
    }
    // A single, clearly marked example lets the owner preview coaching without taking a full test.
    await database.transaction(async (tx) => {
      const sample = CASEBOOK[2];
      const responses = Object.fromEntries(
        sample.decisions.map((row, i) => [
          row.id,
          row.options.findIndex((o) => o.points === [2, 2, 0, 2, 2][i]),
        ]),
      );
      const practice = gradePractical(responses, sample.id)!;
      const questions = ASSESSMENT.flatMap((rows, moduleIndex) =>
        rows.slice(4, 8).map((question, index) => {
          const moduleId = 'modulo-' + moduleIndex;
          const order = index + 4;
          return { ...question, order, moduleId, id: moduleId + '-' + COURSE_VERSION + '-q' + (order + 1) };
        }),
      );
      const answers = questions.map((q, i) => {
        const isCorrect = ![3, 8, 10, 14, 18, 19, 21].includes(i);
        return {
          questionId: q.id,
          chosenIndex: isCorrect ? q.correctIndex : (q.correctIndex + 1) % 4,
          isCorrect,
          attemptId: DEMO_ATTEMPT,
        };
      });
      const [created] = await tx
        .insert(examAttempts)
        .values({
          id: DEMO_ATTEMPT,
          commercialId: DEMO_PROFILE.id,
          commercialName: DEMO_PROFILE.name,
          commercialPhone: DEMO_PROFILE.phone,
          startedAt: new Date('2026-12-01T10:00:00Z'),
          finishedAt: new Date('2026-12-01T10:17:36Z'),
          score: answers.filter((a) => a.isCorrect).length,
          total: answers.length,
          passed: practice.passed,
        })
        .onConflictDoNothing()
        .returning({ id: examAttempts.id });
      if (!created) return;
      await tx.insert(courseQuestions).values(questions).onConflictDoNothing();
      await tx.insert(examAnswers).values(answers);
      await tx.insert(courseCases).values({ attemptId: created.id, version: COURSE_VERSION, ...practice });
    });
    console.log(
      'Curso local, perfil de demostración e historial de ejemplo preparados sin reemplazar progreso previo.',
    );
  } finally {
    client.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
