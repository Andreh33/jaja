import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { COURSE_VERSION, LESSONS } from '../src/lib/curso-content';
import { ASSESSMENT } from '../src/lib/curso-assessment';
import { CASEBOOK } from '../src/lib/curso-practical';
import { FILMS } from '../src/lib/curso-films';
import { FIRST_BRIEF, FOLLOW_UP } from '../src/lib/curso-assignments';
import { BOARDS } from '../src/lib/curso-charts';
import { OFFERS, chooseExtra, estimate } from '../src/lib/curso-lab';
import { RECALL } from '../src/lib/curso-recall';
import { QUOTE_CATALOG } from '../src/lib/quotes/catalog';
import { courseFile, parseChapters } from '../src/lib/curso-media';
import { bookmarkIndex, speechRows, timecode } from '../src/lib/curso-timing';
import { courseReference } from '../src/lib/curso-certificate';
import { summary, csvReport, type AttemptRow } from '../src/lib/curso-analytics';
import { SERIES } from '../src/lib/curso-series';

test('Each of the 96 practice choices has its own instruction and a valid guide destination', () => {
  let total = 0;
  for (const entry of LESSONS) {
    assert.equal(entry.cues.length, entry.points.length);
    for (const practice of entry.practice) {
      assert.ok(entry.cues[practice.guide]);
      assert.equal(practice.feedback.length, 4);
      assert.equal(practice.options.length, 4);
      assert.equal(new Set(practice.feedback).size, 4);
      assert.equal(practice.feedback[practice.correctIndex], practice.explanation);
      assert.ok(practice.feedback.every((line) => line.length > 17));
      total += practice.feedback.length;
    }
  }
  assert.equal(total, 96);
});

test('The longest answer does not dominate either scored test', () => {
  const questions = ASSESSMENT.flat();
  const scenarios = CASEBOOK.flatMap((record) => record.decisions);
  const hits = questions.filter(
    (q) => q.options[q.correctIndex].length === Math.max(...q.options.map((opt) => opt.length)),
  );
  const replies = scenarios.filter(
    (q) =>
      q.options.find((opt) => opt.points === 2)!.text.length ===
      Math.max(...q.options.map((opt) => opt.text.length)),
  );
  assert.ok(hits.length < questions.length * 0.45, hits.length + ' of ' + questions.length);
  assert.ok(replies.length < scenarios.length * 0.5, replies.length + ' of ' + scenarios.length);
});

test('All 30 rehearsal situations reference a real chapter, quote and local photograph', () => {
  assert.equal(SERIES.length, 6);
  assert.equal(RECALL.length, 6);
  const all = RECALL.flat();
  assert.equal(new Set(all.map((card) => card.ask)).size, 30);
  assert.equal(new Set(all.map((card) => card.skill)).size, 30);
  for (const [order, classroom] of RECALL.entries()) {
    assert.equal(classroom.length, 5);
    assert.ok(existsSync('public' + SERIES[order].backdrop));
    for (const [chapter, card] of classroom.entries()) {
      const shot = FILMS[order][chapter];
      assert.ok(shot.lines[card.line]);
      assert.ok(card.reply.length > 90);
      assert.ok(existsSync('public/district/backdrops/' + shot.project + '.webp'));
    }
  }
});

test('Case boards, follow-up rehearsal and diagnostic assignments have complete task data', () => {
  assert.equal(BOARDS.length, 6);
  for (const board of BOARDS) {
    assert.equal(board.readings.length, 2);
    for (const view of board.readings) {
      assert.equal(view.series.length, board.labels.length);
      assert.ok(view.series.every((n) => n >= 0 && Number.isFinite(n)));
    }
    assert.equal(new Set(board.challenge).size, 3);
    assert.ok(board.feedback[board.correct]);
    assert.ok(board.challenge[board.correct]);
    assert.equal(new Set(board.feedback).size, 3);
  }
  assert.equal(FIRST_BRIEF.length, 2);
  for (const task of [...FIRST_BRIEF, FOLLOW_UP]) {
    assert.equal(task.fields.length, task === FOLLOW_UP ? 2 : 3);
    for (const field of task.fields) {
      assert.equal(new Set(field.answers).size, 3);
      assert.equal(new Set(field.feedback).size, 3);
      assert.ok(field.feedback[field.correct] && field.answers[field.correct]);
    }
  }
});

