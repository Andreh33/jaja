import * as T from 'three';
import type { Body,Ground } from '../ground';
import { assembly,recycle } from '../pistas-formas';
import { radarBox } from '../vehicles/checkpoints';
import { buggy } from './buggy';
import { companion } from './companions';
import { nameTag } from './tag';
import { catalog,swatches,local,world,plots,type Furnishing,type Design } from './plan';
import type { build } from './model';
import type { Pet } from './pets';

type Site={plan:Design;model?:ReturnType<typeof build>};
type Animal=ReturnType<typeof build>['pets'][number];
export type PlayHooks={
  ground?:Ground;
  scene?:T.Scene;
  owner():number;
  say(message:string):void;
  angle():number;
  hit(k:'wood'|'glass'|'bell'|'water'):void;
  pet(k:Pet,x:number,z:number):void;
  talk?:(cue:'radarDog'|'followDog'|'catPrank'|'cavyCar'|'petLook',x?:number,z?:number)=>void;
  stealRadar?:(x:number,z:number)=>{x:number;z:number;taken:boolean}|undefined;
};
const {sin,cos,hypot,min,max,abs}=Math;
const arc=(a:number)=>Math.atan2(sin(a),cos(a));
const gap=(p:{x:number;z:number},q:{x:number;z:number})=>hypot(p.x-q.x,p.z-q.z);

function walker(scene:T.Scene,ground:Ground,item:Furnishing,body:Body,at:{x:number;z:number},hooks:PlayHooks) {
  const friend=companion('dog',swatches[item.color],item.gear);
  const {root}=friend;
  const name=item.name?.trim()||'Tu perro';
  root.position.set(at.x,body.y,at.z);
  root.rotation.y=Math.atan2(body.x-at.x,body.z-at.z);
  const tag=nameTag(root,name,.956);
  const prize=radarBox();
  prize.visible=false;
  prize.scale.setScalar(.78);
  prize.rotation.z=.116;
  root.add(prize);scene.add(root);
  let carrying=0,cooldown=0,time=0,stuck=0;
  let previous={x:body.x,y:body.y,z:body.z};
  const trace=[previous];
  const check={x:0,y:0,z:0,tall:.65};
  function canWalk(x:number,z:number,y:number){
    const floor=ground.footHeight(x,z,y);
    if(abs(y-floor)>.45||ground.inWater(x,z,floor))return false;
    Object.assign(check,{x,y:floor+.008,z});
    return ground.safe(check);
  }
  function tick(dt:number){
    time+=dt;carrying=max(0,carrying-dt);cooldown=max(0,cooldown-dt);
    const p=root.position;
    if(gap(previous,body)>.32&&body.grounded){
      previous={x:body.x,y:body.y,z:body.z};
      trace.push(previous);
      if(trace.length>80)trace.shift();
    }
    const distance=gap(p,body);
    if(distance>25||stuck>2.65){
      if(!body.grounded||body.swimming){root.visible=false;return}
      // Rejoin a safe recent footprint after fast travel, not the middle
      // of the player or a moving vehicle.
      root.visible=false;
      for(let i=trace.length-3;i>=0;i--){
        const q=trace[i],d=gap(q,body);
        if(d>6||d<1||!canWalk(q.x,q.z,q.y))continue;
        p.set(q.x,check.y,q.z);trace.splice(0,i);root.visible=true;break;
      }
      if(!root.visible){
        for(let i=0;i<8;i++){
          const a=hooks.angle()+i*Math.PI/4;
          if(!canWalk(body.x+sin(a)*1.46,body.z+cos(a)*1.46,body.y))continue;
          p.set(check.x,check.y,check.z);trace.length=0;root.visible=true;break;
        }
      }
      if(!root.visible)return;
      stuck=0;
    }
    while(trace.length>1&&gap(p,trace[0])<.52)trace.shift();
    const target=!cooldown&&distance<14&&body.grounded?hooks.stealRadar?.(p.x,p.z):undefined;
    if(target?.taken){
      carrying=12;cooldown=62;trace.length=0;
      hooks.pet('dog',p.x,p.z);hooks.talk?.('radarDog',p.x,p.z);
      hooks.say(name+' se ha llevado el radar. Control desactivado');
    }
    prize.visible=carrying>0;
    prize.position.set(.03,.39+.023*sin(time*9),.48);
    const seek=target&&!target.taken;
    const goal=seek?target:distance>1.82&&trace.length?trace[0]:body;
    const toward=Math.atan2(goal.x-p.x,goal.z-p.z);
    const length=gap(goal,p);
    const walking=seek||distance>1.43;
    const speed=seek?4.7:min(10,max(1.05,(distance-1.1)*2.65));
    let face=toward;
    if(walking){
      const step=min(length,speed*dt);
      stuck+=dt;
      for(const delta of [0,.49,-.49,1.08,-1.08,1.54,-1.54]){
        const a=toward+delta;
        if(!canWalk(p.x+sin(a)*step,p.z+cos(a)*step,p.y))continue;
        p.set(check.x,check.y-.008,check.z);face=a;
        if(abs(delta)<1||distance<3)stuck=0;
        break;
      }
    }else stuck=0;
    root.rotation.y+=arc(face-root.rotation.y)*(1-Math.exp(-11*dt));
    friend.pose(time*(walking?1.58:1),walking,walking?.24:.9);
  }
  return {root,name,tick,dispose(){
    prize.geometry.dispose();prize.material.dispose();tag?.();friend.dispose();root.removeFromParent();
  }};
}

