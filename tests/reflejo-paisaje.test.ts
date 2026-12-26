import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Mesh, Texture } from 'three';
import { masking } from '../src/components/reflejo/vega/masking';
import { streetscape } from '../src/components/reflejo/vega/after-rain';
import { field, sector, type Valley, type Shell } from '../src/components/reflejo/vega/data';
import { partition } from '../src/components/reflejo/vega/fracture';
import { fountainArc } from '../src/components/reflejo/vega/puebla';
import { linderos } from '../src/components/reflejo/vega/linderos';
import { bankProfile } from '../src/components/reflejo/vega/canchales';
import { decodeTerrain } from '../src/components/reflejo/vega/altimetry';
import type { Rivers } from '../src/components/reflejo/vega/cauces';
import { bushes, field as hunt } from '../src/components/reflejo/hunt/field';
import { plots } from '../src/components/reflejo/farm/land';
import { depot } from '../src/components/reflejo/vehicles/depot-site';
import { strip } from '../src/components/reflejo/vehicles/practice';
import { occupiedLand } from '../src/components/reflejo/vega/resguardos';

const root='public/district/reflejo/vega/';
const data:Valley=JSON.parse(readFileSync(root+'valle.json','utf8'));

test('Puebla · cada uno de los 24 caños describe una parábola y cae dentro del vaso',()=>{
  const flows=new Set<number>();
  for(let i=0;i<24;i++) {
    const {point,height,flow,landing}=fountainArc(i);
    const [x,y,z]=point(1);
    flows.add(flow);
    assert.ok(Math.abs(y-.563)<1e-8);
    assert.ok(Math.abs(Math.hypot(x,z)-landing)<1e-8);
    assert.ok(landing>.64 && landing<.94);
    assert.ok(height>(i%2?.87:1.55));
    assert.ok(point(.5)[1]>point(.25)[1]);
    assert.ok(point(.5)[1]>point(.75)[1]);
  }
  assert.equal(flows.size,24);
});

test('Ronda del Valle · la frutería conserva su alzado lejano y la persiana cambia sin reemplazar el lote',()=>{
  for(const mobile of [true,false]){
    const shop=linderos(data,mobile,new Texture()).find(g=>g.name.includes('fruter'))!;
    const mesh=shop.children.find(g=>g instanceof Mesh) as Mesh;
    const geo=mesh.geometry, pos=geo.getAttribute('position');
    const full=geo.drawRange.count;
    const opened=pos.array.slice();
    shop.userData.silhouette(false);
    assert.equal(geo.drawRange.start,full);
    assert.ok(geo.drawRange.count>0 && geo.drawRange.count<full/3);
    shop.userData.silhouette(true);
    shop.userData.tick(2,.92);
    assert.equal(mesh.geometry,geo);
    assert.ok(opened.some((v:number,i:number)=>v!==pos.array[i]));
    shop.userData.tick(3,.01);
    assert.deepEqual(pos.array,opened);
  }
});

test('Lluvia · una rotura posterior actualiza el perfil sin mover la cámara y reparar lo restaura',()=>{
  const row:Shell=[610,0,0,2,0,[4],[99500,20000,100500,20000,100500,20900,99500,20900],
    [0,2,1,0,3,2],[[0,-1]]];
  const home:Valley={...data,tiles:{[sector(field(1000),field(200))]:[[row],[]]}};
  const masks=masking(), shadow=streetscape(home,undefined,masks);
  const plan=partition(row,0),gone=new Set<number>();
  const scar={plan,state:{gone,roof:false,tiltX:0,tiltZ:0},hits:new Set<number>()};
  function height(){
    shadow.update(1000,200);
    const bytes=shadow.profile.image.data!;
    let h=0;
    for(let i=3;i<bytes.length;i+=4)h+=bytes[i];
    return h;
  }
  const whole=height();
  masks.set(0,true);
  shadow.damage(0,scar);
  const partial=height();
  assert.ok(partial>0 && partial<whole);
  for(const cell of plan.cells)gone.add(cell.key);
  shadow.damage(0,scar);
  assert.ok(height()<partial);
  masks.set(0,false);
  shadow.damage(0);
  assert.equal(height(),whole);
  shadow.dispose();
});

test('Los Canchales · la orilla y las islas corresponden al contorno, en las dos calidades',async()=>{
  const rivers:Rivers=JSON.parse(readFileSync(root+'terreno-v1-cauces.json','utf8'));
  const lake=rivers.rows.find(row=>rivers.names[row[0]]==='Embalse de los Canchales')!;
  const binary=readFileSync(root+'terreno-v1.bin');
  const terrain=await decodeTerrain(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength));
  for(const mobile of [true,false]){
    const geo=bankProfile(lake,terrain,mobile);
    const pos=geo.getAttribute('position');
    assert.ok(pos.array.every(Number.isFinite));
    assert.equal(geo.index!.count,pos.count/4*18);
    let i=0;
    for(const xy of [lake[3],...(lake[4]??[])]){
      assert.ok(Math.hypot(pos.getX(i)-xy[0]/10,pos.getZ(i)-xy[1]/10)<.24);
      for(let j=0;j<xy.length;j+=2){
        const k=(j+2)%xy.length;
        i+=4*Math.ceil(Math.hypot(xy[k]-xy[j],xy[k+1]-xy[j+1])/(mobile?180:110));
      }
    }
    assert.equal(pos.count,i);
    geo.dispose();
  }
});

test('El coto deja libres los dos accesos al salto y el follaje evita depósitos y parcelas',()=>{
  for(const plot of plots)for(const [x,z] of plot.centers)assert.ok(occupiedLand(x+44,z-29,0));
  assert.ok(occupiedLand(depot.x+10,depot.z-10,0));
  assert.ok(occupiedLand(strip.x,strip.z+strip.half,0));
  const cover=bushes(1);
  assert.equal(cover.length,38);
  for(const p of cover)assert.equal(occupiedLand(p.x,p.z,2),false);
  const animals=hunt(1,()=>0);
  for(let t=0;t<109;t+=.1)
    for(const p of animals.step(t,0,depot,false))
      if(!p.hidden)assert.equal(occupiedLand(p.x,p.z,1),false);
});
