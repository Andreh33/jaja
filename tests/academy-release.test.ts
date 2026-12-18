import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { installAcademy, reviewedPlan } from '../scripts/lib/academy-schema.mjs';
import { courseRelease, readCourseAsset } from '../src/lib/curso-release';
import { mediaMetadata, parseChapters } from '../src/lib/curso-media';

async function fixture() {
  const db = createClient({ url: ':memory:' });
  await db.executeMultiple(`
    CREATE TABLE commercials (id TEXT PRIMARY KEY NOT NULL);
    CREATE TABLE exam_attempts (id TEXT PRIMARY KEY NOT NULL);
    CREATE TABLE course_progress (id TEXT PRIMARY KEY NOT NULL);
    CREATE TABLE course_questions (id TEXT PRIMARY KEY NOT NULL);
    CREATE TABLE course_modules (id TEXT PRIMARY KEY NOT NULL, sort_order INTEGER NOT NULL);
    CREATE TABLE exam_answers (id TEXT PRIMARY KEY NOT NULL);
    CREATE UNIQUE INDEX original_order ON course_modules (sort_order);
    INSERT INTO commercials VALUES ('owner');
    INSERT INTO exam_attempts VALUES ('old-attempt');
  `);
  for (let i = 0; i < 6; i++)
    await db.execute({
      sql: 'INSERT INTO course_modules VALUES (?,?)',
      args: ['modulo-' + i, i],
    });
  return db;
}

test('Scoped install is additive, repeatable and retains previous scores and new work', async () => {
  const db = await fixture();
  try {
    assert.equal(reviewedPlan().length, 6);
    assert.equal((await installAcademy(db)).length, 6);
    await db.execute("INSERT INTO course_exam_drafts VALUES ('owner', 'r4', 2, 1, '{}')");
    assert.deepEqual(await installAcademy(db), []);
    assert.equal((await db.execute('SELECT id FROM exam_attempts')).rows[0].id, 'old-attempt');
    assert.equal((await db.execute('SELECT revision FROM course_exam_drafts')).rows[0].revision, 2);
    assert.equal(
      (await db.execute("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='original_order'")).rows[0].n,
      1,
    );
    await assert.rejects(db.execute("INSERT INTO lab_echo_tracks VALUES (130,'012012',0)"));
    await assert.rejects(db.execute("INSERT INTO lab_echo_tracks VALUES (1,'failed',0)"));
  } finally {
    db.close();
  }
});

test('Stop before applying SQL on unexpected layouts or legacy module IDs', async () => {
  const db = await fixture();
  try {
    await db.execute("UPDATE course_modules SET id='custom' WHERE sort_order=0");
    await assert.rejects(installAcademy(db), /order/);
    await db.execute("UPDATE course_modules SET id='modulo-0' WHERE sort_order=0");
    await db.execute('CREATE TABLE course_access (legacy TEXT)');
    await assert.rejects(installAcademy(db), /layout/);
    assert.equal(
      (await db.execute("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='demo_rooms'")).rows[0].n,
      0,
    );
  } finally {
    db.close();
  }
});

test('All private course assets are immutable and no files outside the manifest can be read', async () => {
  const { lessons, files, waves } = courseRelease;
  assert.equal(lessons.length, 6);
  assert.equal(Object.keys(files).length, 119);
  assert.equal(Object.keys(waves).length, 60);
  for (let i = 0; i < 6; i++) {
    assert.ok(parseChapters(lessons[i], i));
    if (!process.env.TURSO_DATABASE_URL?.startsWith('file:')) assert.ok(await mediaMetadata(i));
  }
  for (const [name, data] of Object.entries(files)) {
    assert.match(name, /^modulo-[0-5](?:-(?:repaso|turno|voz)-[0-9])?\.(pdf|mp4|webp|vtt|mp3)$/);
    assert.equal(data.path, 'academia/r4/' + data.sha256.slice(0, 24) + '/' + name);
    assert.match(data.sha256, /^[0-9a-f]{64}$/);
    assert.ok(Number.isSafeInteger(data.size) && data.size > 0);
  }
  const signal = new AbortController().signal;
  for (const file of ['constructor', '__proto__', 'modulo-6.mp4', '../../modulo-0.mp4']) {
    await assert.rejects(readCourseAsset(file, 0, 1, signal), /Rango/);
  }
  await assert.rejects(readCourseAsset('modulo-0.mp4', 0, files['modulo-0.mp4'].size, signal), /Rango/);
  await assert.rejects(readCourseAsset('modulo-0.mp4', -1, 21, signal), /Rango/);
  await assert.rejects(readCourseAsset('modulo-0.mp4', 1.5, 28, signal), /Rango/);
  await assert.rejects(readCourseAsset('modulo-0.mp4', 0, 0, AbortSignal.abort()), { name: 'AbortError' });
});
