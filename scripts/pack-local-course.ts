/** Recreate the server-only index. Never place the original recordings in Git or public/. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { courseFile, parseChapters } from '../src/lib/curso-media';
import { WORKSHOPS } from '../src/lib/curso-workshop';
import { COURSE_VERSION } from '../src/lib/curso-content';
import { FILMS } from '../src/lib/curso-films';

if (process.env.VERCEL || COURSE_VERSION !== '2026-12-r4') throw Error('Solo para el estudio local r4.');
const files: Record<string, { size: number; path: string; sha256: string }> = {};
const levels = JSON.parse(
  readFileSync(resolve('.local/curso-media', COURSE_VERSION, 'amplitudes.json'), 'utf8'),
);
const waves: Record<string, number[]> = {};
function add(file: string) {
  const contents = readFileSync(courseFile(file));
  const sha256 = createHash('sha256').update(contents).digest('hex');
  if (Object.hasOwn(files, file) || !contents.length) throw Error(file);
  files[file] = { size: contents.length, path: 'academia/r4/' + sha256.slice(0, 24) + '/' + file, sha256 };
}
const lessons = FILMS.map((_, index) => {
  const name = 'modulo-' + index;
  const lesson = JSON.parse(readFileSync(courseFile(name + '.json'), 'utf8'));
  if (!parseChapters(lesson, index)) throw Error('Metadatos incompatibles en ' + name);
  for (const ext of ['mp4', 'webp', 'vtt', 'pdf']) add(name + '.' + ext);
  for (const k of WORKSHOPS[index].dialogue.keys()) add(name + '-turno-' + k + '.mp3');
  if (index === 1) for (let k = 0; k < 9; k++) add(name + '-voz-' + k + '.mp3');
  for (let k = 0; k < 10; k++) {
    const key = name + '-repaso-' + k;
    add(key + '.mp3');
    if (levels[key]?.length !== 104) throw Error(key);
    waves[key] = levels[key];
  }
  return lesson;
});
if (lessons.length !== 6 || Object.keys(files).length !== 119) throw Error('Faltan materiales.');
const manifest = { edition: COURSE_VERSION, lessons, files, waves };
const json = JSON.stringify(manifest, null, 2).replace(/\[\s*\d[\d.,\s]*\]/g, (s) => s.replace(/\s/g, ''));
writeFileSync(resolve('src/lib/curso-release-data.json'), json + '\n');
console.log(manifest.edition, Object.keys(files).length, 'archivos verificados localmente.');
