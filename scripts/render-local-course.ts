/** Plan the six new lectures from their own speech timing. No archived video or remote I/O. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { webVttCues } from '../src/lib/curso-captions';
import { FILMS } from '../src/lib/curso-films';
import { projects } from '../src/lib/projects';
import { COURSE_VERSION } from '../src/lib/curso-content';
import { SERIES } from '../src/lib/curso-series';

const root = resolve('.local/curso-build/r4'),
  speech = resolve('.local/voz');
const classNum = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 0);
const args = new Set(process.argv.slice(2));
const FPS = 30;
if (process.env.VERCEL || classNum > FILMS.length || COURSE_VERSION !== '2026-12-r4') {
  throw Error('Se requiere la edición r4 y una clase de 1 a 6 en el estudio local.');
}
function exec(program: string, argv: string[]) {
  const result = spawnSync(program, argv, {
    windowsHide: true,
    stdio: 'inherit',
    env: {
      ...process.env,
      PYTHONPATH: resolve(speech, 'lib'),
      NODE_PATH: resolve(speech, 'render/node_modules'),
    },
  });
  if (result.status !== 0)
    throw Error('Fallo en ' + basename(program) + ' ' + (result.error ?? result.status));
}
const json = (name: string, data: unknown) => writeFileSync(name, JSON.stringify(data, null, 2) + '\n');
mkdirSync(root, { recursive: true });
mkdirSync(speech, { recursive: true });
json(resolve(speech, 'films.json'), FILMS);
if (!args.has('--reuse-voice'))
  exec('python', ['scripts/course/voice.py', ...(classNum ? [String(classNum)] : [])]);
exec('python', ['scripts/course/fonts.py']);
type Phrase = { text: string; begin: number; duration: number };
type Wav = { text: string; duration: number; phrases: Phrase[] };
const sec = (f: number) => +(f / FPS).toFixed(5);
for (const [order, chapters] of FILMS.entries()) {
  if (classNum && classNum !== order + 1) continue;
  const subtitles = ['WEBVTT', ''];
  const offsets: number[] = [],
    lines: number[][] = [];
  let cursor = 0;
  const shots = chapters.map((chapter, k) => {
    const still = projects.find((p) => p.id === chapter.project);
    if (!still) throw Error('Falta el proyecto ' + chapter.project);
    const start = cursor;
    offsets.push(sec(start));
    lines.push([]);
    cursor += k ? 31 : 65;
    const takes = chapter.lines.map((line, i) => {
      const filename = order + '-' + k + '-' + i;
      const voice = JSON.parse(readFileSync(resolve(root, filename + '.json'), 'utf8')) as Wav;
      if (voice.text !== line || !existsSync(resolve(root, filename + '.wav')))
        throw Error('Vuelve a sintetizar ' + filename);
      const begin = cursor;
      lines[k].push(sec(begin));
      for (const phr of voice.phrases)
        subtitles.push(...webVttCues(phr.text, begin / FPS + phr.begin, phr.duration));
      const stop = begin + Math.ceil(voice.duration * FPS);
      cursor = stop + (line.endsWith('?') ? 23 : 12);
      return { id: filename, text: line, begin, stop, phrases: voice.phrases };
    });
    cursor += k === 4 ? 62 : 18;
    return {
      start,
      stop: cursor,
      title: chapter.title,
      caption: chapter.caption,
      project: chapter.project,
      still: still.image,
      name: still.name,
      takes,
    };
  });
  // Hold the final card for the fraction of a second needed to end at an exact time.
  const padding = (FPS - (cursor % FPS)) % FPS;
  cursor += padding;
  shots[shots.length - 1].stop = cursor;
  const series = SERIES[order];
  const info = {
    edition: COURSE_VERSION,
    renderer: 'latech-v4',
    voice: 'Piper · DaveFX (es-ES)',
    duration: Math.floor(cursor / FPS),
    offsets,
    lines,
  };
  if (!info.duration || info.offsets.length !== 5) throw Error('Duración o capítulos incompletos');
  const name = 'modulo-' + order;
  json(resolve(root, name + '.plan.json'), {
    fps: FPS,
    order,
    title: series.title,
    skill: series.skill,
    subject: series.subject,
    total: cursor,
    shots,
    padding,
    info,
  });
  writeFileSync(resolve(root, name + '.vtt'), subtitles.join('\n') + '\n');
  console.log(name, info.duration + ' s', cursor + ' fotogramas', info.offsets.join(', '));
  if (args.has('--plan')) continue;
  exec(process.execPath, [
    'scripts/course/render.cjs',
    String(order),
    ...Array.from(args).filter((s) => s.startsWith('--')),
  ]);
}
