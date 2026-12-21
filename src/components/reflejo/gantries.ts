import * as T from 'three';
import {cranes,craneTravel,type CraneId,type CraneInput} from './city/cranes';
import {clamp,dist,type Body,type Ground,type Piece} from './ground';
import type {World,Change,CranePosition} from './network/types';
import type {instrument} from './sound';
import type {structures} from './materials';
import type {workshop} from './workshop';

const ids=['oeste','este'] as const;
const {turn:range,radius,eye,up,down}=craneTravel;
export type CranePanel={
 id:CraneId;turn:number;lift:number;hold:boolean;ready:boolean;reach:number;height:number;
};

export function positionOfHook(id:CraneId,arm:CranePosition,out:T.Vector3){
 const {x,z,turn}=cranes[id];
 const a=arm.turn*range;
 const lift=arm.hoist*(arm.hoist<0?down:up);
 return out.set(x+turn*radius*Math.cos(a),eye+lift,z-turn*radius*Math.sin(a));
}

export function cargoAt(id:CraneId,part:Piece){
 const {x,z,turn}=cranes[id],p=part.part;
 return !p.motion&&!p.fixed&&!p.carrier&&!p.automobile&&p.surface==='steel'&&p.y>.4&&p.y<2.1&&
  Math.hypot(x+turn*radius-p.x,z-p.z)<1.55&&Math.max(p.w,p.h,p.d)<1.6;
}

function assemble(id:CraneId,ground:Ground){
 const control=ground.pieces.find(o=>o.part.control===id);
 const hook=ground.pieces.find(o=>o.part.crane===id&&o.part.hook);
 const foundation=ground.pieces.find(o=>o.part.crane===id&&!o.part.motion);
 const cargo=ground.pieces.filter(o=>cargoAt(id,o)).sort((a,b)=>b.part.y-a.part.y);
 const live:CranePosition={turn:0,hoist:0};
 const goal:CranePosition={turn:0,hoist:0};
 const anchor=positionOfHook(id,live,new T.Vector3());
 const matrix=new T.Matrix4(),rotation=new T.Quaternion(),radii=new T.Vector3();
 const angular=new T.Vector3(),caught=new T.Vector3(),position=new T.Vector3();
 const controlState={turn:0,lift:0,hold:false};
 const physical={yaw:0,lift:0};
 function running(){return control&&hook&&foundation&&!control.dead&&!foundation.dead&&!hook.dead}
 return {id,control,cargo,running,live,goal,anchor,matrix,rotation,radii,angular,caught,position,physical,controlState,
  load:undefined as Piece|undefined,captured:0,until:-1,next:-1,since:-1,dirty:false};
}
type Arm=ReturnType<typeof assemble>;

type API={
 ground:Ground;
 blocks:Pick<ReturnType<typeof structures>,'update'>;
 workshop:Pick<ReturnType<typeof workshop>,'detach'|'hurl'|'carrying'>;
 body:Body;
 sound:Pick<ReturnType<typeof instrument>,'hit'>;
 send:(change:Change)=>void;
 notify:(message:string)=>void;
};

