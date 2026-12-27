import type {Scene} from 'three';
import {memoria} from './memoria';
import type {Resident} from '../paseantes/portrait-plaza';
import type {TownMouth} from '../street-voices';
import type {TownCue} from '../verbena/guion';
import type {Ground} from '../ground';
import type {JobPanel} from '../jobs/shift';
import {balconies,elders,gap,ranks,type Persona} from './sitios';
import {counter,mercado,sellers,taximetro,type Cue,type Motor,type Position,type Wallet} from './negocios';

type District={night:boolean;wanted:boolean;busy:boolean;damage:number;broken?:ReadonlySet<number>};
type Cast=ReturnType<typeof import('./vecinos').vecinos>;
type Talk=(cue:Cue,x?:number,z?:number,line?:string,actor?:TownMouth)=>void;
const {abs,sin,cos}=Math;
const everyone=[...elders,...ranks,...sellers,...balconies];
const atFoot=(p:Position)=>elders.find(n=>gap(p,n)<3.65&&abs(n.y-p.y)<1.9);
export function pueblo(scene:Scene,ground:Ground,body:Position&{swimming?:boolean},driver:Motor,wallet:Wallet,mobile:boolean,
 notify:(s:string)=>void,talk:Talk){
 let cast:Cast|undefined,loading=false,disposed=false,retry=0,clock=0,quiet=0;
 let crime=0,wanted=false,damage=-1,busy=false;
 let stateNight=false;
 let cars=driver.carHits,walkers=driver.pedestrianHits;
 const cooling=new Map<Persona,number>();
 const stories=new Set<string>();
 const memory=memoria();
 const mouths=new Map<Persona,TownMouth>();
 function remember(cue:TownCue,x=body.x,z=body.z,friend?:Resident){
  memory.remember(cue,x,z,driver.vehicle&&driver.carOnly?driver.selected:undefined,friend);
 }
 const ready=(n:Persona)=>clock>=(cooling.get(n)??0);
 const say=(line:Cue,n:Persona)=>{
  quiet=clock+5;
  // Taxi lines follow the actor after boarding, even when the caller
  // passes an updated world position rather than the original stand.
  const key='stand' in n?ranks.find(r=>r.stand===n.stand)??n:n;
  let mouth=mouths.get(key);
  if(!mouth){mouth={speaking:false,opening:0};mouths.set(key,mouth)}
  const familiar=memory.familiarity(key);
  const knownCar=driver.carOnly&&driver.vehicle&&memory.seenCar(driver.selected,n.x,n.z);
  const id=line==='family'&&familiar===1?'Z21':
   line==='haggle'&&familiar===1?'Z42':
   line==='market'&&stateNight?'Z39':
   line==='grannyPolice'&&knownCar?'Z06':
   line==='grannyGossip'&&memory.recentCar(n)?'Z18':undefined;
  // Context-specific first impressions give way to the regular take
  // rotation, even in a long play session in the same neighbourhood.
  const preferred=id&&!stories.has(id)?id:undefined;
  if(preferred)stories.add(preferred);
  talk(line,n.x,n.z,preferred,mouth);
 };
 const market=mercado(wallet,notify,say),taxi=taximetro(driver,wallet,notify,say,
  (car,goal,broken)=>cast?.detour(car,goal,broken));
 function prepare(){
  if(loading||cast||disposed||clock<retry)return;
  loading=true;
  void import('./vecinos').then(({vecinos})=>{
   if(!disposed)cast=vecinos(scene,ground,mobile,everyone,mouths,memory.familiarity);
  }).catch(()=>{retry=clock+5}).finally(()=>{loading=false});
 }
 function current(){
  if(driver.driving||body.swimming||body.y<-.31)return;
  return counter(body)??atFoot(body);
 }
 function balcony(){return !driver.driving&&balconies.find(n=>gap(n,body)<13&&(!n.host||cast?.visible(n))&&(body.x-n.x)*sin(n.yaw)+(body.z-n.z)*cos(n.yaw)>1)}
 function panel():JobPanel|undefined{
  if(disposed||busy||wanted)return;
  if(taxi.fare)return taxi.panel(body);
  const local=current();
  if(local?.role==='pregunton'){
   if(!ready(local))return;
   const visits=memory.familiarity(local);
   return {title:'El vecino de la fuente',hint:memory.rumor(local)??(visits>=3?'Ya eres de la familia':visits?'Se acuerda de tu última visita':'«A ti te conozco yo…»'),button:'Saludar'};
  }
  if(local){
   const offer=market.panel(local);
   if(offer&&!market.deal&&memory.familiarity(local)>0)offer.title+=' · Cliente habitual';
   return offer;
  }
  const cab=taxi.panel(body);
  const granny=!cab&&balcony();
  if(granny)return {title:'Desde el balcón',hint:memory.rumor(granny)??'La vecina quiere contarte una cosa',button:'Escuchar chisme'};
  return cab;
 }
 function cue(){return panel()?.button??''}
 function action(){
  if(!cue())return false;
  const n=current();
  if(n?.role==='pregunton'){
   say('family',n);cooling.set(n,clock+25);return true;
  }
  if(n)return market.action(n);
  const granny=balcony();
  if(granny&&!taxi.panel(body)){
    say('grannyGossip',granny);cooling.set(granny,clock+53);return true;
  }
  return taxi.action(body);
 }
 function update(dt:number,state:District){
  if(disposed||dt<=0)return;
  busy=state.busy;wanted=state.wanted;
  clock+=dt;stateNight=state.night;
  const crash=driver.carHits>cars||driver.pedestrianHits>walkers;
  const vandalism=damage>=0&&state.damage>damage;
  damage=state.damage;cars=driver.carHits;walkers=driver.pedestrianHits;
  if(!busy&&(crash||vandalism))crime=clock+4;
  const car=driver.vehicle,p=car??body;
  const local=busy||wanted||driver.driving?undefined:counter(body);
  market.tick(dt,local);
  taxi.tick(dt,busy,wanted,state.broken);
  const close=!!taxi.fare||cast?.walking(clock)||everyone.some(n=>gap(n,p)<(mobile?78:116));
  if(!close){
   cast?.sleep();
   return;
  }
  prepare();
  cast?.update(clock,p,taxi.fare,driver,state.night);
  if(busy||clock<quiet||market.deal||taxi.fare||body.y<-.65)return;
  const noise=car&&((car.lights&4)!==0||abs(car.speed)>13);
  const alert=wanted||crime>clock||noise;
  if(alert){
   const granny=balconies.find(n=>gap(n,p)<47&&ready(n)&&(!n.host||cast?.visible(n))&&
      (p.x-n.x)*sin(n.yaw)+(p.z-n.z)*cos(n.yaw)>-.9);
   if(granny){
    say(wanted?'grannyPolice':crime>clock?'grannyCrash':'grannyNoise',granny);
    crime=0;
    for(const n of balconies)if(gap(n,granny)<51)cooling.set(n,clock+26);
    return;
   }
  }
  if(wanted)return;
  const rank=taxi.available(p);
  if(rank&&car&&driver.carOnly&&!driver.frontOccupied&&abs(car.speed)<4&&ready(rank)){
   say(rank.role==='fiestero'?'drunkTaxi':'taxiOffer',rank);cooling.set(rank,clock+37);return;
  }
  if(local&&ready(local)){
   say('market',local);for(const n of sellers)cooling.set(n,clock+36);
   return;
  }
  if(driver.driving)return;
  const granny=balconies.find(n=>gap(n,p)<13&&ready(n)&&(!n.host||cast?.visible(n))&&
   (p.x-n.x)*sin(n.yaw)+(p.z-n.z)*cos(n.yaw)>1);
  if(granny){
   say('grannyGossip',granny);
   for(const n of balconies)if(gap(n,granny)<35)cooling.set(n,clock+53);
  }
 }
 function reset(){
  market.reset();taxi.reset();cast?.sleep();
  cars=driver.carHits;walkers=driver.pedestrianHits;crime=0;damage=-1;quiet=clock+.75;
 }
 return {remember,get riding(){return !!taxi.fare},update,action,panel,cue,reset,dispose(){disposed=true;memory.flush();mouths.clear();cast?.dispose();cast=undefined}};
}
