import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { openingProgress, openingMs, entranceMs } from '../src/components/reflejo/preload';
import {voicePacks, unpackVoices} from '../src/components/reflejo/voice-packs';
import { voiceBank } from '../src/components/reflejo/voice-bank';
import manifest from '../public/district/reflejo/voces/index.json';

test('La intro móvil y de escritorio usa la mezcla revisada del tren, independiente de los audios sueltos', () => {
  const flight = readFileSync('src/components/reflejo/Flight.tsx', 'utf8');
  const films = Array.from(flight.matchAll(/<source\b[^>]*\bsrc="([^"]+\.mp4)"/g), (match) => match[1]);
  // Both masters were checked against K05/L05. A change to either mix needs
  // a new URL so previously cached video cannot replay a retired recording.
  const approved = [
    'd7cc9673b89ec31e961b1296d7030b52e6988516ef6c700c6c5fe0370b116eac',
    'ceb863a9a238d18cd8add7878b4d16ea4eadbafd84ddc8dcfd464afb2cfe6ae9',
  ];
  assert.equal(films.length, approved.length);
  for (const [i, path] of films.entries()) {
    const digest = createHash('sha256').update(readFileSync('public' + path)).digest('hex');
    assert.equal(digest, approved[i]);
    assert.ok(path.endsWith('-' + digest.slice(0, 12) + '.mp4'));
  }
  for (const id of ['K05', 'L05']) {
    const subtitle = manifest.clips.find((clip) => clip.line === id)?.subtitle;
    assert.ok(subtitle);
    for (const text of subtitle.split(/(?<=\.) /)) assert.ok(flight.includes(text));
  }
});

test('Las tomas descartadas quedan fuera de la precarga y las charlas conservan ambas mitades',()=>{
  const files=voicePacks(manifest.clips).flatMap(pack=>pack.files);
  assert.ok(!files.some(name=>/^v-(108eca7d32d45465|1b54b131f16463ae)-/.test(name)));
  const market=manifest.clips.filter(c=>c.file.startsWith('v-5b11bda1273e701b-'));
  assert.deepEqual(market.map(c=>c.line),['Z46']);
  const pairs=(prefix:string)=>new Set(manifest.clips.filter(c=>c.line.startsWith(prefix)).map(c=>c.line.slice(1)));
  assert.deepEqual(pairs('K'),pairs('L'));
  assert.ok(pairs('K').size>=8);
});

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
    if(path.includes('/batches/'))return {ok:false};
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

test('Los paquetes respetan el orden del catálogo y descartan un índice antiguo o truncado', async t=>{
  const bank=voiceBank(()=>0), groups=voicePacks(manifest.clips);
  const calls:string[]=[];
  const data=(files:string[])=>{
    const header=Buffer.from(JSON.stringify(files.map(file=>[file,8])));
    const out=new ArrayBuffer(4+header.length+files.length*8);
    new DataView(out).setUint32(0,header.length,true);
    new Uint8Array(out,4).set(header);
    return out;
  };
  const names=groups[0].files;
  assert.throws(()=>unpackVoices(data(names),[...names].reverse()));
  assert.throws(()=>unpackVoices(data(names).slice(0,-1),names));
  t.mock.method(globalThis,'fetch',async (path:string)=>{
    calls.push(path);
    const files=groups.find(g=>path.endsWith('/'+g.name))!.files;
    return {ok:true,arrayBuffer:async()=>data(files)};
  });
  let loaded=0;
  await bank.preload(f=>{loaded=f});
  assert.equal(loaded,1);
  assert.equal(calls.length,groups.length);
  const ctx={decodeAudioData:async(data:ArrayBuffer)=>({duration:data.byteLength/8})} as unknown as AudioContext;
  for(const clip of manifest.clips)assert.equal((await bank.load(ctx,clip))?.duration,1);
  assert.equal(calls.length,groups.length);
  bank.reset();
});
