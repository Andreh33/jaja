import { Vector3 } from 'three';
import { throwScale } from '../force';
import { clamp, type Body, type Ground } from '../ground';
import type { Player, Pose } from '../network/types';

export type HeroEvent = {
  kind: 'punch' | 'grab' | 'throw' | 'drop';
  to: string;
  x: number;
  y: number;
  z: number;
  power: number;
};

const reach = 16;
const fist = 4.35;
const holdCost = .22;
const drain = .149;
const maxGrip = 4.5;
type Point = Pick<Body,'x'|'y'|'z'>;
const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

export function heroes(
  ground: Ground, body: Body, emit: (event:HeroEvent)=>void, notify:(message:string)=>void
) {
  let self = '', peers:Player[] = [];
  let holding:string|null = null, heldBy:string|null = null;
  let energy=1, pause=0, grip=0, flight=0, cooldown=0, blocked=0;
  const eye=new Vector3(), line=new Vector3(), view=new Vector3(), hand=new Vector3(), current=new Vector3();
  const remote=(id:string)=>peers.find(p=>p.id===id&&p.online)?.pose;

  function send(kind:HeroEvent['kind'],to:string,d:Point,power=0){
    emit({kind,to,x:d.x,y:d.y,z:d.z,power});
  }
  function stop(){
    if(heldBy)body.vx=body.vz=body.vy=0;
    heldBy=holding=null;
    blocked=grip=0;
  }
  function release(){
    const to=holding||heldBy;
    stop();
    if(to)send('drop',to,{x:0,y:0,z:-1});
  }
  function clear(){
    release();
    flight=pause=cooldown=0;
    energy=1;
    self=''; peers=[];
  }
  function sync(id:string,list:Player[]){
    if(id!==self){stop();flight=pause=cooldown=0;energy=1}
    self=id;
    peers=list;
    const peer=holding||heldBy;
    if(peer&&!remote(peer))stop();
  }
  function visible(at:Point,other:Point){
    eye.set(at.x,at.y+1.48,at.z);
    line.set(other.x,other.y+1.22,other.z).sub(eye);
    const length=line.length();
    return length<.1||ground.ray(eye,line.normalize(),length,'aim',o=>o.part.solid!==false).length>=length-.08;
  }
  // Score the actual camera ray first. A second ray from the avatar's eye
  // compensates for over-the-shoulder parallax at arm's length.
  function target(from:Vector3,dir:Vector3,range:number){
    view.copy(dir).normalize();
    if(!self||!view.lengthSq())return null;
    let winner:string|null=null, best=Infinity;
    for(const peer of peers){
      const p=peer.pose;
      if(!peer.online||peer.id===self)continue;
      const d=distance(p,body);
      if(d>range)continue;
      function miss(x:number,y:number,z:number){
        const depth=(p.x-x)*view.x+(p.y+1.16-y)*view.y+(p.z-z)*view.z;
        if(depth<-.03)return Infinity;
        const height=y+view.y*depth-p.y;
        return Math.hypot(p.x-x-view.x*depth,p.z-z-view.z*depth,height-clamp(height,.29,1.73));
      }
      const front=(p.x-body.x)*view.x+(p.y-body.y)*view.y+(p.z-body.z)*view.z;
      if(front<-.08)continue;
      const offset=Math.min(miss(from.x,from.y,from.z),miss(body.x,body.y+1.53,body.z));
      const radius=.56+Math.min(.83,d*.073);
      if(offset>radius)continue;
      const score=offset/radius+d*.062;
      if(score>=best||!visible(body,p))continue;
      winner=peer.id;best=score;
    }
    return winner;
  }
  function spend(amount:number){
    if(cooldown>0)return false;
    if(energy<amount){notify('Recupera energía');return false}
    energy=Math.max(0,energy-amount);pause=.69;cooldown=.19;
    return true;
  }
  function grab(from:Vector3,dir:Vector3){
    if(holding){release();return true}
    if(heldBy||flight>0)return true;
    const to=target(from,dir,reach);
    if(!to)return false;
    if(!spend(holdCost))return true;
    holding=to;grip=0;cooldown=0;
    send('grab',to,view);
    return true;
  }
  function punch(from:Vector3,dir:Vector3,power:number){
    if(heldBy||flight>0)return true;
    const charge=clamp(Number.isFinite(power)?power:0,0,1);
    view.copy(dir).normalize();
    if(holding){
      if(!spend(.17+.11*charge))return true;
      const to=holding;
      stop();
      send('throw',to,view,charge);
      return true;
    }
    const to=target(from,dir,fist+charge*2.35);
    if(!to)return false;
    if(spend(.074+.044*charge))send('punch',to,view,charge);
    return true;
  }
  function receive(from:string,event:HeroEvent){
    if(!self||from===self||event.to!==self)return false;
    const {kind,x,y,z,power}=event;
    if(kind==='drop'){
      if(heldBy!==from&&holding!==from)return false;
      stop();
      return true;
    }
    const sender=remote(from);
    if(!sender||![x,y,z,power].every(Number.isFinite)||power<0||power>1)return false;
    const mag=Math.hypot(x,y,z);
    if(mag<.8||mag>1.2)return false;
    const gap=distance(body,sender);
    if(kind==='grab'){
      // Concurrent grabs are settled identically at both ends.
      if(heldBy===from)return true;
      if(holding===from&&self<from)return false;
      if(gap>reach+4||flight>0||heldBy||(holding&&self<from)||!visible(sender,body)){
        send('drop',from,{x:0,y:0,z:-1});
        return false;
      }
      if(holding===from)stop();else release();
      heldBy=from;
      return true;
    }
    if(kind==='throw'){
      if(heldBy!==from)return false;
    }else if(kind==='punch'){
      if(gap>fist+2.35*power+3.5||!visible(sender,body))return false;
    }else return false;
    if(heldBy===from)stop();else release();
    const launch=kind==='throw';
    const speed=(launch?29+power*13:17+power*10)*throwScale;
    const lift=launch?10+power*4:7.3+power*3.4;
    body.vx=x/mag*speed;body.vz=z/mag*speed;
    body.vy=clamp(lift+y/mag*(launch?18:12),4,25);
    body.grounded=false;
    flight=launch?2.45:1.75;
    return true;
  }
  function tether(p:Pose,dt:number){
    const c=Math.cos(p.pitch);
    view.set(-Math.sin(p.yaw)*c,Math.sin(p.pitch),-Math.cos(p.yaw)*c);
    eye.set(p.x,p.y+1.54,p.z);
    const reach=ground.ray(eye,view,2.52,'aim',o=>o.part.solid!==false).length;
    hand.copy(eye).addScaledVector(view,Math.max(.35,reach-.48));
    hand.y-=1.04;
    current.set(body.x,body.y,body.z);
    hand.sub(current);
    const lag=hand.length();
    if(lag>22||grip>maxGrip+.7){release();return}
    const k=Math.min(34/Math.max(.01,lag),(1-Math.exp(-14*dt))/dt);
    body.vx=hand.x*k;body.vy=hand.y*k;body.vz=hand.z*k;
    body.grounded=false;
    ground.advance(body,dt,true);
    blocked=lag>1.8&&distance(body,current)<dt*.3?blocked+dt:0;
    if(blocked>.36)release();
  }
  function step(dt:number){
    if(dt<=0)return !!heldBy||flight>0;
    cooldown=Math.max(0,cooldown-dt);
    pause=Math.max(0,pause-dt);
    if(heldBy||holding)grip+=dt;
    if(holding){
      energy=Math.max(0,energy-dt*drain);pause=.69;
      if(grip>=maxGrip||energy===0)release();
    }else if(!pause)energy=Math.min(1,energy+dt*.217);
    if(heldBy){
      const caster=remote(heldBy);
      if(caster){tether(caster,dt);return true}
      stop();
    }
    if(flight<=0)return false;
    const damp=Math.exp(-dt*.52);
    body.vx*=damp;body.vz*=damp;
    const vx=body.vx,vz=body.vz;
    ground.advance(body,dt);
    // Rebound only in the contact normal removed by the city solver.
    body.vx-=(vx-body.vx)*.31;
    body.vz-=(vz-body.vz)*.31;
    flight=body.grounded||body.swimming?0:Math.max(0,flight-dt);
    if(!flight){body.vx*=.29;body.vz*=.29}
    return true;
  }
  return {
    sync,receive,grab,punch,step,release,clear,
    get holding(){return holding},get heldBy(){return heldBy},
    get energy(){return energy},get thrown(){return flight>0}
  };
}
