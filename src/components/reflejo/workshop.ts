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

export function workshop({scene,ground,blocks,sound,sparks,body,crowd,commit,record,notify}:Toolset){
 const support=new Support(ground);
 const reliefHistory:{point:T.Vector3;ids:number[]}[]=[];
 const falls=new Map<number,{start:number;height:number;axis:number}>();
 const fragments=shards(scene,ground,p=>sparks.burst(p,'#85eff9','splash',.4),blocks.atlasSet,{wet:blocks.wet,sunset:blocks.sunset,beacon:blocks.beacon.uniforms});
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
 function apply(ids:number[],dead:boolean,centerPoint:T.Vector3,energy:number,animate=true){
  const done:number[]=[];
  let recover=false;
  for(const id of ids){
   const o=ground.set(id,dead);
   if(!o)continue;
   if(flight?.part.id===id)release();
   rising.delete(id);falls.delete(id);
   if(dead){
    blocks.update(o);
    if(animate&&done.length<62)fragments.launch(o,centerPoint,energy);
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
 function fire(point:T.Vector3,r:number,power:number,hit?:Piece,direction?:T.Vector3,onTable=false,military=false){
  const bumped=military?0:crowd?.impact(point,r+.58,power,direction)??0;
  const ids=ground.cluster(point,r,false,hit);
  const target=ground.pieces[ids[0]];
  if(!target){if(!bumped)sound.hit('swoop');sparks.burst(point,'#f9d182','wave',.52);return 0}
  const out=apply(ids,true,point,power);
  if(out.length){
   const unseated=support.unstable(out);
   for(const id of unseated){
    const block=ground.set(id,true);
    if(!block)continue;
    out.push(id);
    rising.delete(id);
    const {x,y,z}=block.part;
    const floor=ground.footHeight(x,z,block.box.min.y-.36);
    falls.set(id,{start:clock+Math.min(.62,block.box.distanceToPoint(point)*.023),height:Math.max(.05,y-floor),axis:Math.sin(id*135.42)});
   }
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
  return out.length;
 }
 function destroy(from:T.Vector3,direction:T.Vector3,charge:number){
  if(flight?.held){
   flight.held=false;
   flight.velocity.copy(direction).multiplyScalar(23+charge*15);flight.velocity.y+=2.9;
   sound.hit('swoop');return;
  }

  const mini=reliefHit(ground,from,direction);
  if(mini){
   const count=fire(mini.point,1.53+charge*4.06,.25+.75*charge,mini.item,direction,true);
   if(count){sound.hit('bell',0,.43,1.47);notify(count===1?'Se ha soltado una pieza':'Han caído '+count+' piezas')}
   return;
  }
  const {item,point,terrain,length}=ground.ray(from,direction,68);
  const reach=!item&&!terrain&&direction.y<0&&from.y>0?Math.min(length,-from.y/direction.y):length;
  const pick=crowd?.trace(from,direction,reach)??Infinity;
  point.copy(from).addScaledVector(direction,Math.min(pick,reach));
  fire(point,1.08+charge*4.06,.25+.75*charge,pick<reach?undefined:item,direction);
 }
 function restore(from:T.Vector3,direction:T.Vector3){
  if(flight?.held){
   const o=flight.part;
   release();
   repair([o.id],o.box.getCenter(center));return;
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
 function repair(ids:number[],point:T.Vector3){
  const out=apply(support.connected(ids),false,point,0);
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
    const count=ball.local?fire(pos,1.66+strength*2.35,strength,step.item):0;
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
   pos.lerp(p,1-Math.exp(-14*dt));
  }else{
   flight.remaining-=dt;
   velocity.y-=18*dt;
   const aim=velocity.length()?a.copy(velocity).normalize():a.set(0,-1,0);
   const hit=ground.ray(pos,aim,velocity.length()*dt+.14);
   pos.addScaledVector(velocity,dt);
   if(hit.item||hit.terrain||pos.y<ground.floor(pos.x,pos.z,pos.y)+.18||flight.remaining<0){
    if(hit.terrain)pos.copy(hit.point);
    fire(pos,2.28,.72,hit.item);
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
  detonate(point:T.Vector3,radius:number,energy:number,piece?:Piece){return fire(point,radius,energy,piece,undefined,false,true)},
  // Exercise the first real fragment buffer and draw without ever creating
  // an ID, network command or breakable object in the player's world.
  prime(){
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
   const expected=new Set(snapshot.broken.map(Number).filter(n=>ground.pieces[n]&&!ground.pieces[n].part.fixed));
   for(const dead of [true,false]){
    const from=dead?expected:ground.broken,to=dead?ground.broken:expected;
    const ids=Array.from(from).filter(id=>!to.has(id));
    const o=ground.pieces[ids[0]];
    if(!o)continue;
    const point=o.box.getCenter(new T.Vector3());
    const here=point.distanceTo(a.set(body.x,body.y,body.z));
    const visible=!quiet&&here<56;
    apply(ids,dead,point,.64,visible);
    if(visible){
     if(dead)crowd?.impact(point,2.4,.58);
     sparks.burst(point,o.part.color,dead?'break':'repair',.81);
     if(dead)sound.breakAt(o.part.surface,point,.58,ids.length);
     else sound.hit('restore',0,1/(1+here*.14));
    }
   }
  },
  reset(){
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
    const t=time-fall.start;
    if(t<0)continue;
    const descent=10.4*t*t;
    block.matrix.decompose(a,q,scale);
    a.y-=descent;
    a.x+=fall.axis*descent*.24;
    a.z+=Math.cos(id*46.3)*descent*.28;
    if(!block.dead||descent>=fall.height){
     blocks.update(block);falls.delete(id);
     if(block.dead&&debris++<2&&a.distanceToSquared(from)<1900){
      fragments.launch({...block,matrix:mat.compose(a,q,scale)},a,.33);
      if(debris===1){sparks.burst(a,block.part.color,'break',.35);sound.emit('impact',a,.21,.76)}
     }
    }else{
     q.multiply(spin.setFromEuler(turn.set(t*fall.axis*.73,0,t*fall.axis*1.12)));
     blocks.update(block,mat.compose(a,q,scale));
    }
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
  },
  dispose(){
   fragments.dispose();
   for(const o of [outline,pulse,stylus]){o.removeFromParent();o.material.dispose();o.geometry.dispose()}
  }
 };
}
