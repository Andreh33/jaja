import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3} from 'three';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {streetVoices} from '../src/components/reflejo/street-voices';
import {voiceLines,type VoiceCue} from '../src/components/reflejo/voice-lines';
import type {Person} from '../src/components/reflejo/paseantes/rig';
import {streetMeetings,walksNear,stroll} from '../src/components/reflejo/vega/promenade';
import {foundations} from '../src/components/reflejo/vega/solid';
import {furniture} from '../src/components/reflejo/vega/furniture';
import type {Valley} from '../src/components/reflejo/vega/data';
import {routes} from '../src/components/reflejo/paseantes/routes';
import {district} from '../src/components/reflejo/expansion';

const settle=()=>new Promise<void>(resolve=>setImmediate(resolve));
const neighbour=(id:number,x:number,z:number):Person=>({
 id,yaw:0,body:bodyAt(x,z),speed:0,distance:0,look:0,talk:0,scale:1,stunned:false,
});
const line=(cue:VoiceCue)=>voiceLines.find(l=>l.cue===cue)!;
function audio(ground:Ground,people:readonly Person[],town=true,
               cues:VoiceCue[]=['question','answer','street'],valid=true){
 const eye=new Vector3(0,1.56,0),heading=new Vector3(0,0,1);
 const script=streetVoices(ground,()=>.97);
 const pan={value:0,setTargetAtTime(){}},gain={value:0,setTargetAtTime(){}};
 const node=()=>({connect(){},disconnect(){},gain,pan});
 let starts=0;
 const context={
  state:'running',currentTime:0,createGain:node,createStereoPanner:node,
  createBufferSource:()=>({...node(),start(){starts++},stop(){}}),
  decodeAudioData:async()=>{if(!valid)throw Error('Audio no válido');return {duration:1}},
 } as unknown as AudioContext;
 script.preview(cues.map((cue,i)=>({
  line:line(cue).id,voice:'voz'+i,file:'voz'+i+'.wav',bytes:new Uint8Array([1,2]),
 })));
 script.channel.connect(context,node() as unknown as AudioNode);
 script.channel.level(1);
 const tick=(t:number,slow=true)=>script.update(t,people,eye,heading,town,false,false,slow);
 return {script,tick,eye,heading,pan,gain,get starts(){return starts}};
}

for(const town of [true,false])test((town?'Pueblos':'Distrito')+' · una pareja visible a 23 m tiene prioridad sobre un peatón aislado',async()=>{
 const pass=neighbour(0,0,2),a=neighbour(1,1,23),b=neighbour(2,2.4,23);
 const env=audio(new Ground([]),[pass,a,b],town);
 env.tick(0);env.tick(.9);await settle();
 assert.equal(env.script.subtitle,line('question').text);
 assert.ok(env.gain.value>.2);
 env.tick(1.05);assert.ok(a.voicing);assert.ok(!pass.voicing);
 env.eye.z=-5;env.tick(2.8);await settle();
 assert.equal(env.script.subtitle,line('answer').text);
 env.tick(2.91);assert.ok(b.voicing);assert.ok(!a.voicing);
 env.tick(5);env.tick(9);await settle();
 assert.equal(env.starts,2);
 env.eye.z=0;env.tick(21);await settle();
 assert.equal(env.script.subtitle,line('question').text);
});

test('Un muro entre los dos vecinos, un vecino aturdido o una pareja fuera del alcance impiden la charla',async()=>{
 const wall=new Ground([{x:0,y:1,z:9,w:.2,d:.55,h:2.4,surface:'brick',color:'#ffffff'}]);
 for(const issue of ['muro','aturdido','distancia','desnivel','incompleta']){
  const a=neighbour(0,-1,9),b=neighbour(1,1,9);
  if(issue==='aturdido')a.stunned=true;
  if(issue==='distancia')a.body.z=b.body.z=25;
  if(issue==='desnivel')b.body.y=4;
  const env=audio(issue==='muro'?wall:new Ground([]),[a,b],true,issue==='incompleta'?['question']:['question','answer']);
  env.tick(0);env.tick(1);env.tick(6);await settle();
  assert.equal(env.starts,0,issue);assert.equal(env.script.subtitle,'',issue);
 }
});

