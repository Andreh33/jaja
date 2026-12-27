import * as T from 'three';
import type {Ground,Body} from '../ground';
import {assembly,recycle} from '../pistas-formas';
import {companion} from '../casa/companions';
import {figura} from '../pueblo/figura';
import {apoyo} from '../pueblo/apoyo';
import {gestures} from '../pueblo/gestos';
import {distance,type Point} from './protocol';
import {direction,face,line,turn,type Game,type Path,type Tell} from './retos';
import {keyring} from './stage';
const {sin,cos,min,max,abs,ceil,PI}=Math;
const end=(message:string,success=false)=>({message,success});
const arc=(d:number)=>Math.atan2(sin(d),cos(d));
const guard=(body:Body,path:Path,t:number)=>{
 if(distance(body,path.start)>27||abs(body.y-path.start.y)>2.7)return end('Has salido de la plaza');
 if(t>=26)return end('¡Se acabó el tiempo! Prueba otra vez');
};
function puppy(scene:T.Scene,path:Path,ground:Ground,talk:Tell){
 const dog=companion('dog','#db9d56',1);
 const keys=keyring(false);
 dog.mouth.add(keys);keys.scale.setScalar(1.38);keys.position.set(.03,-.403,.74);
 const root=dog.root,p=root.position;
 root.name='Chispa · el llavero';
 const shadow=apoyo([0,0,.329,.51]);root.add(shadow);
 scene.add(root);
 p.copy(path.stops[0]);
 root.rotation.y=face(path.angle);
 let target=1,feints=0,stopped=0,blocked=0,clock=0;
 talk('keysHide',p.x,p.z);
 function step(body:Body,dt:number,t:number){
  const done=guard(body,path,t);if(done)return done;
  const d=distance(body,p);
  if(body.grounded&&t>.68&&d<1.25&&line(ground,body,p)){
   talk('keysFound',body.x,body.z);
   return end('¡Has recuperado el llavero de Chispa!',true);
  }
  let moving=false;
  stopped=max(0,stopped-dt);
  if(t>3.1&&feints<2&&target>=path.stops.length&&d<3.73&&t<13){
   feints++;
   const angle=direction(body,p);
   for(const a of [1.01,-1.01,1.58,-1.58]){
    const pos={x:p.x+4.3*sin(angle+a),z:p.z+4.3*cos(angle+a),y:p.y};
    if(distance(pos,path.start)>11.8)continue;
    const dest=line(ground,p,pos);
    if(dest){path.stops.push(dest);stopped=.16;break}
   }
  }
  const goal=path.stops[target];
  if(goal&&t>.56&&stopped<=0){
   const angle=direction(p,goal);
   root.rotation.y=turn(root.rotation.y,angle,dt);
   const length=distance(goal,p);
   if(length<.21)target++;
   else if(abs(arc(root.rotation.y-angle))<.89){
    const step=min(1,dt*3.48/length);
    const next=line(ground,p,{x:p.x+(goal.x-p.x)*step,z:p.z+(goal.z-p.z)*step,y:p.y});
    if(next){
     moving=true;p.copy(next);
     blocked=0;
    }else if((blocked+=dt)>.5){target=path.stops.length;feints=2}
   }
  }else root.rotation.y=turn(root.rotation.y,direction(p,body),dt);
  clock+=dt*(moving?1.82:1);
  dog.pose(clock,moving,moving?.09:.91,0,moving?0:max(0,sin(t*4.32)));
  keys.rotation.z=.33*sin(clock*7.9);
  keys.rotation.y=.27*cos(clock*6);
 }
 return {step,hint(body:Body,t:number){
  return '¡Chispa se lleva la llave de repuesto! · '+ceil(distance(p,body))+' m · '+ceil(26-t)+' s';
 },dispose(){
  shadow.geometry.dispose();shadow.material.dispose();
  root.removeFromParent();keys.removeFromParent();keys.geometry.dispose();keys.material.dispose();dog.dispose();
 }};
}

