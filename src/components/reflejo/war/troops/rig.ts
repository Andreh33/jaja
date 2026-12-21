import * as T from 'three';
import type {UnitPose} from '../troops';

export const bones = {
 root:0, chest:1, head:2, gun:3,
 thigh:4, shin:6, boot:8, sleeve:10, elbow:12, palm:14, spark:16, sling:17,
} as const;
export const boneCount=18;
const {sin,cos,sqrt,max,min,abs,PI}=Math;
const smooth=(a:number,b:number,x:number)=>{
 const u=min(1,max(0,(x-a)/(b-a)));
 return u*u*(3-2*u);
};

export function articulation(){
 const local=new T.Matrix4(),body=new T.Matrix4();
 const euler=new T.Euler(0,0,0,'YXZ');
 const joints=Array.from({length:boneCount},()=>new T.Matrix4());
 const shoulder=new T.Vector3(),hand=new T.Vector3(),middle=new T.Vector3();
 const aim=new T.Vector3(),across=new T.Vector3(),pole=new T.Vector3(),axis=new T.Vector3();
 const basis=new T.Vector3(),localFront=new T.Vector3(),localRight=new T.Vector3();
 function at(i:number,p:T.Matrix4,x:number,y:number,z:number,rx=0,ry=0,rz=0){
  local.makeRotationFromEuler(euler.set(rx,ry,rz)).setPosition(x,y,z);
  return joints[i].multiplyMatrices(p,local);
 }
 function link(i:number,a:T.Vector3,b:T.Vector3,length:number){
  axis.subVectors(b,a);
  const reach=axis.length();
  axis.multiplyScalar(1/max(1e-8,reach));
  // Local Y is the measured segment. Retain the same forward direction
  // as the pelvis so cuffs, kneepads and pockets do not spin around it.
  basis.crossVectors(localFront,axis);
  if(basis.lengthSq()<.002){
   basis.copy(localRight).addScaledVector(axis,-localRight.dot(axis));
  }
  basis.normalize();
  across.crossVectors(basis,axis);
  joints[i].makeBasis(basis,axis,across).setPosition(a);
  const v=joints[i].elements;
  for(let k=4;k<=6;k++)v[k]*=reach/length;
 }
 function solve(i:number,j:number,L:number,R:number){
  aim.subVectors(hand,shoulder);
  const d=max(.001,aim.length()); aim.multiplyScalar(1/d);
  const reach=min(d,L+R-.001);
  const offset=(reach*reach+L*L-R*R)/(2*reach);
  const side=sqrt(max(.00009,L*L-offset*offset));
  pole.addScaledVector(aim,-pole.dot(aim)).normalize();
  middle.copy(shoulder).addScaledVector(aim,d*.5+offset-reach*.5).addScaledVector(pole,side);
  link(i,shoulder,middle,L);
  link(j,middle,hand,R);
 }

 return function pose(o:UnitPose,phase:number,time:number,buffer:Float32Array,slot:number){
  const u=o.id*.87341,fall=Math.max(0,Math.min(1,o.fall)),hit=o.hurt;
  const weight=o.kind===2?1:o.kind===1?-.61:0;
  const moving=smooth(.03,1.27,o.speed);
  const rush=smooth(1.34,6.65,o.speed);
  const slump=smooth(.046,.624,fall);
  const late=smooth(.643,.967,fall);
  const collapse=smooth(.08,.341,fall);
  const rebound=Math.exp(-((fall-.671)**2)*513)*.092;
  const step=moving*(1-collapse);
  const sway=sin(phase);
  const recoil=o.shot*o.shot;
  const breath=sin(u+time*2.381);
  const bob=(.015+.025*rush)*step*abs(cos(phase))+.0037*breath;
  const hip=.895-.031*step+.016*weight+bob-.042*hit;
  const pelvis=(hip-.274*collapse)*(1-slump)+(.136+.012*weight+rebound)*slump;
  const sign=o.id%2===0?1:-1;
  const yaw=o.yaw+slump*(.288*sign+.239*sin(u));
  const roll=(-.022*sway*step+hit*.082*sign)*(1-slump)+.247*slump*sign;
  const pitch=-slump*(1.585-.093*late)+rebound*.771;
  const retreat=slump*(.378+.081*sin(u));
  const x=o.x+retreat*sin(o.yaw),z=o.z+retreat*cos(o.yaw);
  body.makeRotationFromEuler(euler.set(pitch,yaw,roll)).setPosition(x,o.y+pelvis,z);
  joints[bones.root].copy(body);
  const lead=step*sway;
  const lean=(.067+.073*rush-.093*hit-.032*recoil)*(1-slump)-.034*slump;
  const chest=at(bones.chest,body,lead*.016,.02,-.018,lean,.151-.048*lead-.109*hit*sign,roll*.277);
  const aimPitch=(max(-.921,min(.911,o.pitch))+.117*recoil)*(1-collapse);
  at(bones.head,chest,-.012,.692,-.031,aimPitch*.766-.182*hit+.173*slump,-.132+.026*breath+.373*slump*sign,-.053+.166*hit);
  const aimDown=.041+.025*rush+.023*weight;
  const gun=at(bones.gun,chest,-.111,.497-aimDown+.012*breath+.017*recoil+.031*lead-.325*slump,
   -.271+.063*recoil-.019*step-.157*slump,
   aimPitch-lean-.048*step-.339*slump,-.147+.084*lead+.029*breath+1.196*slump*sign,-.075-.332*slump);
  at(bones.sling,chest,0,.204,.099,-.059+.039*lead,.013,.081*lead);
  const flash=at(bones.spark,gun,0,.029,-.628-.089*weight,0,0,u+time*13.1);
  const strength=smooth(.592,.947,o.shot)*(1-collapse);
  flash.scale(axis.set(strength,strength,strength*(1.21+.317*sin(phase*29+u))));
  localFront.set(0,0,-1).transformDirection(body);
  localRight.set(-1,0,0).transformDirection(body);
  const face=cos(o.yaw),side=sin(o.yaw);
  const inverse=1/max(.173,Math.hypot(o.vx,o.vz));
  const along=min(1,max(-1,-(side*o.vx+face*o.vz)*inverse));
  const lateral=min(1,max(-1,(face*o.vx-side*o.vz)*inverse));
  for(let i=0;i<2;i++){
   const k=i===0?-1:1;
   shoulder.set(k*(.197+.032*weight),.452,.008).applyMatrix4(chest);
   hand.set(k<0?-.008:.004,k<0?-.074:-.039,k<0?.009:-.268).applyMatrix4(gun);
   pole.set(k*.622,-1,.622).transformDirection(chest);
   solve(bones.sleeve+i,bones.elbow+i,.313,.294);
   // The glove follows the weapon. In contrast with a free wrist this
   // holds both grip points when pitch or recoil act on the receiver.
   joints[bones.palm+i].copy(gun).setPosition(hand);
   const swing=sin(phase+k*PI*.5);
   const lift=max(0,sin(phase)*k)*step;
   const stride=(.218+.147*rush)*step*swing;
   const vx=.139*k+.033*k*weight+lateral*stride+slump*(.188*k+.101*sin(u));
   const foot=.084-pelvis+lift*(.115+.067*rush);
   const vy=foot*(1-slump)-(.803-.135*k*sign)*slump;
   const vz=.091*k*(1-step)-along*stride+.084*lift+.04*slump;
   shoulder.set(.112*k,0,.014).applyMatrix4(body);
   hand.set(vx,vy,vz).applyMatrix4(body);
   pole.set(.074*k,0,-1).transformDirection(body);
   solve(bones.thigh+i,bones.shin+i,.421,.419);
   at(bones.boot+i,body,vx,vy,vz,.357*lift-.164*stride,-.113*k-.462*slump*k,-roll*.56);
  }
  for(let i=0;i<boneCount;i++){
   const v=joints[i].elements;
   const start=(slot*boneCount+i)*16;
   for(let j=0;j<16;j++)buffer[start+j]=v[j];
  }
 };
}
