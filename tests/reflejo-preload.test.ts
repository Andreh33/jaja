import test from 'node:test';
import assert from 'node:assert/strict';
import { openingProgress, openingMs, entranceMs } from '../src/components/reflejo/preload';
import { voiceBank } from '../src/components/reflejo/voice-bank';
import manifest from '../public/district/reflejo/voces/index.json';

test('La precarga exige 30 s y la escena real, con margen para archivos opcionales', () => {
  assert.equal(openingMs, 30_000);
  assert.equal(entranceMs, 3_000);
  assert.equal(openingProgress(29_999, 1, 1, 1, true).ready, false);
  assert.equal(openingProgress(30_000, 1, 1, 1, true).ready, true);
  assert.equal(openingProgress(30_000, 1, 1, 1, false).ready, false);
  assert.equal(openingProgress(32_000, 1, .9, 1, true).ready, false);
  assert.deepEqual(openingProgress(38_000, 1, .88, 1, false), {fraction: 1, ready: true});
  assert.equal(openingProgress(70_000, .99, 1, 1, true).ready, false);
});

test('Precarga pública acotada, copia para el decodificador y ensayo privado sin red', async t => {
  const bank=voiceBank(()=>0);
  let live=0, peak=0, calls=0, progress=0;
  t.mock.method(globalThis,'fetch',async (path:string) => {
    assert.match(path,/^\/district\/reflejo\/voces\/v-[\da-f-]+\.mp3$/);
    calls++; live++; peak=Math.max(peak,live);
    await new Promise(resolve=>setImmediate(resolve));
    live--;
    return {ok:true,arrayBuffer:async()=>new ArrayBuffer(16)};
  });
  await bank.preload(f=>{assert.ok(f>=progress);progress=f},3);
  assert.equal(peak,3);
  assert.equal(progress,1);
  assert.equal(calls,manifest.clips.length);
  const ctx={decodeAudioData:async(data:ArrayBuffer)=>{
    assert.equal(data.byteLength,16);
    structuredClone(data,{transfer:[data]});
    return {duration:2};
  }} as unknown as AudioContext;
  for(const clip of [...manifest.clips.slice(0,16),manifest.clips[0]]){
    assert.equal((await bank.load(ctx,clip))?.duration,2);
  }
  bank.preview([{line:'Z24',voice:'ana',bytes:new Uint8Array(16),file:'Z24-ana-1.wav'}]);
  await bank.preload(()=>{});
  assert.equal(calls,manifest.clips.length);
  bank.reset();
});
