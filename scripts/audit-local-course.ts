/** Read-only offline checks of all assets before packaging the private release. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { parseChapters, courseFile } from '../src/lib/curso-media';
import { courseRelease } from '../src/lib/curso-release';
import { FILMS } from '../src/lib/curso-films';
import { COURSE_VERSION } from '../src/lib/curso-content';
import { WORKSHOPS } from '../src/lib/curso-workshop';
import { RECALL } from '../src/lib/curso-recall';

function execute(name: string, args: string[]) {
  const result = spawnSync(name, args, { encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) throw Error('Local ' + name + ' not available or file rejected');
  return result.stdout.trim();
}
function metadata(file: string) {
  return JSON.parse(
    execute('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'stream=codec_name,codec_type,width,height,duration,r_frame_rate:format=duration',
      '-of',
      'json',
      file,
    ]),
  ) as {
    streams: {
      codec_name: string;
      codec_type: string;
      width: number;
      height: number;
      duration: string;
      r_frame_rate: string;
    }[];
    format: { duration: string };
  };
}
const vttTime = (time: string) => time.split(':').reduce((n, value) => n * 60 + Number(value), 0);
const trim = (text: string) => text.replace(/\s+/g, ' ').trim();
async function main() {
  const staged = process.argv.includes('--while-rendering');
  const packaged = process.argv.includes('--release');
  assert.ok(!(staged && packaged), 'An incomplete render is not a release.');
  const paths = new Set<string>();
  const amplitudes = JSON.parse(
    readFileSync(resolve('.local', 'curso-media', COURSE_VERSION, 'amplitudes.json'), 'utf8'),
  );
  const ready: string[] = [];
  let duration = 0;
  let clips = 0;
  let clipDuration = 0;
  let pages = 0;
  let files = 0;
  let size = 0;
  function verify(file: string) {
    const path = courseFile(file);
    const length = statSync(path).size;
    assert.ok(length > 0);
    if (packaged) {
      const row = courseRelease.files[file];
      assert.ok(row && typeof row.path === 'string' && row.path.trim(), file + ' missing in release');
      assert.equal(row.size, length, file + ' size in release');
      assert.ok(!paths.has(row.path), file + ' duplicates another asset');
      paths.add(row.path);
    }
    files++;
    size += length;
    return path;
  }
  for (const [i, film] of FILMS.entries()) {
    const root = 'modulo-' + i;
    const speech = WORKSHOPS[i].dialogue.map((_, k) => root + '-turno-' + k);
    if (i === 1) speech.push(...Array.from({ length: 9 }, (_, k) => root + '-voz-' + k));
    for (let k = 0; k < RECALL[i].length * 2; k++) {
      const basename = root + '-repaso-' + k;
      speech.push(basename);
      assert.equal(amplitudes[basename].length, 104);
      assert.ok(amplitudes[basename].every((y: number) => Number.isInteger(y) && y >= 0 && y <= 100));
      assert.ok(amplitudes[basename].includes(100));
      if (packaged)
        assert.deepEqual(courseRelease.waves[basename], amplitudes[basename], basename + ' waveform');
    }
    for (const clip of speech) {
      const asset = verify(clip + '.mp3');
      const record = metadata(asset);
      assert.equal(record.streams.length, 1, clip);
      assert.equal(record.streams[0].codec_name, 'mp3');
      const seconds = Number(record.format.duration);
      assert.ok(seconds > 0.5 && seconds < 42, clip);
      clipDuration += seconds;
      clips++;
    }
    const sheet = verify(root + '.pdf');
    assert.match(execute('pdfinfo', [sheet]), /Pages:\s+4\b/);
    pages += 4;
    const metadataPath = courseFile(root + '.json');
    const data = existsSync(metadataPath)
      ? parseChapters(JSON.parse(readFileSync(metadataPath, 'utf8')), i)
      : null;
    if (staged && !data) continue;
    assert.ok(data, root);
    if (packaged)
      assert.deepEqual(parseChapters(courseRelease.lessons[i], i), data, root + ' chapter timings');
    const movie = metadata(verify(root + '.mp4'));
    const video = movie.streams.find((stream) => stream.codec_type === 'video');
    const voice = movie.streams.find((stream) => stream.codec_type === 'audio');
    assert.equal(video?.codec_name, 'h264');
    assert.equal(voice?.codec_name, 'aac');
    assert.equal(video.width, 1920);
    assert.equal(video.height, 1080);
    assert.ok(Math.abs(Number(video.duration) - Number(voice.duration)) < 0.2, root + ' image/audio drift');
    assert.ok(Math.abs(Number(movie.format.duration) - data.duration) < 1, root + ' duration metadata');
    const poster = await sharp(verify(root + '.webp')).metadata();
    assert.equal(poster.width, 1920);
    assert.equal(poster.height, 1080);
    const raw = readFileSync(verify(root + '.vtt'), 'utf8')
      .replace(/\r/g, '')
      .trim();
    const [label, ...entries] = raw.split(/\n\n+/);
    assert.equal(label, 'WEBVTT');
    let previousEnd = 0;
    const parts = entries.map((item) => {
      const [stamp, ...lines] = item.split('\n');
      const [from, to] = stamp.split(' --> ').map(vttTime);
      assert.ok(from >= previousEnd && to > from && to <= data.duration + 1, root + ' ' + stamp);
      previousEnd = to;
      assert.ok(lines.length <= 2 && lines.every((line) => line.length <= 38));
      return trim(lines.join(' '));
    });
    const text = film.flatMap((scene) => scene.lines);
    assert.equal(trim(parts.join(' ')), trim(text.join(' ')), root + ' subtitle continuity');
    const marks = entries.map((item) => vttTime(item.split(' --> ')[0]));
    for (const offset of data.lines.flat())
      assert.ok(
        marks.some((time) => Math.abs(time - offset) < 0.05),
        root + ' ' + offset + ' caption offset',
      );
    ready.push(root);
    duration += data.duration;
    console.log(root, data.duration + 's', entries.length + ' cues', text.length + ' transcript lines');
  }
  assert.equal(clips, 95);
  if (!staged) {
    assert.equal(ready.length, 6);
    assert.equal(files, 119);
  }
  if (packaged) {
    assert.equal(courseRelease.lessons.length, ready.length);
    assert.equal(Object.keys(courseRelease.files).length, files);
    assert.equal(paths.size, files);
    assert.ok(Object.keys(courseRelease.waves).length >= 60);
  }
  console.log({
    checkedManifest: packaged,
    edition: COURSE_VERSION,
    lessons: ready.length,
    duration,
    clips,
    clipSeconds: Math.round(clipDuration),
    pages,
    files,
    size,
  });
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
