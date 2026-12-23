import {blastScale,propel,pulseRadius} from './force';
import {powerTraffic,type Target,type Flow} from './vehicles/force-impact';
import {descent,descend,type Descent} from './rubble/descent';
import {craters} from './rubble/crater';
import {collapseDust} from './rubble/dust';
import {deposit} from './rubble/deposit';
import type {Strike} from './network/types';
import {reliefHit} from './relief';
import * as T from 'three';
import type { Change, World } from './network/types';
import { pieceAt, type Body, type Ground, type Piece, touching, clamp } from './ground';
import type { instrument } from './sound';
import type { structures } from './materials';
import type { effects } from './figures';
import { Support } from './structure';
import { shards } from './shards';

type Toolset={
 hitPeople?:(from:T.Vector3,dir:T.Vector3,length:number,speed:number,pad:number)=>boolean;
 strikeWall?:(at:T.Vector3,r:number,power:number,piece:Piece)=>number;
 valley?:Pick<ReturnType<typeof import('./vega').extension>,'listen'|'impact'|'mend'>&Partial<Flow>;
 crowd?:Pick<ReturnType<typeof import('./paseantes').paseantes>,'impact'|'trace'>;
 scene:T.Scene; ground:Ground; blocks:ReturnType<typeof structures>; sound:ReturnType<typeof instrument>;
 sparks:ReturnType<typeof effects>; body:Body;
 commit(change:Change):void; record(at:T.Vector3,parts:number[],direct:number):void; notify(label:string):void
};

type Flying={part:Piece;velocity:T.Vector3;pos:T.Vector3;remaining:number;held:boolean};
type Rising={start:number;duration:number;part:Piece};
const center=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
const mat=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3();
const origin=new T.Vector3(),spin=new T.Quaternion(),turn=new T.Euler();

