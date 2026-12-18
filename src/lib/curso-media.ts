import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { isLocalCourse } from './curso-local';
import { COURSE_VERSION } from './curso-content';
import { FILMS } from './curso-films';
import { courseRelease } from './curso-release';

export type ChapterData = { duration: number; offsets: number[]; voice: string; lines: number[][] };
const name = /^modulo-[0-5]\.(json|mp4|vtt|pdf|webp)$/;
const voice = /^modulo-(?:[0-5]-turno-[0-4]|1-voz-[0-8]|[0-5]-repaso-[0-9])\.mp3$/;

/** The archive and the QA workbench must never share paths with downloadable worksheets. */
export function courseFile(file: string) {
  if (!name.test(file) && !voice.test(file)) throw Error('Nombre de material no válido.');
  return resolve(
    '.local',
    'curso-media',
    file.endsWith('.pdf') || voice.test(file) ? COURSE_VERSION : '',
    file,
  );
}
export function parseChapters(value: unknown, order: number): ChapterData | null {
  if (!value || typeof value !== 'object') return null;
  const { edition, renderer, duration, offsets, voice, lines } = value as Record<string, unknown>;
  if (edition !== COURSE_VERSION || renderer !== 'latech-v4' || typeof voice !== 'string' || !voice.trim())
    return null;
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0 || duration > 3600)
    return null;
  if (
    !Array.isArray(offsets) ||
    offsets.length !== 5 ||
    !offsets.every((t, i) => Number.isFinite(t) && t >= 0 && t < duration && (!i || t > offsets[i - 1]))
  )
    return null;
  const film = FILMS[order];
  if (
    !film ||
    !Array.isArray(lines) ||
    lines.length !== film.length ||
    !lines.every(
      (row, i) =>
        Array.isArray(row) &&
        row.length === film[i].lines.length &&
        row.every(
          (t, j) =>
            Number.isFinite(t) &&
            t >= offsets[i] - 0.05 &&
            t >= 0 &&
            t < (offsets[i + 1] ?? duration) &&
            (!j || t > row[j - 1]),
        ),
    )
  )
    return null;
  return { duration, offsets, voice, lines };
}
export async function assetSize(file: string): Promise<number | null> {
  const voiceFile = voice.test(file);
  if (!voiceFile && (!name.test(file) || file.endsWith('.json'))) return null;
  try {
    if (!isLocalCourse()) {
      const entry = courseRelease.files[file];
      return entry && entry.path && Number.isSafeInteger(entry.size) && entry.size > 0 ? entry.size : null;
    }
    const details = await stat(courseFile(file));
    return details.isFile() && details.size > 0 ? details.size : null;
  } catch {
    return null;
  }
}
async function available(file: string) {
  return (await assetSize(file)) !== null;
}
export async function workshopReady(order: number, total: number) {
  const assets = Array.from({ length: total }, (_, i) => 'modulo-' + order + '-turno-' + i + '.mp3');
  if (order === 1) assets.push(...Array.from({ length: 9 }, (_, i) => 'modulo-1-voz-' + i + '.mp3'));
  const ready = await Promise.all(assets.map(available));
  return ready.every(Boolean);
}

export async function rehearsalReady(order: number) {
  const assets = Array.from({ length: 10 }, (_, i) => 'modulo-' + order + '-repaso-' + i + '.mp3');
  return (await Promise.all(assets.map(available))).every(Boolean);
}
export async function waveformData() {
  const result: Record<string, number[]> = {};
  try {
    const source = resolve('.local', 'curso-media', COURSE_VERSION, 'amplitudes.json');
    const values = isLocalCourse() ? JSON.parse(await readFile(source, 'utf8')) : courseRelease.waves;
    for (const [name, heights] of Object.entries(values)) {
      if (!/^modulo-[0-5]-repaso-[0-9]$/.test(name) || !Array.isArray(heights) || heights.length !== 104)
        continue;
      if (heights.every((height) => Number.isInteger(height) && height >= 0 && height <= 100))
        result[name] = heights;
    }
  } catch {
    return result;
  }
  return result;
}
export async function sheetReady(order: number) {
  return available('modulo-' + order + '.pdf');
}
export async function mediaMetadata(order: number): Promise<ChapterData | null> {
  if (!Number.isInteger(order) || order < 0 || order > 5) return null;
  try {
    const key = 'modulo-' + order;
    const metadata = parseChapters(
      isLocalCourse()
        ? JSON.parse(await readFile(courseFile(key + '.json'), 'utf8'))
        : courseRelease.lessons[order],
      order,
    );
    if (
      !metadata ||
      !(await available(key + '.mp4')) ||
      !(await available(key + '.vtt')) ||
      !(await available(key + '.webp'))
    )
      return null;
    return metadata;
  } catch {
    return null;
  }
}