export function gantries({ground,blocks,workshop,body,sound,send,notify}:API){
 const arms={oeste:assemble('oeste',ground),este:assemble('este',ground)};
 const commands:CraneInput={oeste:arms.oeste.physical,este:arms.este.physical};
 const direction=new T.Vector3();
 const basis=new T.Vector3(0,1,0);
 const origin=new T.Vector3(),velocity=new T.Vector3();
 let active:Arm|undefined;
 let time=0;
 function station(){
  if(!body.grounded||body.swimming||body.y>1.8)return;
  for(const id of ids){
   const arm=arms[id];
   if(arm.running()&&dist(body,cranes[id].console)<3.6)return id;
  }
 }
 function candidate(a:Arm){
  let nearest:Piece|undefined,score=Infinity;
  for(const item of a.cargo){
   if(item.dead)continue;
   const d=dist(item.part,a.anchor);
   const h=a.anchor.y-.384-item.box.max.y;
   if(d>1.88||h>3.32||h<-.164)continue;
   const next=d*.49+h;
   if(next<score){score=next;nearest=item}
  }
  return nearest;
 }
 function tell(a:Arm,immediate=false,released?:boolean){
  if(!immediate&&(!a.dirty||time<a.next))return;
  send({kind:'crane',id:a.id,turn:a.live.turn,hoist:a.live.hoist,...(a.load?{load:a.load.id}:released===undefined?{}:{throw:released,spin:clamp(a.angular.x,-1,1)})});
  a.dirty=false;a.next=time+.078;
 }
 function resetControls(a:Arm){
  a.controlState.turn=a.controlState.lift=0;
  a.angular.set(0,0,0);
 }
 function leave(silent=false){
  if(!active)return;
  const a=active;
  if(a.dirty)tell(a,true);
  resetControls(a);
  active=undefined;
  if(!silent)notify('Has soltado el mando');
 }
 function use(){
  if(active){leave();return true}
  const id=station();
  if(!id)return false;
  if(workshop.carrying){notify('Suelta la pieza antes de operar la grúa');return true}
  active=arms[id];
  resetControls(active);
  active.goal.turn=active.live.turn;active.goal.hoist=active.live.hoist;
  body.vx=body.vz=0;
  sound.hit('steel',0,.52,1.36);
  return true;
 }

 function control(dt:number,strafe:number,forward:number){
  const a=active;
  if(!a)return;
  const turn=clamp(strafe,-1,1),lift=clamp(forward,-1,1);
  a.controlState.turn=turn;a.controlState.lift=lift;
  const angular=T.MathUtils.damp(a.angular.x,-turn*.523,turn?7.2:13,dt);
  const height=T.MathUtils.damp(a.angular.y,lift*.982,lift?8.23:13,dt);
  const horizontal=clamp(a.live.turn+angular*dt,-1,1);
  const hoist=clamp(a.live.hoist+height*dt,-1,1);
  a.angular.x=horizontal===a.live.turn||Math.abs(angular)<.00065?0:angular;
  a.angular.y=hoist===a.live.hoist||Math.abs(height)<.00065?0:height;
  if(!a.angular.x&&!a.angular.y){
   if(a.dirty)tell(a,true);
   return;
  }
  const moving=time-a.since<.179;
  if(!moving)sound.hit('lift',0,.44,1.09);
  a.live.turn=a.goal.turn=horizontal;
  a.live.hoist=a.goal.hoist=hoist;
  a.since=time;a.dirty=true;a.until=time+.34;
  positionOfHook(a.id,a.live,a.anchor);
  tell(a);
 }
 function latch(a:Arm,piece:Piece,quiet=false){
  a.load=piece;
  piece.matrix.decompose(a.caught,a.rotation,a.radii);
  a.captured=quiet?time-1:time;
  a.position.copy(a.caught);
  a.controlState.hold=true;
 }
 function release(a:Arm,local:boolean,throwing=false){
  const piece=a.load;
  if(!piece)return;
  a.load=undefined;a.controlState.hold=false;
  blocks.update(piece);
  if(!piece.dead)return;
  const hub=cranes[a.id];
  const rate=a.angular.x*range;
  direction.set(a.anchor.z-hub.z,0,hub.x-a.anchor.x).normalize();
  const speed=rate*radius;
  const boost=throwing?(Math.sign(rate)||1)*6.51:0;
  velocity.copy(direction).multiplyScalar(speed+boost);
  velocity.y=throwing?3.11:Math.max(-1,a.angular.y*up);
  workshop.hurl(piece,a.position,velocity,local);
 }
 function trigger(throwing=false){
  if(!active)return;
  const a=active;
  const releasing=!!a.load;
  if(a.load){
   release(a,true,throwing);
   sound.hit('lift',0,.71,throwing?1.31:.864);
  }else{
   const piece=candidate(a);
   if(!piece){
    notify('Centra el imán sobre las cajas y baja el cable');
    sound.hit('steel',0,.33,.673);return;
   }
   if(!workshop.detach(piece))return;
   latch(a,piece);
   sound.hit('steel',0,.713);
  }
  a.until=time+.63;tell(a,true,releasing?throwing:undefined);
 }
 function animate(a:Arm){
  const piece=a.load;
  if(!piece)return;
  const u=T.MathUtils.smootherstep(time-a.captured,0,.445);
  origin.copy(a.anchor);origin.y-=.385+piece.part.h*.5;
  a.position.lerpVectors(a.caught,origin,u);
  a.rotation.setFromAxisAngle(basis,(piece.part.ry??0)+a.physical.yaw*u);
  a.matrix.compose(a.position,a.rotation,a.radii);
  blocks.update(piece,a.matrix);
 }
 function update(dt:number,seconds:number){
  time=seconds;
  for(const id of ids){
   const a=arms[id];
   if(!a.running()){
    if(a.load){release(a,a===active);tell(a,true,false)}
    if(a===active){leave(true);notify('Repara el mecanismo de la grúa')}
   }
   if(a===active&&station()!==id)leave();
   if(a!==active||time>a.until){
    const from=a.live.turn;
    a.live.turn=T.MathUtils.damp(from,a.goal.turn,12.88,dt);
    a.live.hoist=T.MathUtils.damp(a.live.hoist,a.goal.hoist,12.88,dt);
    if(a!==active)a.angular.x=(a.live.turn-from)/Math.max(.001,dt);
   }
   if(a.load&&!a.load.dead){
    blocks.update(a.load);
    a.load=undefined;a.controlState.hold=false;
    tell(a,true);
   }
   a.physical.yaw=a.live.turn*range;
   a.physical.lift=a.live.hoist*(a.live.hoist<0?down:up);
   positionOfHook(id,a.live,a.anchor);
   animate(a);
  }
  return commands;
 }
 function sync(net:World,quiet=false){
  if(quiet)reset();
  for(const id of ids){
   const arm=arms[id],goal=net.cranes?.[id];
   if(!goal)continue;
   if(!quiet&&active===arm&&time<arm.until)continue;
   arm.goal.turn=clamp(goal.turn,-1,1);
   arm.goal.hoist=clamp(goal.hoist,-1,1);
   if(quiet){
    arm.live.turn=arm.goal.turn;arm.live.hoist=arm.goal.hoist;
    positionOfHook(id,arm.live,arm.anchor);
   }
   const next=arm.cargo.find(p=>p.id===goal.load&&p.dead);
   if(arm.load===next)continue;
   if(arm.load){
    if(goal.spin!==undefined)arm.angular.x=clamp(goal.spin,-1,1);
    // Launch from the operator's last anchor, even when interpolation trails a frame.
    if(!next&&goal.spin!==undefined&&time-arm.captured>.445){
     positionOfHook(id,arm.goal,arm.anchor);
     arm.position.copy(arm.anchor);arm.position.y-=.385+arm.load.part.h*.5;
    }
    release(arm,false,!!goal.throw);
   }
   if(next&&arm.running())latch(arm,next,quiet);
  }
 }
 function reset(){
  leave(true);
  for(const id of ids){
   const a=arms[id];
   if(a.load)blocks.update(a.load);
   a.load=undefined;a.controlState.hold=false;
   a.live.turn=a.live.hoist=a.goal.turn=a.goal.hoist=0;
   a.dirty=false;a.until=-1;
   resetControls(a);
   positionOfHook(id,a.live,a.anchor);
  }
 }
 function view(out:T.Vector3){
  if(!active)return;
  out.copy(active.anchor);out.y-=1.23;
  return out;
 }
 function panel():CranePanel|undefined{
  const a=active;if(!a)return;
  const reach=range*a.live.turn;
  return {id:a.id,turn:a.live.turn,lift:a.live.hoist,hold:!!a.load,ready:!!candidate(a),
   reach:Math.round(reach*180/Math.PI),height:Math.round(a.anchor.y*10)/10};
 }
 return {get current(){return active?.id},get hands(){return active?.controlState},station,releaseKeys(){if(active)resetControls(active)},
  use,leave,control,trigger,update,sync,panel,view,reset};
}
