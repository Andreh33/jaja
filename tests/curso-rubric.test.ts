import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { LESSONS, COURSE_VERSION } from '../src/lib/curso-content';
import { CALL_CONTEXT, FASHION_CONTEXT, PRACTICE_AFTER_VIDEO } from '../src/lib/curso-guidance';
import { CONTACT, CRM_FIELDS, LABS } from '../src/lib/curso-lab';
import { WORKSHOPS } from '../src/lib/curso-workshop';
import { CASEBOOK, gradePractical, PRACTICAL_RUBRIC, practicalCase } from '../src/lib/curso-practical';

const revised = [
  'garden.plan',
  'garden.handoff',
  'school.listen',
  'school.show',
  'school.plan',
  'school.handoff',
  'installs.plan',
  'installs.handoff',
];

test('A privacy breach, unapproved commitment or false result fails only newly issued cases', () => {
  const changed: string[] = [];
  for (const record of CASEBOOK) {
    const original = { caseId: record.id };
    const current = { ...original, rubric: PRACTICAL_RUBRIC };
    const old = practicalCase(original)!;
    const perfect = Object.fromEntries(
      record.decisions.map((d) => [d.id, d.options.findIndex((o) => o.points === 2)]),
    );
    assert.equal(gradePractical(perfect, original)?.total, 10);
    assert.equal(gradePractical(perfect, current)?.total, 10);
    record.decisions.forEach((step, index) => {
      assert.equal(old.decisions[index].id, step.id);
      step.options.forEach((option, position) => {
        const answers = { ...perfect, [step.id]: position };
        const before = gradePractical(answers, original)!;
        const after = gradePractical(answers, current)!;
        assert.equal(before.total, after.total);
        assert.equal(before.review[index].choice, old.decisions[index].options[position].text);
        assert.equal(after.review[index].choice, option.text);
        if (before.passed !== after.passed) {
          assert.ok(before.passed && !after.passed);
          assert.equal(after.total, 8);
          assert.equal(after.review[index].critical, true);
          changed.push(record.id + '.' + step.id);
        }
      });
    });
  }
  assert.deepEqual(changed, revised);
  assert.equal(practicalCase({ caseId: 'homes', rubric: 42 }), undefined);
  assert.equal(gradePractical({}, { caseId: 'homes', rubric: 0 }), null);
});

test('The CRM example distinguishes the two homes from the 600 available listings', () => {
  const note = practicalCase('homes')!.decisions.at(-1)!;
  const full = note.options.find((o) => o.points === 2)!;
  const partial = note.options.find((o) => o.points === 1)!;
  assert.match(full.text, /dos pisos de 600/i);
  assert.match(full.text, /martes.*jueves.*10.*socio.*CRM/i);
  assert.doesNotMatch(partial.explanation, /añade volumen/i);
  assert.match(practicalCase({ caseId: 'homes' })!.decisions.at(-1)!.options[0].text, /comparar 600/);
  const selections = CRM_FIELDS.map((row) => row.choices[row.correct]);
  assert.match(selections[1], /dos viviendas/i);
  assert.match(selections[2], /Marta.*correo.*dos fichas ficticias.*CRM/);
  assert.match(selections[3], /jueves a las diez/i);
  assert.match(LESSONS[5].takeaway, /martes.*correo.*jueves a las diez/);
});

test('A workshop uses its own rehearsal, even when the lab has another customer', () => {
  for (const [order, workshop] of WORKSHOPS.entries()) {
    assert.ok(workshop.prompt && workshop.summary);
    assert.notEqual(workshop.summary, LESSONS[order].takeaway);
    assert.equal(new Set(workshop.criteria).size, 3);
    assert.equal(workshop.checklist.length, 4);
    const next = PRACTICE_AFTER_VIDEO['modulo-' + order];
    assert.ok(next);
    if (order >= 2) assert.equal(next, LABS[order].title);
  }
  assert.match(WORKSHOPS[5].summary, /martes Alba enviará.*canal.*confirme/i);
  assert.match(WORKSHOPS[3].summary, /carga de productos/i);
  assert.ok(LESSONS[3].points.some((point) => point.includes(FASHION_CONTEXT)));
  const clothing = practicalCase('atelier')!.decisions.find((d) => d.id === 'show')!;
  assert.match(clothing.options.find((o) => o.points === 2)!.explanation, /talla fija/);
});

