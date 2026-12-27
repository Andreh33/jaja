import {townIds} from '../src/components/reflejo/verbena/guion';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import type {Person} from '../src/components/reflejo/paseantes/rig';
import {traffic} from '../src/components/reflejo/paseantes/traffic';
import {voiceLines,scenes,newLines,animalLines,previousLines,sharedLines} from '../src/components/reflejo/voice-lines';
import {voiceBank,voiceChannel} from '../src/components/reflejo/voice-bank';
import {streetVoices} from '../src/components/reflejo/street-voices';

const who=(id=0,x=0,z=0):Person=>({
  id,yaw:0,body:bodyAt(x,z),speed:0,distance:0,look:0,talk:0,scale:1,stunned:false,
});
const text=(id:string)=>voiceLines.find(line=>line.id===id)!.text;
const take=(line:string,voice='paco',n=1)=>({line,voice,file:line+'-'+voice+'-'+n+'.wav',bytes:new Uint8Array([1,2,3])});
const settle=()=>new Promise<void>(resolve=>setImmediate(resolve));
const full=['A01','B01','C01','D01','E01','F01','G01','G02','H01','I01','K01','L01'];
function street(people=[who()],world=new Ground([]),roll=0,lines=full,valid=true) {
  const script=streetVoices(world,()=>roll),eye=new Vector3(0,1.55,-4);
  const node=()=>({connect(){},disconnect(){},gain:{value:0,setTargetAtTime(){}},pan:{value:0,setTargetAtTime(){}}});
  const context={
    state:'running',currentTime:0,createGain:node,createStereoPanner:node,
    createBufferSource:()=>({...node(),start(){},stop(){}}),
    decodeAudioData:async()=>{if(!valid)throw Error('Formato inválido');return {duration:1}},
  } as unknown as AudioContext;
  script.preview(lines.map(id=>take(id)));
  script.channel.connect(context,node() as unknown as AudioNode);
  script.channel.level(1);
  const tick=(t:number,rain=false,night=false)=>script.update(t,people,eye,new Vector3(0,0,1),true,rain,night,true);
  tick(0);
  return {script,tick,eye,people};
}

test('El guion tiene códigos únicos para todas las escenas y diálogos emparejados',()=>{
  assert.equal(voiceLines.length,284+townIds.size);
  assert.equal(previousLines.size,42);
  assert.ok(sharedLines.size>=84);
  assert.equal(voiceLines.filter(l=>l.cue==='question').length,31);
  assert.ok(previousLines.has('K16') && previousLines.has('L16'));
  assert.equal(newLines.size,100);
  assert.equal(animalLines.size,12);
  const normalize=(text:string)=>text.toLowerCase().replace(/[^a-záéíóúñ]/g,'');
  const old=new Set(voiceLines.filter(l=>!newLines.has(l.id)).map(l=>normalize(l.text)));
  for(const line of voiceLines.filter(l=>newLines.has(l.id))){
    assert.ok(!old.has(normalize(line.text)),line.id);
    old.add(normalize(line.text));
  }
  for(const cue of new Set(voiceLines.filter(l=>!newLines.has(l.id)&&!animalLines.has(l.id)&&!townIds.has(l.id)).map(l=>l.cue))){
    const extra=voiceLines.filter(line=>line.cue===cue&&previousLines.has(line.id));
    assert.equal(extra.length,['fish','pursuit','arrest'].includes(cue)?10:1);
    for(const line of extra)assert.ok(sharedLines.has(line.id));
  }
  for(const id of [...sharedLines,...newLines])assert.ok(text(id));
  assert.equal(voiceLines.length,new Set(voiceLines.map(l=>l.id)).size);
  assert.deepEqual(new Set(voiceLines.map(l=>l.cue)),new Set(Object.keys(scenes)));
  for(const row of voiceLines){
    assert.match(row.id,/^[A-Z]\d\d$/);
    if(row.cue==='question')assert.ok(text('L'+row.id.slice(1)));
  }
});

