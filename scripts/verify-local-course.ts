/** Functional checks against the local QA preview only. Leaves its synthetic history for review. */
import assert from 'node:assert/strict';
import { config } from 'dotenv';
import { createClient } from '@libsql/client';
import { resolve } from 'node:path';
config({ path: '.env.local', quiet: true });

async function main() {
  const expected = `file:${resolve('.local/qa.db')}`;
  assert.equal(process.env.TURSO_DATABASE_URL, expected, 'Only the dedicated local QA database is allowed.');
  const origin = 'http://127.0.0.1:3028';
  const phone = `990${Date.now()}`;
  const password = crypto.randomUUID();
  const login = await fetch(`${origin}/api/cursos/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ action: 'register', name: 'QA Curso Sintético', phone, password }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie')!.split(';')[0];
  const { CURSO_COOKIE, signCommercialToken, lessonStamp, verifyCommercialToken } = await import(
    '../src/lib/curso-auth'
  );
  const currentId = verifyCommercialToken(cookie.split('=')[1])?.id;
  assert.ok(currentId);
  const post = (path: string, body: unknown) =>
    fetch(`${origin}/api/cursos/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
        Cookie: cookie,
        ...(path === 'progress'
          ? { 'X-Latech-Lesson': lessonStamp(currentId, (body as { moduleId: string }).moduleId) }
          : {}),
      },
      body: JSON.stringify(body),
    });
  const { LESSONS } = await import('../src/lib/curso-content');
  const media = (file: string, range?: string) =>
    fetch(origin + '/api/cursos/material/' + file, {
      headers: { Cookie: cookie, ...(range ? { Range: range } : {}) },
    });
  for (const suffix of ['.mp4', '.pdf', '.vtt', '.webp', '-turno-0.mp3', '-repaso-0.mp3']) {
    assert.equal((await fetch(origin + '/api/cursos/material/modulo-0' + suffix)).status, 401);
    assert.equal((await media('modulo-3' + suffix)).status, 403);
  }
  assert.equal((await media('modulo-3-voz-0.mp3')).status, 404);
  assert.equal((await media('modulo-0-turno-9.mp3')).status, 404);
  assert.equal(
    (await post('progress', { moduleId: 'modulo-0', bookmarks: [0, 1, 2, 3, 4, 5, 6] })).status,
    400,
  );
  assert.equal((await post('progress', { moduleId: 'modulo-0', bookmarks: [94] })).status, 400);
  assert.equal((await post('progress', { moduleId: 'modulo-0', bookmarks: [2, 2] })).status, 400);
  const { WORKSHOPS } = await import('../src/lib/curso-workshop');
  const staged = process.argv.includes('--while-rendering');
  const { mediaMetadata, sheetReady } = await import('../src/lib/curso-media');
  if (!staged || (await mediaMetadata(0))) {
    assert.equal((await post('progress', { moduleId: 'modulo-0', bookmarks: [0, 4] })).status, 200);
    const bytes = await media('modulo-0.mp4', 'bytes=2-12');
    assert.equal(bytes.status, 206);
    assert.equal((await bytes.arrayBuffer()).byteLength, 11);
    assert.equal((await media('modulo-0.mp4', 'bytes=999999999-')).status, 416);
  }
  assert.equal((await media('modulo-0.json')).status, 404);
  const watched = await post('progress', { moduleId: 'modulo-0', watchedSeconds: 320, completed: true });
  assert.equal((await watched.json()).completed, false);
  const partial = await post('progress', { moduleId: 'modulo-0', draft: { choices: { 0: 1 }, checks: [1] } });
  assert.equal(partial.status, 200, await partial.clone().text());
  assert.equal((await post('progress', { moduleId: 'modulo-3', watchedSeconds: 100 })).status, 403);
  assert.equal((await post('examen', { answers: [] })).status, 403);
  for (let i = 0; i < 6; i++) {
    const response = await post('progress', {
      moduleId: `modulo-${i}`,
      watchedSeconds: 0,
      learningAnswers: LESSONS[i].practice.map((q) => q.correctIndex),
    });
    assert.equal(response.status, 200, await response.text());
    const head = await fetch(origin + '/api/cursos/material/modulo-' + i + '.pdf', {
      method: 'HEAD',
      headers: { Cookie: cookie },
    });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get('Cache-Control'), 'private, no-store');
    assert.match(
      head.headers.get('Content-Disposition') ?? '',
      /^attachment; filename="latech-modulo-[0-5]\.pdf"$/,
    );
    const size = Number(head.headers.get('Content-Length'));
    assert.ok(size > 1000);
    const suffix = await media('modulo-' + i + '.pdf', 'bytes=-9');
    assert.equal(suffix.status, 206);
    assert.equal(suffix.headers.get('Content-Range'), 'bytes ' + (size - 9) + '-' + (size - 1) + '/' + size);
    assert.equal((await suffix.arrayBuffer()).byteLength, 9);
    const speech = WORKSHOPS[i].dialogue.map((_, k) => 'modulo-' + i + '-turno-' + k + '.mp3');
    speech.push(...Array.from({ length: 10 }, (_, k) => 'modulo-' + i + '-repaso-' + k + '.mp3'));
    if (i === 1) speech.push(...Array.from({ length: 9 }, (_, k) => 'modulo-1-voz-' + k + '.mp3'));
    for (const clip of speech) {
      const response = await media(clip, 'bytes=0-31');
      assert.equal(response.status, 206, clip);
      assert.equal(response.headers.get('Content-Type'), 'audio/mpeg');
      assert.equal((await response.arrayBuffer()).byteLength, 32);
    }
    for (const extension of ['mp4', 'pdf', 'vtt', 'webp']) {
      const response = await media('modulo-' + i + '.' + extension, 'bytes=0-31');
      if (staged && !(await (extension === 'pdf' ? sheetReady(i) : mediaMetadata(i)))) {
        assert.equal(response.status, 404, 'Stale material still accessible');
        continue;
      }
      assert.equal(response.status, 206, 'Missing ' + i + '.' + extension);
      assert.equal((await response.arrayBuffer()).byteLength, 32);
    }
  }
  const client = createClient({ url: expected });
  try {
    const row = await client.execute({ sql: 'SELECT id FROM commercials WHERE phone = ?', args: [phone] });
    const commercialId = String(row.rows[0].id);
    // Simulate a historical gap on this synthetic QA identity only.
    await client.execute({
      sql: 'UPDATE course_progress SET completed = 0, watched_seconds = 500 WHERE commercial_id = ? AND module_id IN (?, ?)',
      args: [commercialId, 'modulo-1', 'modulo-3'],
    });
    const { getCourseState, materialOrder } = await import('../src/lib/curso');
    const gap = await getCourseState(commercialId);
    if ((await mediaMetadata(0)) && gap.modules[0].draft.bookmarks?.length) {
      assert.deepEqual(gap.modules[0].draft.bookmarks, [0, 4]);
      const parallel = await Promise.all([
        post('progress', { moduleId: 'modulo-0', draft: { choices: { 0: 1, 1: 3 }, checks: [2, 1] } }),
        post('progress', { moduleId: 'modulo-0', bookmarks: [1, 6] }),
      ]);
      assert.ok(parallel.every((r) => r.ok));
      assert.deepEqual((await getCourseState(commercialId)).modules[0].draft, {
        choices: { 0: 1, 1: 3 },
        checks: [2, 1],
        bookmarks: [1, 6],
      });
      assert.equal((await post('progress', { moduleId: 'modulo-0', bookmarks: [] })).status, 200);
      assert.deepEqual((await getCourseState(commercialId)).modules[0].draft, {
        choices: { 0: 1, 1: 3 },
        checks: [2, 1],
        bookmarks: [],
      });
    }
    assert.equal(gap.modules[1].completed, false, 'Watched seconds alone must not complete a module');
    assert.equal(gap.modules[2].unlocked, true, 'Historical completed module remains accessible');
    assert.equal(
      gap.modules[3].unlocked,
      false,
      'A historical completion after a gap must not unlock an unfinished module',
    );
    assert.equal(gap.examUnlocked, false);
    for (const entry of gap.modules) {
      assert.equal(await materialOrder(commercialId, entry.id), entry.unlocked ? entry.order : null);
    }
    assert.equal(await materialOrder(commercialId, 'not-a-course'), null);
    await client.execute({
      sql: 'UPDATE course_progress SET completed = 1 WHERE commercial_id = ?',
      args: [commercialId],
    });
    const { buildExam, currentExamBank } = await import('../src/lib/curso-exam');
    const { CASEBOOK } = await import('../src/lib/curso-practical');
    const { getReview, getCourseHistory } = await import('../src/lib/curso');
    const before = await client.execute('SELECT count(*) AS n FROM exam_attempts');
    const paper = await buildExam(commercialId);
    const { questions, ticket, scenes } = paper;
    const stalePaper = await buildExam(commercialId);
    assert.equal(questions.length, 24);
    assert.ok(questions.every((q) => !('correctIndex' in q)));
    assert.ok(scenes.every((s) => s.options.every((o) => !('points' in o))));
    const after = await client.execute('SELECT count(*) AS n FROM exam_attempts');
    assert.equal(before.rows[0].n, after.rows[0].n, 'Viewing must not write an attempt');
    const bank = await currentExamBank();
    assert.equal(bank.length, 120);
    const answerSheet = (exam: typeof paper) => {
      const answers = exam.questions.map((q) => {
        const item = bank.find((i) => i.id === q.id)!;
        return {
          questionId: q.id,
          chosenIndex: q.options.find((option) => option.text === item.options[item.correctIndex])!.oi,
        };
      });
      const decisions = Object.fromEntries(
        exam.scenes.map((s) => {
          const answer = CASEBOOK.flatMap((record) => record.decisions)
            .find((c) => c.task === s.task)!
            .options.find((o) => o.points === 2)!;
          return [s.id, s.options.find((o) => o.text === answer.text)!.oi];
        }),
      );
      return { ticket: exam.ticket, revision: 0, answers, decisions };
    };
    const sheet = answerSheet(paper);
    const { answers, decisions } = sheet;
    const draftBody = {
      ticket,
      revision: 0,
      data: {
        answers: { [questions[0].id]: answers[0].chosenIndex },
        decisions: { listen: decisions.listen },
        step: 3,
        flagged: [0, 8, 28],
      },
    };
    assert.equal((await post('borrador', draftBody)).status, 200);
    assert.equal(
      (await post('borrador', { ...draftBody, revision: 1, data: { ...draftBody.data, flagged: [29] } }))
        .status,
      400,
    );
    assert.equal(
      (await post('borrador', { ...draftBody, revision: 1, data: { ...draftBody.data, flagged: [0, 0] } }))
        .status,
      400,
    );
    const resume = await buildExam(commercialId, true);
    assert.equal(resume.ticket, ticket);
    assert.deepEqual(resume.questions, questions);
    assert.deepEqual(resume.scenes, scenes);
    assert.deepEqual(resume.initial, draftBody.data);
    assert.equal(resume.revision, 1);
    assert.equal((await post('borrador', draftBody)).status, 409, 'Stale write');
    assert.equal(
      (await post('borrador', { ...draftBody, revision: 1, data: { ...draftBody.data, step: 34 } })).status,
      400,
    );
    assert.equal((await post('examen', sheet)).status, 409, 'Stale submit');
    sheet.revision = 1;
    assert.equal((await post('examen', { ...sheet, answers: answers.slice(0, 1) })).status, 400);
    assert.equal(
      (await post('examen', { ...sheet, answers: [...answers.slice(0, 23), answers[0]] })).status,
      400,
    );
    assert.equal((await post('examen', { ...sheet, decisions: {} })).status, 400);
    assert.equal((await post('examen', { ...sheet, ticket: ticket + 'x' })).status, 400);
    const saved = await post('examen', sheet);
    assert.equal(saved.status, 200, await saved.clone().text());
    const result = await saved.json();
    assert.equal(result.score, 24);
    assert.equal(result.total, 24);
    assert.equal(result.practice.total, 10);
    assert.equal(result.passed, true);
    assert.equal((await post('examen', sheet)).status, 409);
    assert.equal((await post('borrador', draftBody)).status, 409);
    assert.equal((await post('examen', answerSheet(stalePaper))).status, 409, 'Stale second paper');
    assert.equal(
      (await post('borrador', { ...draftBody, ticket: stalePaper.ticket, data: stalePaper.initial })).status,
      409,
      'Stale second paper draft',
    );
    const persisted = await client.execute({
      sql: 'SELECT count(*) AS n FROM exam_answers WHERE attempt_id = ?',
      args: [result.attemptId],
    });
    assert.equal(persisted.rows[0].n, 24);
    const review = await getReview(commercialId, result.attemptId);
    assert.equal(review?.practice, 10);
    assert.equal(review?.review.length, 24);
    assert.equal(await getReview('otra-persona', result.attemptId), null);
    const { courseReference } = await import('../src/lib/curso-certificate');
    const { DEMO_PROFILE, isLocalCourse } = await import('../src/lib/curso-local');
    assert.ok(isLocalCourse(), 'Certificate QA is restricted to the local fixture');
    const certificate = async (attempt: string, session?: string) => {
      const response = await fetch(origin + '/cursos/historial/' + attempt + '/certificado', {
        headers: session ? { Cookie: session } : undefined,
        redirect: 'manual',
      });
      const html = await response.text();
      assert.ok(!html.includes(phone), 'Student phone exposed in certificate');
      return { html, status: response.status, cache: response.headers.get('cache-control') };
    };
    const granted = await certificate(result.attemptId, cookie);
    assert.equal(granted.status, 200);
    // Next's dev server uses no-cache, must-revalidate for dynamic pages.
    assert.match(granted.cache ?? '', /no-store|no-cache/);
    assert.doesNotMatch(granted.cache ?? '', /public|s-maxage/);
    assert.ok(granted.html.includes('QA Curso Sintético'));
    assert.ok(granted.html.includes(courseReference(result.attemptId)));
    const otherProfile = CURSO_COOKIE + '=' + signCommercialToken(DEMO_PROFILE.id, 0);
    for (const identity of [undefined, otherProfile]) {
      const rejected = await certificate(result.attemptId, identity);
      assert.ok(!rejected.html.includes('QA Curso Sintético'));
      assert.ok(!rejected.html.includes(courseReference(result.attemptId)));
      assert.ok(!rejected.html.includes('Certificado de aprovechamiento'));
      // When React has already streamed the app shell, the status can remain 200.
      assert.ok(
        [307, 404].includes(rejected.status) ||
          /NEXT_REDIRECT|NEXT_HTTP_ERROR_FALLBACK|__next-page-redirect/.test(rejected.html),
      );
    }
    const second = await buildExam(commercialId);
    assert.ok(second.questions.every((q) => !questions.some((item) => item.id === q.id)));
    assert.equal(second.contact.name, 'Irene');
    const concurrent = answerSheet(second);
    const responses = await Promise.all([post('examen', concurrent), post('examen', concurrent)]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    const failed = await buildExam(commercialId);
    const invalid = answerSheet(failed);
    assert.equal(failed.contact.name, 'Daniel');
    const danger = CASEBOOK[2].decisions[0].options.find((o) => o.critical)!;
    invalid.decisions.listen = failed.scenes[0].options.find((o) => o.text === danger.text)!.oi;
    const invalidResponse = await post('examen', invalid);
    assert.equal(invalidResponse.status, 200);
    const failedResult = await invalidResponse.json();
    assert.equal(failedResult.score, 24);
    assert.equal(failedResult.practice.total, 8);
    assert.equal(failedResult.passed, false);
    const withheld = await certificate(failedResult.attemptId, cookie);
    assert.ok(!withheld.html.includes('Certificado de aprovechamiento'));
    assert.ok(!withheld.html.includes(courseReference(failedResult.attemptId)));
    const history = await getCourseHistory(commercialId);
    assert.equal(history.sessions.length, 3);
    assert.equal(history.marks.length, 72);
    const used = new Set(history.marks.map((m) => m.questionId));
    assert.equal(used.size, 72);
    let lastIds: string[] = [];
    for (let i = 3; i < 5; i++) {
      const attempt = await buildExam(commercialId);
      assert.equal(attempt.contact.name, CASEBOOK[i].name);
      assert.equal(attempt.questions.length, 24);
      lastIds = attempt.questions.map((q) => q.id);
      for (const q of lastIds) {
        assert.ok(!used.has(q));
        used.add(q);
      }
      const payload = answerSheet(attempt);
      for (let j = 0; j < (i === 3 ? 8 : 7); j++)
        payload.answers[j].chosenIndex = (payload.answers[j].chosenIndex + 1) % 4;
      const reply = await post('examen', payload);
      assert.equal(reply.status, 200);
      const detail = await reply.json();
      assert.equal(detail.score, i === 3 ? 16 : 17);
      assert.equal(detail.passed, i === 4);
    }
    assert.equal(used.size, 120, 'All 120 questions used across five balanced attempts');
    const sixth = await buildExam(commercialId);
    assert.equal(sixth.contact.name, CASEBOOK[5].name);
    assert.ok(sixth.questions.every((q) => !lastIds.includes(q.id)));
    const sixthResult = await post('examen', answerSheet(sixth));
    assert.equal(sixthResult.status, 200);
    assert.equal((await buildExam(commercialId)).contact.name, CASEBOOK[0].name);
    console.log(
      staged
        ? 'Partial media check (in-progress render)'
        : 'All private media files present and byte ranges verified',
    );
    console.log(
      'PASS: sequence, 6 guides, 120 items, signed 24 questions with no answer leakage, draft resume, stale tab, incomplete/duplicate/tamper rejection, practical scoring and veto, atomic persistence, history ownership, private certificate, replay and concurrency.',
    );
  } finally {
    client.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
