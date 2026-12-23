import { Vector3, type Object3D } from 'three';
import { planarContact } from '../contact';
import { radius, type Piece } from '../ground';
import { throwScale } from '../force';
import { clamp, type Body, type Ground } from '../ground';
import type { Player, Pose } from '../network/types';

export type HeroEvent = {
  kind: 'punch' | 'grab' | 'throw' | 'drop' | 'bump';
  contact?: [number,number,number];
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
  ground: Ground, body: Body, emit: (event:HeroEvent)=>void, notify:(message:string)=>void,
  contacts?: {
    wall(point:Vector3,piece:Piece,closing:number,thrown:boolean):void;
    walker(from:Vector3,dir:Vector3,length:number,speed:number,pad:number):boolean;
  }
) {
  let self = '', peers:Player[] = [];
  let holding:string|null = null, heldBy:string|null = null;
  let energy=1, pause=0, grip=0, flight=0, cooldown=0, blocked=0;
  const eye=new Vector3(), line=new Vector3(), view=new Vector3(), hand=new Vector3(), current=new Vector3();
  const remote=(id:string)=>peers.find(p=>p.id===id&&p.online)?.pose;
  let senderId='', stagger=0, recoil=0, ux=0, uz=0, transferred=false;
  const start=new Vector3(),travel=new Vector3(),point=new Vector3();
  const normal={x:0,z:0,depth:0};
  // The client flying through the scene owns the next contact. Only the
  // nearest standing player, on the clear side of a wall, takes momentum.
  function bump(from:Vector3,dir:Vector3,length:number,speed:number,pad:number,ignore=''){
    if(!self||speed<4||!(length>0))return false;
    let best=length, recipient='';
    for(const peer of peers){
      if(!peer.online||peer.id===self||peer.id===ignore)continue;
      const p=peer.pose;
      const x=p.x-from.x, z=p.z-from.z;
      if(x*x+z*z>(length+pad+.5)**2)continue;
      const along=clamp((x*dir.x+z*dir.z)/Math.max(.0001,dir.x**2+dir.z**2),0,length);
      const y=clamp(from.y+along*dir.y,p.y+.27,p.y+1.48)-from.y;
      const d=x*dir.x+y*dir.y+z*dir.z;
      if(d<-.08)continue;
      const disc=(.31+pad)**2-(x*x+y*y+z*z-d*d);
      if(disc<0)continue;
      const t=Math.max(0,d-Math.sqrt(disc));
      if(t>=best)continue;
      point.copy(from).addScaledVector(dir,t);
      line.set(p.x,p.y+.92,p.z).sub(point);
      const len=line.length();
      if(len>.01&&ground.ray(point,line.normalize(),len,'aim',o=>o.part.solid!==false).length<len-.03)continue;
      best=t;recipient=peer.id;
    }
    if(!recipient)return false;
    point.copy(from).addScaledVector(dir,best);
    emit({kind:'bump',to:recipient,x:dir.x,y:dir.y,z:dir.z,power:clamp(speed/33,0,1),contact:[point.x,point.y,point.z]});
    return true;
  }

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
    flight=pause=cooldown=stagger=recoil=0;
    energy=1;
    self=''; peers=[];
  }
  function sync(id:string,list:Player[]){
    if(id!==self){stop();flight=pause=cooldown=stagger=recoil=0;energy=1}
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
    }else if(kind==='bump'){
      const c=event.contact;
      if(recoil>0||gap>82||!c||c.length!==3||!c.every(Number.isFinite))return false;
      point.set(...c);
      line.set(body.x,body.y+.93,body.z).sub(point);
      const len=line.length();
      if(len>2.65||len>.02&&ground.ray(point,line.normalize(),len,'aim',o=>o.part.solid!==false).length<len-.05)return false;
    }else return false;
    if(heldBy===from)stop();else release();
    const launch=kind==='throw';
    const secondary=kind==='bump';
    const speed=(launch?29+power*13:secondary?4+power*12:17+power*10)*throwScale;
    const lift=launch?10+power*4:secondary?3.5+power*3:7.3+power*3.4;
    body.vx=x/mag*speed;body.vz=z/mag*speed;
    body.vy=clamp(lift+y/mag*(launch?18:12),4,25);
    body.grounded=false;
    senderId=from;transferred=secondary;recoil=.65;stagger=0;
    const horizontal=Math.hypot(x,z)||1;
    ux=x/horizontal;uz=z/horizontal;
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
    recoil=Math.max(0,recoil-dt);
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
    if(stagger>0){
      stagger=Math.max(0,stagger-dt);
      body.vx*=Math.exp(-dt*12);body.vz*=Math.exp(-dt*12);
      ground.advance(body,dt);
      return true;
    }
    if(flight<=0)return false;
    const damp=Math.exp(-dt*.52);
    body.vx*=damp;body.vz*=damp;
    const vx=body.vx,vz=body.vz,vy=body.vy;
    start.set(body.x,body.y+.78,body.z);
    ground.advance(body,dt);
    travel.set(body.x,body.y+.78,body.z).sub(start);
    const length=travel.length(),speed=Math.hypot(vx,vy,vz);
    if(!transferred&&length>.001&&speed>4){
      travel.divideScalar(length);
      if(bump(start,travel,length,speed,.38,senderId)||contacts?.walker(start,travel,length,speed,.38)){
        transferred=true;
        body.vx*=.43;body.vz*=.43;body.vy*=.54;
      }
    }
    if(contacts&&(body.vx-vx)**2+(body.vz-vz)**2>49){
      for(const piece of ground.local(body.x,body.z,radius+.045)){
        if(piece.dead||piece.part.solid===false||piece.box.max.y<=body.y+.08||
          piece.box.min.y>=body.y+1.63||!planarContact(body,piece,radius+.045,normal))continue;
        const closing=-vx*normal.x-vz*normal.z;
        if(closing<7)continue;
        point.set(body.x-radius*normal.x,clamp(body.y+.92,piece.box.min.y,piece.box.max.y),body.z-radius*normal.z);
        contacts.wall(point,piece,closing,true);
        break;
      }
    }
    // Rebound only in the contact normal removed by the city solver.
    body.vx-=(vx-body.vx)*.31;
    body.vz-=(vz-body.vz)*.31;
    flight=body.grounded||body.swimming?0:Math.max(0,flight-dt);
    if(!flight){body.vx*=.29;body.vz*=.29;if(body.grounded&&!body.swimming)stagger=.49}
    return true;
  }
  return {
    sync,receive,grab,punch,step,release,clear,bump,
    pose(root:Object3D,yaw:number){
      const lean=stagger?1.34*Math.min(1,stagger*3.1):flight?.92*Math.min(1,(.65-recoil)*8):0;
      if(lean>0)tilt(root,yaw,ux,uz,lean);
    },
    get holding(){return holding},get heldBy(){return heldBy},
    get energy(){return energy},get thrown(){return flight>0||stagger>0}
  };
}

export function tilt(root:Object3D,yaw:number,ux:number,uz:number,lean:number){
  root.rotation.set(-(ux*Math.sin(yaw)+uz*Math.cos(yaw))*lean,yaw,(ux*Math.cos(yaw)-uz*Math.sin(yaw))*lean,'YXZ');
  root.position.x+=ux*lean*.74;
  root.position.z+=uz*lean*.74;
}
