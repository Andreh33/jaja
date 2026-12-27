import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Mesh,Scene} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {foundations} from '../src/components/reflejo/vega/solid';
import type {Valley} from '../src/components/reflejo/vega/data';
import {fairFixtures,feriaPlace,world,games} from '../src/components/reflejo/fiesta/site';
import {hospital,hospitalDeCampana,hospitalFixtures,pitch,beds,van,desk} from '../src/components/reflejo/emergencias/hospital';

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const relative=(x:number,z:number,y=.05)=>bodyAt(pitch.x+x,pitch.z+z,y);
function setup(mobile=false){
 const scene=new Scene(),ground=new Ground([]),body=bodyAt(hospital.x,hospital.z);
 const base=foundations(data,ground),fair=ground.fixtures(fairFixtures());
 base.focus(body.x,body.z);
 const messages:string[]=[],paid:number[]=[];
 const clinic=hospitalDeCampana(scene,ground,body,mobile,msg=>messages.push(msg),()=>{},()=>paid.push(160));
 const step=(dt=.016,free=true,night=false)=>clinic.update(dt,free,night);
 function move(x:number,z:number){
  const next=relative(x,z);
  next.y=ground.footHeight(next.x,next.z,0);
  assert.ok(ground.safe(next),'Paso bloqueado en '+x+', '+z);
  Object.assign(body,next);step();
 }
 function checkIn(){
  move(-1.22,desk.z);
  assert.equal(clinic.panel()?.button,'Ayudar en triaje');
  assert.equal(clinic.action(),true);
 }
 return {ground,body,scene,clinic,step,move,checkIn,paid,messages,dispose(){clinic.dispose();fair();base.dispose()}};
}
test('Carpa de Montijo · libre acceso desde la feria, dos portones y colisiones en camillas y ambulancia',async()=>{
 for(const mobile of [true,false]){
  const s=setup(mobile);
  try{
   assert.ok(s.ground.safe(s.body));
   for(const p of hospitalFixtures(0)){
    assert.ok(s.ground.safe(bodyAt(p.x,p.z,.04)),'Hay otra construcción en '+p.x+', '+p.z);
   }
   await s.step();
   assert.ok(s.scene.getObjectByName('Vegas Bajas · Ambulancia'));
   assert.ok(s.scene.getObjectByName('Enfermería · Triaje'));
   assert.ok(s.scene.getObjectByName('Personal de guardia'));
   s.scene.traverse(o=>{if(o instanceof Mesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name)});
   for(const b of [...beds,desk,van])assert.equal(s.ground.safe(relative(b.x,b.z)),false);
   for(let z=-8.5;z<=7;z+=.22)s.move(0,z);
   for(let x=0;x<6.85;x+=.19)s.move(x,0);
   for(const k of games)assert.ok(s.ground.safe(world(k)));
   assert.ok(s.ground.safe(bodyAt(feriaPlace.x,feriaPlace.z,.04)));
   assert.ok(s.ground.safe(bodyAt(4484.15,-880,.04)));
   Object.assign(s.body,bodyAt());s.step();
   assert.equal(s.scene.children.length,0);
   assert.ok(s.ground.safe(relative(van.x,van.z)));
  }finally{s.dispose()}
 }
});
test('Triaje · solo el color solicitado, firma y cobro único por turno',async()=>{
 const s=setup();
 try{
  await s.step();s.checkIn();
  s.move(2.87,3.71);assert.equal(s.clinic.action(),false);
  for(const id of [0,2,1]){
   const b=beds[id];s.move(Math.sign(b.x)*2.87,b.z);
   assert.ok(s.clinic.panel()?.hint.includes(b.name));
   assert.ok(s.clinic.action());
   assert.equal(s.clinic.action(),false);
  }
  assert.equal(s.paid.length,0);
  s.move(-1.22,desk.z);s.step(.1,true,true);
  assert.equal(s.clinic.panel()?.button,'Entregar parte');
  assert.ok(s.clinic.action());assert.equal(s.clinic.action(),false);
  assert.deepEqual(s.paid,[160]);
  s.step(89);assert.equal(s.clinic.action(),false);
  s.step(1.1);s.checkIn();assert.ok(s.clinic.panel()?.hint.includes(beds[2].name));
 }finally{s.dispose()}
});
test('Cambiar de actividad, reiniciar o alejarse cancela la tarea sin pagar',async()=>{
 const s=setup();
 try{
  await s.step();s.checkIn();s.step(0,false);
  assert.equal(s.clinic.panel(),undefined);
  s.step();assert.equal(s.clinic.panel()?.title,'Pulsera 1/3');
  s.step(.05,false);s.checkIn();s.clinic.reset();
  s.checkIn();s.move(-19,0);s.checkIn();
  s.step(127);s.checkIn();
  assert.equal(s.paid.length,0);
 }finally{s.dispose()}
});
test('Cerrar la escena antes de que cargue el modelo no instala obstáculos',async()=>{
 const s=setup();
 const loading=s.step();
 s.clinic.dispose();await loading;
 assert.equal(s.scene.children.length,0);
 assert.ok(s.ground.safe(relative(van.x,van.z)));s.dispose();
});
