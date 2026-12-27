import type {Scene} from 'three';
import type {Part,Place} from '../city';
import type {Body,Ground} from '../ground';
import type {JobPanel} from '../jobs/shift';

// This is the fairground's fictional medical marquee, south of the tree line.
// The old rescue desk and all of the rides retain their own interaction zones.
export const hospital:Place={
 id:'vega-local-hospital-feria',name:'Hospital de campaña',zone:'Montijo',
 x:4494,z:-880.5,yaw:Math.PI,hint:'Feria de Montijo · Entra y pide un turno de triaje',
};
export const pitch={x:4494,z:-872};
export const desk={x:-2.77,z:-3.67};
export const beds=[
 {x:-4.38,z:.32,name:'1 · Roja',color:0xd43b36},
 {x:-4.38,z:3.71,name:'2 · Amarilla',color:0xf9ba32},
 {x:4.38,z:3.71,name:'3 · Verde',color:0x18a478},
];
export const van={x:8.51,z:-.46};
export const counters=[
 {...desk,w:2.33,d:.72,h:.98},
 {x:4.94,z:-2.97,w:1.04,d:2.81,h:1.31},
];
export function hospitalFixtures(y:number){
 const parts:Part[]=[];
 function add(x:number,z:number,w:number,d:number,h:number,bottom=0){
  parts.push({x:pitch.x+x,y:y+bottom+h*.5,z:pitch.z+z,w,d,h,fixed:true,surface:'steel',color:'#38505b'});
 }
 for(const s of [-1,1]){
  // Both gables have 3.8 m wide openings. Leave the ambulance side
  // open at mid-bay as a separate transfer point.
  for(const end of [-1,1])add(4*s,5.6*end,4.14,.161,3.01);
  if(s<0)add(-6,0,.17,11.31,2.77);
  else for(const end of [-1,1])add(6,3.49*end,.17,4.19,2.77);
 }
 add(0,0,12,11.2,.27,3.32);
 for(const b of beds)add(b.x,b.z,2.26,.841,1.016);
 for(const c of counters)add(c.x,c.z,c.w,c.d,c.h);
 add(-4.42,2.04,2.97,.092,2.07);
 add(van.x,van.z,2.08,6.065,2.87);
 return parts;
}
const rounds=[[0,2,1],[2,1,0],[1,0,2],[0,1,2],[2,0,1],[1,2,0]];
type View=ReturnType<typeof import('./carpa').carpa>;
const {hypot,abs,max,ceil}=Math;

export function hospitalDeCampana(scene:Scene,ground:Ground,body:Body,mobile:boolean,
 notify:(text:string)=>void,bell:()=>void,reward?:()=>void){
 let view:View|undefined,remove:(()=>void)|undefined;
 let round=0,index=-1,rest=0,clock=0,enabled=false,elapsed=0,order=rounds[0],y=0;
 let loading=false,disposed=false,requested=false,retry=0;
 const distance=(at:{x:number;z:number})=>hypot(body.x-pitch.x-at.x,body.z-pitch.z-at.z);
 function reset(){index=-1;elapsed=0;enabled=false}
 function release(){
  remove?.();remove=undefined;view?.dispose();view=undefined;
  requested=false;reset();
 }
 function prepare(){
  if(loading||disposed||clock<retry||view)return;
  loading=true;
  return import('./carpa').then(({carpa})=>{
   if(disposed||!requested)return;
   y=ground.footHeight(pitch.x,pitch.z,0);
   view=carpa(scene,mobile,y);
   remove=ground.fixtures(hospitalFixtures(y));
   if(distance({x:0,z:0})<12&&!ground.safe(body)&&body.grounded)ground.reconcile(body);
   view.update(clock,false,-1,0);
  }).catch(()=>{release();retry=clock+5}).finally(()=>{loading=false});
 }
 function active(){
  return enabled&&!!view&&body.grounded&&!body.swimming&&abs(body.y-y)<.54&&
   abs(body.x-pitch.x)<5.98&&abs(body.z-pitch.z)<5.55;
 }
 function panel():JobPanel|undefined{
  if(!active())return;
  if(index<0){
   if(distance(desk)>2.49)return;
   if(rest>0)return {title:'Hospital de campaña',hint:'Siguiente turno en '+ceil(rest)+' s'};
   return {title:'Triaje de la feria',hint:'Lleva cada pulsera a su camilla'+(reward?' · 160 €':''),button:'Ayudar en triaje'};
  }
  if(index===3)return {title:'Turno de triaje',hint:'Vuelve a recepción para entregar el parte',
   button:distance(desk)<2.49?'Entregar parte':undefined,count:'3/3'};
  const target=beds[order[index]];
  const near=distance(target)<2.35&&abs(body.z-pitch.z-target.z)<1.36;
  return {title:'Pulsera '+(index+1)+'/3',hint:'Camilla '+target.name+' · '+ceil(distance(target))+' m',
   button:near?'Entregar pulsera':undefined};
 }
 function action(){
  if(!panel()?.button)return false;
  if(index<0){
   order=rounds[round++%rounds.length];index=0;elapsed=0;
   notify('Turno de triaje · Sigue las luces de las camillas');
  }else if(index===3){
   index=-1;rest=90;reward?.();
   notify('Turno completado'+(reward?' · +160 €':''));
  }else{
   index++;
   if(index===3)notify('Tres pulseras entregadas · Firma en recepción');
  }
  bell();
  return true;
 }
 function update(dt:number,free:boolean,night:boolean){
  if(disposed)return;
  const d=hypot(body.x-pitch.x,body.z-pitch.z);
  clock+=dt;rest=max(0,rest-dt);
  if(d>(mobile?113:171)){
   if(requested)release();
   return;
  }
  if(!requested&&d<(mobile?89:144))requested=true;
  enabled=free&&dt>0;
  if(!requested)return;
  if(!view)return prepare();
  if(index>=0&&dt>0){
   elapsed+=dt;
   if(d>15||elapsed>125||!free){
    reset();if(free)notify('Turno cancelado · Vuelve a recepción cuando quieras');
   }
  }
  let done=0;
  for(let i=0;i<index;i++)done|=1<<order[i];
  view.update(clock,night,index>=0&&index<3?order[index]:-1,done);
 }
 return {update,action,panel,reset,dispose(){disposed=true;release()}};
}
