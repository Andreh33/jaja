/** npx tsx scripts/reflejo-voces.ts CARPETA
 * Import only approved takes. The alias is public, metadata and source names are not.
 * A01.mp3, A01-paco.m4a, A01-paco-2.opus. Same line, alias and take replaces the clip.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceLines } from '../src/components/reflejo/voice-lines';

type Clip = { line: string; voice: string; file: string; subtitle?: string };
const formats: Record<string, string> = {
  m4a: 'mov', mp4: 'mov', aac: 'aac', mp3: 'mp3', wav: 'wav',
  ogg: 'ogg', opus: 'ogg', webm: 'matroska', weba: 'matroska',
};
const lines = new Set<string>(voiceLines.map(({ id }) => id));
const hash = (data: string | Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 16);

export function parseTake(name: string) {
  const match = /^([a-z]\d{2})(?:-([a-z][a-z0-9_]{0,23})(?:-([1-9]\d{0,3}))?)?\.([a-z0-9]+)$/i.exec(name);
  if (!match) throw Error(`Nombre no válido «${name}». Usa A01-paco-1.m4a`);
  const [, id, alias = 'anonimo', take = '1', extension] = match;
  const line = id.toUpperCase(), voice = alias.toLowerCase(), ext = extension.toLowerCase();
  if (!lines.has(line)) throw Error(`Frase desconocida «${line}»`);
  if (!Object.hasOwn(formats, ext)) throw Error(`Formato de audio no admitido «${extension}»`);
  return { line, voice, take, format: formats[ext] };
}

// Remove recording-button delays before normalizing, keeping room for soft
// consonants and the tail of the shout. At 48 kHz mono s16, 1 ms = 96 bytes.
export function trimVoice(pcm: Buffer) {
  const seconds = pcm.length / (48_000 * 2);
  if (seconds < .08 || seconds > 8) throw Error('La toma debe durar entre 0,08 y 8 segundos');
  let peak = 0;
  for (let i = 0; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
  if (peak < 64) throw Error('La toma está en silencio');
  let start = 0, end = pcm.length;
  const threshold = Math.max(32, peak * .02);
  while (Math.abs(pcm.readInt16LE(start)) < threshold) start += 2;
  while (Math.abs(pcm.readInt16LE(end - 2)) < threshold) end -= 2;
  return pcm.subarray(Math.max(0, start - 96 * 50), end + 96 * 140);
}

function transcode(path: string, format: string, output: string) {
  const input = ['-v', 'error', '-protocol_whitelist', 'file', '-format_whitelist', 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,wav,mp3,ogg,aac', '-i', path];
  const options = { timeout: 20_000, windowsHide: true, stdio: 'pipe' as const };
  const probe = JSON.parse(execFileSync('ffprobe', [
    ...input, '-select_streams', 'a:0', '-show_entries', 'stream=codec_name:format=format_name', '-of', 'json',
  ], options).toString());
  if (!probe.streams?.[0]?.codec_name || !probe.format?.format_name.split(',').includes(format)) {
    throw Error('Se esperaba una pista de audio en el formato de la extensión');
  }
  // Count decoded samples. Browser MediaRecorder often omits the duration in WebM.
  const pcm = trimVoice(execFileSync('ffmpeg', [
    '-nostdin', '-xerror', ...input, '-map', '0:a:0', '-t', '8.1', '-ac', '1', '-ar', '48000',
    '-af', 'highpass=f=70', '-f', 's16le', 'pipe:1',
  ], options));
  const seconds = pcm.length / (48_000 * 2);
  // Loudness needs a 400 ms window, even for a gasp. Keep only the original duration.
  execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-f', 's16le', '-ar', '48000', '-ac', '1', '-i', 'pipe:0',
    '-af', 'apad=whole_dur=0.5,loudnorm=I=-17:TP=-2:LRA=9', '-t', String(seconds),
    '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0',
    '-ar', '48000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', output,
  ], { ...options, input: pcm });
}

function readIndex(path: string): Clip[] {
  if (!existsSync(path)) return [];
  const { clips } = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(clips) || clips.some(c => !c || !lines.has(c.line) || typeof c.voice !== 'string' ||
      !/^[a-z][a-z0-9_]{0,23}$/.test(c.voice) || !/^[a-z0-9_-]+\.mp3$/.test(c.file))) {
    throw Error('Revisa el índice de voces existente antes de importar');
  }
  return clips;
}

export function importVoices(folder: string, destination: string) {
  const names = readdirSync(folder, { withFileTypes: true })
    .filter(f => f.isFile() && !f.name.startsWith('.') && Object.hasOwn(formats, extname(f.name).slice(1).toLowerCase()))
    .map(f => f.name).sort();
  if (!names.length) throw Error('No hay archivos de audio compatibles en la carpeta');
  const index = join(destination, 'index.json');
  const previous = readIndex(index);
  const staged = mkdtempSync(join(tmpdir(), 'reflejo-voces-'));
  const additions = new Map<string, Clip>();
  try {
    // Validate and convert the entire batch before making anything public.
    for (const name of names) {
      const { line, voice, take, format } = parseTake(name);
      const key = 'v-' + hash([line, voice, take].join('/')) + '-';
      if (additions.has(key)) throw Error(`Toma duplicada «${name}»`);
      const audio = join(staged, key + '.mp3');
      try {
        transcode(resolve(folder, name), format, audio);
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'Comprueba el audio y FFmpeg';
        throw Error(`Error al importar «${name}». ${detail}`);
      }
      const file = key + hash(readFileSync(audio)) + '.mp3';
      renameSync(audio, join(staged, file));
      additions.set(key, { line, voice, file });
    }
    const replaced = previous.filter(c => {
      const key = /^(v-[a-f0-9]{16}-)[a-f0-9]{16}\.mp3$/.exec(c.file)?.[1];
      return key && additions.has(key);
    });
    // Keep an approved subtitle only when the exact same recording is reimported.
    const subtitles = new Map(replaced.map(c => [c.file, c.subtitle]));
    for (const clip of additions.values()) {
      const subtitle = subtitles.get(clip.file);
      if (subtitle) clip.subtitle = subtitle;
    }
    const clips = previous.filter(c => !replaced.includes(c)).concat([...additions.values()]);
    mkdirSync(destination, { recursive: true });
    for (const { file } of additions.values()) {
      if (!existsSync(join(destination, file))) copyFileSync(join(staged, file), join(destination, file));
    }
    const pending = index + '.' + process.pid + '.tmp';
    writeFileSync(pending, JSON.stringify({ clips }, null, 2) + '\n');
    renameSync(pending, index);
    for (const { file } of replaced) {
      if (!clips.some(c => c.file === file)) rmSync(join(destination, file), { force: true });
    }
    return clips;
  } finally {
    rmSync(staged, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw Error('Uso: npx tsx scripts/reflejo-voces.ts CARPETA');
    const destination = fileURLToPath(new URL('../public/district/reflejo/voces/', import.meta.url));
    const clips = importVoices(process.argv[2], destination);
    console.log(`Voces de Reflejo · ${clips.length} tomas disponibles`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
