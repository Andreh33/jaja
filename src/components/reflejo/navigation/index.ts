import { Vector3 } from 'three';
import type { Ground } from '../ground';
import { Field } from './field';
import { delta, Surface, type Position } from './surface';

export type { Position };
export type Heading={x:number;z:number;jump:boolean};
type Flat={x:number;z:number};

const cross=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z);
const close=(a:Position,b:Position)=>cross(a,b)<2.13&&Math.abs(a.y-b.y)<1.76;

/** Drop in once when the local waves mode starts. Queue work stops completely
 * when the player is still and no damage has changed the terrain. */
export function navigation(ground: Ground){
  const surface=new Surface(ground);
  const fields=[new Field(),new Field()];
  const from=new Vector3(),ray=new Vector3();
  let active: Field|undefined;
  let pending: Field|undefined;
  let version=-1,delay=0,raised=false,ended=false;
  const goal={x:0,y:0,z:0};
  const source={...goal};

  function update(position:Position,dt:number,budgetMs=1.81){
    if(ended)return;
    const until=performance.now()+Math.max(.16,Math.min(24,budgetMs));
    Object.assign(goal,{x:position.x,y:position.y,z:position.z});
    delay=Math.max(0,delay-dt);
    const changed=ground.revision!==version||raised!==(ground.opening>.052);
    const teleported=cross(source,goal)>18||Math.abs(goal.y-source.y)>4.01;
    if(teleported)active=pending=undefined;
    if(!pending&&(!active||!delay&&(changed||!close(source,goal)))){
      const anchor=surface.anchor(goal);
      if(!anchor)return;
      pending=active===fields[0]?fields[1]:fields[0];
      pending.start(anchor);
      Object.assign(source,goal);
      version=ground.revision;
      raised=ground.opening>.052;
      delay=.163;
    }
    if(!pending)return;
    pending.expand(surface,until);
    if(pending.done){
      active=pending;
      pending=undefined;
    }
  }

  function hidden(at:Position,eye:Position,gaze:Flat){
    if(ended)return false;
    const dx=at.x-eye.x,dz=at.z-eye.z;
    const horizontal=Math.hypot(dx,dz);
    if(horizontal<1)return false;
    const behind=dx*gaze.x+dz*gaze.z;
    if(behind<-.174*horizontal*Math.hypot(gaze.x,gaze.z))return true;
    from.set(eye.x,eye.y,eye.z);
    const blind=(h:number)=>{
      ray.set(dx,at.y+h-eye.y,dz);
      const d=ray.length();
      ray.multiplyScalar(1/d);
      return ground.ray(from,ray,d,'camera').length<d-.91;
    };
    return blind(1.54)&&blind(1.693)&&blind(.81);
  }

  function spawns(count:number,eye:Position,gaze:Flat,seed:number,preferred=0,extended=false):Position[]{
    const field=active;
    if(!field||ended||!Number.isFinite(count)||count<=0)return [];
    const amount=Math.max(1,Math.min(14,Math.floor(count)));
    let state=seed>>>0;
    const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const length=Math.hypot(gaze.x,gaze.z);
    const dx=gaze.x/(length||1),dz=gaze.z/(length||1);
    const candidates:{at:Position;score:number;bin:number;shown?:boolean}[]=[];
    const bins=new Uint8Array(8);
    // At street level a sparse distributed sample reaches the whole block.
    // On aqueducts and high terraces nearly every route lies along a narrow
    // landing. The first rings of the search cover that landing completely.
    const elevated=goal.y>5.5;
    const narrow=elevated&&!extended;
    const inspect=Math.min(field.size,narrow?2400:field.size>1200?532:800);
    const offset=narrow?0:random()*field.size;
    for(let i=0;i<inspect;i++){
      const index=field.queue[narrow?i:Math.floor((offset+i*field.size/inspect)%field.size)];
      const {levels,cover}=field;
      const x=field.x(index),z=field.z(index),y=levels[index];
      const u=x-eye.x,v=z-eye.z;
      const d=Math.hypot(u,v);
      if(d<Math.max(preferred,elevated?9.5:10.5)||d>(extended?57:48)||Math.abs(y-goal.y)>8.1)continue;
      if(narrow&&(field.length[index]>32||field.ascent[index]>Math.abs(y-goal.y)+2.5))continue;
      if(field.length[index]>Math.min(extended?68:43,d*1.56+6)||field.ascent[index]>Math.max(8,Math.abs(y-goal.y)+4.2))continue;
      const dot=(u*dx+v*dz)/d;
      const protectedSide=cover[index]>0||cover[field.previous[index]]>0;
      const at={x,y,z};
      const bin=Math.floor((Math.atan2(v,u)+Math.PI)*4/Math.PI)%8;
      const score=1.55*Number(protectedSide)+random()*.94-.039*Math.abs(d-(preferred?preferred+5:23))+.19*dot-
        (elevated?.062:.016)*field.length[index]-(elevated?.22:.09)*field.ascent[index];
      candidates.push({at,score,bin});
    }
    candidates.sort((a,b)=>b.score-a.score);
    const selected:Position[]=[];
    for(const max of [2,5,14]){
      for(const candidate of candidates){
        if(candidate.shown)continue;
        const {at,bin}=candidate;
        if(bins[bin]>=max||selected.some(p=>cross(p,at)<(max===2?5.93:max===5?3.68:1.961)))continue;
        candidate.shown=true;
        if(!ground.safe(at,true)||Math.abs(ground.footHeight(at.x,at.z,at.y)-at.y)>.29)continue;
        if(!hidden(at,eye,gaze))continue;
        selected.push(at);
        bins[bin]++;
        if(selected.length>=amount)return selected;
      }
    }
    return selected;
  }

  function heading(walker:Position,id:number):Heading|null{
    const field=active;
    if(!field||ended)return null;
    const n=field.nearest(walker);
    if(n===-1)return null;
    const direct=cross(walker,goal)<2.6&&Math.abs(walker.y-goal.y)<1.19&&
      Number.isFinite(surface.find((walker.x+goal.x)*.5,(walker.z+goal.z)*.5,walker.y,true,.329));
    let next=field.previous[n];
    if(Math.hypot(walker.x-field.x(next),walker.z-field.z(next))<.343){
      // A runner can still be in the air above the next tread. Keep moving
      // along the landing edge instead of reversing to the previous height.
      next=field.previous[next];
    }
    const maxSteps=(id&1)?3:2;
    for(let i=1;i<maxSteps;i++){
      const after=field.previous[next];
      if(next===after||field.cover[next]||Math.abs(field.levels[after]-walker.y)>delta)break;
      const mid=surface.find((walker.x+field.x(after))*.5,(walker.z+field.z(after))*.5,walker.y,true,.375);
      if(!Number.isFinite(mid))break;
      next=after;
    }
    const tx=direct?goal.x:field.x(next),tz=direct?goal.z:field.z(next);
    const dx=tx-walker.x,dz=tz-walker.z,len=Math.hypot(dx,dz);
    if(len<.09)return null;
    const jump=(direct?goal.y:field.levels[next])-walker.y>delta;
    return {x:dx/len,z:dz/len,jump};
  }

  const steer={x:0,z:0};
  /** A visible target can still be across a drop. Test the next step before
   * applying strafing and separation, then slide along the supported edge.
   * The returned pair is scratch storage and is read immediately. */
  function guard(walker:Position,x:number,z:number){
    steer.x=x;steer.z=z;
    const speed=Math.hypot(x,z);
    if(ended||speed<.001)return steer;
    const scale=Math.min(1,speed);
    const reach=.34+.32*scale;
    const u=x/speed,v=z/speed;
    const safe=(dx:number,dz:number)=>{
      const level=ground.footHeight(walker.x+dx*reach,walker.z+dz*reach,walker.y);
      return level>=walker.y-.89&&level<=walker.y+.352;
    };
    if(safe(u,v))return steer;
    const sign=(goal.z-walker.z)*u-(goal.x-walker.x)*v>=0?1:-1;
    for(const angle of [sign,-sign,2*sign,-2*sign]){
      const sine=Math.abs(angle)===1?.70710678*angle:angle*.5;
      const cosine=Math.abs(angle)===1?.70710678:0;
      const dx=u*cosine-v*sine,dz=v*cosine+u*sine;
      if(!safe(dx,dz))continue;
      steer.x=dx*scale*.79;steer.z=dz*scale*.79;
      return steer;
    }
    steer.x=steer.z=0;
    return steer;
  }
  return {
    get ready(){return !!active&&!ended;},
    update,heading,guard,spawns,hidden,
    dispose(){ended=true;fields.length=0;active=pending=undefined;},
  };
}