test('Una misma frase admite varios amigos y rota las tomas de cada uno por separado',()=>{
  const bank=voiceBank(()=>0);
  bank.preview([take('G06','rosa'),take('G06','rosa',2),take('G06','juan')]);
  const hello=(person:number)=>bank.select('hello',person)!.clip;
  const first=hello(0);
  assert.equal(first.voice,'rosa');
  assert.equal(hello(2).voice,'juan');
  assert.equal(hello(2).voice,'juan');
  const next=hello(0);
  assert.equal(next.voice,'rosa');
  assert.notEqual(next.file,first.file);
});

test('Los diálogos priorizan una pareja completa con intérpretes distintos',()=>{
  const bank=voiceBank(()=>0);
  bank.preview([take('K01'),take('K05','ana'),take('L05','ana'),take('K10','luis'),take('L10','luis'),take('L10','ana')]);
  const q=bank.select('question',0)!;
  assert.equal(q.line.id,'K10');
  assert.equal(bank.select('answer',2,'L10',q.clip.voice)?.clip.voice,'ana');
});

test('Sin toma disponible o decodificable no aparecen frases, respuestas ni gestos de voz',async()=>{
  for(const valid of [true,false]){
    const {script,tick,people:[p]}=street([who(),who(1,1)],new Ground([]),0,valid?['K01']:full,valid);
    tick(3.1);await settle();
    assert.equal(script.subtitle,'');
    tick(5);await settle();
    assert.equal(script.subtitle,'');
    script.signal('hello');await settle();
    assert.equal(script.subtitle,'');
    script.react(p,'impact');await settle();
    tick(5.1);assert.equal(script.subtitle,'');
    assert.ok(!p.voicing);
  }
});

test('El subtítulo espera a que empiece el sonido y desaparece al silenciarlo',async()=>{
  const {script,tick,people:[p]}=street();
  script.signal('hello');
  assert.equal(script.subtitle,'');
  await settle();
  assert.equal(script.subtitle,text('G01'));
  script.channel.level(0);
  tick(.2);script.react(p,'danger');await settle();
  assert.equal(script.subtitle,'');
  assert.equal(p.voicing,0);
});

test('Una reacción sin toma no corta otra que sí está sonando',async()=>{
  const {script,tick,people:[p]}=street([who()],new Ground([]),0,['F01']);
  tick(3.1);await settle();
  assert.equal(script.subtitle,text('F01'));
  script.react(p,'danger');await settle();
  assert.equal(script.subtitle,text('F01'));
});

test('El peligro corta la charla y el golpe anula el comentario de esquiva',async()=>{
  const {tick,script,people:[p]}=street();
  tick(3.1);await settle();
  assert.equal(script.subtitle,text('F01'));
  script.react(p,'danger');await settle();
  assert.equal(script.subtitle,text('A01'));
  script.react(p,'escape');
  tick(3.6);
  script.react(p,'impact');await settle();
  assert.equal(script.subtitle,text('C01'));
  script.signal('horn');
  tick(4.5);
  assert.equal(script.subtitle,text('C01'));
  tick(9);
  assert.equal(script.subtitle,'');
  assert.equal(p.voicing,0);
});

test('Ante el coche solo grita quien lo ve y la reacción se decide una vez por encuentro',async()=>{
  const a=who(),b=who(1),back=who(2);back.yaw=Math.PI;
  const calls:number[]=[];
  const flow=traffic(new Ground([]),p=>calls.push(p.id));
  flow.sample(.05,[{id:0,x:0,y:0,z:-10,vx:0,vz:12,yaw:0,width:1.8,length:4.3,active:true}]);
  for(let i=0;i<4;i++)flow.collide(.05,1+i*.05,[a,b,back],()=>{});
  assert.deepEqual(calls,[0,1]);
  const {tick,script}=street([a]);
  script.react(a,'danger');script.react(a,'escape');await settle();
  tick(1.5);await settle();assert.equal(script.subtitle,text('B01'));
});

