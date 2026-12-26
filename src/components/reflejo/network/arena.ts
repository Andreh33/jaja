import {districtType,validDistrict,type DistrictEvent} from './district-events';
import {validSocial,type Barrio} from '../verbena/protocol';
import {isFarmEvent,type FarmEvent} from '../farm/protocol';
import {isPrank,type Prank} from '../bromas/protocol';
import type { HeroEvent } from '../heroes';
import type { TennisEvent } from '../tennis/rally';

import {isHunt,type HuntEvent} from '../hunt/round';

export type Play = DistrictEvent | Barrio | Prank | HeroEvent | TennisEvent | HuntEvent | FarmEvent;
export type Turn = {seq:number; event:Play};
export type Delivery = {from:string; seat:number; event:Play};

export function validTurns(val:unknown):val is Turn[]{
  if(!Array.isArray(val)||!val.length||val.length>8)return false;
  let last=0;
  for(const entry of val){
    if(!entry||Object.keys(entry).length!==2||!Number.isSafeInteger(entry.seq)||entry.seq<=last||entry.seq>2147483647)return false;
    last=entry.seq;
    const e=entry.event;
    if(districtType(e?.kind)){if(!validDistrict(e))return false;continue}
    if(e?.kind==='vecinos'){if(!validSocial(e))return false;continue}
    if(e?.kind==='farm'){if(!isFarmEvent(e))return false;continue}
    if(e?.kind==='broma'){if(!isPrank(e))return false;continue}
    if(e?.kind==='hunt'){if(!isHunt(e))return false;continue}
    if(!e||![e.x,e.y,e.z,e.power].every(Number.isFinite)||e.power<0||e.power>1)return false;
    if('to' in e){
      const bumped=e.kind==='bump';
      if(bumped&&(!Array.isArray(e.contact)||e.contact.length!==3||!e.contact.every((n:number)=>Number.isFinite(n)&&Math.abs(n)<50000)))return false;
      if(!['punch','grab','throw','drop','bump'].includes(e.kind)||typeof e.to!=='string'||!/^[a-f0-9]{24}$/.test(e.to)||
        Object.keys(e).length!==(bumped?7:6)||Math.hypot(e.x,e.y,e.z)>1.05)return false;
    }else{
      if(!['join','leave','hit','point'].includes(e.kind)||Object.keys(e).length!==9||
        !Number.isInteger(e.n)||e.n<0||e.n>100000||![e.a,e.b].every(k=>Number.isInteger(k)&&k>=0&&k<=99)||
        !Number.isFinite(e.target)||Math.abs(e.target)>5||Math.max(Math.abs(e.x),Math.abs(e.z),Math.abs(e.y))>600)return false;
    }
  }
  return true;
}

/** One short rolling window per authenticated seat. A local data channel
 * can accelerate the same event, never choose the sender or replay a hit. */
export class Arena {
  private sent=0;
  private written=0;
  private last=-Infinity;
  private lastSend=-Infinity;
  private outgoing:Turn[]=[];
  private received=new Map<string,number>();
  private queue:Delivery[]=[];
  get active(){return performance.now()-this.last<3800}
  get pending(){return this.sent!==this.written && performance.now()-this.lastSend<3800}
  send(event:Play){
    const turn={seq:this.sent+1,event:{...event}};
    if(!validTurns([turn]))return;
    if(performance.now()-this.lastSend>3800)this.outgoing=[];
    this.last=this.lastSend=performance.now();
    this.sent=turn.seq;
    this.outgoing=[...this.outgoing.slice(-7),turn];
    return this.outgoing;
  }
  request(){return this.pending?this.outgoing:undefined}
  ack(turns?:Turn[]){
    if(turns?.length)this.written=Math.max(this.written,turns[turns.length-1].seq);
  }
  receive(peer:{id:string;seat:number;connection:string},data:unknown,quiet=false){
    if(!validTurns(data))return;
    const key=peer.id+peer.connection;
    let last=this.received.get(key)??0;
    for(const turn of data){
      if(turn.seq<=last)continue;
      last=turn.seq;
      if(!quiet){
        this.last=performance.now();
        if(this.queue.length===64)this.queue.shift();
        this.queue.push({from:peer.id,seat:peer.seat,event:turn.event});
      }
    }
    this.received.set(key,last);
  }
  read(){
    if(!this.queue.length)return;
    const pending=this.queue;
    this.queue=[];
    return pending;
  }
}