test('Pesca, persecución y detención suenan centradas aunque no haya peatones, con subtítulo tras arrancar el audio',async()=>{
 for(const cue of ['fish','pursuit','arrest'] as const){
  for(const valid of [false,true]){
   const env=audio(new Ground([]),[],true,[cue],valid);
   env.tick(0,false);env.script.event(cue);
   assert.equal(env.script.subtitle,'');
   await settle();env.tick(.1,false);
   assert.equal(env.pan.value,0);
   assert.equal(env.script.subtitle,valid?line(cue).text:'');
   assert.equal(env.starts,valid?1:0);
   env.script.silence();env.script.event(cue);await settle();
   assert.equal(env.script.subtitle,'');
  }
 }
});

test('Sin toma disponible el evento no interrumpe el diálogo ni inventa texto',async()=>{
 const env=audio(new Ground([]),[neighbour(0,0,8),neighbour(1,1.4,8)]);
 env.tick(0);env.tick(.91);await settle();
 env.script.event('arrest');await settle();
 assert.equal(env.script.subtitle,line('question').text);
 env.tick(3);await settle();
 assert.equal(env.script.subtitle,line('answer').text);
 assert.equal(env.starts,2);
});

test('La detención sustituye a la persecución que esperaba su turno y la pausa vacía la cola',async()=>{
 const env=audio(new Ground([]),[],false,['fish','pursuit','arrest']);
 env.tick(0,false);env.script.event('fish');await settle();
 env.script.event('pursuit');env.script.event('arrest');await settle();
 assert.equal(env.script.subtitle,line('fish').text);
 env.tick(2,false);await settle();
 assert.equal(env.script.subtitle,line('arrest').text);
 env.script.event('pursuit');env.script.silence();
 env.tick(5,false);await settle();
 assert.equal(env.starts,2);
 assert.equal(env.script.subtitle,'');
});

test('Al acercarse a una calle ya cargada los encuentros se mantienen en pareja y sin duplicados',()=>{
 const path={x:0,z:0,key:'acera',dx:1,dz:0,length:18,yaw:-Math.PI/2,
  side:1,phase:.5,speed:1,pause:3,bag:false,y:0,rank:0};
 const far=streetMeetings([path],{x:-45,z:0},11,new Map());
 assert.deepEqual(far,[path]);
 const near=streetMeetings([path],{x:-12,z:0},11,new Map([[0,path]]));
 assert.equal(near.length,2);
 const saved=new Map(near.map((p,id)=>[id,p]));
 assert.deepEqual(streetMeetings([path],{x:10,z:0},11,saved),near);
 assert.deepEqual(streetMeetings([path],{x:10,z:0},1,saved),[path]);
});

test('Avenidas Colón y Carmen Amigo · se encuentran dos peatones en la misma acera dentro del cupo móvil',async t=>{
 const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
 const ground=new Ground([]),map=foundations(data,ground),props=furniture(new Scene(),ground,data,true);
 t.after(()=>{props.dispose();map.dispose()});
 for(const [x,z] of [[3173.24,-100.82],[2353.61,1273.58]]){
  map.focus(x,z);props.focus(x,z);
  const paths=walksNear(data,ground,{x,z},57);
  const chosen=streetMeetings(paths,{x,z},11,new Map());
  assert.ok(chosen.length<=11);
  const pairs=chosen.filter(p=>p.meeting);
  assert.ok(pairs.length>=2,'sin vecinos en '+x+', '+z);
  assert.ok(Math.abs(Math.hypot(pairs[0].x-pairs[1].x,pairs[0].z-pairs[1].z)-1.47)<.001);
  const people=pairs.map((p,id)=>{
   const person=neighbour(id,0,0);
   stroll(p,120,person);assert.ok(ground.safe(person.body));
   return person;
  });
  const env=audio(ground,people,true);
  env.eye.set(x,1.62,z);env.tick(0);env.tick(1);await settle();
  assert.equal(env.script.subtitle,line('question').text);
  env.tick(3);await settle();
  assert.equal(env.script.subtitle,line('answer').text);
 }
});

test('Distrito · conversación al empezar en la plaza',async()=>{
 const ground=new Ground(district().parts);
 const walk=routes(ground),env=audio(ground,walk.people,false);
 env.eye.set(0,1.63,9);env.heading.z=-1;
 env.tick(0);env.tick(1);await settle();
 assert.equal(env.script.subtitle,line('question').text);
 env.tick(3);await settle();
 assert.equal(env.script.subtitle,line('answer').text);
});
