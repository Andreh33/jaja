import { db, schema } from '@/lib/db';
import { asc, desc, and, eq, sql, ne, inArray, isNotNull } from 'drizzle-orm';
import crypto from 'node:crypto';
import { DEMO_ATTEMPT } from './curso-fixture';
import { ASSESSMENT } from './curso-assessment';
import { LESSONS, COURSE_VERSION } from './curso-content';
import { CASEBOOK, PRACTICAL_RUBRIC, practicalCase, type PracticalTicket } from './curso-practical';
import { courseExamDrafts, courseCases, type ExamDraft } from './curso-tables';

export const PASS_MARK = 0.7;
export const QUESTIONS_PER_MODULE = 4;
export const EXAM_LIFETIME = 2 * 60 * 60 * 1000;
export type ExamOption = { text: string; oi: number };
export type ExamQuestion = {
  id: string;
  moduleId: string;
  moduleOrder: number;
  moduleTitle: string;
  prompt: string;
  options: ExamOption[];
};
type Ticket = PracticalTicket & {
  id: string;
  commercialId: string;
  version: string;
  previousId: string | null;
  issued: number;
  questionIds: string[];
};
function secret() {
  const value = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error('AUTH_SECRET es obligatorio para emitir exámenes.');
  return value;
}
function signature(value: string) {
  return crypto
    .createHmac('sha256', secret())
    .update('curso-exam:' + value)
    .digest('base64url');
}
function shuffle<T>(values: T[]): T[] {
  return values
    .map((value) => ({ value, key: crypto.randomInt(0, 2147483647) }))
    .sort((a, b) => a.key - b.key)
    .map((item) => item.value);
}
export function readExamTicket(token: string, commercialId: string): Ticket | null {
  try {
    const parts = token.split('.');
    const [payload, sig] = parts;
    if (!payload || !sig || parts.length !== 2) return null;
    const expected = Buffer.from(signature(payload));
    const actual = Buffer.from(sig);
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
    const ticket = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Ticket;
    const now = Date.now();
    if (
      ticket.commercialId !== commercialId ||
      ticket.version !== COURSE_VERSION ||
      !Array.isArray(ticket.questionIds) ||
      !ticket.caseId ||
      !practicalCase(ticket) ||
      !(ticket.previousId === null || typeof ticket.previousId === 'string') ||
      ticket.questionIds.length !== LESSONS.length * QUESTIONS_PER_MODULE ||
      new Set(ticket.questionIds).size !== ticket.questionIds.length ||
      !Number.isSafeInteger(ticket.issued) ||
      now - ticket.issued >= EXAM_LIFETIME ||
      ticket.issued > now
    )
      return null;
    return ticket;
  } catch {
    return null;
  }
}
export async function currentExamBank() {
  const modules = await db
    .select({ id: schema.courseModules.id, order: schema.courseModules.order })
    .from(schema.courseModules)
    .orderBy(asc(schema.courseModules.order));
  if (modules.length !== LESSONS.length || modules.some((m, i) => m.order !== i))
    throw new Error('El curso necesita sus seis módulos originales.');
  return modules.flatMap((m) =>
    ASSESSMENT[m.order].map((q, order) => ({
      id: m.id + '-' + COURSE_VERSION + '-q' + (order + 1),
      moduleId: m.id,
      moduleOrder: m.order,
      moduleTitle: LESSONS[m.order].title,
      order,
      ...q,
    })),
  );
}
/** The UI sees display positions only. Resume and grading reproduce the order privately. */
export function optionOrder(ticket: Ticket, id: string, count: number) {
  return Array.from({ length: count }, (_, i) => ({
    i,
    key: signature('display|' + ticket.id + '|' + id + '|' + i),
  }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((x) => x.i);
}
export async function getDraft(commercialId: string) {
  const [draft] = await db
    .select()
    .from(courseExamDrafts)
    .where(eq(courseExamDrafts.commercialId, commercialId))
    .limit(1);
  return draft && readExamTicket(draft.ticket, commercialId) ? draft : null;
}
/** Issuance is read-only. Link a paper to the last graded attempt to reject stale tabs
 * even if two different papers were opened before the first answer was saved. */
function graded(commercialId: string) {
  const attempts = schema.examAttempts;
  return and(
    eq(attempts.commercialId, commercialId),
    eq(courseCases.version, COURSE_VERSION),
    ne(attempts.id, DEMO_ATTEMPT),
    isNotNull(attempts.finishedAt),
  );
}
const newest = () => [
  desc(schema.examAttempts.finishedAt),
  desc(schema.examAttempts.startedAt),
  desc(sql`exam_attempts.rowid`),
];
export async function paperIsCurrent(tx: Pick<typeof db, 'select'>, ticket: Ticket) {
  const [last] = await tx
    .select({ id: schema.examAttempts.id })
    .from(schema.examAttempts)
    .innerJoin(courseCases, eq(courseCases.attemptId, schema.examAttempts.id))
    .where(graded(ticket.commercialId))
    .orderBy(...newest())
    .limit(1);
  return ticket.previousId === (last?.id ?? null);
}
/** Each set of five attempts covers all twenty questions per module once.
 * At a new cycle, still exclude the previous 24 to avoid back-to-back repeats. */
async function previousPaper(commercialId: string) {
  const attempts = schema.examAttempts;
  const recent = await db
    .select({ id: attempts.id, review: courseCases.review, count: sql<number>`count(*) over ()` })
    .from(attempts)
    .innerJoin(courseCases, eq(courseCases.attemptId, attempts.id))
    .where(graded(commercialId))
    .orderBy(...newest())
    .limit(4);
  const last = recent[0];
  if (!last) return { previousId: null, caseId: CASEBOOK[0].id, used: new Set<string>() };
  const cycle = ASSESSMENT[0].length / QUESTIONS_PER_MODULE;
  const previous = recent.slice(0, Number(last.count) % cycle || 1).map((a) => a.id);
  const answers = await db
    .select({ id: schema.examAnswers.questionId })
    .from(schema.examAnswers)
    .where(inArray(schema.examAnswers.attemptId, previous));
  const index = CASEBOOK.findIndex((c) => c.id === last.review[0]?.caseId);
  return {
    previousId: last.id,
    caseId: CASEBOOK[(index + 1) % CASEBOOK.length].id,
    used: new Set(answers.map((q) => q.id)),
  };
}
/** Read-only issuance. An attempt is written only on final submission. */
export async function buildExam(commercialId: string, resume = false) {
  const [bank, draft] = await Promise.all([currentExamBank(), resume ? getDraft(commercialId) : null]);
  const recovered = draft && readExamTicket(draft.ticket, commercialId);
  const previous = recovered ? null : await previousPaper(commercialId);
  const selected = previous
    ? LESSONS.flatMap((_, order) =>
        shuffle(bank.filter((q) => q.moduleOrder === order && !previous.used.has(q.id))).slice(
          0,
          QUESTIONS_PER_MODULE,
        ),
      )
    : [];
  const ticket: Ticket = recovered || {
    id: crypto.randomUUID(),
    commercialId,
    version: COURSE_VERSION,
    rubric: PRACTICAL_RUBRIC,
    issued: Date.now(),
    previousId: previous!.previousId,
    caseId: previous!.caseId,
    questionIds: shuffle(selected).map((q) => q.id),
  };
  const display = (id: string, options: string[]) =>
    optionOrder(ticket, id, options.length).map((src, oi) => ({ oi, text: options[src] }));
  const questions: ExamQuestion[] = ticket.questionIds.map((id) => {
    const q = bank.find((x) => x.id === id)!;
    return {
      id: q.id,
      moduleId: q.moduleId,
      moduleOrder: q.moduleOrder,
      moduleTitle: q.moduleTitle,
      prompt: q.prompt,
      options: display(id, q.options),
    };
  });
  const record = practicalCase(ticket)!;
  const scenes = record.decisions.map((d) => ({
    id: d.id,
    title: d.title,
    client: d.client,
    task: d.task,
    options: display(
      d.id,
      d.options.map((o) => o.text),
    ),
  }));
  const payload = Buffer.from(JSON.stringify(ticket)).toString('base64url');
  const initial: ExamDraft = recovered ? draft.data : { answers: {}, decisions: {}, step: 0 };
  return {
    questions,
    scenes,
    contact: { name: record.name, business: record.business, project: record.project },
    ticket: recovered ? draft.ticket : payload + '.' + signature(payload),
    originalRubric: ticket.rubric === undefined,
    initial,
    expires: ticket.issued + EXAM_LIFETIME,
    revision: recovered ? draft.revision : 0,
  };
}
