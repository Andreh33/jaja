import * as T from 'three';
import {skin} from './fauna-shadow';
import {westHeight} from './terrain';
import {boneCount,nape,torso,neck,skull,left,right,tail,legs,rigs,type Vec} from './fauna-anatomy';
import type {Animal} from './fauna-roam';

const {sin,cos,min,max,hypot,atan2,atan,acos,PI}=Math;
const limit=(v:number)=>min(1,max(-1,v));

export function skeleton(){
 const bones=Array.from({length:boneCount},()=>new T.Matrix4());
 const base=new T.Matrix4(),local=new T.Matrix4();
 const anchor:Vec=[0,0,0];
 const angle=new T.Euler(),center=new T.Vector3(),scale=new T.Vector3();
 function pivot(id:number,parent:number,[x,y,z]:Vec,rx:number,ry:number,rz:number,wing=false){
  local.makeRotationFromEuler(angle.set(rx,ry,rz,wing?'ZXY':'YXZ'));
  center.set(-x,-y,-z).applyMatrix4(local);
  local.setPosition(center.x+x,center.y+y,center.z+z);
  bones[id].multiplyMatrices(bones[parent],local);
 }
 function segment(id:number,x:number,y:number,z:number,rx:number,stretch=1){
  local.makeRotationX(rx).scale(scale.set(1,stretch,1)).setPosition(x,y,z);
  bones[id].multiplyMatrices(base,local);
 }

 function pose(a:Animal,time:number,wet:number){
  const rig=rigs[a.kind],goat=a.kind==='ibex',rabbit=a.kind==='rabbit',bird=!goat&&!rabbit;
  const {x,y,z,gait,effort,phase,alert,escape}=a;
  const reach=rig.reach*.64,s=sin(a.yaw)*reach,c=cos(a.yaw)*reach;
  const pitch=-(goat?.78:.95)*atan((westHeight(x+s,z+c)-westHeight(x-s,z-c))/(2*reach));
  const bank=(goat?.54:.86)*atan((westHeight(x+c,z-s)-westHeight(x-c,z+s))*cos(pitch)/(2*reach));
  base.makeRotationFromEuler(angle.set(pitch,a.yaw,bank,'YXZ'));
  base.scale(scale.setScalar(a.size)).setPosition(x,y+skin+a.lift,z);
  const breath=.5+.5*sin(time*(goat?2.54:5.7)+phase);
  const bob=(goat?.007:.0029)*breath+effort*(goat?.011:.003)*sin(2*gait)-(escape&&goat?.022:0);
  local.makeTranslation(0,bob,0);
  bones[torso].multiplyMatrices(base,local);

  // The head counter-rotates against the neck. Each feeding cycle has
  // a different tempo; a nearby visitor interrupts it to look around.
  const cycle=time*(goat?.98:rabbit?2.1:4.7)+phase;
  const forage=min(1,max(0,.66+.75*sin(cycle)+.26*sin(cycle*1.73)))*(1-alert)*(1-effort);
  let nibble=forage*(.94+.06*sin(cycle*4.8));
  const look=sin(time*1.53+phase)*(.18+.21*alert)*(1-forage);
  // Probe the end of the actual muzzle, not the root's tangent plane.
  // Stop grazing early against an uphill fold in the metre grid.
  let bend=0;
  for(let n=0;n<3;n++){
   bend=(goat?1.99:rabbit?1.52:2.16)*nibble-.08*alert+.041*sin(cycle*2);
   const muzzle=(goat?1.135:rabbit?.81:1.26)*nibble+(bird?.12:.066)*sin(gait)*effort-.08*alert;
   pivot(neck,torso,rig.throat,bend,look*.24,0);
   pivot(skull,neck,rig.head,muzzle-bend,look,.073*cos(cycle*1.27));
   if(n===2||nibble<=0)break;
   center.set(0,goat?.828:rabbit?.163:.2,goat?.721:rabbit?.235:.177).applyMatrix4(bones[skull]);
   const clip=westHeight(center.x,center.z)+skin+.004-center.y;
   if(clip<=0)break;
   nibble=max(0,nibble-clip/(goat?.69:.127));
  }
  for(let n=0;n<3;n++)pivot(nape+n,torso,rig.throat,bend*(n+1)*.25,look*(n+1)*.06,0);
  pivot(tail,torso,rig.tail,.18*sin(cycle*3.1)+.26*alert,.214*sin(cycle*4),0);
  for(let n=0;n<2;n++){
   const sign=n?1:-1;
   const spread=escape&&bird?min(1,a.lift*4):0;
   const twitch=(.3+wet*.13)*max(0,sin(cycle*2.7+sign))**9;
   anchor[0]=sign*rig.flank[0];anchor[1]=rig.flank[1];anchor[2]=rig.flank[2];
   if(bird){
    pivot(n?right:left,torso,anchor,-.82*spread,0,
     sign*spread*(1.44+.91*sin(time*47+phase)),true);
   }else{
    pivot(n?right:left,skull,anchor,
     rabbit?(-.12-escapeWeight(a)*.79+.31*alert+twitch+.19*sign):.1*breath,sign*(twitch+.081*look),sign*(.09*alert-.13));
   }
  }

  // Solve the two-link chain from the planted foot backwards in the
  // animal's sagittal plane. Front knees and hind hocks bend oppositely.
  for(let i=0;i<(bird?2:4);i++){
   const hind=i<2,leg=hind?rig.hind:rig.fore!,id=legs+i*3;
   const lx=leg.x*(i%2?1:-1),hipY=leg.y+bob;
   const stagger=rabbit?(hind?0:.15):(i===1||i===2?.5:0);
   const step=(gait/(PI*2)+stagger)%1;
   const swing=step<.5?0:sin((step-.5)*PI*2);
   const stroke=step<.5?.25-step:-.25*cos((step-.5)*PI*2);
   const running=escape&&bird;
   const stride=goat?(escape?.92:.59):rabbit?.17:.188;
   const foot=leg.foot+(running?-.052:stroke*stride)*effort;
   center.set(lx,0,foot).applyMatrix4(base);
   const correction=limit((westHeight(center.x,center.z)+skin-center.y+a.lift)/a.size);
   const rise=(running?.045:(goat?.112:rabbit?.032:.03)*swing)*effort;
   const ankle=leg.ankle+rise+correction;
   const dy=hipY-ankle,dz=leg.z-foot;
   const distance=max(.001,hypot(dy,dz));
   const stretch=max(1,distance/(leg.upper+leg.lower));
   const u=leg.upper*stretch,l=leg.lower*stretch;
   const dir=atan2(dz,dy),sign=hind?1:-1;
   const upper=dir+sign*acos(limit((u*u+distance*distance-l*l)/(2*u*distance)));
   const lower=dir-sign*acos(limit((l*l+distance*distance-u*u)/(2*l*distance)));
   segment(id,lx,hipY,leg.z,upper,stretch);
   segment(id+1,lx,hipY-u*cos(upper),leg.z-u*sin(upper),lower,stretch);
   segment(id+2,lx,ankle,foot,(running?.93:.35*swing)*effort);
  }
  return bones;
 }
 return pose;
}
function escapeWeight(a:Animal){
 return a.escape?a.effort:0;
}