function prank(site:Site,pet:Animal,body:Body,plot:number,hooks:PlayHooks) {
  const model=site.model!;
  const from=pet.root.position.clone();
  const candidates=site.plan.objects.filter(o=>!o.floor && (o.kind==='low'||o.kind==='table'))
    .sort((a,b)=>gap(a,from)-gap(b,from));
  const table=candidates.find(o=>{
    if(gap(o,from)>5.6)return false;
    const origin=world(plot,from.x,from.z),target=world(plot,o.x,o.z);
    const dir=new T.Vector3(target.x-origin.x,0,target.z-origin.z);
    const len=dir.length();
    return !hooks.ground||hooks.ground.ray(new T.Vector3(origin.x,1.19,origin.z),dir.normalize(),len,'camera').length>=len-.06;
  });
  if(!table)return;
  const group=new T.Group(),cup=assembly();
  cup.bar([0,0,0],[0,.158,0],.061,0x356e72,18,.077);
  cup.bar([0,.158,0],[0,.17,0],.078,0xffd284,18);
  cup.bar([0,.17,0],[0,.172,0],.067,0x4c2516,18);
  cup.put(new T.TorusGeometry(.049,.012,6,14),.081,.089,0,0x356e72);
  group.add(cup.mesh('Taza de cerámica',.22,.07));model.root.add(group);
  const angle=table.angle*Math.PI/12;
  const top=.127+catalog[table.kind].height,d=catalog[table.kind].d*.5;
  const sign=(from.x-table.x)*sin(angle)+(from.z-table.z)*cos(angle)<0?1:-1;
  const yaw=angle+(sign<0?Math.PI:0);
  const centre=new T.Vector3(table.x-.112*cos(yaw),top,table.z+.112*sin(yaw));
  const edge=new T.Vector3(table.x+.074*cos(yaw)+(d-.088)*sin(yaw),top,table.z-.074*sin(yaw)+(d-.088)*cos(yaw));
  let time=0,impact=false;
  pet.controlled=true;
  function tick(dt:number){
    time+=dt;
    const p=pet.root.position,owner=local(plot,body),t=min(1,time/1.26);
    p.lerpVectors(from,centre,t*t*(3-2*t));
    p.y+=sin(t*Math.PI)*(.38+min(.62,gap(centre,from)*.26));
    const look=Math.atan2(owner.x-p.x,owner.z-p.z);
    const heading=yaw+max(-1.26,min(1.26,arc(look-yaw)));
    pet.root.rotation.y+=arc(heading-pet.root.rotation.y)*(1-Math.exp(-dt*11));
    const paw=max(0,1-abs(time-2.19)/.27);
    pet.pose(time,false,.82,max(-1.27,min(1.27,arc(look-pet.root.rotation.y))),paw);
    const push=max(0,time-2.15),fall=max(0,push-.1);
    const hit=Math.sqrt(2*(top-.205)/9.81);
    const travel=.992*min(push,.1+hit)+.063*(1-Math.exp(-9*max(0,fall-hit)));
    group.position.copy(edge);
    group.position.x+=travel*sin(yaw);group.position.z+=travel*cos(yaw);
    group.rotation.order='YXZ';group.rotation.y=yaw;
    group.rotation.x=min(Math.PI/2,fall*6.8);
    group.position.y=top-4.905*min(hit,fall)**2;
    if(fall>=hit){
      group.position.y+=.047*abs(sin((fall-hit)*26))*Math.exp(-5*(fall-hit));
      if(!impact){
        hooks.hit('glass');const point=world(plot,p.x,p.z);
        hooks.talk?.('catPrank',point.x,point.z);impact=true;
      }
    }
    if(time>=4.5){
      const jump=min(1,(time-4.5)/1.07);
      p.lerpVectors(centre,from,jump);
      p.y+=.29*sin(jump*Math.PI);
    }
    return time>=5.57;
  }
  return {tick,model,pet,dispose(){pet.controlled=false;recycle(group)}};
}

