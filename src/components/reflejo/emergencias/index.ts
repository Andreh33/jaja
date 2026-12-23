import type {Scene} from 'three';
import type {Ground} from '../ground';
import type {instrument} from '../sound';
import type {cruise} from '../vehicles/cruise';
import {valleyReady} from '../vega/data';
import type {approach} from './route';
import type {unidad} from './unidad';

type Point={x:number;y:number;z:number};
type Reports=Pick<ReturnType<typeof cruise>,'carHits'|'pedestrianHits'|'vehicle'>;
type Path=NonNullable<ReturnType<typeof approach>>[number];
type Unit=ReturnType<typeof unidad>&{
 path:Path;time:number;origin:number;stop:number;signal:number;side:number;
 remove?:()=>void;
};
const {min,max,sin,cos,hypot}=Math;
const gap=(p:Point,q:Point)=>hypot(q.x-p.x,q.z-p.z);

export function rescate(scene:Scene,ground:Ground,driver:Reports,sound:Pick<ReturnType<typeof instrument>,'emit'>,mobile:boolean){
 const dispatch:Unit[]=[];
 let site:Point|undefined,serial=0,disposed=false,delay=0;
 let cars=driver.carHits,walkers=driver.pedestrianHits;
 let vehicle=driver.vehicle?.id,damage=driver.vehicle?.damage??0;
 function clear(){
  serial++;site=undefined;
  for(const u of dispatch){u.remove?.();u.dispose()}
  dispatch.length=0;
 }
 function reset(){
  clear();
  cars=driver.carHits;walkers=driver.pedestrianHits;
  vehicle=driver.vehicle?.id;damage=driver.vehicle?.damage??0;
  delay=0;
 }
 function call(at:Point,person=false){
  if(disposed||site||delay>0||at.y<-.65||!Number.isFinite(at.x+at.y+at.z))return;
  const point={x:at.x,y:at.y,z:at.z},request=++serial;
  site=point;
  // No vehicles, textures, route graph or personnel at startup. A reset
  // while either chunk is downloading invalidates the whole dispatch.
  return Promise.all([import('./route'),import('./unidad')]).then(([routes,{unidad}])=>{
   if(disposed||request!==serial)return;
   const paths=routes.approach(point,valleyReady()?.network??[],ground.opening>.05);
   if(paths){
    const shared=paths.length===1||paths[0].getPointAt(8/paths[0].getLength())
      .distanceTo(paths[1].getPointAt(8/paths[1].getLength()))<8;
    let paired=false;
    for(let i=0;i<2;i++){
     const path=paths[i%paths.length];
     const stop=8.4+(paired&&shared?10:0);
     const origin=min(i?104:85,path.getLength()-.1);
     if(origin-stop<15)continue;
     const fire=person?i===1:i===0;
     const unit=unidad(fire,mobile);
     unit.root.visible=false;scene.add(unit.root);
     dispatch.push({...unit,path,origin,stop,time:i?(shared?-3.8:-2.64):-.37,signal:0,side:1});
     paired=true;
    }
   }
   if(!dispatch.length){clear();delay=3}
  }).catch(()=>{if(serial===request){clear();delay=6}});
 }
 function update(dt:number,body:Point){
  if(disposed||dt<=0)return;
  delay=max(0,delay-dt);
  const car=driver.vehicle;
  const harm=car?.damage??0;
  const pedestrian=driver.pedestrianHits>walkers;
  const severe=car&&vehicle===car.id&&((harm>=.81&&damage<.81)||harm-damage>.21);
  if(pedestrian||driver.carHits>cars||severe)void call(car??body,pedestrian);
  cars=driver.carHits;walkers=driver.pedestrianHits;
  vehicle=car?.id;damage=harm;
  if(!site)return;
  if(gap(body,site)>252){clear();delay=2;return}
  if(!dispatch.length)return;
  let active=0;
  for(const u of dispatch){
   u.time+=dt;
   const {origin,stop,time:t,path,root}=u;
   const length=path.getLength(),span=origin-stop;
   const arrival=span/10.6+1.3,leave=arrival+18,away=span/7.9+1.5;
   if(t>=leave&&u.remove){u.remove();u.remove=undefined}
   if(t>leave+away){root.visible=false;continue}
   active++;
   if(t<0)continue;
   const f=min(1,t/arrival),r=max(0,min(1,(t-leave)/away));
   // Approach and reverse along exactly the same street. No turn through
   // nearby façades or mid-street jump to a new vehicle heading.
   const s=stop+span*(1-f-f*f+f*f*f+r*r*(2-r));
   const p=path.getPointAt(s/length),v=path.getTangentAt(s/length);
   const shift=.76;
   p.x-=v.z*shift;p.z+=v.x*shift;
   p.y=ground.footHeight(p.x,p.z,0);
   root.position.copy(p);
   root.rotation.y=Math.atan2(v.x,v.z);
   root.visible=gap(body,p)<(mobile?133:190)&&!ground.inWater(p.x,p.z,p.y);
   if(!root.visible)continue;
   if(t>=arrival&&t-dt<arrival){
    const x=p.x+cos(root.rotation.y)*1.71,z=p.z-sin(root.rotation.y)*1.71;
    u.side=ground.safe({x,y:p.y,z})?1:-1;
    // Collidable while parked only. Never create a solid around a player.
    if(gap(body,p)>5&&ground.safe(p)){
     u.remove=ground.fixtures([{x:p.x,y:p.y+1.328,z:p.z,w:2.06,h:2.593,d:5.991,
      ry:root.rotation.y,color:'#ffeeab',fixed:true,surface:'steel'}]);
    }
    sound.emit('brake',p,.17,.97);
    sound.emit('door',p,.38,1.08,.46);
   }
   const park=max(0,min(1,(t-arrival-.42)/2,(leave-t-.38)/2));
   u.animate(t,park,u.side,origin-s);
   if(t<arrival-.21&&t>=u.signal&&gap(body,p)<95){
    // Use spatial audio, never the police channel, which follows pursuits.
    u.signal=t+1.33;
    sound.emit('horn',p,.172,1.54);
    sound.emit('horn',p,.165,1.19,.288);
   }
   if(t>=leave&&t-dt<leave)sound.emit('door',p,.316,.91);
  }
  if(!active){clear();delay=4}
 }
 return {get active(){return !!site},call,update,reset,dispose(){disposed=true;clear()}};
}