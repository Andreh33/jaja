import * as T from 'three';
import {bodyAt,type Ground,type Body} from '../ground';
import type {RoomClient} from '../network/types';
import type {DistrictEvent} from '../network/district-events';
import {civicHalls,civicLevel} from '../vega/council';
import {stops,railPoint} from '../vega/rail-corridor';
import {callAt,nextService} from '../vega/rail-service';
import {Yard} from '../vega/puebla';
import {motion} from '../paseantes/motion';
import {wardrobe} from '../paseantes/wardrobe';
import {contact} from '../paseantes/contact';
import type {Person} from '../paseantes/rig';
import {giroBarbano,paseo} from '../vega/barbano-suelo';

const teatro=civicHalls[3],stage=teatro.point(0,-4.78),door=teatro.point(0,10.72);
const onPlatform=(u:number,v:number)=>railPoint(stops[0].distance+u,1,v);
const bag=onPlatform(-22.54,5.21);
const roman={x:6167.52,z:3038.4};
const gap=(p:{x:number;z:number},q:{x:number;z:number})=>Math.hypot(p.x-q.x,p.z-q.z);
import {performanceDay as day} from '../network/club';
type Message=Extract<DistrictEvent,{kind:'company'}>;

// One performance per evening. A ticket is a shared story beat, never a
// purchase. Duplicate messages cannot award anything or undo the ending.
export const theatreClue={...onPlatform(-25.65,4.53),id:'vega-tren-maleta',zone:'Montijo',name:'El Molino · Última función',hint:'Maleta granate · junto al banco',y:.608,yaw:-1.775};
export function storyBeat(step:number,next:number){
 if(next===1&&step===0)return 1;
 if(next===2&&step<=1)return 2;
 if(next===3&&step===0)return 3;
 return step;
}
export function company(scene:T.Scene,ground:Ground,body:Body,room:()=>RoomClient|null,notify:(s:string)=>void,report:(delivered:boolean)=>void){
 const root=new T.Group();
 root.name='Vegas Bajas · Compañía de la última función';
 scene.add(root);
 const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83});
 const props:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[];
 function prop(f:Yard,name:string){
  const piece=new T.Mesh(f.finish(),cloth);piece.name=name;piece.receiveShadow=true;
  root.add(piece);piece.visible=false;props.push(piece);return piece;
 }
 const accent=0xdab56d,wine=0x822440,ink=0x27232a;
 const leather=new Yard();
 leather.box(0,.381,0,.49,.649,.244,wine);
 for(const side of [-1,1]){
  leather.box(.246*side,.381,0,.016,.607,.219,0x621731);
  leather.box(.157*side,.381,0,.03,.672,.251,0x400f23);
  leather.box(.157*side,.506,.128,.045,.048,.01,accent);
  leather.box(.131*side,.865,0,.014,.352,.015,ink);
  leather.rod([.178*side,.049,-.08],[.178*side,.049,.01],.045,ink);
 }
 leather.box(0,1.036,0,.301,.036,.03,ink);
 leather.box(-.066,.721,.09,.091,.119,.021,0xffe6bc);
 const caseMesh=prop(leather,'Vestuario · función de Puebla');
 const squares=new Yard(),dress=new Yard();
 for(let side=0;side<4;side++)for(let row=0;row<6;row++)for(let col=0;col<4;col++){
  const t=(col-1.5)/4,w=.354+row*.021;
  for(const [fabric,color] of [[squares,(row+col)%2?0xa03939:0xffe8c1],[dress,row===5?accent:wine]] as const){
   fabric.place(0,0,Math.PI*.5*side);
   fabric.box(t*w,.923-row*.087,w*.5,w/4+.004,.09,.028,color);
  }
 }
 const skirt=prop(squares,'Mantel de cuadros'),costume=prop(dress,'Vestido de estreno');
 const t=new Yard();
 t.box(0,.791,0,3.54,.114,.85,0x81573e);
 t.box(0,.851,0,3.04,.018,.59,0xffe5b7);
 for(const s of [-1,1]){
  t.box(s*1.35,.383,0,.135,.763,.63,0x58372d);
  t.rod([s*1.71,0,-.43],[s*1.71,2.52,-.43],.04,0x58372d);
  t.box(s*1.71,2.31,.069,.064,.071,1.51,0x714832);
 }
 for(let i=0;i<19;i++)t.box(-1.71+i*.19,2.37,0,.195,.04,1.61,i%2?0x9c4332:0xe9d2a4);
 for(let i=0;i<7;i++){
  const x=(i-3)*.455;
  t.rod([x,.861,0],[x,1.135,0],.064,0xb36643,0,.161,12);
  t.rod([x,1.135,0],[x,1.27,0],.161,0xbb6e44,0,.06,12);
  t.rod([x,1.27,0],[x,1.36,0],.06,0x9d462d,0,.075,12);
  t.rod([x,1.36,0],[x,1.366,0],.052,ink,0,.052,12);
 }
 const table=prop(t,'Barbaño · ensayo de Amnis Callis');
 table.position.set(roman.x,paseo,roman.z);table.rotation.y=-giroBarbano;
 const detach=ground.fixtures([{x:roman.x,z:roman.z,y:paseo+.43,w:3.54,d:.86,h:.86,ry:-giroBarbano,color:'#8b4e21',surface:'wood',fixed:true}]);
 const people:Person[]=Array.from({length:3},(_,id)=>({id,body:bodyAt(),scale:.976+id*.017,yaw:0,speed:0,distance:0,talk:0,look:0,stunned:false}));
 let cast:ReturnType<typeof wardrobe>|undefined,shade:ReturnType<typeof contact>|undefined;
 const actors=people.map(o=>motion(ground,o));
 let step=0,evening=-1,previous='',clock=0,zone='',last='',waited=false,recently=false,signal=0;
 let performing=false,retry=0;
 function load(now:number){
  const online=room();
  const date=day(now),key='reflejo.ultimo-tren.2.'+(online?.id??'solo');
  if(online?.theatre){
   const state=online.theatre();
   const changed=previous!==key||date!==evening;
   if(changed){waited=performing=false;retry=0}
   const next=state?.evening===date?state.step:0;
   recently=state?.lastMiss===date-1;
   if(!changed&&step!==next&&next>=2)report(next===2);
   previous=key;evening=date;step=next;
   return;
  }
  if(date===evening&&previous===key)return;
  evening=date;previous=key;step=0;waited=recently=false;
  try{
   const memory=JSON.parse(sessionStorage.getItem(key)??'null');
   if(memory?.evening===date&&[1,2,3].includes(memory.step))step=memory.step;
   if(memory?.evening===date-1&&memory.step===3)recently=true;
  }catch{ /* no storage */ }
 }
 function advance(to:number,broadcast=true){
  const changed=storyBeat(step,to);if(changed===step)return;
  step=changed;
  try{sessionStorage.setItem(previous,JSON.stringify({step,evening}))}catch{ /* no storage */ }
  if(step>=2)report(step===2);
  if(broadcast)room()?.play({kind:'company',at:Math.round(clock),step,evening});
 }
 function propose(target:number,message:string){
  const online=room();
  if(!online?.perform){advance(target);notify(message);return}
  if(performing||clock<retry)return;
  performing=true;
  const date=evening;
  void online.perform({evening:date,step:target}).then(error=>{
   if(room()!==online||date!==evening)return;
   performing=false;
   load(online.serverTime());
   if(step===target)notify(message);
   else if(error){retry=clock+5000;if(target!==3)notify(error)}
  });
 }
 function receive(e:Message){
  if(room()?.theatre)return;
  const now=room()?.serverTime()??Date.now();load(now);
  if(e.evening!==evening||Math.abs(e.at-now)>12000)return;
  advance(e.step,false);
 }
 function cue(){
  if(performing)return '';
  if(zone==='andén'&&step===0&&gap(body,bag)<3.05&&Math.abs(body.y-.61)<1.6)return 'Recoger la maleta granate';
  if(zone==='teatro'&&step===1&&gap(body,stage)<6.65)return 'Entregar el vestuario';
  if(zone==='plaza'&&step===1&&gap(body,door)<5.5)return 'Entregar el vestuario';
  if(zone==='romanos'&&gap(body,roman)<3.7)return 'Brindar en Amnis Callis';
  return '';
 }
 function interact(){
  if(!cue())return false;
  if(zone==='romanos'){signal=clock+4800;notify('¡Salve, Barbaño! · Los figurantes te dedican el ensayo')}
  else if(step===0)propose(1,'Lleva el vestuario al teatro · Casa de la Cultura de Puebla');
  else if(step===1)propose(2,'¡A tiempo para el estreno! · Entra a ver la función');
  return true;
 }
 function update(epoch:number,camera:T.PerspectiveCamera,night:boolean,wet:number,live:boolean){
  if(!live){root.visible=false;return}
  load(epoch);
  const dt=Math.max(0,Math.min(.075,(epoch-clock)*.001));clock=epoch;
  const eye=camera.position;
  zone=gap(eye,roman)<45?'romanos':gap(eye,bag)<51&&(night||step===1)?'andén':
   eye.y< -4&&gap(eye,stage)<20?'teatro':gap(eye,door)<33?'plaza':'';
  if(zone==='plaza'&&!(step===1||recently||step===3&&!night))zone='';
  if(zone==='teatro'&&!(night||step))zone='';
  root.visible=!!zone;
  if(!zone){last='';return}
  if(!cast){cast=wardrobe(people,root,undefined,true);shade=contact(ground,root,people.length)}
  for(const item of props)item.visible=false;
  const seconds=(epoch%3600000)/1000;
  shade?.begin(0,seconds);
  let located=0;
  function person(id:number,x:number,y:number,z:number,yaw:number,talk=0,clap=0){
   const p=people[id],body=p.body,a=actors[id],reset=zone!==last||gap(body,{x,z})>2.65;
   p.speed=reset||dt===0?0:Math.min(1.7,gap(body,{x,z})/dt);
   p.distance+=p.speed*dt;body.x=x;body.y=y;body.z=z;
   p.yaw=yaw;p.look=Math.sin(seconds*.79+id)*.45;p.talk=talk;p.applause=clap;
   if(reset)a.reset();
   a.update(dt,seconds,1);cast!.show(id,1);cast!.pose(p,a.rig,seconds);
   shade?.draw(p,a.rig,gap(eye,body));located|=1<<id;
  }
  if(zone==='andén'){
   const arrival=callAt(epoch,nextService('molino',epoch));
   const train=arrival.stop==='molino'&&(arrival.here||arrival.time<10);
   if(step===0){
    caseMesh.visible=true;caseMesh.position.set(bag.x,.63,bag.z);caseMesh.rotation.y=-.32;
    const mark=onPlatform(-21.57+Math.sin(seconds*.49)*.61,4.95);
    person(0,mark.x,.61,mark.z,train?0:-.86);
    if(!waited&&gap(body,bag)<11&&Math.abs(body.y-.61)<1.45){
     notify('La actriz mira el reloj · Han dejado una maleta junto al banco');waited=true;
    }
   }
  }else if(zone==='romanos'){
   table.visible=true;
   const cheering=signal>epoch;
   person(1,roman.x+.37,paseo,roman.z-.907,Math.PI-.343,.6,cheering?1:0);
   person(2,roman.x+Math.sin(seconds*.43)*1.27,paseo,roman.z+1.15,.33,.41,cheering?1:0);
  }else if(zone==='teatro'){
   if(step===0&&night&&body.y< -4)propose(3,'Falta el vestido · La actriz sale a escena con el mantel');
   const x=1.61*Math.sin(seconds*.59),p=teatro.point(x,-4.74);
   person(0,p.x,civicLevel+.26,p.z,teatro.yaw+Math.PI,.48+.4*Math.sin(seconds*3.7));
   person(1,stage.x+2.7,civicLevel+.26,stage.z,teatro.yaw+Math.PI,.04,Math.sin(seconds*.96)>.5?1:0);
   const fabric=step===2?costume:skirt;
   fabric.visible=true;fabric.position.set(p.x,civicLevel+.26,p.z);fabric.rotation.y=teatro.yaw;
  }else if(step===3||recently){
   const at=teatro.point(3*Math.sin(seconds*.37),12.8);
   person(0,at.x,ground.footHeight(at.x,at.z,0),at.z,teatro.yaw+Math.sign(Math.cos(seconds*.37))*1.57,.14);
   skirt.visible=true;skirt.scale.set(.93,.38,.84);
   skirt.position.set(at.x,people[0].body.y+1.106,at.z);
  }
  if(zone==='teatro')skirt.scale.setScalar(1);
  for(const p of people)if(!(located&(1<<p.id)))cast.show(p.id,-1);
  shade?.end();cast.update(wet,night?1:0);last=zone;
 }
 return {cue,interact,update,receive,get waiting(){return !step},get carried(){return step===1},get destination(){return door},dispose(){
  detach();root.removeFromParent();cast?.dispose();shade?.dispose();cloth.dispose();for(const mesh of props)mesh.geometry.dispose();
 }};
}
