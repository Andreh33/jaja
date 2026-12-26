import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as T from 'three';
import { linkStreet, streetReflection } from '../src/components/reflejo/vehicles/street-reflection';
import { compressedPaving } from '../src/components/reflejo/vega/paving-compression';

test('El lote móvil de pavimento conserva 2048 × 2048 y doce niveles completos por mapa',()=>{
  const dir='public/district/reflejo/vega/';
  let total=statSync(dir+'basis/basis_transcoder.js').size+statSync(dir+'basis/basis_transcoder.wasm').size;
  let originals=0;
  for(const name of ['asphalt_01','concrete_pavement_02','square_concrete_pavers']){
    const image=readFileSync(dir+name+'_diff_2k.ktx2');
    total+=image.length;
    originals+=statSync(dir+name+'_diff_2k.jpg').size;
    assert.equal(image.toString('hex',0,12),'ab4b5458203230bb0d0a1a0a');
    assert.equal(image.readUInt32LE(20),2048);
    assert.equal(image.readUInt32LE(24),2048);
    assert.equal(image.readUInt32LE(40),12);
    for(let n=0;n<12;n++){
      const offset=80+24*n;
      const first=Number(image.readBigUInt64LE(offset));
      const bytes=Number(image.readBigUInt64LE(offset+8));
      assert.ok(first>0&&bytes>0&&first+bytes<=image.length);
    }
  }
  assert.ok(total<originals*.4);
  assert.equal(compressedPaving(),undefined);
});

test('Los vehículos comparten el perfil de la calle sin cambiarlo ni crear otra captura',()=>{
  const probe=new T.CubeTexture(),profile=new T.DataTexture(),origin=new T.Vector2(2722,876);
  const slot=streetReflection(probe);
  assert.equal(slot.passingWalls.value,null);
  linkStreet(probe,{profile,origin});
  assert.equal(slot,streetReflection(probe));
  assert.equal(slot.passingWalls.value,profile);
  origin.x+=32;
  assert.equal(slot.wallOrigin.value.x,2754);
  profile.dispose();probe.dispose();
});
