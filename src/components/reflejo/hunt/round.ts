import {reserves} from './reserves';

export type HuntEvent={kind:'hunt';round:number;site:number;mask:number;flush:number;at:number};
export const duration=90_000;
export function isHunt(e:HuntEvent){
 return Object.keys(e).length===6&&e.kind==='hunt'&&Number.isInteger(e.site)&&!!reserves[e.site]&&
  Number.isSafeInteger(e.round)&&e.round>0&&Number.isInteger(e.mask)&&e.mask>=0&&e.mask<0x1000000&&
  Number.isInteger(e.flush)&&e.flush>=-1&&e.flush<24&&Number.isInteger(e.at)&&e.at>=0&&e.at<=duration;
}

// Repeated score snapshots tolerate dropped messages. If two shots were
// simultaneous, assign the piece to the first seat on all peers.
export function standings(scores:ReadonlyMap<number,number>){
 let taken=0;
 const board=[...scores.keys()].sort((a,b)=>a-b).map(seat=>{
  let remaining=scores.get(seat)!&~taken,count=0;
  taken|=remaining;
  while(remaining){remaining&=remaining-1;count++}
  return {seat,count};
 });
 board.sort((a,b)=>b.count-a.count||a.seat-b.seat);
 return {board,taken,total:board.reduce((sum,row)=>sum+row.count,0)};
}

export function scorecard(){
 const scores=new Map<number,number>();
 const ads=new Map<number,{notice:HuntEvent;time:number}>();
 let site=-1,round=0,mine=0,sendAt=0;
 function adopt(start:number){
  round=start;scores.clear();scores.set(mine,0);sendAt=0;
  for(const [seat,{notice}] of ads)if(site===notice.site&&round===notice.round)scores.set(seat,notice.mask);
 }
 function join(index:number,now:number,seat:number,shared:boolean){
  site=index;mine=seat;
  let start=now+(shared?6000:0);
  if(shared)for(const {notice:e,time} of ads.values()){
   if(e.site===site&&now-time<3500&&now<e.round+duration-3000)start=Math.min(start,e.round);
  }
  adopt(start);
 }
 function receive(seat:number,event:HuntEvent,now:number){
  if(now<event.round-8000||now>event.round+duration+3000)return false;
  ads.set(seat,{notice:event,time:now});
  if(event.site!==site||seat===mine)return false;
  if(now<round&&event.round<round&&now<event.round+duration-3000)adopt(event.round);
  if(event.round!==round)return false;
  scores.set(seat,(scores.get(seat)??0)|event.mask);
  return true;
 }
 function snapshot(now:number,force=false,flush=-1):HuntEvent|undefined{
  if(site<0||(!force&&now<sendAt))return;
  sendAt=now+800;
  return {kind:'hunt',site,round,mask:scores.get(mine)??0,flush,at:Math.max(0,Math.min(duration,now-round))};
 }
 function hit(id:number,now:number){
  if(site<0||now<round||now>=round+duration||standings(scores).taken&(1<<id))return false;
  scores.set(mine,scores.get(mine)!|(1<<id));return true;
 }
 return {get site(){return site},get start(){return round},get mine(){return mine},join,receive,snapshot,hit,
  board:()=>standings(scores),leave(){site=-1;scores.clear()},reset(){ads.clear();scores.clear();site=-1}};
}
