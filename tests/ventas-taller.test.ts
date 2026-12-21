import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import {
  caseFrom,
  caseIds,
  cases,
  fieldGuide,
  matching,
  orderedChoices,
  recap,
  selectedChannel,
  byLesson,
} from '../src/lib/ventas/escenarios';
import { clipEntry, recordings, wavesFor } from '../src/lib/ventas/grabaciones';
import { emptyMemory, choose, proceed, parseMemory, retry, memoryKey } from '../src/lib/ventas/memoria';
import { playlist, lineAt } from '../src/lib/ventas/escucha';
import { samples } from '../src/lib/ventas/muestras';
import { projects } from '../src/lib/projects';
import { readAcademyBlob } from '../src/lib/curso-release';

test('Private workshop links default to known screens and never echo query parameters', () => {
  for (const bad of ['toString', null, '__proto__', ['tpv'], {}, '//example.org']) {
    assert.equal(caseFrom(bad), 'web');
    assert.equal(selectedChannel(bad), 'guia');
  }
  for (const i of [0, 1, 2, 3, 4, 5])
    assert.match(byLesson(i).href, /^\/cursos\/ventas\?via=(guia|ensayo|prueba|prospeccion|dudas)/);
  assert.equal(caseFrom('shop'), 'shop');
  assert.equal(selectedChannel('prueba'), 'prueba');
});

test('All four cases show each strategy exactly once and rotate the recommended position', () => {
  for (const id of caseIds) {
    const scene = cases[id];
    assert.equal(scene.id, id);
    assert.equal(scene.turns.length, 5);
    for (const [i, t] of scene.turns.entries()) {
      assert.equal(t.options[0].score, 2);
      const recommended = new Set<number>();
      for (let round = 0; round < 3; round++) {
        const choices = orderedChoices(t, i, round);
        assert.deepEqual(choices.map((o) => o.score).sort(), [0, 1, 2]);
        assert.equal(new Set(choices.map((o) => o.label)).size, 3);
        assert.equal(new Set(choices.map((o) => o.answer)).size, 3);
        assert.deepEqual(choices, orderedChoices(t, i, round + 3));
        recommended.add(choices.findIndex((o) => o.score === 2));
      }
      assert.equal(recommended.size, 3);
    }
  }
});

test('Every path can resume, retry only weaker steps and keep the first choices', () => {
  for (let path = 0; path < 3 ** 5; path++) {
    let m = emptyMemory();
    const picks = Array.from({ length: 5 }, (_, i) => Math.floor(path / 3 ** i) % 3);
    const check = () => assert.deepEqual(parseMemory(JSON.stringify(m)), m);
    assert.equal(proceed(m, 1), m);
    for (const pick of picks) {
      m = choose(m, pick, 1);
      check();
      assert.equal(choose(m, 2, 1), m);
      m = proceed(m, 2);
      check();
    }
    assert.equal(choose(m, 1, 1), m);
    const first = m.first;
    const r = recap(first, 5);
    assert.equal(
      r.score,
      picks.reduce((n, t) => n + t, 0),
    );
    assert.equal(r.critical, picks.filter((n) => !n).length);
    assert.deepEqual(
      r.wrong,
      [0, 1, 2, 3, 4].filter((i) => picks[i] < 2),
    );
    if (!r.wrong.length) {
      assert.equal(retry(m, 2), m);
      continue;
    }
    m = retry(m, 3);
    assert.deepEqual(m.queue, r.wrong);
    check();
    for (const i of r.wrong) {
      assert.equal(m.queue[m.turn], i);
      m = choose(m, 2, 4);
      check();
      m = proceed(m, 5);
      check();
    }
    assert.deepEqual(m.first, first);
    assert.equal(recap(m.current, 5).score, 10);
    assert.equal(retry(m, 6), m);
  }
});

test('Malformed or cross-profile practice state is not reused', () => {
  const clean = emptyMemory();
  for (const x of [
    'not json',
    null,
    '{"test":1}',
    'a'.repeat(2401),
    ...[
      { turn: -1 },
      { queue: [] },
      { first: [null] },
      { first: [{ step: 1, score: 1 }], current: [{ step: 1, score: 1 }] },
      { first: [{ step: 0, score: 7 }], current: [{ step: 0, score: 1 }] },
      { turn: 5 },
      { reviewed: true },
      { updated: Date.now() + 1e6 },
      { queue: [0, 0, 1, 2, 3] },
      { round: 1.2 },
    ].map((o) => JSON.stringify({ ...clean, ...o })),
  ])
    assert.deepEqual(parseMemory(x), clean);
  assert.notEqual(memoryKey('a', 'tpv'), memoryKey('b', 'tpv'));
  assert.notEqual(memoryKey('a', 'tpv'), memoryKey('a', 'ops'));
  assert.deepEqual(
    recap(
      [
        { score: 2, step: 0 },
        { score: 2, step: 0 },
        { score: 9, step: 2 },
        { score: 1, step: 9 },
      ],
      5,
    ),
    { answered: 1, score: 2, wrong: [], critical: 0 },
  );
});

