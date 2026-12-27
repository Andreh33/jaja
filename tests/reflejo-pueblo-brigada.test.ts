import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {Mesh,Scene,SkinnedMesh} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {field,sector,type Valley,type Shell} from '../src/components/reflejo/vega/data';
import {foundations} from '../src/components/reflejo/vega/solid';
import {demolition} from '../src/components/reflejo/vega/demolition';
import {masking} from '../src/components/reflejo/vega/masking';
import {brigada,locate} from '../src/components/reflejo/pueblo/brigada';
import {obras} from '../src/components/reflejo/pueblo/obras';

const v:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const tile=sector(field(1000),field(200));
function setup(){
 const rows:Shell[]=[0,1].map(id=>[610,0,0,2,id,[4],
  [99500,20000,100500,20000,100500,20900,99500,20900].map((n,i)=>i%2?n:n+id*1100),[0,2,1,0,3,2],[[0,-1]]]);
 const data:Valley={...v,tiles:{[tile]:[rows,[]]}};
 const ground=new Ground([]),fixtures=foundations(data,ground),body=bodyAt(1000,196);
 const houses=demolition(data,fixtures,masking(),{render(){},remove(){},update(){},dispose(){}});
 fixtures.focus(body.x,body.z);houses.mount(tile);
 const [first,other]=houses.index.starts;
 const damage=new Set([first+1,other+1]);
 houses.sync(damage,true);
 const messages:string[]=[],scene=new Scene();
 const valley:Parameters<typeof brigada>[3]={
  damage,ambient:()=>[],sites:houses.sites,workPending:houses.current,
  reconstruct(scar){
   if(!houses.rebuild(scar))return false;
   for(const hit of scar.hits)damage.delete(hit);
   return true;
  },
 };
 const crew=brigada(scene,ground,body,valley,false,text=>messages.push(text),()=>messages.push('sound'));
 const step=(seconds:number,solo=true,available=true)=>{
  for(let i=0;i<seconds*20;i++)crew.update(.05,solo,available);
 };
 return {ground,body,damage,houses,first,other,crew,valley,step,messages,dispose(){crew.dispose();fixtures.dispose()}};
}
test('La brigada ofrece solo la fachada cercana en solitario y espera confirmación',()=>{
 const s=setup();
 try{
  s.step(2,false);
  assert.equal(s.crew.panel(),undefined);
  assert.equal(s.crew.action(),false);
  s.step(2,true,false);
  assert.equal(s.crew.panel(),undefined);
  s.step(21);
  assert.equal(s.crew.panel()?.button,'Reconstruir');
  assert.equal(s.damage.size,2);
  assert.equal(s.crew.action(),true);
  s.step(10);
  assert.ok(s.crew.panel()?.count?.endsWith('%'));
  assert.equal(s.damage.size,2);
  s.step(6);
  assert.deepEqual([...s.damage],[s.other+1]);
  assert.ok(s.messages.includes('sound'));
  assert.equal(s.houses.sites(1000,196,20).length,1);
 }finally{s.dispose()}
});
test('Una nueva rotura, cambiar de sala o descargar el barrio invalidan la orden',()=>{
 const s=setup();
 try{
  const prior=locate(s.body,s.ground,s.valley.sites(1000,196,15))!;
  assert.ok(prior);
  assert.ok(prior.z<200);
  s.step(2);assert.ok(s.crew.action());
  s.step(11);
  s.damage.add(s.first+2);s.houses.sync(s.damage,true);
  s.step(12);
  assert.equal(s.valley.reconstruct(prior.scar),false);
  assert.equal(s.damage.size,3);
  assert.ok(s.crew.action());
  s.step(1,false);s.step(16);
  assert.equal(s.damage.size,3);
  assert.ok(s.crew.action());
  s.houses.unload(tile);s.step(16);
  assert.equal(s.damage.size,3);
  assert.equal(s.crew.panel(),undefined);
 }finally{s.dispose()}
});
test('La obra espera si la finca la ocupa un jugador o un vehículo',()=>{
 const s=setup();
 try{
  s.step(2);assert.ok(s.crew.action());
  s.body.z=204;
  s.step(18);
  assert.match(s.crew.panel()!.hint,/Sal/);
  s.body.z=195;
  s.valley.ambient=()=>[{x:1000,z:205,y:0,w:2,d:4}] as ReturnType<typeof s.valley.ambient>;
  s.step(18);
  assert.match(s.crew.panel()!.hint,/vehículo/);
  assert.equal(s.damage.size,2);
  s.valley.ambient=()=>[];s.step(16);
  assert.equal(s.damage.size,1);
 }finally{s.dispose()}
});
test('Dos operarios articulados y hormigonera animada con recursos reciclables',()=>{
 const s=setup();
 try{
  const site=locate(s.body,s.ground,s.valley.sites(1000,196,15))!;
  assert.ok(site);
  for(const mobile of [false,true]){
   const scene=new Scene(),view=obras(scene,mobile);
   view.update(site,false,0,1);
   const roll=scene.getObjectByName('Cuba de amasado')!;
   const start=roll.rotation.y;
   let draws=0,people=0;
   scene.traverse(o=>{if(o instanceof Mesh)draws++;if(o instanceof SkinnedMesh)people++});
   assert.equal(people,2);assert.ok(draws<=9);
   view.update(site,true,.42,3);
   assert.notEqual(roll.rotation.y,start);
   view.hide();assert.equal(scene.children[0].visible,false);
   view.dispose();assert.equal(scene.children.length,0);
  }
 }finally{s.dispose()}
});
