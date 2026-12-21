import * as T from 'three';
import {explosions} from './salvo/blast';
import {ribbons} from './salvo/ribbon';

export type SalvoKind='bullet'|'enemy'|'rocket'|'missile';

const brass=new T.Color(4.8,1.67,.31),ember=new T.Color(5.3,.44,.093);
const arc=new T.Color(4.2,3.54,2.4),jet=new T.Color(5.91,2.18,.56);
const flint=new T.Color(1.34,.66,.24),smog=new T.Color(.195,.17,.146);
const exhaust=new T.Color(.49,.475,.439),dust=new T.Color(.536,.393,.249);
const {min,max,sin,cos,sqrt,exp}=Math;

function buffer(capacity:number){
 const pool=Array.from({length:capacity},()=>({
  a:new T.Vector3(),b:new T.Vector3(),ink:brass,type:0,age:0,life:0,radius:0,alpha:0,seed:0
 }));
 let index=0;
 function add(type:number,p:T.Vector3,ink:T.Color,life:number,radius:number,alpha:number,seed=0){
  const spark=pool[index];
  index=(index+1)%capacity;
  spark.a.copy(p);spark.b.set(0,0,0);
  spark.type=type;spark.ink=ink;spark.age=-1;spark.life=life;
  spark.radius=radius;spark.alpha=alpha;spark.seed=seed;
  return spark.b;
 }
 return {pool,add};
}

