import assert from 'node:assert/strict';
import test from 'node:test';
import { zipSync } from 'fflate';
import { readVoicePreview } from '../src/components/reflejo/voice-preview';

const audio = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 5, 6, 7]);
function booth(names: string[], level: 0 | 6 = 0) {
  const zip = zipSync(Object.fromEntries(names.map(name => [name, audio])), { level });
  return new File([zip], 'reflejo-grupo.zip');
}

test('Several booth archives and loose takes can be previewed entirely in memory', async () => {
  const selected = [
    booth(['A01-paco-1.webm', 'A01-paco-2.webm']),
    booth(['K03-ana_2-1.m4a']),
    new File([audio], 'L03.ogg'),
  ];
  const takes = await readVoicePreview(selected);
  assert.deepEqual(takes.map(({ line, voice, file }) => [line, voice, file]), [
    ['A01', 'paco', 'A01-paco-1.webm'], ['A01', 'paco', 'A01-paco-2.webm'],
    ['K03', 'ana_2', 'K03-ana_2-1.m4a'], ['L03', 'anonimo', 'L03.ogg'],
  ]);
  for (const take of takes) assert.deepEqual(take.bytes, audio);
});

test('Invalid names, paths, unknown lines and duplicate aliases/takes fail as one batch', async () => {
  for (const name of ['../A01.wav', '/A01.mp3', 'dir\\A01.opus', 'A01-1.ogg', 'A01-paco-0.m4a', 'A01.zip', 'A01.mp3.exe']) {
    await assert.rejects(readVoicePreview([booth(['B01.wav', name])]), /nombres/);
  }
  await assert.rejects(readVoicePreview([booth(['Z99.webm'])]), /guion/);
  await assert.rejects(readVoicePreview([booth(['A01.wav']), booth(['a01-anonimo-1.opus'])]), /repetida/);
  await assert.rejects(readVoicePreview([booth(['A01-paco.webm']), new File([audio], 'A01-Paco-1.mp3')]), /repetida/);
});

test('Only STORE archives are accepted and corrupt or empty selections show a Spanish error', async () => {
  await assert.rejects(readVoicePreview([booth(['A01.webm'], 6)]), /comprimir/);
  await assert.rejects(readVoicePreview([new File(['broken'], 'bad.zip')]), /leer/);
  await assert.rejects(readVoicePreview([booth([])]), /no contiene/);
  await assert.rejects(readVoicePreview([new File([], 'A01.ogg')]), /vacía/);
  await assert.rejects(readVoicePreview([]), /Elige/);
});

test('Phone memory limits apply both to the selection and to individual archive entries', async () => {
  const names = Array.from({ length: 641 }, (_, i) => `B01-ana-${i + 1}.webm`);
  assert.equal((await readVoicePreview([booth(names.slice(1))])).length,640);
  await assert.rejects(readVoicePreview([booth(names)]), /640 tomas/);
  const huge = new Uint8Array(2 * 1024 * 1024 + 1);
  const tooBig = new File([huge], 'A01.mp3');
  await assert.rejects(readVoicePreview([tooBig]), /2 MB/);
  await assert.rejects(readVoicePreview(Array(24).fill(tooBig)), /48 MB/);
  const zip = zipSync({ 'A01.webm': huge }, { level: 0 });
  await assert.rejects(readVoicePreview([new File([zip], 'reflejo.zip')]), /2 MB/);
});