export function playmates(sites:Map<number,Site>,body:Body,hooks:PlayHooks){
  let dog:ReturnType<typeof walker>|undefined,car:ReturnType<typeof buggy>|undefined;
  let cat:ReturnType<typeof prank>,tick=0;
  let source:Site|undefined,cavy:Animal|undefined,kitten=0;
  const affection={dog:0,cavy:0};
  function dismiss(){
    dog?.dispose();dog=undefined;affection.dog=0;
    const pet=source?.model?.pets.find(p=>p.kind==='dog');
    if(pet)pet.root.visible=true;
    source=undefined;
  }
  function stop(){
    car?.dispose();car=undefined;
    if(cavy)cavy.root.visible=true;
    cavy=undefined;affection.cavy=0;
  }
  function greet(pet:Animal,site:Site,item:Furnishing,plot:number){
    const {kind}=pet;
    const name=item.name?.trim()||catalog[kind].name;
    const pos=world(plot,pet.root.position.x,pet.root.position.z);
    if(plot!==hooks.owner())return false;
    if(item.gear&&tick>=kitten){hooks.talk?.('petLook',pos.x,pos.z);kitten=tick+24}
    if(kind==='cat'){
      if(!cat)cat=prank(site,pet,body,plot,hooks);
      if(cat){hooks.say(name+' te mira. ¿Qué está tramando?');return true}
      return false;
    }
    if(!hooks.scene||!hooks.ground)return false;
    if(kind==='dog'){
      if(++affection.dog<3){hooks.say(name+' mueve la cola · '+affection.dog+'/3');return true}
      source=site;dog=walker(hooks.scene,hooks.ground,item,body,pos,hooks);
      pet.root.visible=false;hooks.talk?.('followDog',pos.x,pos.z);hooks.say(name+' te sigue · Acércate a un control');
      return true;
    }
    if(++affection.cavy<2){hooks.say(name+' quiere dar una vuelta · 1/2');return true}
    cavy=pet;pet.root.visible=false;
    car=buggy(hooks.scene,hooks.ground,item,{...pos,y:groundLevel(hooks.ground,pos),yaw:plots[plot][4]+pet.root.rotation.y});
    hooks.talk?.('cavyCar',pos.x,pos.z);hooks.say('Usa el joystick o WASD · Pulsa salir para volver');
    return true;
  }
  function update(dt:number){
    if(!(dt>0))return;
    tick+=dt;
    const site=sites.get(hooks.owner());
    if(dog){
      if(!site||site!==source)dismiss();
      else{
        const pet=site.model?.pets.find(a=>a.kind==='dog');
        if(pet)pet.root.visible=false;
        dog.tick(min(dt,.1));
      }
    }
    if(cat&&(site?.model!==cat.model||cat.tick(min(dt,.1)))){
      cat.dispose();cat=undefined;
    }
  }
  function closeDog(){
    if(!dog||!dog.root.visible||gap(body,dog.root.position)>2.02||abs(dog.root.position.y-body.y)>.92)return;
    const p=dog.root.position,direction=Math.atan2(body.x-p.x,body.z-p.z);
    return abs(arc(direction-hooks.angle()))<.93?dog.name:undefined;
  }
  return {
    greet,update,closeDog,dismiss,stop,
    get rc(){return !!car},
    label(pet:Animal){return pet.kind==='cavy'&&affection.cavy?'Pilotar el coche de la cobaya':undefined},
    steer(dt:number,forward:number,side:number){
      const event=car?.step(dt,forward,side);
      if(event==='bump')hooks.hit('wood');
      else if(event==='range')hooks.say('Límite de alcance · Gira para volver');
    },
    camera(cam:T.Camera){car?.camera(cam)},
    status(){return {title:'Cobaya RC',score:Math.round((car?.speed??0)*3.6)+' km/h',hint:'Señal · '+Math.round(car?.range??0)+' / 66 m'}},
    dispose(){stop();dismiss();cat?.dispose();cat=undefined},
  };
}
function groundLevel(ground:Ground,p:{x:number;z:number}){return ground.footHeight(p.x,p.z,.12)}