test('All four offer scenarios match the quote catalogue and do not double-bill assistance channels', () => {
  assert.equal(OFFERS.length, 4);
  for (const [i, offer] of OFFERS.entries()) {
    const quote = estimate([...offer.requested, ...offer.requested], i);
    const extras = offer.requested.reduce((sum, key) => sum + QUOTE_CATALOG[key].amount, 0);
    assert.equal(quote.once, QUOTE_CATALOG.creation.amount);
    assert.equal(quote.monthly, QUOTE_CATALOG.maintenance.amount + extras);
    assert.deepEqual(quote.missing, []);
    assert.deepEqual(quote.surplus, []);
  }
  assert.deepEqual(chooseExtra(['social', 'aiWeb'], 'aiPhone'), ['social', 'aiPhone']);
  assert.deepEqual(chooseExtra(['social', 'aiPhone'], 'aiWeb'), ['social', 'aiWeb']);
});

test('Player rejects old metadata, unexpected line counts and invalid bookmarks', () => {
  const sample = {
    edition: COURSE_VERSION,
    renderer: 'latech-v4',
    voice: 'Piper · DaveFX (es-ES)',
    duration: 50,
    offsets: [0, 10, 20, 30, 40],
    lines: FILMS[0].map((shot, index) => shot.lines.map((_, k) => index * 10 + 1 + k)),
  };
  const parsed = parseChapters(sample, 0);
  assert.ok(parsed);
  assert.equal(speechRows(FILMS[0], parsed).length, sample.lines.flat().length);
  assert.equal(timecode(125.98), '2:05');
  assert.equal(bookmarkIndex('1', parsed), 0);
  assert.equal(bookmarkIndex(String(sample.lines.flat().length), parsed), sample.lines.flat().length - 1);
  for (const index of [0, null, ['2'], '22a', '0', '99', '2.1', '-1', '1e1'])
    assert.equal(bookmarkIndex(index, parsed), null);
  for (const override of [
    { edition: '2026-12-r3' },
    { renderer: '' },
    { voice: '' },
    { duration: Infinity },
    { duration: 0 },
    { offsets: [0, 1, 1, 10, 22] },
    { offsets: [0, 1, 2, 3, 300] },
    { lines: [] },
    { lines: sample.lines.map((row) => row.slice(1)) },
    { lines: sample.lines.map((row) => row.map(() => NaN)) },
    { lines: sample.lines.map((row) => row.map(() => 33)) },
  ])
    assert.equal(parseChapters({ ...sample, ...override }, 0), null);
  assert.equal(parseChapters(sample, 6), null);
  assert.ok(courseFile('modulo-1.pdf').includes(COURSE_VERSION));
  assert.ok(courseFile('modulo-1-voz-8.mp3').includes(COURSE_VERSION));
  for (const file of [
    '../modulo-1.mp4',
    'modulo-1-voz-9.mp3',
    'modulo-0-voz-3.mp3',
    'modulo-8.mp4',
    'modulo-1.json.bak',
  ])
    assert.throws(() => courseFile(file));
});

test('Internal certificate reference is stable and has no learner or attempt identifier', () => {
  const expected = courseReference('synthetic-attempt');
  assert.equal(courseReference('synthetic-attempt'), expected);
  assert.notEqual(courseReference('other-attempt'), expected);
  assert.match(expected, /^LT-(?:[A-F0-9]{4}-){3}[A-F0-9]{4}$/);
});

test('The upgrade is additive and idempotent and contains no QA identities', () => {
  const sql = readFileSync('docs/curso-r4.sql', 'utf8');
  assert.equal((sql.match(/CREATE TABLE IF NOT EXISTS/gi) ?? []).length, 4);
  assert.ok(!/\b(DROP|ALTER|DELETE FROM|TRUNCATE|UPDATE|INSERT|REPLACE)\b/i.test(sql));
  assert.ok(!sql.includes('00000002612'));
});