test('The requested call, refusal and one-off email have different outcomes', () => {
  assert.ok(LESSONS[1].points[0].includes(CALL_CONTEXT));
  assert.match(CALL_CONTEXT, /pidió la llamada.*Latech.*privacidad.*derecho a oponerse/);
  const refusal = CONTACT[2].replies[1];
  assert.equal(refusal.next, undefined);
  assert.match(refusal.advice, /termina la llamada.*oposición.*cancela/);
  const consent = CONTACT[3].replies[0];
  assert.equal(consent.next, undefined);
  assert.match(consent.advice, /correo del taller.*único ejemplo.*modelo y avería/);
  assert.match(LESSONS[1].takeaway, /Marcos.*modelo.*avería/);
  assert.doesNotMatch(WORKSHOPS[1].summary, /Marcos|avería/);
});

test('A signed legacy draft resumes with its original token, choices and grading', async (t) => {
  const key = randomBytes(32).toString('hex');
  // The actual issuance path is exercised on an isolated in-memory fixture.
  const keys = ['TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN', 'AUTH_SECRET'];
  const prior = new Map(keys.map((name) => [name, process.env[name]]));
  process.env.TURSO_DATABASE_URL = 'file::memory:';
  process.env.AUTH_SECRET = key;
  delete process.env.TURSO_AUTH_TOKEN;
  t.after(() => {
    for (const [name, value] of prior) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  const { db } = await import('../src/lib/db');
  const { buildExam, readExamTicket, optionOrder } = await import('../src/lib/curso-exam');
  const { courseExamDrafts } = await import('../src/lib/curso-tables');
  t.after(() => db.$client.close());
  assert.equal(db.$client.protocol, 'file');
  await db.$client.executeMultiple(`
    CREATE TABLE course_modules (id TEXT PRIMARY KEY, sort_order INTEGER);
    CREATE TABLE exam_attempts (id TEXT PRIMARY KEY, commercial_id TEXT, started_at INTEGER, finished_at INTEGER);
    CREATE TABLE course_case_results (attempt_id TEXT PRIMARY KEY, version TEXT, review TEXT);
    CREATE TABLE course_exam_drafts (commercial_id TEXT PRIMARY KEY, ticket TEXT, revision INTEGER, updated INTEGER, data TEXT);
    INSERT INTO course_modules VALUES ('modulo-0',0),('modulo-1',1),('modulo-2',2),('modulo-3',3),('modulo-4',4),('modulo-5',5);
  `);
  const owner = 'rubric-fixture';
  const fresh = await buildExam(owner);
  const ticket = readExamTicket(fresh.ticket, owner)!;
  assert.equal(ticket.rubric, PRACTICAL_RUBRIC);
  assert.equal(ticket.version, COURSE_VERSION);
  assert.equal(fresh.originalRubric, false);
  assert.equal(fresh.questions.length, 24);
  assert.equal(fresh.scenes.length, 5);
  assert.ok(fresh.scenes[4].options.some((o) => /dos pisos de 600/i.test(o.text)));
  assert.ok(fresh.scenes.every((d) => d.options.every((o) => Object.keys(o).sort().join() === 'oi,text')));

  const signFixture = (value: object) => {
    const payload = Buffer.from(JSON.stringify(value)).toString('base64url');
    return payload + '.' + createHmac('sha256', key).update('curso-exam:' + payload).digest('base64url');
  };
  const old = { ...ticket, caseId: 'installs' };
  delete old.rubric;
  const token = signFixture(old);
  assert.deepEqual(readExamTicket(token, owner), old);
  assert.equal(readExamTicket(signFixture({ ...ticket, rubric: 77 }), owner), null);
  assert.equal(readExamTicket(token, 'another-student'), null);
  const steps = practicalCase(old)!.decisions;
  const decisions = Object.fromEntries(steps.map((d) => {
    const raw = d.options.findIndex((o) => o.points === (d.id === 'plan' ? 0 : 2));
    return [d.id, optionOrder(old, d.id, d.options.length).indexOf(raw)];
  }));
  const data = { decisions, step: 27, answers: { [ticket.questionIds[1]]: 3 }, flagged: [27] };
  await db.insert(courseExamDrafts).values({ commercialId: owner, ticket: token, revision: 3, updated: Date.now(), data });
  const resumed = await buildExam(owner, true);
  assert.equal(resumed.ticket, token);
  assert.equal(resumed.originalRubric, true);
  assert.equal(resumed.revision, 3);
  assert.deepEqual(resumed.initial, data);
  assert.deepEqual(resumed.questions, fresh.questions);
  assert.match(resumed.scenes[3].options[decisions.plan].text, /permiten prever/);
  const raw = Object.fromEntries(steps.map((d) =>
    [d.id, optionOrder(old, d.id, d.options.length)[decisions[d.id]]],
  ));
  assert.equal(gradePractical(raw, old)?.passed, true);
  assert.equal(gradePractical(raw, { ...old, rubric: PRACTICAL_RUBRIC })?.passed, false);
  assert.equal((await db.$client.execute('SELECT * FROM exam_attempts')).rows.length, 0);
});