// The authoritative shot and hit positions come from the game. This layer
// never moves projectiles, mutates caller-owned vectors or generates hits.
export function salvo(scene:T.Scene,mobile:boolean){
 const root=new T.Group();
 root.name='Guerra · efectos';
 scene.add(root);
 const blastCloud=explosions(root,mobile);
 const hot=buffer(mobile?92:208),cold=buffer(mobile?76:188);
 const sparks=ribbons(root,hot.pool.length,false),smoke=ribbons(root,cold.pool.length,true);
 const start=new T.Vector3(),end=new T.Vector3(),delta=new T.Vector3();
 const side=new T.Vector3(),up=new T.Vector3();
 const barrel=new T.Vector3(),forward=new T.Vector3(),drift=new T.Vector3();
 let seed=28117,disposed=false,active=false,volley=false;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function plume(at:T.Vector3,shade:T.Color,life:number,radius:number,alpha:number){
  const angle=random()*6.283;
  cold.add(0,at,shade,life,radius,alpha,random()*7).set(
   .49*sin(angle)+.28,.25+.58*random(),.39*cos(angle)-.13
  );
 }
 function trace(from:T.Vector3,to:T.Vector3,kind:SalvoKind){
  if(disposed)return;
  delta.subVectors(to,from);
  const length=delta.length();
  if(!(length>.002))return;
  active=true;
  if(kind==='bullet'||kind==='enemy'){
   const enemy=kind==='enemy',tint=enemy?ember:brass;
   // A shotgun sends several pellet paths through one muzzle in one tick.
   const pellet=volley&&barrel.distanceToSquared(from)<.01;
   hot.add(0,from,tint,.053+min(.079,length*.00103),pellet?.017:enemy?.037:.029,pellet?.35:.95).copy(to);
   if(pellet)return;
   volley=true;barrel.copy(from);
   hot.add(enemy?1:4,from,tint,.075,.138,.76).set(0,.026,0);
   plume(from,smog,.33,.083,.32);
   return;
  }
  const heavy=kind==='missile';
  const size=heavy?1.54:1;
  // A segment can be submitted every tick or as a complete rail. Only
  // the newest part remains incandescent; spent fuel lingers downwind.
  const lengthJet=min(.91*size,length);
  start.copy(to).addScaledVector(delta,-lengthJet/length);
  hot.add(3,start,jet,.096,.134*size,.85).copy(to);
  hot.add(1,to,jet,.083,.195*size,.65);
  // Stretch the plume between actual flight samples. High-speed rockets
  // keep a continuous trail without spawning a puff every few centimetres.
  const count=min(mobile?3:6,max(1,Math.ceil(length/(mobile?1.57:1.04))));
  for(let i=0;i<count;i++){
   start.copy(from).addScaledVector(delta,i/count);
   end.copy(from).addScaledVector(delta,(i+1)/count);
   const r=(.35+.091*random())*size;
   cold.add(4,start,exhaust,(heavy?1.76:1.04)+random()*.51,r,
    (heavy?.49:.38)*min(1,length/count),random()*7).copy(end);
  }
 }
 function impact(at:T.Vector3,steel:boolean){
  if(disposed)return;
  active=true;
  hot.add(1,at,steel?arc:flint,.096,steel?.19:.142,steel?.81:.54);
  const n=steel?(mobile?7:13):(mobile?4:8);
  const angle=random()*6.28;
  for(let i=0;i<n;i++){
   const a=angle+i*2.39996,u=random()*1.34-.36,v=sqrt(1-u*u);
   const speed=(.38+.62*random())*(steel?8.3:3.71);
   hot.add(2,at,steel?(i%4?brass:arc):flint,.153+random()*(steel?.341:.157),
    steel?.014:.023,steel?1:.52).set(cos(a)*v*speed,u*speed,sin(a)*v*speed);
  }
  for(let i=0;i<(steel?2:4);i++)plume(at,steel?smog:dust,.48+.41*random(),steel?.156:.262,steel?.34:.53);
 }
 function update(dt:number,time:number,camera:T.PerspectiveCamera){
  if(disposed)return;
  blastCloud.update(dt,time,camera);
  if(!active)return;
  volley=false;camera.getWorldDirection(forward);
  side.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
  sparks.begin();smoke.begin();
  const width=(mobile?.0045:.00284)/camera.projectionMatrix.elements[5];
  const step=max(0,dt);
  active=false;
  for(const p of hot.pool){
   if(p.age>=p.life)continue;
   const t=p.age=p.age<0?0:p.age+step;
   if(t>=p.life)continue;
   active=true;
   const u=t/p.life,r=p.radius;
   if(p.type===0){
    // A speed-dependent luminous segment with a narrow white centre.
    start.lerpVectors(p.a,p.b,min(.999,u*u));
    end.lerpVectors(p.a,p.b,min(1,.54+u*1.72));
    sparks.draw(start,end,.63*r,r,p.ink,p.alpha*(1-u*u),0,0,0,width);
   }else if(p.type===1||p.type===4){
    // The local view model already places its flash at the animated
    // muzzle. A second billboard here would drift across the scope.
    if(p.type===4&&p.a.distanceToSquared(camera.position)<1.15**2)continue;
    start.copy(p.a).addScaledVector(p.b,u);
    const radius=r*(.84+.5*u);
    sparks.draw(start,start,radius,radius,p.ink,p.alpha*(1-u)**2,1,1.34,0,width);
   }else if(p.type===2){
    // The short tail describes the last centimetres of the same
    // ballistic path, including drag, gravity and the apex.
    const before=max(0,t-.021);
    start.copy(p.a).addScaledVector(p.b,(1-exp(-2.04*before))/2.04);
    end.copy(p.a).addScaledVector(p.b,(1-exp(-2.04*t))/2.04);
    start.y-=5.83*before*before;end.y-=5.83*t*t;
    sparks.draw(start,end,r*.45,r,p.ink,p.alpha*(1-u),0,0,0,width*.71);
   }else{
    sparks.draw(p.a,p.b,r*.22,r,p.ink,p.alpha*(1-u)**2,0,0,0,width);
   }
  }
  let fill=mobile?.51:1.54;
  const lens=camera.projectionMatrix.elements;
  for(const p of cold.pool){
   if(p.age>=p.life)continue;
   const t=p.age=p.age<0?0:p.age+step;
   if(t>=p.life)continue;
   active=true;
   const u=t/p.life;
   const trail=p.type===4;
   if(trail){
    drift.set(t*(.14+.24*sin(p.seed)),t*(.22+.33*u),t*.21*cos(p.seed));
    start.copy(p.a).add(drift);end.copy(p.b).add(drift);
   }else{
    start.copy(p.a).addScaledVector(p.b,t*(1-.38*u));start.y+=.21*t*t;
    end.copy(start);
   }
   const radius=p.radius*(.76+1.54*u);
   const depth=delta.lerpVectors(start,end,.5).sub(camera.position).dot(forward);
   if(depth<=.3||depth>370||fill<=0)continue;
   const reach=radius+start.distanceTo(end)*.5;
   if(Math.abs(delta.dot(side))>reach+depth/lens[0]||Math.abs(delta.dot(up))>reach+depth/lens[5])continue;
   const projected=Math.min(.056,radius*reach*lens[0]*lens[5]/(depth*depth));
   const fade=min(1,fill/max(.001,projected));
   fill-=min(projected,fill);
   smoke.draw(start,end,radius,radius,p.ink,p.alpha*(1-u)**1.37*fade,u,p.seed+u*.88,p.seed,+trail);
  }
  sparks.end();smoke.end();
 }
 return {
  trace,impact,update,
  blast(at:T.Vector3,power:number){
   if(!disposed&&power>0)blastCloud.blast(at,power);
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   scene.remove(root);blastCloud.dispose();sparks.dispose();smoke.dispose();
  }
 };
}
