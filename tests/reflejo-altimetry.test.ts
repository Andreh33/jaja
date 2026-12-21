import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { heightWindow } from '../src/components/reflejo/vega/contours';
import { decodeTerrain, loadTerrain, terrainReady, terrainBounds } from '../src/components/reflejo/vega/altimetry';

const file = readFileSync('public/district/reflejo/vega/terreno-v1.bin');
const buffer = Uint8Array.from(file).buffer;
const decoded = decodeTerrain(buffer);
const cities = [[3469.19, -675.32], [2722.25, 876.75]];

test('Relief scrolls in either direction without moving tiles, keeps the quay flat and resets across towns',async()=>{
  const terrain=await decoded;
  const grid=heightWindow();
  grid.fill(terrain,0,0);
  assert.equal(grid.sample(0,0),terrain.elevation(0,0));
  assert.equal(grid.sample(350,87),grid.sample(0,0));
  assert.ok(Math.abs(grid.sample(618,87)-grid.sample(350,87))<2);
  for(const [x,z] of [[3500,-700],[3700,-400],[3400,-200],[3200,-500],[3400,-700],[6172,3040],[-1000,225]]) {
    const cold=heightWindow();
    assert.ok(grid.fill(terrain,x,z));
    assert.equal(grid.fill(terrain,x+3,z+2),false);
    cold.fill(terrain,x,z);
    assert.deepEqual(grid.texture.image.data,cold.texture.image.data);
    cold.texture.dispose();
  }
  grid.texture.dispose();
});

test('The 15 km radius around both main squares is covered. Points outside return NaN',async()=>{
  const { contains, elevation, slope } = await decoded;
  for(const [x,z] of cities) {
    for(let i=0;i<720;i++) {
      const t = i*Math.PI/360;
      const e = x+15000*Math.cos(t), s = z+15000*Math.sin(t);
      assert.ok(contains(e,s));
      assert.ok(elevation(e,s)>160 && elevation(e,s)<450);
      assert.ok(Number.isFinite(slope(e,s).percent));
    }
  }
  for(const x of [terrainBounds.minX,terrainBounds.maxX])
    for(const z of [terrainBounds.minZ,terrainBounds.maxZ])
      assert.ok(Number.isFinite(elevation(x,z)) && Number.isFinite(slope(x,z).degrees));
  for (const [x,z] of [[-12501,0],[0,16251],[NaN,0],[0,Infinity]]) {
    assert.equal(contains(x,z),false);
    assert.ok(Number.isNaN(elevation(x,z)));
    assert.ok(Number.isNaN(slope(x,z).dx));
  }
  assert.ok(Number.isNaN(slope(0,0,0).degrees));
});

test('Compare independent 2 x 2 IGN WCS queries in EPSG:25830 with the reprojected grid',async()=>{
  const { elevation, slope } = await decoded;
  // Up to 8 cm here because both the bake and the arbitrary game coordinates interpolate.
  for (const [x,z,y] of [
    [3469.19,-675.32,194], [2722.25,876.75,191.9554], [3390,-847,201.8547], [6172,3040,191],
    [-10600,-6250,208.6134], [16600,4525,209.5223],
  ]) assert.ok(Math.abs(elevation(x,z)-y)<.08, String([x,z,elevation(x,z)]));
  const { dx, dz, degrees, percent } = slope(3390,-847);
  assert.ok(dx<-.05 && dz<-.01);
  assert.ok(Math.abs(percent-Math.hypot(dx,dz)*100)<1e-8);
  assert.ok(Math.abs(Math.tan(degrees*Math.PI/180)*100-percent)<1e-8);
  for(const edge of [750,825,5175,5250,5350,5425,7025,7100]) {
    const z = edge<5300 ? -170 : 3140;
    assert.ok(Math.abs(elevation(edge-.001,z)-elevation(edge+.001,z))<.002);
  }
});

test('Compressed and transport-decoded grids read identically. Truncated and mismatched grids fail',async()=>{
  const bytes = Uint8Array.from(gunzipSync(file));
  assert.equal((await decodeTerrain(bytes.buffer)).elevation(6172,3040),191);
  await assert.rejects(decodeTerrain(buffer.slice(0,buffer.byteLength-9)));
  await assert.rejects(decodeTerrain(bytes.buffer.slice(0,64)));
  bytes[10] ^= 1;
  await assert.rejects(decodeTerrain(bytes.buffer));
});

test('Concurrent requests share one download and transient fetch failures are retried',async t=>{
  let count = 0;
  t.mock.method(globalThis,'fetch',async()=>({ok:++count>1,arrayBuffer:async()=>buffer}));
  assert.equal(terrainReady(),undefined);
  await assert.rejects(loadTerrain());
  const [a,b] = await Promise.all([loadTerrain(),loadTerrain()]);
  assert.equal(a,b);
  assert.equal(a,terrainReady());
  assert.equal(count,2);
});

test('The three plazas keep their road grade without double-counting modelled steps', async () => {
  const grid = heightWindow();
  const terrain = await decoded;
  for (const [x, z, y, dx, dz] of [
    [3469.19, -675.32, 193.92, -0.00335, -0.01158],
    [2722.25, 876.75, 191, 0, 0],
    [6172, 3040, 191, 0, 0],
  ]) {
    grid.fill(terrain, x, z);
    for (let u = -16; u <= 16; u += 2)
      for (let v = -16; v <= 16; v += 2)
        assert.ok(Math.abs(grid.sample(x+u, z+v) - (y + dx*u + dz*v)) <= .006);
  }
  grid.texture.dispose();
});
