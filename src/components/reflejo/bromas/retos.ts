import type {Ground,Body} from '../ground';
import type {Scene} from 'three';
import {distance,reach,type Point} from './protocol';
import {pos} from './space';

export type Game='puppy'|'chairs';
type Round=ReturnType<typeof import('./recreo').recreo>;
export type Path={start:Point;angle:number;stops:Point[]};
export type Tell=(line:'keysHide'|'keysFound'|'grannyGossip'|'chair',x?:number,z?:number)=>void;
const {sin,cos,abs,min,max,ceil,atan2,PI}=Math;

// Find a reachable piece of clear ground from the player's current gaze.
// Trace the same radius and step height as a pedestrian, not a ray at eye level.
function clear(ground:Ground,origin:Point,x:number,z:number){
 const height=ground.footHeight(x,z,origin.y);
 if(!Number.isFinite(height)||abs(height-origin.y)>.25||ground.inWater(x,z,height))return;
 const dest={x,y:height,z};
 if(!ground.safe(dest,true))return;
 return dest;
}
export function line(ground:Ground,from:Point,to:Point){
 const n=max(1,ceil(reach(from,to)/.35));
 let p=from;
 for(let i=1;i<=n;i++){
  const t=i/n;
  const next=clear(ground,p,from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t);
  if(!next)return;
  p=next;
 }
 return p;
}
export function layout(ground:Ground,body:Body,yaw:number,kind:Game):Path|undefined{
 if(!body.grounded||body.swimming||!Number.isFinite(yaw))return;
 for(const turn of [0,.49,-.49,1,-1,1.51,-1.51]){
  const angle=yaw+turn,c=cos(angle),s=sin(angle);
  const target=(u:number,v:number)=>({x:body.x+c*u+s*v,y:body.y,z:body.z-s*u+c*v});
  const stops:Point[]=[];
  const samples=kind==='puppy'?[[0,1.95],[.34,4.4],[-.35,7.2]]:[[-2.81,3.8],[0,4.17],[2.81,3.8]];
  for(const [u,v] of samples){
   const from=stops.at(-1)??body;
   const hit=line(ground,from,target(u,v));
   if(!hit||kind==='chairs'&&(!line(ground,body,hit)||
     !clear(ground,hit,hit.x-.36*c,hit.z+.36*s)||!clear(ground,hit,hit.x+.36*c,hit.z-.36*s)))break;
   stops.push(hit);
  }
  if(stops.length===samples.length)return {start:pos(body),angle,stops};
 }
}

export function retos(scene:Scene,ground:Ground,body:Body,notify:(s:string)=>void,talk:Tell){
 let view:Round|undefined,mode:Game|undefined,order=0,loading=false;
 let token=0,time=0;
 const best={puppy:0,chairs:0};
 function cancel(){
  token++;
  view?.dispose();view=undefined;
  mode=undefined;loading=false;time=0;
 }
 function start(name:Game,yaw:number){
  if(mode){cancel();notify('Reto terminado');return}
  const path=layout(ground,body,yaw,name);
  if(!path){notify('Mira hacia una zona despejada de la plaza');return}
  mode=name;loading=true;
  const ticket=++token;
  return import('./recreo').then(({recreo})=>{
   if(ticket!==token)return;
   if(!body.grounded||body.swimming||distance(path.start,body)>2){cancel();return}
   view=recreo(scene,name,path,ground,talk,order++);
   loading=false;
  }).catch(()=>{
   if(ticket===token){cancel();notify('No se pudo preparar el reto. Vuelve a intentarlo.')}
  });
 }
 function step(dt:number,playing:boolean,inCar:boolean){
  if(!mode)return;
  if(inCar||body.swimming){cancel();return}
  if(!view||!playing||!(dt>0))return;
  time+=dt;
  const result=view.step(body,dt,time);
  if(!result)return;
  const elapsed=Math.round(time*10);
  let suffix='';
  if(result.success&&(!best[mode]||elapsed<best[mode])){
   best[mode]=elapsed;
   suffix=' · '+(elapsed/10).toFixed(1).replace('.',',')+' s';
  }
  cancel();notify(result.message+suffix);
 }
 function status(){
  if(loading)return 'Preparando el reto…';
  return view?.hint(body,time)??'';
 }
 return {start,step,cancel,status,get mode(){return mode},get best(){return {...best}}};
}
export function direction(p:Point,q:Point){return atan2(q.x-p.x,q.z-p.z)}
export function turn(yaw:number,target:number,dt:number){
 const d=target-yaw;
 return yaw+atan2(sin(d),cos(d))*(1-Math.exp(-min(.25,dt)*11));
}
export function face(angle:number){return angle+PI}