test('Un saludo, un claxon y un derrape reciben una sola respuesta cercana con pausas',async()=>{
  const {tick,script,eye,people:[p]}=street();
  script.signal('hello');await settle();
  assert.equal(script.subtitle,text('G01'));
  tick(.25);assert.ok(p.voicing);
  tick(3);script.signal('hello');assert.equal(script.subtitle,'');
  tick(4.2);script.signal('hello');await settle();assert.equal(script.subtitle,text('G02'));
  tick(9);script.signal('horn');await settle();assert.equal(script.subtitle,text('D01'));
  tick(13);script.signal('drift');await settle();assert.equal(script.subtitle,text('E01'));
  eye.z=55;tick(14);
  assert.equal(script.subtitle,'');assert.equal(p.voicing,0);
  script.signal('horn');assert.equal(script.subtitle,'');
});

test('No se oyen saludos al otro lado de un muro ni después de pausar',()=>{
  const ground=new Ground([{x:0,y:2,z:-2,w:9,h:6,d:.3,surface:'brick',color:'#ccc'}]);
  const {tick,script,people:[p]}=street([who()],ground);
  script.signal('hello');tick(5);
  assert.equal(script.subtitle,'');
  script.silence();script.react(p,'impact');assert.equal(script.subtitle,'');
});

test('Otro vecino responde solo si sigue cerca. Lluvia y noche tienen frases propias',async()=>{
  const {tick,script,people:[a,b]}=street([who(),who(1,1)]);
  tick(3);await settle();assert.equal(script.subtitle,text('K01'));
  tick(6);await settle();assert.equal(script.subtitle,text('L01'));
  tick(6.1);assert.ok(b.voicing);assert.equal(a.voicing,0);
  const away=street([who(),who(1,1)]);
  away.tick(3);await settle();away.people.pop();away.tick(6);await settle();assert.equal(away.script.subtitle,'');
  const wet=street();wet.tick(4,true,true);await settle();assert.equal(wet.script.subtitle,text('H01'));
  const dark=street();dark.tick(4,false,true);await settle();assert.equal(dark.script.subtitle,text('I01'));
});

test('El reparto elige voces estables, alterna tomas y prioriza audios que sí existen',()=>{
  const bank=voiceBank(()=>0);
  bank.preview([take('A01'),take('A01','paco',2),take('A02','ana'),take('G03','ana'),take('J02')]);
  const one=bank.select('danger',0)!;
  const two=bank.select('danger',0)!;
  assert.equal(one.clip.voice,'paco');
  assert.notEqual(one.clip.file,two.clip.file);
  assert.equal(bank.select('danger',1)?.clip.voice,'ana');
  assert.equal(bank.select('hello',0)?.line.id,'G03');
  assert.equal(bank.select('grab',0)?.line.id,'J02');
  assert.equal(bank.select('night',0),undefined);
});

test('Una descarga atrasada no rompe la pausa y las voces privadas no usan la red',async()=>{
  let starts=0,stops=0,decodes=0;
  const node=()=>({connect(){},disconnect(){},gain:{value:0,setTargetAtTime(){}},pan:{value:0,setTargetAtTime(){}}});
  const context={
    state:'running',currentTime:0,createGain:node,createStereoPanner:node,
    createBufferSource:()=>({...node(),start(){starts++},stop(){stops++}}),
    decodeAudioData:async(data:ArrayBuffer)=>{decodes++;assert.equal(data.byteLength,3);return {duration:1.25}},
  } as unknown as AudioContext;
  const bank=voiceBank(()=>0),channel=voiceChannel(bank);
  bank.preview([take('G04')]);
  channel.connect(context,node() as unknown as AudioNode);channel.level(1);
  const choice=bank.select('hello',1)!;
  channel.play(choice,()=>assert.fail('after stop'));channel.stop();
  await new Promise(resolve=>setImmediate(resolve));assert.equal(starts,0);
  let length=0;
  channel.play(choice,t=>{length=t});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(length,1.25);assert.equal(starts,1);assert.equal(decodes,1);
  channel.level(0);assert.equal(stops,1);
  channel.dispose();
});

