import * as T from 'three';
import type { Ground } from '../ground';
import { assembly, recycle } from '../pistas-formas';
import { companion } from './companions';
import { swatches, type Furnishing } from './plan';

type Pose = {x:number;y:number;z:number;yaw:number};
const {sin,cos,hypot,min,max,abs}=Math;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b));

export function buggy(scene:T.Scene,ground:Ground,item:Furnishing,start:Pose){
  const root=new T.Group(),trim=assembly();
  const turquoise=0x38d3bd,rubber=0x121c25,chrome=0x9ca8a9;
  root.name='La cobaya al volante';
  trim.box(0,.067,0,.261,.052,.439,rubber);
  trim.box(0,.099,0,.267,.048,.403,turquoise);
  trim.box(0,.142,.159,.254,.049,.107,turquoise);
  trim.box(0,.157,.165,.053,.024,.099,0xf5c858);
  trim.box(0,.179,-.094,.17,.1,.047,0xad4628);
  trim.box(0,.223,-.202,.32,.022,.088,turquoise);
  trim.box(0,.073,.249,.287,.029,.026,rubber);
  for(const s of [-1,1]){
    trim.bar([s*.102,.083,-.166],[s*.121,.221,-.22],.008,rubber);
    trim.bar([s*.103,.121,-.118],[s*.126,.208,.075],.008,chrome);
    trim.bar([s*.126,.208,.075],[s*.113,.095,.152],.008,chrome);
    trim.box(s*.131,.15,-.037,.018,.056,.205,turquoise);
    trim.box(s*.102,.135,.213,.047,.027,.014,0xffffbf);
    trim.box(s*.081,.112,-.212,.062,.03,.017,0xde312f);
  }
  trim.bar([.076,.125,-.168],[.101,.432,-.222],.004,rubber,6,.002);
  trim.box(.101,.431,-.222,.014,.021,.014,0xff682a);
  const base=trim.mesh('Chasis de radiocontrol');
  root.add(base);
  const wheels:T.Mesh[]=[];
  for(const side of [-1,1])for(const front of [-1,1]){
    const parts=assembly();
    parts.bar([-.041,0,0],[.041,0,0],.068,rubber,20);
    parts.bar([0,0,0],[side*.044,0,0],.039,turquoise,14);
    parts.bar([0,0,0],[side*.046,0,0],.016,chrome,8);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      parts.bar([-.038,.067*cos(a),.067*sin(a)],[.038,.067*cos(a+.12),.067*sin(a+.12)],.006,0x35424a,5);
    }
    const wheel=parts.mesh('Neumático con tacos');
    wheel.position.set(.174*side,.074,.157*front);wheel.rotation.order='YXZ';
    root.add(wheel);wheels.push(wheel);
  }
  const pig=companion('cavy',swatches[item.color],item.gear);
  pig.root.position.set(0,.128,.004);
  root.add(pig.root);
  root.position.set(start.x,start.y,start.z);
  root.rotation.order='YXZ';root.rotation.y=start.yaw;
  scene.add(root);
  let speed=0,clock=0,turn=0,spin=0,bump=0,cameraYaw=start.yaw;
  const eye=new T.Vector3(),direction=new T.Vector3();
  const pose={x:0,y:0,z:0,tall:.302};
  function canDrive(x:number,z:number){
    const y=ground.footHeight(x,z,root.position.y);
    if(abs(y-root.position.y)>.15||ground.inWater(x,z,y))return false;
    pose.x=x;pose.z=z;pose.y=y+.006;
    return ground.safe(pose);
  }
  function step(dt:number,forward:number,side:number) {
    const n=max(1,Math.ceil(min(.12,dt)*80));
    let event:'bump'|'range'|undefined;
    for(let i=0;i<n;i++){
      const h=min(.12,dt)/n;
      clock+=h;bump=max(0,bump-h);
      turn+=(clamp(side,-1,1)-turn)*(1-Math.exp(-14*h));
      speed+=h*(clamp(forward,-1,1)*5.8-speed*(forward?1.32:4.7));
      speed=clamp(speed,-2.16,4.35);
      const yaw=root.rotation.y-=turn*clamp(speed*1.35,-3.3,3.3)*h;
      const x=root.position.x+sin(yaw)*speed*h,z=root.position.z+cos(yaw)*speed*h;
      if(hypot(x-start.x,z-start.z)>66){
        if(!bump){event='range';bump=1}
        speed=-speed*.26;
      }else if(canDrive(x,z)){
        root.position.set(x,pose.y-.006,z);spin+=speed*h/.073;
      }else{
        // A narrow doorway can touch the radius on either side. Slide on
        // the free axis instead of wedging the car into the jamb.
        if(abs(x-root.position.x)>.001&&canDrive(x,root.position.z)){
          root.position.x=x;speed*=.94;
        }else if(abs(z-root.position.z)>.001&&canDrive(root.position.x,z)){
          root.position.z=z;speed*=.94;
        }else{
          if(!bump&&abs(speed)>.75){event='bump';bump=.42}
          speed*=-.23;
        }
      }
      cameraYaw+=Math.atan2(sin(yaw-cameraYaw),cos(yaw-cameraYaw))*(1-Math.exp(-11*h));
    }
    root.rotation.z=turn*speed*.026;
    root.rotation.x=.009*sin(spin*.18)*abs(speed);
    for(const wheel of wheels){
      wheel.rotation.x=spin;wheel.rotation.y=wheel.position.z>0?-turn*.48:0;
    }
    pig.pose(clock,false,.38);
    return event;
  }
  function camera(cam:T.Camera){
    eye.copy(root.position);eye.y+=.31;
    direction.set(-sin(cameraYaw),.438,-cos(cameraYaw)).normalize();
    const length=ground.ray(eye,direction,1.26+abs(speed)*.089,'camera').length;
    cam.position.copy(eye).addScaledVector(direction,max(.04,length-.085));
    cam.position.y+=max(0,.42-length);
    eye.x+=sin(cameraYaw)*.21;eye.z+=cos(cameraYaw)*.21;
    cam.lookAt(eye);
  }
  return {
    step,camera,root,get speed(){return abs(speed)},get range(){return hypot(root.position.x-start.x,root.position.z-start.z)},
    dispose(){pig.root.removeFromParent();pig.dispose();recycle(root)},
  };
}
