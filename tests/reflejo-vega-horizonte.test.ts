import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { field, sector, survey, outerLanes, type Valley, type Shell } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { alignStreets } from '../src/components/reflejo/vega/replanteo';
import { partition } from '../src/components/reflejo/vega/fracture';
import { masking } from '../src/components/reflejo/vega/masking';
import { distantTown } from '../src/components/reflejo/vega/distant';
import { townShade } from '../src/components/reflejo/vega/town-shade';

function parcel() {
  const row: Shell = [
    680, 0, 0, 2, 11, [4],
    [369000,-70000,370000,-70000,370000,-69000,369000,-69000],
    [0,1,2,0,2,3], [[0,-1]],
  ];
  const tile = sector(field(3695),field(-695));
  const data: Valley = {
    squares: [], tiles: { [tile]: [[row],[]] }, places: [], names: [], streets: [], network: [], plazas: [],
  };
  return { row, tile, data };
}

test('A streamed street and its horizon never draw the same parcel, even after damage or a reset', () => {
  const { row, tile, data } = parcel();
  const root = new T.Group(), near = new Map<number, unknown>();
  const horizon = distantTown(root,data,false,near,[]);
  const profile = () => root.children[0].children.find(o => o.name.startsWith('Perfil')) as T.Mesh|undefined;
  const advance = (revision:number) => horizon.update(3300,-695,'balanced',revision,Infinity);
  assert.equal(advance(0),780);
  const parcelMesh = profile();
  assert.ok(parcelMesh);
  let disposed = false;
  parcelMesh.geometry.addEventListener('dispose',() => {disposed=true;});
  near.set(tile,true);
  advance(1);
  assert.equal(profile(),undefined);
  assert.ok(disposed);

  const plan = partition(row,9000);
  const gone = new Set(plan.cells.map(c=>c.key));
  horizon.damage(row[4],{plan,hits:new Set(),state:{gone,roof:true,tiltX:0,tiltZ:0}},tile);
  near.delete(tile);
  advance(2);
  assert.equal(profile(),undefined);
  horizon.damage(row[4],undefined,tile);
  advance(2);
  assert.ok(profile());
  assert.equal(horizon.update(0,0,'balanced',2,Infinity),0);
  assert.equal(profile(),undefined);
  horizon.dispose();
  assert.equal(root.children.length,0);
});

test('Mid-range shade follows a destroyed building, stays world aligned and yields to performance mode', () => {
  const { row, data } = parcel();
  const masks = masking();
  const shade = townShade(data,masks);
  shade.update(3695,-695,true);
  const {origin,texture} = shade;
  assert.equal(origin.z,1);
  const sample = () => texture.image.data![512*Math.floor((-695-origin.y)/1.5)+Math.floor((3695-origin.x)/1.5)];
  assert.equal(sample(),41);
  const version = texture.version;
  shade.update(3705,-695,true);
  assert.equal(texture.version,version);
  masks.set(row[4],true);
  shade.damage(row,true);
  assert.equal(sample(),0);
  shade.update(3790,-695,true);
  assert.equal(sample(),0);
  masks.set(row[4],false);
  shade.damage(row,false);
  assert.equal(sample(),41);
  shade.update(3790,-695,false);
  assert.equal(origin.z,0);
  shade.dispose();
});

test('Montijo and Puebla use compressed, frustum-culled horizon batches on both device profiles', () => {
  const load = (name:string) => JSON.parse(readFileSync('public/district/reflejo/vega/'+name+'.json','utf8'));
  const data: Valley = load('valle');
  survey(data,load('alturas-v1'));
  outerLanes(data,load('vias-v1'));
  supplement(data);
  alignStreets(data);
  for (const mobile of [false,true]) for (const {arrival:[x,z]} of data.plazas.slice(0,2)) {
    const near = new Map<number, unknown>(), root = new T.Group();
    for (let i=field(x-400); i<=field(x+400); i++) for (let j=field(z-400); j<=field(z+400); j++) {
      if (Math.hypot((i+.5)*80-x,(j+.5)*80-z)<(mobile?311:360)) near.set(sector(i,j),true);
    }
    const horizon = distantTown(root,data,mobile,near,[]);
    let reach = 0;
    for (let i=0;i<80;i++) reach=horizon.update(x,z,'balanced',1,Infinity);
    assert.equal(reach,mobile?500:780);
    let bytes = 0, batches = 0;
    root.traverseVisible(mesh=>{
      if (!(mesh instanceof T.Mesh)) return;
      const geometry: T.BufferGeometry = mesh.geometry;
      const {position,color} = geometry.attributes;
      assert.ok(mesh.frustumCulled && geometry.boundingSphere);
      assert.ok(position.array instanceof Int16Array);
      assert.ok(color.normalized && color.array instanceof Uint8Array);
      assert.equal(position.count,color.count);
      assert.ok(geometry.index && geometry.index.count>0);
      bytes += geometry.index.array.byteLength + color.array.byteLength + position.array.byteLength;
      batches++;
    });
    assert.ok(bytes>0 && bytes<(mobile?2:3)*1024*1024, `Horizon buffers: ${bytes} bytes`);
    assert.ok(batches>0 && batches<(mobile?40:65), `Horizon sectors: ${batches}`);
    // Drop a whole set of near tiles at once with no spare frame time.
    // Streaming must not shrink the fog radius during normal travel.
    near.clear();
    assert.equal(horizon.update(x+25,z,'balanced',2,0),reach);
    for (let i=0;i<80;i++) reach=horizon.update(x,z,'performance',1,Infinity);
    assert.equal(reach,mobile?420:620);
    horizon.dispose();
  }
});
