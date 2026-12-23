import { Vector3, type Scene, type CubeTexture } from 'three';
import { RUN_SPEED, type Ground } from '../ground';
import type { VehiclePose } from '../network/types';
import { deflect, swept, type Car } from '../paseantes/traffic';
import { decodeStyle, dimensions } from '../vehicles/custom/catalog';
import { customCar } from '../vehicles/custom/model';
import { molinoLevel, roadGrade } from '../vega/molino-bridge';
import { sample, type Arrival, type Trip } from '../vega/rush-routes';
import { fugitive } from './chase-actor';
import { advance, escapeRoute, streets } from './chase-route';

type Point = { x:number; y:number; z:number };
type Cruiser = Pick<VehiclePose,'x'|'z'|'speed'|'yaw'> & {y?:number};
type Driver = { dutyTarget:(pose?:VehiclePose,hit?:(id:number)=>void)=>void; readonly dutyPosition?:VehiclePose };
type Phase = 'idle'|'car'|'foot'|'stunned'|'caught';
const {abs,min,max,sin,cos,hypot,atan2} = Math;
const [length,width,,radius] = dimensions[1];
const footSpeed = RUN_SPEED*.88;
const offsets = [0,.38,-.38,.84,-.84,1.3,-1.3,1.82,-1.82];

