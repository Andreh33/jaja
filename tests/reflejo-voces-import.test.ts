import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { importVoices, parseTake, trimVoice } from '../scripts/reflejo-voces';
import { voiceLines } from '../src/components/reflejo/voice-lines';

const id = voiceLines[0].id;
test('Takes match the script, default to anonymous, and accept phone and browser formats', () => {
  assert.deepEqual(parseTake(`${id}.mp3`), { line: id, voice: 'anonimo', take: '1', format: 'mp3' });
  assert.deepEqual(parseTake(`${id.toLowerCase()}-Paco-2.M4A`), { line: id, voice: 'paco', take: '2', format: 'mov' });
  for (const ext of ['opus', 'weba', 'webm', 'm4a', 'aac', 'mp4', 'ogg', 'wav']) {
    assert.equal(parseTake(`${id}-paco.${ext}`).voice, 'paco');
  }
  for (const name of ['../' + id + '.wav', id + '-Tío Pepe.wav', id + '-1.wav', id + '-paco-0.wav', id + '.exe']) {
    assert.throws(() => parseTake(name));
  }
  assert.throws(() => parseTake('Z99.wav'), /desconocida/);
});

test('A shouted warning keeps the start of the word and loses dead air at either end', () => {
  const pcm = Buffer.alloc(96 * 1000);
  pcm.writeInt16LE(-23000, 96 * 430);
  pcm.writeInt16LE(3200, 96 * 560);
  const voice = trimVoice(pcm);
  assert.equal(voice.readInt16LE(96 * 50), -23000);
  assert.equal(voice.length, 96 * (50 + 130 + 140) + 2);
});

const hasFFmpeg = ['ffmpeg', 'ffprobe'].every(tool => spawnSync(tool, ['-version'], { windowsHide: true }).status === 0);
const generate = (file: string, duration: number, frequency = 850) =>
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'lavfi', '-i',
    `sine=frequency=${frequency}:duration=${duration}`, '-ac', '2', '-metadata', 'artist=private-tag', file], { windowsHide: true });

test('FFmpeg imports approved takes, strips metadata and replaces only the selected variant', { skip: !hasFFmpeg }, t => {
  const dir = mkdtempSync(join(tmpdir(), 'reflejo-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, 'input'), output = join(dir, 'output');
  mkdirSync(input);
  const first = join(input, id + '-paco.m4a'), second = join(input, id + '-paco-2.webm');
  generate(first, .7);
  generate(second, .2);
  const before = importVoices(input, output);
  assert.equal(before.length, 2);
  assert.deepEqual(JSON.parse(readFileSync(join(output, 'index.json'), 'utf8')), { clips: before });
  for (const clip of before) {
    assert.equal(clip.line, id);
    assert.equal(clip.voice, 'paco');
    assert.match(clip.file, /^v-[a-f0-9]{16}-[a-f0-9]{16}\.mp3$/);
    const file = join(output, clip.file);
    const details = execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { windowsHide: true }).toString();
    const { streams, format } = JSON.parse(details);
    assert.equal(streams.length, 1);
    assert.equal(streams[0].codec_name, 'mp3');
    assert.equal(streams[0].channels, 1);
    assert.ok(+format.duration > .15 && +format.duration < .8);
    assert.ok(!details.includes('private-tag'));
  }
  rmSync(second);
  generate(first, .4, 420);
  const after = importVoices(input, output);
  assert.equal(after.length, 2);
  assert.equal(before.filter(b => after.some(a => a.file === b.file)).length, 1);
  assert.deepEqual(readdirSync(output).sort(), ['index.json', ...after.map(c => c.file)].sort());
  assert.deepEqual(importVoices(input, output), after);
});

test('Duplicate, overlong, silent and invalid clips fail before writing the batch', { skip: !hasFFmpeg }, t => {
  const dir = mkdtempSync(join(tmpdir(), 'reflejo-fail-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const output = join(dir, 'output');
  const first = join(dir, id + '.wav'), other = join(dir, id + '-paco.wav');
  generate(first, .5);
  const duplicate = join(dir, id + '-anonimo-1.wav');
  writeFileSync(duplicate, readFileSync(first));
  assert.throws(() => importVoices(dir, output), /duplicada/);
  rmSync(duplicate);
  generate(other, 8.3);
  assert.throws(() => importVoices(dir, output), /8 segundos/);
  generate(other, .5, 0);
  assert.throws(() => importVoices(dir, output), /silencio/);
  writeFileSync(other, 'invalid');
  assert.throws(() => importVoices(dir, output), /Error al importar/);
  assert.ok(!existsSync(output));
});
