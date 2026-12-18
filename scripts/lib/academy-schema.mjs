/**
 * Scoped installation of six new tables. Nothing in this module runs on import.
 * The application, CI, normal builds and previews do not run this operation.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const digest = 'cf6fb51e6562c41ca720a323f74127eb9840c8a218cc9e1ea2b8b80b4b18a8a5';
const targets = [
  'course_exam_drafts',
  'course_lesson_drafts',
  'course_case_results',
  'course_access',
  'demo_rooms',
  'lab_echo_tracks',
];
const existing = [
  'commercials',
  'course_modules',
  'course_progress',
  'course_questions',
  'exam_attempts',
  'exam_answers',
];
const sources = ['docs/curso-r4.sql', 'scripts/sql/latech-sharing.sql'];
const normalize = (sql) =>
  sql
    .toLowerCase()
    .replace(/if not exists/gi, '')
    .replace(/[\s;]+/g, '');
const catalogue =
  "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name, type";

export function reviewedPlan() {
  const sql = sources
    .map((path) =>
      readFileSync(path, 'utf8')
        .replace(/\r\n/g, '\n')
        .trim()
        .replace(/^--.*$/gm, '')
        .trim(),
    )
    .join('\n');
  if (createHash('sha256').update(sql).digest('hex') !== digest) throw Error('SQL has changed.');
  const statements = sql
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  if (
    statements.length !== targets.length ||
    statements.some(
      (stmt, i) =>
        !stmt.startsWith('CREATE TABLE IF NOT EXISTS ' + targets[i] + ' (') ||
        /\b(DROP|REPLACE|UPDATE|INSERT|TRIGGER|ATTACH|ALTER|PRAGMA|__new_)\b/i.test(stmt),
    )
  )
    throw Error('Only reviewed table creation is allowed.');
  return statements;
}

function checkLayout(rows, plan, mustExist) {
  for (const name of existing) {
    if (!rows.some((r) => r.type === 'table' && r.name === name))
      throw Error('Missing course table: ' + name);
  }
  for (const [i, name] of targets.entries()) {
    const row = rows.find((r) => String(r.name).toLowerCase() === name);
    if (!mustExist && !row) continue;
    if (row?.type !== 'table' || normalize(row.sql) !== normalize(plan[i]))
      throw Error('Unexpected layout: ' + name);
  }
}

export async function inspectAcademy(reader) {
  const modules = await reader.execute('SELECT id,sort_order FROM course_modules ORDER BY sort_order');
  if (
    modules.rows.length !== 6 ||
    modules.rows.some((row, i) => row.id !== 'modulo-' + i || row.sort_order !== i)
  )
    throw Error('Unexpected module order.');
  const all = (await reader.execute(catalogue)).rows;
  checkLayout(all, reviewedPlan(), false);
  return all;
}

export async function installAcademy(client) {
  const plan = reviewedPlan();
  const tx = await client.transaction('write');
  try {
    const before = await inspectAcademy(tx);
    const additions = targets.filter((name) => !before.some((row) => row.name === name));
    if (additions.length) await tx.batch(plan);
    const after = (await tx.execute(catalogue)).rows;
    checkLayout(after, plan, true);
    const describe = (row) => JSON.stringify([row.type, row.name, row.tbl_name, row.sql]);
    if (
      JSON.stringify(before.map(describe)) !==
      JSON.stringify(after.filter((row) => !additions.includes(row.name)).map(describe))
    )
      throw Error('Unexpected change to existing database objects.');
    await tx.commit();
    return additions;
  } catch (error) {
    if (!tx.closed) await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
}
