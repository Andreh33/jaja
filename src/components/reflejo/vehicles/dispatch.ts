import type { VehiclePose } from '../network/types';
import type { Target } from './force-impact';
import { pursuit, patrolLimit, type OfficerPose } from './pursuit';

type Guard=ReturnType<typeof pursuit>;
type Position=Pick<VehiclePose,'x'|'y'|'z'>;
type Reports={stolen:boolean;carHits:number;pedestrianHits:number};
const gap=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z);

// Reports belong to this player only. Consume them on an incident so
// escaping the search cannot trigger another alert on the next frame.
export function offences(){
 let vehicles=0,people=0,reported:number|undefined;
 function reset(){vehicles=people=0;reported=undefined}
 function inspect(car:VehiclePose|undefined,licensed:boolean,reports:Reports,wanted:boolean){
  const {stolen,carHits,pedestrianHits}=reports;
  vehicles=Math.min(vehicles,carHits);people=Math.min(people,pedestrianHits);
  if(car?.id!==reported)reported=undefined;
  const reason=carHits-vehicles>=2?'Dos choques con vehículos':
   pedestrianHits-people>=3?'Tres peatones atropellados':
   car&&reported===undefined?(stolen?'Vehículo robado':!licensed&&Math.abs(car.speed)>.85?'Conduces sin carnet':undefined):undefined;
  if(wanted||car&&reason){
   vehicles=carHits;people=pedestrianHits;reported=car?.id;
   if(!wanted)return reason;
  }
 }
 return {inspect,reset};
}

export function dispatch(clear:Parameters<typeof pursuit>[1],street:Parameters<typeof pursuit>[3],
 traffic:()=>Iterable<Target>,crash:(speed:number)=>void){
 const fleet:Guard[]=[],active=new Set<Guard>();
 const units:VehiclePose[]=[],officers=new Map<number,OfficerPose>(),cars:Target[]=[];
 let last:VehiclePose,elapsed=0,next=10,cooldown=0;
 function reset(){
  active.clear();fleet.length=units.length=cars.length=0;officers.clear();
  elapsed=cooldown=0;next=10;
 }
 function refresh(){
  units.length=0;officers.clear();
  for(const guard of fleet)if(guard.deployed){
   units.push(guard.patrol);
   if(guard.officer)officers.set(guard.patrol.id,guard.officer);
  }
 }
 function sample(){
  cars.length=0;
  for(const car of traffic())cars.push(car);
 }
 function add(target:VehiclePose,roaming?:VehiclePose){
  if(fleet.length>=patrolLimit)return;
  let id=-3;
  while(fleet.some(g=>g.patrol.id===id))id--;
  const guard=pursuit(target,clear,roaming,street,{id,traffic:cars,units,crash});
  if(!guard.deployed&&active.size)return;
  fleet.push(guard);active.add(guard);refresh();
  return guard;
 }
 function begin(car:VehiclePose,roaming?:VehiclePose){
  last={...car};elapsed=cooldown=0;next=10;
  // Reuse visible parked units without teleporting them.
  for(const guard of fleet)active.add(guard);
  if(!active.size){sample();add(car,roaming)}
 }
 function nearest(target:Position){
  let best:Guard|undefined,d=Infinity;
  for(const guard of active){
   const distance=guard.deployed?gap(guard.officer??guard.patrol,target):Infinity;
   if(!best||guard.arrest>best.arrest||guard.arrest===best.arrest&&distance<d){best=guard;d=distance}
  }
  return best;
 }
 function prune(target:Position){
  for(let i=fleet.length-1;i>=0;i--){
   const g=fleet[i];
   if(!active.has(g)&&(!g.deployed||gap(target,g.patrol)>160))fleet.splice(i,1);
  }
  refresh();
 }
 function step(dt:number,body:Position,car:VehiclePose|undefined,length:number|undefined,width:number|undefined,
  damage:(amount:number,position:Position)=>void){
  const target=car??body;
  if(!active.size){if(fleet.length)prune(target);return}
  elapsed+=dt;cooldown=Math.max(0,cooldown-dt);
  if(car)Object.assign(last,car);
  sample();
  let caught:Guard|undefined;
  for(const guard of active){
   const result=guard.step(dt,target,!!car,length,width);
   if(result==='caught'){caught=guard;break}
   if(result==='lost'){guard.stop();active.delete(guard);continue}
   // A pile-up of patrols must not multiply damage per strike.
   if(car&&guard.hit&&cooldown<=1e-6){
    damage(guard.hit,guard.patrol);cooldown=4.5;
   }
  }
  if(caught||!active.size){
   for(const guard of active)guard.stop();
   active.clear();prune(target);cars.length=0;
   return caught?{type:'caught' as const,id:last.id,officer:caught.officer}:{type:'lost' as const};
  }
  prune(target);
  // Reinforcements arrive on a ten-second cadence only with a fresh
  // sighting. Never reveal a player who has just ducked behind a block.
  if(elapsed+1e-6>=next&&fleet.length<patrolLimit){
   if([...active].some(g=>g.deployed&&!g.hidden&&gap(g.patrol,target)<105)){
    const origin=car??{...last,...body,speed:0};
    if(add(origin)){next+=10;return {type:'backup' as const}}
   }
   next=elapsed+.5;
  }
 }
 return {units,officers,reset,begin,step,nearest,get wanted(){return active.size>0},
  get count(){let count=0;for(const guard of active)if(guard.deployed)count++;return count},
  sirenDistance(target:Position){
   // When the officer exits, the sound still comes from the parked car.
   let distance=Infinity;
   for(const guard of active)if(guard.deployed)distance=Math.min(distance,gap(guard.patrol,target));
   return distance<Infinity?distance:undefined;
  }};
}