test('Cada vecino agota el repertorio, incluso con varios actores',()=>{
  const bank=voiceBank(()=>0);
  bank.preview(voiceLines.filter(l=>l.cue==='ivan').map((l,i)=>take(l.id,i%2?'a':'b')));
  const ids=Array.from({length:11},()=>bank.select('ivan',0)!.line.id);
  assert.equal(new Set(ids.slice(0,10)).size,10);
  assert.notEqual(ids[9],ids[10]);
});
test('Las frases personales y la patrulla se oyen con sus respuestas',async()=>{
  const {tick,script}=street([{...who(),resident:'ivan'}],undefined,0,['P01','T01','N01','V01','O01']);
  tick(3);await settle();assert.equal(script.subtitle,text('P01'));
  tick(6);script.event('pursuit');await settle();assert.equal(script.subtitle,text('T01'));
  tick(9);await settle();assert.equal(script.subtitle,text('N01'));
  script.event('arrest');tick(12);await settle();assert.equal(script.subtitle,text('V01'));
  tick(15);await settle();assert.equal(script.subtitle,text('O01'));
});

test('Cada interpretación conserva su subtítulo sin modificar el libreto ni el ensayo privado',()=>{
  const bank=voiceBank(()=>0);
  const script=text('Z77');
  const first=bank.select('bellPrank',512,'Z77')!;
  const next=bank.select('bellPrank',512,'Z77')!;
  assert.ok(first.clip.subtitle && next.clip.subtitle);
  assert.notEqual(first.clip.file,next.clip.file);
  assert.equal(first.line.text,first.clip.subtitle);
  assert.equal(next.line.text,next.clip.subtitle);
  assert.notEqual(first.line.text,next.line.text);
  assert.equal(text('Z77'),script);
  bank.preview([take('Z77')]);
  assert.equal(bank.select('bellPrank',512,'Z77')!.line.text,script);
});

test('Cuatro versiones del mismo actor se oyen antes de repetir, incluso al cambiar de ciclo',()=>{
  const bank=voiceBank(()=>0);
  bank.preview([1,2,3,4].map(n=>take('Z24','paco',n)));
  const files=Array.from({length:8},()=>bank.select('drunkTaxi',512,'Z24')!.clip.file);
  assert.equal(new Set(files.slice(0,4)).size,4);
  assert.equal(new Set(files.slice(4)).size,4);
  assert.notEqual(files[3],files[4]);
});
test('El telefonillo muestra la toma seleccionada incluso mientras se carga',async()=>{
  const {script,tick}=street([],new Ground([]),0,['Z75','Z76','Z77']);
  script.townLine('bellPrank',0,1);
  tick(.1);
  assert.equal(script.subtitle,text('Z75'));
  await settle();
  assert.equal(script.subtitle,text('Z75'));
});

test('Balcón y mercado articulan únicamente al empezar la toma y se cierran al interrumpirla',async()=>{
 const {script,tick}=street([],new Ground([]),0,['Z19']);
 const actor={speaking:false,opening:0};
 script.townLine('family',0,1,'Z19',actor);
 tick(.1);assert.equal(actor.speaking,false);
 await settle();tick(.2);assert.equal(actor.speaking,true);assert.ok(actor.opening>0);
 script.silence();assert.equal(actor.speaking,false);assert.equal(actor.opening,0);
 const failed=street([],new Ground([]),0,['Z19'],false);
 failed.script.townLine('family',0,1,'Z19',actor);
 failed.tick(.1);await settle();failed.tick(.2);
 assert.equal(actor.speaking,false);assert.equal(actor.opening,0);
});

test('El saludo devuelve al amigo de la calle y la mano baja aunque el jugador siga al lado',async()=>{
 const friend=who();friend.resident='ivan';
 const {script,tick}=street([friend]);
 assert.equal(script.signal('hello'),friend);
 await settle();tick(.6);assert.ok((friend.wave??0)>.8);
 tick(2);assert.equal(friend.wave,0);
});

test('Una toma contextual ausente no silencia a un vecino que sí tiene otra grabación',async()=>{
 const {script,tick}=street([],new Ground([]),0,['Z19']);
 const actor={speaking:false,opening:0};
 script.townLine('family',0,1,'Z21',actor);
 tick(.1);await settle();tick(.2);
 assert.equal(script.subtitle,text('Z19'));
 assert.equal(actor.speaking,true);script.silence();
});