export function workshop({scene,ground,blocks,sound,sparks,body,crowd,valley,commit,record,notify,hitPeople,strikeWall}:Toolset){
 const support=new Support(ground);
 const reliefHistory:{point:T.Vector3;ids:number[]}[]=[];
 const falls=new Map<number,Descent>();
 const cloud=collapseDust(scene,ground,{wet:blocks.wet,sunset:blocks.sunset});
 const marks=craters(scene,ground);
 const masonry=deposit(scene,ground);
 const strikes=new Set<number>();
 let rumble=-10,crack=-10;
 const landing=new T.Vector3();
 function remember(key:number){
  strikes.add(key);
  if(strikes.size>96)strikes.delete(strikes.values().next().value!);
 }
 function groundStrike(point:T.Vector3,kind:Strike['kind'],power:number,quiet=false){
  if(kind==='repair')return marks.repair(point);
  if(!marks.strike(point,power,quiet))return false;
  if(!quiet){
   cloud.emit(point,(.54+power*.66)*blastScale,'#98897a',true);
   if(kind==='hand')sound.emit('burst',point,.24+power*.31,1.36);
  }
  return true;
 }
 function announce(at:T.Vector3,power:number,kind:Strike['kind']){
  const key=1+Math.floor(Math.random()*2147483645);
  remember(key);
  commit({kind:'strike',strike:{key,x:at.x,y:at.y,z:at.z,power,kind}});
 }
 function startFall(ids:number[],point:T.Vector3){
  if(!ids.length)return;
  let load=0;
  for(const id of ids){
   const o=ground.pieces[id];
   rising.delete(id);
   const path=descent(o,ground,point,clock,support.bias(id));
   falls.set(id,path);load+=path.energy;
   blocks.update(o,o.matrix);
  }
  if(load>1.3&&clock-crack>.27){
   sound.emit('fracture',point,Math.min(.83,.27+load*.05),.59);
   sound.emit('alloy',point,.25,.49,.092);
   cloud.emit(point,Math.min(2,.5+Math.sqrt(load)*.23),'#c4b393',false);
   crack=clock;
  }
 }
 const fragments=shards(scene,ground,p=>sparks.burst(p,'#85eff9','splash',.4),blocks.atlasSet,{wet:blocks.wet,sunset:blocks.sunset,beacon:blocks.beacon.uniforms});
 const offline=new Set<number>();
 const motors=powerTraffic(ground,{motorDamage:valley?.motorDamage??(()=>offline),ambient:valley?.ambient??(()=>[])},(t,dead)=>{
  if(Math.hypot(body.x-t.x,body.z-t.z)>94)return;
  const at=new T.Vector3(t.x,t.y+t.h*.58,t.z);
  sparks.burst(at,dead?'#ff8b37':'#f9d182','break',dead?1.2:.57);
  sound.emit('alloy',at,dead?.93:.67,dead?.61:1.04);
  if(dead){
   sound.emit('burst',at,1.05,t.bus?.62:.87);
   cloud.emit(at,t.bus?1.81:1.26,'#615853',true);
   for(const side of [-1,1]){
    const pane=pieceAt({x:t.x+Math.cos(t.yaw)*t.w*.47*side,z:t.z-Math.sin(t.yaw)*t.w*.47*side,
      y:t.y+t.h*.68,w:.027,d:t.d*.63,h:t.h*.32,ry:t.yaw,color:'#94bfc9',surface:'glass'},-1);
    fragments.launch(pane,at,.94,true);
   }
   const shell=pieceAt({x:t.x,y:t.y+t.h*.36,z:t.z,w:t.w,h:t.h*.51,d:t.d,ry:t.yaw,color:'#4b545b',surface:'steel'},-1);
   fragments.launch(shell,at,1,true);
  }
 });
 valley?.listen((at,strength,roof,panels)=>{
  if(Math.hypot(body.x-at.x,body.z-at.z)>94||body.y<-.6)return;
  if(roof){
   cloud.emit(at,strength,'#c7ae93',true);
   for(const side of [-1,1])cloud.emit(a.copy(at).addScaledVector(b.set(1,0,.49),side*2.7),1.87,'#b59f87',true);
   if(clock-rumble>.21){sound.emit('collapse',at,1.08,.88);sound.emit('impact',at,.54,.67,.099);rumble=clock}
  }else{
   cloud.emit(at,strength,'#d7c2a5',false);
   if(clock-crack>.074){sound.breakAt('brick',at,Math.min(1,strength*.5),panels.length);crack=clock}
   for(const panel of panels)fragments.launch(pieceAt(panel,panel.key),at,.67,true);
   sparks.burst(at,'#d5a176','break',.63);
  }
 });
 const rising=new Map<number,Rising>();
 const ballast:{part:Piece;velocity:T.Vector3;pos:T.Vector3;age:number;local:boolean}[]=[];
 let clock=0,flight:Flying|null=null;
 const hidden=new T.Matrix4().makeScale(.0001,.0001,.0001).setPosition(0,-510,0);
 const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry()),new T.LineBasicMaterial({color:'#fff29c',transparent:true,opacity:.68,depthWrite:false}));
 outline.matrixAutoUpdate=false;
 outline.visible=false;
 scene.add(outline);

 const stylus=new T.Mesh(new T.RingGeometry(.8,1,44),new T.MeshBasicMaterial({color:'#fff7a4',depthWrite:false,transparent:true,side:T.DoubleSide}));
 stylus.visible=false;scene.add(stylus);
 let target:T.Vector3|undefined;
 const pulse=new T.Mesh(new T.RingGeometry(.955,1,80),new T.MeshBasicMaterial({color:'#ffe7a2',side:T.DoubleSide,transparent:true,depthWrite:false}));
 pulse.visible=false;scene.add(pulse);
 let ring=0;
 function release(){
  if(!flight)return;
  blocks.update(flight.part);
  flight=null;
 }
 function apply(ids:number[],dead:boolean,centerPoint:T.Vector3,energy:number,animate=true,persistent=false){
  const done:number[]=[];
  let recover=false;
  for(const id of ids){
   const o=ground.set(id,dead);
   if(!o)continue;
   if(flight?.part.id===id)release();
   rising.delete(id);falls.delete(id);
   if(dead){
    blocks.update(o);
    if(animate&&done.length<47)fragments.launch(o,centerPoint,energy,persistent);
    if(persistent)masonry.spray(o,centerPoint,energy,!animate);
   }else{
    if(animate&&!o.part.text){
     rising.set(id,{start:clock,duration:.32+.018*(id%11),part:o});
     blocks.update(o,hidden);
    }else blocks.update(o);
    if(o.part.solid!==false&&touching(body,o))recover=true;
   }
   done.push(id);
  }
  if(recover)ground.recover(body);
  return done;
 }
 function fire(point:T.Vector3,r:number,power:number,hit?:Piece,direction?:T.Vector3,onTable=false,military=false,source?:Strike['kind'],collision=false,car?:Target){
  const bumped=military?0:crowd?.impact(point,r+.58,power,direction)??0;
  const holes=point.x>350&&point.y>=-.4?valley?.impact(point,r,power,collision)??[]:[];
  if(source==='hand'){
   const strike=motors.strike(point,r,power,car);
   holes.push(...strike.ids,...apply(strike.panels,true,point,power,false));
  }
  if(holes.length)commit({kind:'break',ids:holes.map(String)});
  const isolated=collision&&hit?.part.breakaway!==undefined;
  const affected=isolated?[hit.id]:ground.cluster(point,r,false,hit);
  // A bumper strike cracks the masonry ahead of the driver, without
  // deleting the car that struck it, the road deck, or an adjacent car.
  const ids=collision||source==='hand'?affected.filter(id=>{
   const o=ground.pieces[id];
   return !o.part.automobile&&o.part.carrier===undefined&&
    (!collision||!o.part.tread&&(o===hit||o.box.max.y>point.y-.31));
  }):affected;
  const target=ground.pieces[ids[0]];
  let scar=false;
  if(source){
   scar=groundStrike(point,source,power);
   if(scar||target||holes.length)announce(point,power,source);
  }
  if(!target){if(holes.length)return holes.length;if(scar)return 0;if(!bumped)sound.hit('swoop');sparks.burst(point,'#f9d182','wave',.52);return 0}
  const out=apply(ids,true,point,power,true,true);
  if(out.length>=2||target.part.surface==='brick'||target.part.surface==='lime'||target.part.surface==='stone'){
   cloud.emit(point,Math.min(2.4,.16+Math.sqrt(out.length)*.19+power*.57),target.part.color,false);
  }
  if(out.length){
   const unseated=isolated?[]:support.unstable(out);
   for(const id of unseated)if(ground.set(id,true))out.push(id);
   startFall(unseated,point);
   if(onTable){
    if(reliefHistory.length===32)reliefHistory.shift();
    reliefHistory.push({point:point.clone(),ids:out});
   }
   record(point,out,out.length-unseated.length);
   commit({kind:'break',ids:out.map(String)});
  }
  sound.breakAt(target.part.surface,point,power,out.length);
  sparks.burst(point,target.part.color,'break',power);
  pulse.position.copy(point);ring=.38;
  return out.length+holes.length;
 }
 function destroy(from:T.Vector3,direction:T.Vector3,charge:number){
  if(flight?.held){
   flight.held=false;
   flight.velocity.copy(direction).multiplyScalar(23+charge*15);flight.velocity.y+=2.9;propel(flight.velocity);
   sound.hit('swoop');return;
  }

  const mini=reliefHit(ground,from,direction);
  if(mini){
   const count=fire(mini.point,(1.53+charge*4.06)*blastScale,.25+.75*charge,mini.item,direction,true);
   if(count){sound.hit('bell',0,.43,1.47);notify(count===1?'Se ha soltado una pieza':'Han caído '+count+' piezas')}
   return;
  }
  const {item,point,terrain,length}=ground.ray(from,direction,68);
  const floor=ground.floor(from.x,from.z,from.y);
  const reach=!terrain&&direction.y<-.001&&from.y>floor&&from.x>=-135.2?Math.min(length,(floor-from.y)/direction.y):length;
  const car=motors.nearest(from,direction,reach);
  const contact=car?.reach??reach;
  const pick=crowd?.trace(from,direction,contact)??Infinity;
  point.copy(from).addScaledVector(direction,Math.min(pick,contact));
  fire(point,pulseRadius(charge),.25+.75*charge,pick<contact||contact<length?undefined:item,direction,false,false,pick<contact?undefined:'hand',false,pick<contact?undefined:car?.t);
 }
 function restore(from:T.Vector3,direction:T.Vector3){
  if(flight?.held){
   const o=flight.part;
   release();
   repair([o.id],o.box.getCenter(center));return;
  }
  const fixed=motors.mend(from,direction,ground.ray(from,direction,68).length);
  if(fixed.ids.length){
   const panels=apply(fixed.panels,false,from,0,false);
   commit({kind:'repair',ids:[...fixed.ids,...panels].map(String)});
   sound.hit('restore');notify('Vehículo restaurado');return;
  }
  if(valley&&from.x>350&&mendHouse(from,direction))return;
  if(direction.y<-.005){
   const obstacle=ground.ray(from,direction,68);
   const floor=ground.floor(from.x,from.z,from.y);
   const depth=obstacle.terrain?obstacle.length:Math.min((floor-from.y)/direction.y,obstacle.length);
   const contact=from.clone().addScaledVector(direction,depth);
   if(depth>0&&marks.repair(contact)){
    announce(contact,0,'repair');sound.hit('restore');
    sparks.burst(contact,'#94ffe9','repair',.71);notify('Pavimento reparado');return;
   }
  }
  if(!ground.broken.size){notify('Todo está en pie');return}

  const mini=reliefHit(ground,from,direction,true);
  if(mini){
   const ids=ground.cluster(mini.point,5.63,true,mini.item);
   for(let i=reliefHistory.length-1;i>=0;i--){
    const action=reliefHistory[i];
    if(mini.point.distanceToSquared(action.point)>40&&!action.ids.some(id=>ids.includes(id)))continue;
    reliefHistory.splice(i,1);
    for(const id of action.ids)if(ground.pieces[id].dead)ids.push(id);
    break;
   }
   if(!ids.length)notify('Busca un hueco en la maqueta');
   else repair(ids,mini.point);
   return;
  }
  const hit=ground.ray(from,direction,68,'repair');
  if(!hit.item){
   let best=Infinity;
   const player=a.set(body.x,body.y+1,body.z);
   for(const id of ground.broken){
    const t=ground.pieces[id];
    const d=t.box.distanceToPoint(player);
    if(d<best){best=d;hit.item=t}
   }
   if(!hit.item)return;
   hit.item.box.clampPoint(player,hit.point);
  }
  repair(ground.cluster(hit.point,4.55,true,hit.item),hit.point);
 }
 function mendHouse(from:T.Vector3,dir:T.Vector3,reach=68,radius?:number){
  const ids=valley?.mend(from,dir,reach,radius);
  if(!ids?.length)return false;
  commit({kind:'repair',ids:ids.map(String)});
  if(!ground.safe(body))ground.reconcile(body);
  sound.hit('restore');sparks.burst(from.clone().addScaledVector(dir,2.4),'#94ffe9','repair',.71);notify('Casa reconstruida');
  return true;
 }
 function repair(ids:number[],point:T.Vector3){
  const connected=support.connected(ids);
  const fixed=motors.rebuild(connected);
  const out=[...fixed.ids,...apply(fixed.panels,false,point,0,false),...apply(connected,false,point,0)];
  if(!out.length)return;
  commit({kind:'repair',ids:out.map(String)});
  sparks.burst(point,'#94ffe9','repair',.95);
  sound.hit('restore');
  notify(out.length===1?'Pieza restaurada':out.length+' piezas restauradas');
 }
 function carry(from:T.Vector3,direction:T.Vector3){
  if(flight?.held){flight.held=false;flight.velocity.copy(direction).multiplyScalar(5);return}
  const hit=ground.ray(from,direction,13);
  const o=hit.item;
  if(!o||o.part.fixed||Math.max(o.part.w,o.part.h,o.part.d)>4.4){
   notify('Apunta a una pieza pequeña y cercana');return;
  }
  release();
  if(!ground.set(o.id,true))return;
  commit({kind:'break',ids:[String(o.id)]});
  rising.delete(o.id);blocks.update(o);
  flight={part:o,velocity:new T.Vector3(),pos:o.box.getCenter(new T.Vector3()),held:true,remaining:2.5};
  sound.hit('bell',0,.42);
  notify('Pulso para lanzar · Reparar para devolver');
 }
 // Magnetized loads keep their physical ID while detached. Only the operator
 // commits the secondary break. Other visitors see the same falling weight.
 function detach(o:Piece){
  if(!ground.set(o.id,true))return false;
  rising.delete(o.id);falls.delete(o.id);blocks.update(o);
  commit({kind:'break',ids:[String(o.id)]});
  return true;
 }
 function hurl(o:Piece,pos:T.Vector3,speed:T.Vector3,local:boolean){
  if(!o.dead||ballast.some(ball=>ball.part===o))return;
  ballast.push({part:o,velocity:speed.clone(),pos:pos.clone(),age:0,local});
 }
 function tickLoads(dt:number){
  for(let i=ballast.length-1;i>=0;i--){
   const ball=ballast[i];
   const {part:o,velocity:v,pos}=ball;
   if(!o.dead){ballast.splice(i,1);blocks.update(o);continue}
   ball.age+=dt;
   v.y-=15.9*dt;
   const speed=v.length();
   const step=ground.ray(pos,a.copy(v).normalize(),speed*dt+.38);
   pos.addScaledVector(v,dt);
   const level=ground.floor(pos.x,pos.z,pos.y)+o.part.h*.51;
   if(step.item||step.terrain||pos.y<level||ball.age>3){
    ballast.splice(i,1);
    if(step.item||step.terrain)pos.copy(step.point);else pos.y=Math.max(pos.y,level);
    const strength=clamp(speed/13,.32,1);
    const count=ball.local?fire(pos,(1.66+strength*2.35)*blastScale,strength,step.item):0;
    o.matrix.decompose(a,q,scale);
    fragments.launch({...o,matrix:mat.compose(pos,q,scale)},pos,strength);
    blocks.update(o);
    if(!count){sparks.burst(pos,o.part.color,'break',strength);sound.hit('steel',0,.68,.78)}
    continue;
   }
   o.matrix.decompose(a,q,scale);
   q.multiply(spin.setFromEuler(turn.set(v.z*.169*ball.age,ball.age*.27,-v.x*.13*ball.age)));
   blocks.update(o,mat.compose(pos,q,scale));
  }
 }
 function tickFlight(dt:number,from:T.Vector3,dir:T.Vector3){
  if(!flight)return;
  const {part,pos,velocity}=flight;
  if(flight.held){
   const reach=clamp(from.distanceTo(origin.set(body.x,body.y+1.5,body.z))+2.6,2.4,8);
   const p=a.copy(from).addScaledVector(dir,reach).addScaledVector(b.set(-dir.z,0,dir.x),.54);
   p.y=Math.max(ground.floor(p.x,p.z,p.y)+.21,p.y-.16);
   const arm=b.subVectors(p,from);
   const length=arm.length();
   const stop=ground.ray(from,arm.normalize(),length,'aim',o=>o.part.solid!==false);
   if(stop.item||stop.terrain)p.copy(from).addScaledVector(arm,Math.max(0,stop.length-.21));
   pos.lerp(p,1-Math.exp(-14*dt));
  }else{
   flight.remaining-=dt;
   velocity.y-=18*dt;
   const aim=velocity.length()?a.copy(velocity).normalize():a.set(0,-1,0);
   const speed=velocity.length(),pad=clamp(Math.min(part.part.w,part.part.h,part.part.d)*.5,.13,.55);
   const hit=ground.ray(pos,aim,speed*dt+pad,'aim',o=>o.part.solid!==false||!o.part.fixed);
   const struck=speed>4&&hitPeople?.(pos,aim,Math.min(hit.length,speed*dt),speed,pad);
   pos.addScaledVector(velocity,dt);
   if(struck||hit.item||hit.terrain||pos.y<ground.floor(pos.x,pos.z,pos.y)+.18||flight.remaining<0){
    if(struck){sound.emit('impact',pos,.68,.94)}
    else if(hit.item||hit.terrain){
     pos.copy(hit.point);
     if(hit.item&&strikeWall&&speed>6)strikeWall(pos,clamp(speed*.047,.65,1.87),clamp(speed/33,.38,1),hit.item);
     else if(!hit.item?.part.fixed)fire(pos,1.05,.47,hit.item);
    }else fire(pos,1.07,.42);
    part.matrix.decompose(a,q,scale);
    fragments.launch({...part,matrix:mat.compose(pos,q,scale)},pos,.53);
    release();return;
   }
  }
  part.matrix.decompose(a,q,scale);
  mat.compose(pos,q,scale);
  blocks.update(part,mat);
 }
 return {
  destroy,restore,carry,detach,hurl,
  hitPeople,strikeWall,
  fracture(point:T.Vector3,radius:number,energy:number,piece:Piece){
   if(piece.id<0||piece.dead||piece.part.fixed||piece.part.automobile||piece.part.carrier!==undefined||piece.part.tread)return 0;
   // Contacts have already applied their impulse. A second blast here would
   // relaunch the same pedestrian, including when a wall stops a throw.
   return fire(point,radius,energy,piece,undefined,false,true,undefined,true);
  },
  build(point:T.Vector3,radius:number){
   if(point.x>350&&mendHouse(point,a.set(0,1,0),radius,radius))return;
   const ids=ground.cluster(point,radius,true);
   if(ids.length)repair(ids,point);else notify('Esta zona ya está en pie');
  },
  crash(point:T.Vector3,radius:number,energy:number,piece:Piece){
   if(piece.dead||piece.part.fixed||piece.part.automobile||piece.part.carrier!==undefined||piece.part.tread)return 0;
   return fire(point,radius,energy,piece,undefined,false,false,undefined,true);
  },
  detonate(point:T.Vector3,radius:number,energy:number,piece?:Piece,rocket=false){return fire(point,radius,energy,piece,undefined,false,true,rocket?'rocket':undefined)},
  // Exercise the first real fragment buffer and draw without ever creating
  // an ID, network command or breakable object in the player's world.
  prime(){
   cloud.prime();masonry.prime();
   const offscreen=new T.Vector3(1600,12,0);
   for(const surface of ['glass','stone','steel','stone','brick','glass','lime','tile','wood','slate','gold','glass'] as const){
    const sample=pieceAt({surface,x:offscreen.x,y:offscreen.y,z:offscreen.z,w:.72,h:.53,d:.12,color:'#eeecdc'},-1);
    fragments.launch(sample,offscreen,.67);
   }
   fragments.update(.008,.008);
   sparks.burst(offscreen,'#fdaf33','break',.92);
   sparks.burst(offscreen,'#fdaf33','repair',.92);
   sparks.update(.019,.019);
   outline.frustumCulled=false;outline.matrix.makeTranslation(1600,12,0);outline.visible=true;
   pulse.position.copy(offscreen);pulse.frustumCulled=false;pulse.visible=true;
   return ()=>{
    cloud.clear();masonry.clear();
    pulse.visible=false;pulse.frustumCulled=true;
    outline.frustumCulled=true;outline.visible=false;
    sparks.update(2,2);fragments.clear();
   };
  },
  get carrying(){return !!flight?.held},
  get target(){return target},
  show(from:T.Vector3,direction:T.Vector3,visible:boolean,canPoint=true){
   outline.visible=stylus.visible=false;
   const mini=canPoint&&!flight?.held?reliefHit(ground,from,direction):undefined;
   target=mini?.point;
   if(mini){
    stylus.position.copy(mini.surface).addScaledVector(direction,-.005);stylus.lookAt(from);
    stylus.visible=true;stylus.scale.setScalar((visible?.019:.012)+Math.sin(clock*5)*.002);
    stylus.material.color.set(visible?'#ff8146':'#fff7a4');return;
   }
   if(!visible)return;
   const {item}=ground.ray(from,direction,60);
   if(item&&!item.part.fixed){
    outline.visible=true;
    outline.matrix.copy(item.matrix);
    outline.matrixWorldNeedsUpdate=true;
   }
  },
  sync(snapshot:World,quiet=false){
   motors.sync(quiet);
   if(quiet){
    strikes.clear();marks.clear();masonry.clear();cloud.clear();fragments.clear();
    for(const id of falls.keys())blocks.update(ground.pieces[id]);falls.clear();
   }
   const hits=(snapshot.impacts??[]).filter(s=>!strikes.has(s.key));
   for(const s of hits)remember(s.key);
   const expected=new Set(snapshot.broken.map(Number).filter(n=>ground.pieces[n]&&(!ground.pieces[n].part.fixed||ground.pieces[n].part.traffic!==undefined)));
   for(const dead of [true,false]){
    const from=dead?expected:ground.broken,to=dead?ground.broken:expected;
    const pending=Array.from(from).filter(id=>!to.has(id));
    const ids=pending.filter(id=>{
     const o=ground.pieces[id];
     if(o.part.traffic===undefined&&!o.handDamage&&o.part.carrier===undefined)return true;
     if(o.part.carrier!==undefined&&!ground.pieces[o.part.carrier]?.handDamage&&dead)return true;
     apply([id],dead,origin,0,false);
     return false;
    });
    const o=ground.pieces[ids[0]];
    if(!o)continue;
    const point=o.box.getCenter(new T.Vector3());
    const hit=hits.findLast(s=>s.kind!=='repair'&&point.distanceToSquared(b.set(s.x,s.y,s.z))<1100);
    if(hit&&!quiet&&dead)point.set(hit.x,hit.y,hit.z);
    const here=point.distanceTo(a.set(body.x,body.y,body.z));
    const visible=!quiet&&here<56;
    if(visible&&dead){
     // The room publishes the final damage bitmap. Reconstruct the local
     // collapse from its nearby impact, without ever changing that bitmap.
     const reach=hit?.kind==='rocket'?5.7*blastScale:hit?pulseRadius((hit.power-.25)/.75):2.77;
     const direct=ids.filter(id=>ground.pieces[id].box.distanceToPoint(point)<=reach);
     const struck=new Set(direct);
     apply(direct,true,point,hit?.power??.64,true,true);
     const loose=new Set(support.unstable(direct));
     const falling:number[]=[],other:number[]=[];
     for(const id of ids){
      if(struck.has(id))continue;
      const p=ground.pieces[id];
      if(loose.has(id)||p.box.min.y>.8&&p.box.distanceToPoint(point)<32){
       if(ground.set(id,true))falling.push(id);
      }else other.push(id);
     }
     apply(other,true,point,.59,true,true);startFall(falling,point);
     if(ids.length>1)cloud.emit(point,Math.min(2.25,.57+Math.sqrt(ids.length)*.21),o.part.color,false);
    }else apply(ids,dead,point,.64,visible,dead&&!quiet);
    if(visible){
     // Pedestrian launches arrive separately with the actual contact and velocity.
     sparks.burst(point,o.part.color,dead?'break':'repair',.81);
     if(dead)sound.breakAt(o.part.surface,point,.58,ids.length);
     else sound.hit('restore',0,1/(1+here*.14));
    }
   }
   if(quiet)for(const id of expected){
    const p=ground.pieces[id];
    if(p.part.traffic!==undefined||p.handDamage||p.part.carrier!==undefined)continue;
    masonry.spray(p,p.box.getCenter(a),.62,true);
   }
   for(const s of hits)groundStrike(a.set(s.x,s.y,s.z),s.kind,s.power,quiet);
  },
  reset(){
   offline.clear();motors.sync(true);
   strikes.clear();marks.clear();cloud.clear();masonry.clear();
   ballast.length=0;reliefHistory.length=0;release();
   for(const step of rising.values())blocks.update(step.part);
   for(const id of falls.keys())blocks.update(ground.pieces[id]);falls.clear();
   rising.clear();fragments.clear();
   apply(Array.from(ground.broken),false,origin,0,false);
  },
  update(dt:number,time:number,cam:T.Camera,from:T.Vector3,direction:T.Vector3){
   clock=time;
   tickFlight(dt,from,direction);tickLoads(dt);
   let debris=0;
   for(const [id,fall] of falls){
    const block=ground.pieces[id];
    if(time<fall.start)continue;
    const landed=descend(block,fall,time,mat,landing);
    if(!block.dead||landed){
     blocks.update(block);falls.delete(id);
     if(!block.dead)continue;
     const hit={...block,matrix:mat};
     const force=Math.min(1,.24+fall.energy*.35);
     masonry.spray(hit,landing,force);
     if(landing.distanceToSquared(from)<8100){
      if(fall.energy>.19){
        const tint=block.part.surface==='steel'?'#ad9c84':block.part.color;
        const w=block.box.max.x-block.box.min.x,d=block.box.max.z-block.box.min.z;
        if(Math.max(w,d)>5){
         const edge=landing.clone();
         // The whole footprint hits the street. Vent first along the
         // closest edge so the dust front reaches the observer.
         const side=(w>d?from.x>landing.x:from.z>landing.z)?1:-1;
         for(const k of [.41,0,-.41]){
          edge.copy(landing);
          if(w>d)edge.x+=side*w*k;else edge.z+=side*d*k;
          cloud.emit(edge,Math.max(1.75,fall.energy),tint,true);
         }
        }else cloud.emit(landing,fall.energy,tint,true);
       }
      if(fall.energy>.56&&time-rumble>.41){
       sound.emit('collapse',landing,Math.min(1.13,.53+fall.energy*.36),.79+Math.random()*.23);
       rumble=time;
      }
      if(debris++<4){
       fragments.launch(hit,landing,force*.67,true);
       if(debris===1){sparks.burst(landing,block.part.color,'break',.35);sound.emit('impact',landing,.42,.71)}
      }
     }
    }else blocks.update(block,mat);
   }
   for(const [id,step] of rising){
    const u=clamp((time-step.start)/step.duration,0,1);
    const t=1-(1-u)**3;
    const o=step.part;
    if(u>=1){blocks.update(o);rising.delete(id);continue}
    o.matrix.decompose(a,q,scale);
    a.y-=.71*(1-t);
    mat.compose(a,q,scale.multiplyScalar(.0001+.9999*t));
    blocks.update(o,mat);
   }
   if(ring>0){
    ring=Math.max(0,ring-dt);
    pulse.quaternion.copy(cam.quaternion);pulse.scale.setScalar(.2+(.38-ring)*7);
    pulse.material.opacity=ring*1.63;
   }
   pulse.visible=ring>0;
   fragments.update(dt,time,cam);
   cloud.update(dt,time,cam);marks.update(dt,time);masonry.update(dt,time,cam);
  },
  dispose(){
   fragments.dispose();cloud.dispose();masonry.dispose();marks.dispose();
   for(const o of [outline,pulse,stylus]){o.removeFromParent();o.material.dispose();o.geometry.dispose()}
  }
 };
}
