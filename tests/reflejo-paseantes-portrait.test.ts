import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BatchedMesh,Group} from 'three';
import {bodyAt} from '../src/components/reflejo/ground';
import {model} from '../src/components/reflejo/paseantes/model';
import {neighbours} from '../src/components/reflejo/paseantes/portrait-plaza';
import {residentModel} from '../src/components/reflejo/paseantes/residents';
import {joint,type Person} from '../src/components/reflejo/paseantes/rig';
import {articulation,portraitIndices,portraitVertices,wardrobe} from '../src/components/reflejo/paseantes/wardrobe';

const cast=()=>neighbours.map((resident,id):Person=>({
 resident,id,scale:1,body:bodyAt(0,0),yaw:0,speed:0,distance:0,look:0,talk:0,stunned:false,
}));

test('Una misma plaza dispone de cuatro niveles y espacio para cualquier primer plano',()=>{
 for(const name of neighbours){
  const stages=[residentModel(name,0),residentModel(name,0,true),residentModel(name,1),residentModel(name,2)];
  assert.ok(stages[0].attributes.position.count<=portraitVertices);
  assert.ok(stages[0].index!.count<=portraitIndices);
  assert.ok(stages[1].index!.count<12000*3);
  for(const [i,g] of stages.entries()){
   if(i)assert.ok(g.index!.count<stages[i-1].index!.count);
   assert.ok(g.attributes.expression.normalized);
   assert.ok(g.attributes.expression.array instanceof Int8Array);
   assert.ok(g.attributes.finish.array.includes(7+neighbours.indexOf(name)));
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
   g.dispose();
  }
 }
});

test('El retrato se reasigna entre vecinos sin repetir sus instancias ni crear otra tanda',()=>{
 const group=new Group(),people=cast(),ward=wardrobe(people,group);
 try{
  for(const p of people)ward.show(p.id,0,false);
  const batch=group.children[0] as BatchedMesh;
  assert.ok(batch instanceof BatchedMesh);
  const ids=people.map(p=>batch.getGeometryIdAt(p.id));
  const allocated=batch.geometry.attributes.position.array;
  let slot=-1;
  for(const id of [1,3,2,0,1]){
   ward.show(id,0,true);
   assert.equal(group.children.length,1);
   assert.equal(batch.geometry.attributes.position.array,allocated);
   if(slot===-1)slot=batch.getGeometryIdAt(id);
   assert.ok(!ids.includes(slot));
   for(const p of people){
    assert.ok(batch.getVisibleAt(p.id));
    assert.equal(batch.getGeometryIdAt(p.id),p.id===id?slot:ids[p.id]);
   }
  }
  ward.show(1,1);
  assert.equal(batch.getGeometryIdAt(1),ids[1]);
  assert.equal(batch.getVisibleAt(1),false);
  ward.show(1,0,true);
  assert.equal(batch.getGeometryIdAt(1),slot);
  for(const p of people)ward.show(p.id,-1);
  assert.ok(group.children.every(c=>!c.visible));
 }finally{ward.dispose()}
 assert.equal(group.children.length,0);
});

test('La amplitud del diálogo grabado tiene prioridad incluso durante las pausas de voz',()=>{
 const p=cast()[0];p.talk=1;p.recording=true;p.voicing=0;
 assert.equal(articulation(p,3),0);
 p.voicing=.61;
 assert.equal(articulation(p,3),articulation(p,15));
 const low=articulation(p,1);p.voicing=1;
 assert.ok(low>0&&low<articulation(p,1));
 p.voicing=0;p.recording=false;
 assert.notEqual(articulation(p,3),articulation(p,5));
 p.stunned=true;
 assert.equal(articulation(p,3),0);
});

test('La flexión de los dedos se guarda sin mover la muñeca ni deformar el teléfono',()=>{
 for(const g of [model(0,0),model(3,0),...neighbours.map(name=>residentModel(name,0))]){
  let curled=0;
  const {joint:bones,position,bend,finish}=g.attributes;
  for(let i=0;i<position.count;i++){
   const j=bones.getX(i);
   if(j!==joint.leftHand&&j!==joint.rightHand)continue;
   assert.equal(bend.getW(i),0);
   if(position.getY(i)>-.09||finish.getX(i)===3||finish.getX(i)===5){
    assert.equal(Math.abs(bend.getY(i)),0);
   }
   if(j===joint.leftHand&&bend.getY(i)>.016)curled++;
  }
  assert.ok(curled>10);
  g.dispose();
 }
});
