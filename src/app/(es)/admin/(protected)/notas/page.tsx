import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db, schema } from '@/lib/db';
import { sql, desc, asc, eq, or, ne, isNull } from 'drizzle-orm';
import { activeCourseAdmin } from '@/lib/curso-admin';
import { courseCases } from '@/lib/curso-tables';
import { COURSE_VERSION, LESSONS } from '@/lib/curso-content';
import { courseReference } from '@/lib/curso-certificate';
import { CASEBOOK } from '@/lib/curso-practical';
import { ASSESSMENT } from '@/lib/curso-assessment';
import { summary, type AttemptRow, type ModuleAnalysis } from '@/lib/curso-analytics';
import NotasClient from './NotasClient';
import CourseRecovery from './CourseRecovery';

export const dynamic = 'force-dynamic';

export default async function AdminNotasPage({
  searchParams,
}: {
  searchParams: Promise<{ edicion?: string }>;
}) {
  if (!(await activeCourseAdmin())) redirect('/admin/login');
  const current = (await searchParams).edicion !== 'anterior';
  const { examAttempts, examAnswers, courseModules, courseQuestions } = schema;
  const selection = current
    ? eq(courseCases.version, COURSE_VERSION)
    : or(isNull(courseCases.version), ne(courseCases.version, COURSE_VERSION));
  // Fetch the selected edition only. Do not send transcripts or the answer key to the list.
  const [results, stats, modules, archived] = await Promise.all([
    db
      .select({
        id: examAttempts.id,
        name: examAttempts.commercialName,
        phone: examAttempts.commercialPhone,
        finishedAt: examAttempts.finishedAt,
        score: examAttempts.score,
        total: examAttempts.total,
        passed: examAttempts.passed,
        practice: courseCases.total,
        practicePassed: courseCases.passed,
        caseId: sql<string | null>`json_extract(${courseCases.review}, '$[0].caseId')`,
        risk: sql<number>`exists(select 1 from json_each(${courseCases.review}) where json_extract(value,'$.critical')=1)`,
        points: sql<
          string | null
        >`json_extract(${courseCases.review},'$[0].points','$[1].points','$[2].points','$[3].points','$[4].points')`,
      })
      .from(examAttempts)
      .leftJoin(courseCases, eq(courseCases.attemptId, examAttempts.id))
      .where(selection)
      .orderBy(desc(examAttempts.finishedAt), desc(examAttempts.startedAt), desc(examAttempts.id)),
    db
      .select({
        id: examAnswers.questionId,
        total: sql<number>`count(*)`,
        correct: sql<number>`coalesce(sum(${examAnswers.isCorrect}),0)`,
      })
      .from(examAnswers)
      .leftJoin(courseCases, eq(courseCases.attemptId, examAnswers.attemptId))
      .where(selection)
      .groupBy(examAnswers.questionId),
    db
      .select({ id: courseModules.id, order: courseModules.order, title: courseModules.title })
      .from(courseModules)
      .orderBy(asc(courseModules.order)),
    current
      ? []
      : db
          .select({
            id: courseQuestions.id,
            moduleId: courseQuestions.moduleId,
            order: courseQuestions.order,
            prompt: courseQuestions.prompt,
          })
          .from(courseQuestions)
          .orderBy(asc(courseQuestions.order)),
  ]);
  const attempts: AttemptRow[] = results.map(({ caseId, points, ...row }) => ({
    ...row,
    finishedAt: row.finishedAt?.getTime() ?? null,
    company: caseId ? (CASEBOOK.find((c) => c.id === caseId)?.business ?? null) : null,
    risk: !!row.risk,
    points: points ? JSON.parse(points) : [],
    certificate:
      current && row.passed && row.practicePassed && row.finishedAt ? courseReference(row.id) : null,
  }));
  const totals = new Map(stats.map((s) => [s.id, { answered: Number(s.total), correct: Number(s.correct) }]));
  const analysis: ModuleAnalysis[] = modules.map((m) => {
    // New questions are stored on first submission. The full denominator is still twenty per class.
    const questions = current
      ? (ASSESSMENT[m.order] ?? []).map((q, i) => ({
          id: m.id + '-' + COURSE_VERSION + '-q' + (i + 1),
          prompt: q.prompt,
          order: i,
        }))
      : archived.filter((q) => q.moduleId === m.id && !q.id.includes('-' + COURSE_VERSION + '-q'));
    return {
      moduleId: m.id,
      order: m.order,
      title: current ? (LESSONS[m.order]?.title ?? m.title) : m.title,
      questions: questions.map(({ id, order, prompt }) => {
        const { answered, correct } = totals.get(id) ?? { answered: 0, correct: 0 };
        return {
          id,
          order,
          prompt,
          answered,
          correct,
          correctRate: answered ? Math.round((correct * 100) / answered) : null,
        };
      }),
    };
  });

  return (
    <div className="px-5 py-8 md:px-10 md:py-12">
      <h1
        className="font-display text-3xl text-white md:text-4xl"
        style={{ letterSpacing: '-0.04em', fontWeight: 800 }}
      >
        Notas de los exámenes
      </h1>
      <p className="mt-2 text-sm text-white/65">
        Revisa los resultados de la formación de comerciales. Los cálculos de cada edición se muestran por
        separado.
      </p>
      <CourseRecovery />
      <nav className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="Edición de la formación">
        {[
          { current: true, title: 'Actual · Diciembre de 2026', path: '/admin/notas' },
          { current: false, title: 'Ediciones anteriores', path: '/admin/notas?edicion=anterior' },
        ].map((item) => (
          <Link
            key={item.path}
            href={item.path}
            prefetch={false}
            aria-current={current === item.current ? 'page' : undefined}
            className={
              'rounded-full border px-4 py-2 transition-colors ' +
              (current === item.current
                ? 'border-cyan-100/50 bg-cyan-100/10 text-cyan-100'
                : 'border-white/10 text-white/70 hover:border-white/40 hover:text-white')
            }
          >
            {item.title}
          </Link>
        ))}
      </nav>
      <NotasClient
        key={String(current)}
        current={current}
        attempts={attempts}
        analysis={analysis}
        kpis={summary(attempts)}
      />
    </div>
  );
}
