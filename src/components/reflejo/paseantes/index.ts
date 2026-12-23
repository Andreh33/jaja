import {grip} from './grip';
import {propel} from '../force';
import * as T from 'three';
import {bodyAt,type Ground} from '../ground';
import {validHit} from '../network/street';
import type {Player} from '../network/types';
import type {instrument} from '../sound';
import {contact} from './contact';
import {hits,separate} from './impact';
import type {radiance} from '../radiance';
import {landing} from './landing';
import {motion} from './motion';
import type {Detail,Person} from './rig';
import {routes} from './routes';
import {traffic,launchSpeed} from './traffic';
import type {Crossings,WallHit} from './crossings';
import {chainReactions,type CrowdContact} from './chain';
import {wardrobe} from './wardrobe';

// World-space launch state, with the contact relative to the feet so a
// compact transport can retain enough precision for angular momentum.
export type CrowdHit={
 id:number;x:number;y:number;z:number;yaw:number;
 vx:number;vy:number;vz:number;dx:number;dy:number;dz:number;
};

export function paseantes(scene:T.Scene,ground:Ground,compact:boolean,sound:ReturnType<typeof instrument>,irradiance?:ReturnType<typeof radiance>['uniforms']){
 const root=new T.Group();
 root.name='Paseantes';root.visible=false;
 scene.add(root);
 const road=traffic(ground,p=>{if(!grasp.carries(p))sound.voices?.react(p,'danger')});
 let crossing:Crossings|undefined;
 const paths=routes(ground,road.cars),people=paths.people;
 const figures=people.map(person=>motion(ground,person));
 const sun=compact?scene.children.find((o):o is T.DirectionalLight=>o instanceof T.DirectionalLight&&o.castShadow):undefined;
 const clothing=wardrobe(people,root,irradiance,!!sun),shadows=contact(ground,root,people.length,sun);
 const spray=landing(root,ground,compact);
 const fresh=new Uint8Array(people.length),detail=new Int8Array(people.length).fill(-1);
 const falling:Person[]=[];
 const frustum=new T.Frustum(),view=new T.Matrix4(),bounds=new T.Sphere();
 const listener=new T.Vector3(),right=new T.Vector3(),source=new T.Vector3();
 const close=compact?9:13,street=compact?24:35,far=compact?62:87;
 let clock=0,hidden=false,disposed=false,lastSound=-1;
 function pose(person:Person){
  const figure=figures[person.id];
  if(!fresh[person.id]){
   figure.update(0,clock,2);
   fresh[person.id]=1;
  }
  return figure.rig;
 }
 let notify:((hit:CrowdHit)=>void)|undefined;
 let ownsCar:((id:number)=>boolean)|undefined;
 let report:((carId:number)=>void)|undefined;
 const received=new Map<number,{time:number;hit:CrowdHit}>();
 const impulse=new T.Vector3(),contactPoint=new T.Vector3();
 function launch(person:Person,velocity:T.Vector3,point:T.Vector3,local=true,wall?:WallHit,contact?:CrowdContact){
  if(grasp.person===person)grasp.clear();
  if(local&&!contact)propel(velocity);
  pose(person);
  figures[person.id].launch(velocity,point,wall,contact);
  if(local&&notify){
   const {id,body:{x,y,z},yaw}=person;
   notify({id,x,y,z,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),
    vx:velocity.x,vy:velocity.y,vz:velocity.z,dx:point.x-x,dy:point.y-y,dz:point.z-z});
  }
  if(sound.enabled&&point.distanceToSquared(listener)<24**2&&clock-lastSound>.07){
   sound.emit('vault',point,.24+Math.min(.48,velocity.length()*.031),.8+(person.id%5)*.064);
   lastSound=clock;
  }
 }
 function remoteHit(hit:CrowdHit){
  if(disposed||hidden||!validHit(hit)||!people[hit.id])return false;
  const {id,x,y,z,yaw,vx,vy,vz,dx,dy,dz}=hit;
  const last=received.get(id);
  if(last&&clock-last.time<.45){
   const h=last.hit;
   if(h.x===x&&h.y===y&&h.z===z&&h.vx===vx&&h.vy===vy&&h.vz===vz&&h.dx===dx&&h.dy===dy&&h.dz===dz)return false;
  }
  received.set(id,{time:clock,hit:{...hit}});
  const person=people[id],body=person.body;
  // Walk cycles are local. Rebase the struck walker to the sender's street
  // position, but preserve articulated momentum on a second mid-air strike.
  if(!person.stunned||(body.x-x)**2+(body.y-y)**2+(body.z-z)**2>.64){
   Object.assign(body,bodyAt(x,z,y));
   person.yaw=yaw;
   person.speed=person.talk=person.look=0;
   figures[id].reset();fresh[id]=1;
  }
  // A replicated vehicle may sweep across this same walker on the next tick.
  road.suppress(person,clock);
  launch(person,impulse.set(vx,vy,vz),contactPoint.set(x+dx,y+dy,z+dz),false);
  paths.startle(contactPoint,Math.min(11,3+impulse.length()*.54));
  return true;
 }
 function carStrike(person:Person,velocity:T.Vector3,point:T.Vector3,speed:number,vehicleId?:number){
  if(grasp.carries(person))return;
  if(vehicleId!==undefined)report?.(vehicleId);
  sound.voices?.react(person,speed?'impact':'escape');
  launch(person,velocity,point,true,speed>launchSpeed?crossing?.wall:undefined);
  paths.startle(point,Math.min(11,3+velocity.length()*.54));
 }
 const chain=chainReactions(ground,people,(p):boolean=>grasp.carries(p),launch,()=>crossing);
 const grasp=grip(ground,people,chain.fling);
 const interaction=hits(ground,people,pose,launch);
 function walkSound(person:Person,side:number,wet:number){
  const e=figures[person.id].rig[side===1?14:11].elements;
  source.set(e[12],e[13]+.19,e[14]).sub(listener);
  const distance=source.length();
  source.normalize();
  const wall=distance>2&&ground.ray(listener,source,distance-.26,'camera').length<distance-.26;
  sound.step(ground.floorSound(e[12],e[14],e[13]),.32+person.speed*.12,side,
   source.dot(right),distance,wet>.16&&e[13]<.42,wall);
 }
 function update(dt:number,time:number,camera:T.PerspectiveCamera,night:number,wet:number,war:boolean,peers:readonly Player[]=[]){
  if(disposed)return;
  hidden=war;
  root.visible=!war;
  if(war){paths.party('normal',listener);road.sample(0);return}
  // Keep the walk and the flight clock stopped when the workshop is paused.
  if(dt>0)clock+=dt;
  void time;
  camera.updateMatrixWorld();
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(view);
  listener.setFromMatrixPosition(camera.matrixWorld);
  right.setFromMatrixColumn(camera.matrixWorld,0);
  road.sample(dt);
  if(dt>0){
   paths.update(dt,clock,camera,grasp.carries);
   grasp.update(camera,dt);
   grasp.mirror(peers,dt);
   fresh.fill(0);
   road.collide(dt,clock,people,carStrike,ownsCar);
   chain.begin(dt);
  }
  // Limit foley to two nearby walkers, even when a plaza comes into view.
  let first=-1,second=-1,d1=144,d2=144;
  if(dt>0&&sound.enabled)for(const person of people){
   if(person.stunned||person.speed<.1)continue;
   const d=listener.distanceToSquared(person.body);
   if(d<d1){second=first;d2=d1;first=person.id;d1=d}
   else if(d<d2){second=person.id;d2=d}
  }
  shadows.begin(dt,clock);falling.length=0;
  for(const person of people){
   const {id,body,stunned}=person;
   bounds.center.copy(body);bounds.center.y+=.82;
   bounds.radius=stunned?2.36:1.28;
   const d=listener.distanceToSquared(bounds.center);
   const visible=d<far*far&&frustum.intersectsSphere(bounds);
   const hear=id===first||id===second;
   if(!visible){
    clothing.show(id,-1);
    if(!stunned&&!hear)continue;
   }
   const near=close+(detail[id]===0?1.5:0),mid=street+(detail[id]===1?2.5:0);
   const level:Detail=d<near*near?0:d<mid*mid?1:2;
   const bodyMotion=figures[id];
   if(dt>0||!fresh[id]||detail[id]!==level){
    bodyMotion.update(dt,clock,level);
    fresh[id]=1;
    detail[id]=level;
    if(stunned&&!person.stunned)paths.resume(person);
    if(dt>0&&visible&&bodyMotion.thump>0&&d<21**2)spray.burst(person,bodyMotion.rig,clock,bodyMotion.thump,wet);
    if(dt>0&&sound.enabled){
     if(hear&&bodyMotion.step)walkSound(person,bodyMotion.step,wet);
     if(bodyMotion.thump>0&&d<26**2&&clock-lastSound>.065){
      sound.emit(body.swimming?'splash':'impact',body,.2+.72*bodyMotion.thump,.78+(id%7)*.04);
      lastSound=clock;
     }
    }
   }
   if(person.stunned)falling.push(person);
   if(!visible)continue;
   clothing.show(id,level);
   clothing.pose(person,bodyMotion.rig,clock);
   shadows.draw(person,bodyMotion.rig,Math.sqrt(d));
  }
  if(dt>0&&falling.length>1)separate(falling,figures,dt);
  if(dt>0)chain.flush();
  shadows.end();spray.update(clock,night);
  clothing.update(wet,night);
 }
 return {
  update,people,party:paths.party,remoteHit,onThrown:chain.onThrown,
  road(service:Crossings){crossing=service},
  grasp,
  onHit(callback?:(hit:CrowdHit)=>void,authority?:(carId:number)=>boolean,onCrash?:typeof report){
   if(disposed)return;
   notify=callback;ownsCar=authority;report=onCrash;
  },
  impact(point:T.Vector3,radius:number,energy:number,direction?:T.Vector3){
   if(hidden||disposed||!(energy>0)||!(radius>0))return 0;
   const hit=interaction.impact(point,radius,energy,direction);
   paths.startle(point,Math.min(13,radius+2.6+energy*4.8));
   return hit;
  },
  trace(origin:T.Vector3,dir:T.Vector3,limit:number,pad=0){
   return hidden||disposed?Infinity:interaction.trace(origin,dir,limit,pad);
  },
  reset(){
   if(disposed)return;
   clock=0;lastSound=-1;grasp.reset();chain.reset();received.clear();road.reset();paths.reset();spray.reset();
   for(const figure of figures)figure.reset();
   detail.fill(-1);fresh.fill(0);root.visible=false;
  },
  dispose(){
   if(disposed)return;
   disposed=true;notify=ownsCar=report=undefined;received.clear();
   scene.remove(root);clothing.dispose();shadows.dispose();spray.dispose();
  }
 };
}