const colours=['roja','azul','amarilla'];
function chair(i:number,p:Point,yaw:number){
 const group=new T.Group(),a=assembly(),c=[0xcb3039,0x235cbc,0xffac20][i],steel=0xc4caca;
 group.name='Silla '+colours[i];
 for(const s of [-1,1]){
  const x=s*.241;
  a.bar([x,.015,.243],[x,.52,-.236],.018,steel);
  a.bar([x,.014,-.23],[x,.483,.232],.018,steel);
  a.bar([x,.468,-.203],[x,.9,-.284],.019,steel);
  a.box(x,.61,0,.053,.031,.429,c);
  a.bar([x,.48,.166],[x,.61,.166],.013,steel);
  for(const z of [-.236,.238])a.box(x,.017,z,.056,.034,.046,0x313539);
 }
 a.box(0,.468,0,.485,.042,.492,c);
 for(let j=0;j<4;j++)a.box(0,.665+j*.067,-.237-j*.013,.469,.056,.038,c);
 // Stripe counts distinguish the three chairs independently of colour.
 for(let k=0;k<=i;k++)a.box((k-.5*i)*.12,.501,.04,.031,.009,.372,0xfff0d7);
 group.add(a.mesh('Silla plegable',.5,.19));
 const n={role:'abuela' as const,yaw,...p};
 const mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
 const actor=figura(n,mobile),motion=gestures(n);
 actor.root.rotation.y=PI;
 actor.root.visible=false;group.add(actor.root,apoyo([0,.021,.53,.58]));
 group.position.copy(p);group.rotation.y=yaw;
 function sit(t:number,body:Body,elapsed:number){
  actor.root.visible=true;
  const u=min(1,elapsed/.48);
  actor.root.position.set(0,.047+.32*(1-u)**2,.059);
  const state=motion(t,arc(direction(p,body)-yaw),distance(p,body),false,false,true,true);
  state.lean=.16;state.nod+=.157;
  actor.pose(t,state,0,true);
  actor.skeleton.bones[3].rotation.x+=.137+.087*sin(2.42*t+p.x);
 }
 return {group,sit,dispose(){actor.skeleton.dispose();recycle(group)}};
}
function chairs(scene:T.Scene,path:Path,ground:Ground,talk:Tell,order:number){
 const seats=path.stops.map((p,i)=>chair(i,p,face(path.angle)+(.21-.21*i)));
 const layout=[[2,0,1],[0,2,1],[1,0,2],[1,2,0],[0,1,2],[2,1,0]][order%6];
 let current=0,hold=0;
 const filled:number[]=[];
 for(const a of seats)scene.add(a.group);
 const mark=assembly();
 mark.ring(0,0,0,.562,.026,0xffcb43);
 const target=mark.mesh('Reserva de sitio');
 scene.add(target);
 const origin=path.stops[layout[0]];
 talk('grannyGossip',origin.x,origin.z);
 function step(body:Body,dt:number,t:number){
  const done=guard(body,path,t);if(done)return done;
  for(let i=0;i<filled.length;i++)seats[layout[i]].sit(t,body,t-filled[i]);
  if(current>=3){
   if(t-filled[2]>1.82)return end('Tres vecinas, tres sillas y toda la plaza al día',true);
   return;
  }
  const index=layout[current],p=path.stops[index];
  target.position.set(p.x,p.y+.043,p.z);
  const d=distance(body,p);
  if(body.grounded&&d<1.46&&line(ground,body,p))hold=min(1,hold+dt/.61);
  else hold=max(0,hold-dt*2);
  target.scale.setScalar(1+.061*sin(t*5)-.32*hold);
  if(hold>=1){
   filled.push(t);seats[index].sit(t,body,0);
   hold=0;current++;
   target.visible=current<3;
   if(current===3)talk('chair',p.x,p.z);
  }
 }
 return {step,hint(body:Body,t:number){
  if(current>=3)return '¡Aquí no cabe ni un chisme más!';
  const id=layout[current];
  return (hold?'Guardando sitio…':'Ve a la silla '+colours[id]+' · '+ceil(distance(body,path.stops[id]))+' m')+
    ' · '+current+'/3 · '+ceil(26-t)+' s';
 },dispose(){
  for(const a of seats)a.dispose();
  target.removeFromParent();target.geometry.dispose();target.material.dispose();
 }};
}
export function recreo(scene:T.Scene,mode:Game,path:Path,ground:Ground,talk:Tell,order:number){
 return mode==='puppy'?puppy(scene,path,ground,talk):chairs(scene,path,ground,talk,order);
}
