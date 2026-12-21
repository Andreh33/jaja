import type { Body } from './ground';
import { clamp, RUN_SPEED, WALK_SPEED, SWIM_SPEED } from './ground';

export const strideTime=1/120;
export const maxCatchUp=.153;
// A precisely-centred analogue stick should stay still. Two thirds of the
// travel are available for exploring shop interiors before breaking into a run.
export function targetSpeed(magnitude:number,analogue:number,sprint:boolean,flying:boolean,swimming:boolean){
 if(!magnitude)return 0;
 const t=clamp(magnitude,0,1);
 if(flying)return t*(sprint?21:14);
 if(swimming)return t*SWIM_SPEED;
 if(sprint)return t*RUN_SPEED;
 if(analogue<.0001)return t*WALK_SPEED;
 const range=clamp((t-.05)/.95,0,1);
 const brisk=clamp(range/.685,0,1),run=clamp((range-.685)/.315,0,1);
 return (brisk*.35+brisk*brisk*(2.3-1.65*brisk))*WALK_SPEED+run*run*(3-2*run)*(RUN_SPEED-WALK_SPEED);
}

export type Stance={x:number;y:number;z:number;level:number;eye:number};
export function walkingClock(body:Body,ground:{surfaceHeight(x:number,z:number,y:number):number}){
 const sample:Stance={x:body.x,y:body.y,z:body.z,level:0,eye:0};
 let accumulator=0,px=body.x,py=body.y,pz=body.z;
 let oldX=body.x,oldY=body.y,oldZ=body.z;
 let eyeRate=0,landing=0,before=body.grounded,fall=0;
 function snap(){
  accumulator=0;px=oldX=body.x;py=oldY=body.y;pz=oldZ=body.z;
  sample.x=px;sample.y=py;sample.z=pz;
  sample.level=sample.eye=ground.surfaceHeight(px,pz,py);
  landing=eyeRate=0;before=body.grounded;fall=0;
 }
 function tick(frameTime:number,active:boolean,step:(dt:number,lag:number)=>void){
  if(oldX!==body.x||oldY!==body.y||oldZ!==body.z)snap();
  const dt=clamp(frameTime,0,maxCatchUp);
  if(active){
   accumulator+=dt;
   // Physics runs on a fixed clock even on displays faster than 120 Hz.
   // Preserve the last two authoritative poses, then sample the exact
   // subframe between them. The network never feeds back into the camera.
   while(accumulator+1e-10>=strideTime){
    px=body.x;py=body.y;pz=body.z;
    before=body.grounded;fall=body.vy;
    step(strideTime,accumulator-strideTime*.5);
    if(!before&&body.grounded&&fall<-4.2&&!body.swimming)landing=clamp((-fall-4.2)*.0042,0,.052);
    accumulator-=strideTime;
   }
   const t=clamp(accumulator/strideTime,0,1);
   sample.x=px+(body.x-px)*t;
   sample.y=py+(body.y-py)*t;
   sample.z=pz+(body.z-pz)*t;
   if(Math.hypot(body.x-px,body.z-pz)>1.2||Math.abs(py-body.y)>1.08)snap();
  }
  oldX=body.x;oldY=body.y;oldZ=body.z;
  // A stair is a sequence of exact, discrete support heights. Interpolating
  // y before testing that support makes an in-between sample miss both steps.
  const blend=clamp(accumulator/strideTime,0,1);
  let level=ground.surfaceHeight(sample.x,sample.z,sample.y);
  if(body.grounded&&active&&Math.abs(body.y-py)>.0001){
   const from=ground.surfaceHeight(px,pz,py),to=ground.surfaceHeight(body.x,body.z,body.y);
   level=from+(to-from)*blend;
  }
  const target=level-landing;
  landing*=Math.exp(-dt*12.7);
  // A critically damped suspension for the horizon only. Ground contact,
  // collision and vertical launch retain their actual position and velocity.
  if(!body.grounded||Math.abs(target-sample.eye)>.84){
   sample.eye=target;
   eyeRate=0;
   sample.level=level;
  }else{
   const frequency=target>sample.eye?25.5:22.3;
   const decay=Math.exp(-frequency*dt);
   const shift=sample.eye-target;
   const delta=eyeRate+frequency*shift;
   sample.eye=target+(shift+delta*dt)*decay;
   eyeRate=(eyeRate-frequency*delta*dt)*decay;
   sample.eye=clamp(sample.eye,level-.213,level+.207);
   sample.level=sample.level+(level-sample.level)*(1-Math.exp(-dt*34.7));
   sample.level=clamp(sample.level,level-.123,level+.135);
  }
  return sample;
 }
 snap();
 return {sample,tick,snap};
}


// Map a thumb drag in CSS pixels. A resting thumb can wander by a few
// millimetres. Keep the centre still and reserve the last third for running.
export function readStick(dx:number,dy:number){
 const length=Math.hypot(dx,dy);
 const travel=clamp((length-4)/40,0,1);
 const unit=travel/Math.max(.00001,length);
 const strain=clamp((travel-.72)/.28,0,1);
 return {forward:-dy*unit,strafe:dx*unit,offsetX:dx*unit*34,offsetY:dy*unit*34,strain};
}