test('All 188 protected recordings match the published text and correct speaker', () => {
  const expected: Record<string, string> = {};
  function check(id: string, voice: string, line: string) {
    assert.ok(line.trim() && voice);
    const hash = createHash('sha256')
      .update(voice + '|' + line + '|ventas2')
      .digest('hex');
    expected[id] = hash;
    const item = recordings[id];
    assert.ok(item, id);
    assert.equal(item.source, hash, id);
    assert.equal(item.levels.length, 56);
    assert.ok(item.levels.every((n) => n >= 0 && n <= 100));
    assert.ok(item.size > 1000 && item.duration > 0.45 && item.duration < 40);
    assert.equal(clipEntry(id)?.path, 'academia/ventas/' + item.sha256.slice(0, 24) + '/' + id + '.mp3');
    if (existsSync('.local/ventas-media/' + id + '.mp3')) {
      const body = readFileSync('.local/ventas-media/' + id + '.mp3');
      assert.equal(body.length, item.size);
      assert.equal(createHash('sha256').update(body).digest('hex'), item.sha256, id);
    }
  }
  for (const id of caseIds) {
    const data = cases[id];
    data.turns.forEach((t, i) => {
      const key = id + '-' + i + '-';
      check(key + 'q', data.role, t.line);
      check(key + 'm', 'coach', t.options[0].said);
      for (const o of t.options) check(key + o.score, data.role, o.answer);
    });
  }
  fieldGuide.openers.forEach((o, i) => check('inicio-' + i, 'coach', o.sample));
  fieldGuide.faq.forEach((o, i) => {
    check('duda-' + i + '-q', i % 2 ? 'customer-m' : 'customer-f', o.q);
    check('duda-' + i + '-m', 'coach', o.a);
  });
  fieldGuide.objections.forEach((o, i) => {
    check('freno-' + i + '-q', i % 2 ? 'customer-m' : 'customer-f', o.client);
    check('freno-' + i + '-p', 'coach', o.ask);
    check('freno-' + i + '-m', 'coach', o.sample);
  });
  assert.equal(Object.keys(expected).length, 188);
  assert.deepEqual(Object.keys(recordings).sort(), Object.keys(expected).sort());
});

test('Only presentation metadata goes to the player. Storage paths and malformed ranges are refused', async () => {
  for (const k of ['', 'toString', '__proto__', 'constructor', '../web-0-q', 'web-0-q.mp3', 'x'.repeat(50)])
    assert.equal(clipEntry(k), null);
  assert.equal(Object.keys(wavesFor('freno', 'duda')).length, 84);
  const wave = wavesFor('inicio')['inicio-1'];
  assert.deepEqual(Object.keys(wave).sort(), ['duration', 'levels']);
  const sig = new AbortController().signal;
  const path = clipEntry('web-0-q')!.path;
  for (const p of [
    path + '?',
    path.replace('ventas', 'no'),
    path.replace('web-0-q', '../secret'),
    '/' + path,
    path.replace('mp3', 'js'),
  ]) {
    await assert.rejects(readAcademyBlob(p, 10, 0, 9, sig), /Rango/);
  }
  for (const [from, to] of [
    [-1, 4],
    [4, 3],
    [2, 10],
    [0.5, 2],
  ])
    await assert.rejects(readAcademyBlob(path, 10, from, to, sig), /Rango/);
});

test('Model conversations alternate question, answer and reply and seek across boundaries', () => {
  for (const id of caseIds) {
    const { sequence, duration } = playlist(cases[id], wavesFor(id));
    assert.equal(sequence.length, 15);
    assert.ok(duration > 45 && duration < 165);
    for (const [i, line] of sequence.entries()) {
      assert.equal(line.role, ['cliente', 'latech', 'reaccion'][i % 3]);
      assert.equal(line.step, Math.floor(i / 3));
      assert.equal(lineAt(sequence, line.start), i);
      assert.equal(lineAt(sequence, line.start + line.duration / 2), i);
      assert.ok(recordings[line.id]);
    }
    assert.equal(lineAt(sequence, 0), 0);
    assert.equal(lineAt(sequence, duration), 14);
  }
});

test('Field guide covers the studio portfolio, sensitive objections and frequent terms', () => {
  assert.equal(fieldGuide.faq.length, 18);
  assert.equal(fieldGuide.objections.length, 16);
  for (const q of [
    'permanencia',
    'codigo',
    'TPV',
    'facturacion',
    'dominio',
    'correo',
    'SEO',
    'comisiones',
    'mensual',
    'gestión',
  ])
    assert.ok(
      fieldGuide.faq.some((r) => matching(q, r.q, r.a, r.terms)),
      q,
    );
  assert.equal(fieldGuide.objections.filter((r) => matching('mitad', r.client)).length, 1);
  const items = samples();
  assert.equal(items.length, projects.length);
  for (const p of projects) {
    const item = items.find((r) => r.id === p.id)!;
    assert.equal(item.href, '/proyectos/' + p.id);
    assert.ok(existsSync('public' + item.image), p.id);
    assert.ok(item.question.includes('?') && item.task && item.check);
  }
  for (const entry of [...fieldGuide.faq, ...fieldGuide.objections]) assert.match(entry.href, /^\/(?!\/)/);
});
