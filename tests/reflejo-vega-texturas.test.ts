import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { Texture, TextureLoader, NoColorSpace, SRGBColorSpace } from 'three';
import { paving } from '../src/components/reflejo/vega/paving';
import { atlas } from '../src/components/reflejo/surfaces';

function requests(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElementNS() {} } });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'document', prior);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  const calls: { url: string; texture: Texture; ok(): void; fail(): void }[] = [];
  const load: TextureLoader['load'] = (url, success, _, error) => {
    const texture = new Texture<HTMLImageElement>();
    calls.push({ url, texture, ok: () => success?.(texture), fail: () => error?.(new Error('offline')) });
    return texture;
  };
  t.mock.method(TextureLoader.prototype, 'load', load);
  return calls;
}

test('street and wall colour and relief become usable separately, including out of order', t => {
  const calls = requests(t);
  const p = paving();
  p.load();
  p.load();
  assert.equal(calls.length, 10);
  calls[1].ok();
  calls[7].ok();
  calls[3].ok();
  calls[8].ok();
  assert.equal(p.amount.value, 2 | 8);
  assert.equal(p.faces.value, 2 | 4);
  assert.equal(p.cement.value, calls[1].texture);
  assert.equal(p.granite.value.colorSpace, SRGBColorSpace);
  assert.equal(p.limeN.value.colorSpace, NoColorSpace);
  calls[0].fail();
  calls[9].fail();
  for (const i of [2, 4, 5, 6]) calls[i].ok();
  assert.equal(p.amount.value, 62);
  assert.equal(p.faces.value, 7);
  assert.equal(calls.length, 10);
  t.mock.timers.tick(5000);
  assert.deepEqual(calls.slice(10).map(c => c.url), [calls[0].url, calls[9].url]);
  calls[10].ok();
  calls[11].fail();
  t.mock.timers.tick(5000);
  assert.equal(calls.length, 12);
  assert.equal(p.amount.value, 63);
  assert.equal(p.faces.value, 7);
  assert.equal(p.asphalt.value, calls[10].texture);
  p.dispose();
});

test('En móvil solo dos mapas ocupan la cola y cada fotograma publica uno', t => {
  const calls=requests(t);
  const p=paving({parallel:2});
  p.load();
  assert.equal(calls.length,2);
  calls[1].ok();calls[0].ok();
  assert.equal(calls.length,2);
  assert.equal(p.amount.value,0);
  p.stepFilter();
  assert.equal(calls.length,3);
  assert.equal(p.amount.value,2);
  calls[2].fail();
  assert.equal(calls.length,4);
  t.mock.timers.tick(5000);
  assert.equal(calls.length,4);
  p.stepFilter();
  assert.equal(p.amount.value,3);
  for(let n=3;n<11;n++){
    assert.ok(calls.length<=n+2);
    calls[n].ok();p.stepFilter();
  }
  assert.equal(calls[10].url,calls[2].url);
  assert.equal(p.ready(),true);
  assert.equal(p.amount.value,63);
  assert.equal(p.faces.value,15);
  p.dispose();
});

test('Al salir se descartan el mapa pendiente de subida y la petición que sigue en vuelo', t => {
  const calls=requests(t);
  const p=paving({parallel:2});
  p.load();
  const releases=calls.map(c=>t.mock.method(c.texture,'dispose'));
  calls[0].ok();
  p.dispose();
  calls[1].ok();p.stepFilter();
  assert.deepEqual(releases.map(x=>x.mock.callCount()),[1,1]);
  assert.equal(calls.length,2);
  assert.equal(p.amount.value,0);
});

test('8K reuses the loaded maps and changes at most one filter per frame', t => {
  const calls = requests(t);
  const p = paving();
  p.graphics(true);
  p.load();
  calls[3].ok();
  calls[1].ok();
  assert.equal(p.cinema.value, 1);
  assert.equal(p.asphaltN.value.anisotropy, 8);
  p.graphics(false);
  p.stepFilter();
  assert.equal(p.asphaltN.value.anisotropy, 4);
  assert.equal(p.cement.value.anisotropy, 8);
  calls[6].ok();
  assert.equal(p.lime.value.anisotropy, 4);
  p.graphics(true);
  p.stepFilter();
  assert.equal(p.asphaltN.value.anisotropy, 8);
  p.stepFilter();
  assert.equal(p.lime.value.anisotropy, 8);
  p.graphics(false);
  for (let i=0; i<10; i++) p.stepFilter();
  assert.equal(p.cinema.value, 0);
  assert.equal(p.cement.value.anisotropy, 4);
  assert.equal(p.lime.value.anisotropy, 4);
  assert.equal(calls.length, 10);
  p.dispose();
});

test('only the smallest fallback atlas is retried and the other sheet stays available', t => {
  const calls = requests(t);
  const a = atlas(4096);
  calls[0].fail();
  calls[1].ok();
  calls[2].fail();
  assert.equal(a.heightActive.value, 1);
  assert.equal(a.active.value, 0);
  assert.equal(calls.length, 3);
  t.mock.timers.tick(5000);
  assert.deepEqual(calls.map(c => c.url.split('/').pop()), [
    'materiales-4k.webp', 'relieve-2k.webp', 'materiales-2k.webp', 'materiales-2k.webp',
  ]);
  calls[3].ok();
  assert.equal(a.active.value, 1);
  assert.equal(a.albedo.value, calls[3].texture);
  assert.equal(a.normalSheet.value, calls[1].texture);
  a.dispose();
});

test('leaving the scene cancels retries and releases textures that arrive late', t => {
  const calls = requests(t);
  const a = atlas(2048);
  const p = paving();
  p.load();
  calls[0].fail();
  calls[2].fail();
  a.dispose();
  p.dispose();
  for (const call of [calls[1], calls[3]]) {
    const release = t.mock.method(call.texture, 'dispose');
    call.ok();
    assert.equal(release.mock.callCount(), 1);
  }
  t.mock.timers.tick(5000);
  assert.equal(calls.length, 12);
  assert.equal(a.heightActive.value, 0);
  assert.equal(p.amount.value, 0);
});

test('En iOS sin transcodificador se conserva el atlas de base en vez de abrir tres JPEG de 2K', t=>{
  const calls=requests(t);
  const p=paving({parallel:1,compact:true});
  p.load();
  for(let i=0;i<7;i++){
    assert.equal(calls.length,i+1);
    assert.doesNotMatch(calls[i].url,/_2k\.jpg$/);
    calls[i].ok();
    p.stepFilter();
  }
  assert.equal(p.ready(),true);
  assert.equal(p.amount.value,56);
  assert.equal(p.faces.value,15);
  p.dispose();
});