export function chase(scene:Scene, ground:Ground, driver:Driver, mobile=false, probe?:CubeTexture) {
  let phase:Phase='idle', trip:Trip|undefined, shell:ReturnType<typeof customCar>|undefined;
  let actor:ReturnType<typeof fugitive>|undefined;
  let elapsed=0, clock=0, hits=0, wheel=0, dazed=0, running=0, recoil=0, pitch=0;
  const target=new Vector3(), at=new Vector3(), direction=new Vector3(), kick=new Vector3(), next=new Vector3();
  const pose:VehiclePose={id:-90,x:0,y:0,z:0,yaw:0,speed:0,steer:0,lights:1};
  const line:Arrival={x:0,z:0,yaw:0,speed:0,steer:0,arc:0};
  const police:Car={id:-1,x:0,y:0,z:0,yaw:0,vx:0,vz:0,width:1.88,length:4.55,active:true};

  function align(path:Trip, rate:number) {
    const {x,z,yaw,speed,steer}=sample(path,clock,line);
    const c=cos(yaw);
    const bridge=abs(c)>.65 ? molinoLevel(x,z) : undefined;
    const y=bridge??max(.026,ground.surfaceHeight(x,z,0));
    pitch=bridge===undefined ? 0 : atan2(roadGrade(z-c)-roadGrade(z+c),2);
    Object.assign(pose,{x,y,z,yaw,steer,speed:speed*rate});
    target.set(x,y,z);
  }
  function draw(viewer:{x:number;z:number}) {
    if (!shell) return;
    const distance=hypot(viewer.x-pose.x,viewer.z-pose.z);
    shell.root.visible=distance<195;
    if (!shell.root.visible) return;
    shell.root.position.set(pose.x,pose.y,pose.z);
    shell.root.rotation.set(pitch+recoil*.052,pose.yaw,0,'YXZ');
    const door=phase==='car' ? 0 : max(0,1-running*.82);
    shell.update(wheel,pose.steer,pose.lights,pose.damage??0,phase==='car',door,distance,pose.speed);
  }
  function start(origin:{x:number;z:number;yaw?:number},grid=streets()) {
    if (!grid || phase!=='idle' || !Number.isFinite(origin.x+origin.z)) return false;
    trip=escapeRoute(driver.dutyPosition??origin,grid);
    if (!trip) return false;
    if (!shell) {
      shell=customCar(1,mobile,probe);
      shell.tune({...decodeStyle(undefined,1),paint:12,kit:2,stripe:1,spoiler:1});
      shell.root.name='Vehículo fugado';
      scene.add(shell.root);
    }
    phase='car';
    pose.damage=0;
    pose.lights=1;
    align(trip,1);
    draw(origin);
    driver.dutyTarget(pose,hit);
    return true;
  }
  function clear(from:Vector3,to:Vector3) {
    direction.subVectors(to,from);
    const d=direction.length();
    return d<.001 || ground.ray(from,direction.normalize(),d,'aim',
      p=>p.part.solid!==false&&!p.part.automobile&&p.part.carrier===undefined).length>=d-.005;
  }
  function free(x:number,z:number,y:number) {
    const dx=x-pose.x,dz=z-pose.z,s=sin(pose.yaw),c=cos(pose.yaw);
    if (abs(dx*c-dz*s)<width*.5+.26 && abs(dx*s+dz*c)<length*.5+.26) return false;
    next.set(x,ground.footHeight(x,z,y),z);
    return abs(next.y-y)<.41 && ground.safe(next) && !ground.inWater(x,z,next.y);
  }
  // The driver callback fires once per distinct physical contact, after the
  // bumpers have separated. Keep the wreck as a solid target after the fifth.
  function hit(id:number) {
    if (id!==pose.id || phase!=='car') return;
    pose.damage=++hits/5;
    recoil=1;
    if (hits<5) return;
    pose.speed=0;
    pose.lights=3;
    driver.dutyTarget(pose);
    phase='foot';
    actor??=fugitive(scene,ground);
    const {walker}=actor, s=sin(pose.yaw), c=cos(pose.yaw);
    const {x,y,z}=pose;
    let exited=false;
    for (const [side,forward] of [[1.38,0],[-1.38,0],[0,2.63],[0,-2.63],[1.38,1.3],[-1.38,1.3]]) {
      if (free(x+side*c+forward*s,z-side*s+forward*c,y) &&
          clear(at.set(x,y+.9,z),kick.copy(next).setY(next.y+.9))) { exited=true; break; }
    }
    if (!exited) ground.recover(walker.body,{x:x+2.7*s,y,z:z+2.7*c});
    else Object.assign(walker.body,{x:next.x,y:next.y,z:next.z});
    walker.yaw=Math.PI+pose.yaw;
    actor.reset();
    actor.draw(0,elapsed,pose,0);
    target.copy(walker.body);
  }
  function run(dt:number,path:Trip,runner:ReturnType<typeof fugitive>) {
    const p=runner.walker, body=p.body;
    const speed=min(footSpeed,p.speed+dt*17);
    const step=speed*dt;
    const ahead=advance(path,clock,2.8,line);
    const angle=atan2(line.x-body.x,line.z-body.z);
    p.speed=0;
    for (const offset of offsets) {
      const yaw=angle+offset;
      if (!free(body.x+sin(yaw)*step,body.z+cos(yaw)*step,body.y)) continue;
      body.x=next.x; body.y=next.y; body.z=next.z;
      p.yaw=yaw+Math.PI;
      p.speed=speed;
      p.distance+=step;
      if (hypot(line.x-body.x,line.z-body.z)<3.25) clock=min(ahead,advance(path,clock,step,line));
      break;
    }
  }
  function stun(velocity:Vector3,point:Vector3) {
    if (!actor || phase!=='foot') return false;
    phase='stunned';
    actor.launch(velocity,point);
    return true;
  }
  function bash(origin:Vector3,dir:Vector3) {
    if (phase!=='foot' || !actor || dir.lengthSq()<1e-8) return false;
    const b=actor.walker.body;
    at.set(b.x,b.y+1.15,b.z);
    const distance=origin.distanceTo(at);
    if (distance>2.42 || kick.subVectors(at,origin).dot(dir)<distance*dir.length()*.54 || !clear(origin,at)) return false;
    kick.y=0;
    kick.setLength(6.7).setY(4.2);
    return stun(kick,at);
  }
  function bumper(dt:number,car:Cruiser,y:number) {
    if (!actor || abs(car.speed)<1.35) return;
    const b=actor.walker.body;
    police.x=car.x; police.y=car.y??y; police.z=car.z; police.yaw=car.yaw;
    police.vx=sin(car.yaw)*car.speed; police.vz=cos(car.yaw)*car.speed;
    if (!swept(police,b,dt,.24)) return;
    at.set(b.x,b.y+.72,b.z);
    if (!clear(next.set(car.x,police.y+.72,car.z),at)) return;
    stun(deflect(police,b,abs(car.speed),actor.walker.id,kick),at);
  }
  function update(delta:number,player:Point,vehicle?:Cruiser) {
    if (!trip || phase==='idle' || phase==='caught' || !(delta>0)) return;
    const dt=min(delta,.15);
    elapsed+=dt;
    recoil=max(0,recoil-dt*3.2);
    if (phase==='car') {
      const gap=hypot(player.x-pose.x,player.z-pose.z);
      const rate=(1.87-.13*hits)*max(.48,min(1,1.58-gap/150))*(1-recoil*.5);
      clock+=dt*rate;
      align(trip,rate);
      wheel+=dt*pose.speed/radius;
    } else if (actor) {
      running+=dt;
      // The hit which disabled the car cannot also catch the driver while
      // the door is opening, even if both chassis are still touching.
      if (phase==='foot' && vehicle && running>.35) bumper(dt,vehicle,player.y);
      if (phase==='foot') {
        const steps=Math.ceil(dt*30);
        for (let i=0;i<steps;i++) run(dt/steps,trip,actor);
      } else dazed+=dt;
      actor.draw(dt,elapsed,player,dazed);
      target.copy(actor.walker.body);
      if (dazed>=2-1e-7) phase='caught';
    }
    draw(player);
  }
  function reset() {
    driver.dutyTarget();
    phase='idle'; trip=undefined;
    elapsed=clock=hits=wheel=dazed=running=recoil=pitch=0;
    target.set(0,0,0);
    if (shell) shell.root.visible=false;
    actor?.reset();
  }
  return { start,update,bash,target,reset,
    get phase():Phase{return phase}, get hits(){return hits},
    get car(){return trip ? pose : undefined},
    dispose(){reset(); actor?.dispose(); shell?.dispose(); actor=undefined; shell=undefined;}
  };
}