import { requestedBytes } from '../src/lib/curso-range';
test('Authenticated media ranges support suffixes and open bounds without overserving the response', () => {
  assert.deepEqual(requestedBytes(null, 23), { start: 0, end: 22, status: 200 });
  assert.deepEqual(requestedBytes('bytes=0-1', 23), { start: 0, end: 1, status: 206 });
  assert.deepEqual(requestedBytes('bytes=22-', 23), { start: 22, end: 22, status: 206 });
  assert.deepEqual(requestedBytes('bytes=-3', 23), { start: 20, end: 22, status: 206 });
  assert.deepEqual(requestedBytes('bytes=18-200', 23), { start: 18, end: 22, status: 206 });
  assert.deepEqual(requestedBytes('bytes=-99', 23), { start: 0, end: 22, status: 206 });
  for (const sample of [
    'bytes=-0',
    'bytes=6-2',
    'bytes=23-',
    'bytes=18-21,0-1',
    'bytes=-',
    'bytes=999999999999999999-',
    'bytes=-999999999999999999',
    '',
  ]) {
    assert.equal(requestedBytes(sample, 23), null);
  }
  assert.equal(requestedBytes(null, 0), null);
});

import { customRound, questionFocus, practiceFocus } from '../src/lib/curso-focus';
test('Every test question maps to an oral prompt, with critical mistakes first and duplicates merged', () => {
  let mapped = 0;
  for (const [i, group] of ASSESSMENT.entries()) {
    for (const j of group.keys()) {
      const focus = questionFocus('modulo-' + i + '-' + COURSE_VERSION + '-q' + (j + 1));
      assert.ok(focus);
      const card = RECALL[focus.order][focus.chapter];
      assert.ok(card && FILMS[focus.order][focus.chapter].lines[card.line]);
      mapped++;
    }
  }
  assert.equal(mapped, 120);
  for (const sample of CASEBOOK) {
    sample.decisions.forEach((decision, k) => {
      const focus = practiceFocus(k, sample.id);
      assert.ok(focus);
      assert.ok(RECALL[focus.order][focus.chapter], sample.id + ' ' + decision.id);
    });
  }
  assert.equal(questionFocus('modulo-1-old-q1'), null);
  const review = [1, 1, 2].map((n) => ({
    questionId: 'modulo-0-' + COURSE_VERSION + '-q' + n,
    isCorrect: false,
  }));
  const practiceReview = [2, 2, 0, 2, 2].map((points) => ({ points, critical: !points }));
  const oral = customRound({ review, practiceReview });
  assert.equal(oral.length, 3);
  assert.equal(oral[0], '2-3');
  assert.equal(oral[1], '0-1');
  assert.deepEqual(customRound({ review: [], practiceReview: null }), []);
});
test('The admin report uses submitted attempts and separates practical errors from multiple choice marks', () => {
  const entry: AttemptRow = {
    id: 'a',
    name: 'QA Curso',
    phone: '000123456',
    finishedAt: 1700000000000,
    score: 24,
    total: 24,
    passed: true,
    practice: 10,
    practicePassed: true,
    risk: false,
    certificate: 'LT-SAMPLE',
    company: 'Ejemplo',
    points: [2, 2, 2, 2, 2],
  };
  const critical = {
    ...entry,
    id: 'b',
    name: '   =nombre "previo"',
    score: 17,
    passed: false,
    practice: 8,
    practicePassed: false,
    risk: true,
    certificate: null,
    points: [0, 2, 2, 2, 2],
  };
  const unfinished = {
    ...entry,
    id: 'c',
    finishedAt: null,
    score: null,
    passed: false,
    practice: null,
    practicePassed: null,
    certificate: null,
    points: [],
  };
  const all = summary([entry, critical, unfinished]);
  assert.equal(all.total, 2);
  assert.equal(all.passRate, 50);
  assert.equal(all.testRate, 85);
  assert.equal(all.practicalPassed, 1);
  assert.equal(all.critical, 1);
  assert.deepEqual(
    all.skills.map((s) => s.rate),
    [50, 100, 100, 100, 100],
  );
  assert.equal(summary([unfinished]).passRate, null);
  assert.equal(summary([]).testRate, null);
  const rows = csvReport([critical], true).split('\r\n');
  assert.equal(rows.length, 2);
  assert.ok(rows[1].startsWith(`"'   =nombre ""previo"""`));
  assert.ok(rows[1].includes('"8","Sí","Para repasar","No superado",""'));
  assert.ok(!rows[1].includes('LT-SAMPLE'));
  assert.ok(csvReport([entry], true).includes('"LT-SAMPLE"'));
  assert.ok(csvReport([unfinished], false).includes('"Pendiente"'));
});
