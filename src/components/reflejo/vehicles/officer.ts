import * as T from 'three';
import {bodyAt,type Ground} from '../ground';
import type {VehiclePose} from '../network/types';
import {portrait} from '../paseantes/model-face';
import {limbs} from '../paseantes/model-limbs';
import {Pattern,fixed,side} from '../paseantes/model-pattern';
import {torso} from '../paseantes/model-torso';
import {gait} from '../paseantes/motionGait';
import {Pose,ease} from '../paseantes/motionPose';
import {joint,type Person} from '../paseantes/rig';
import {layout} from './custom/layout';
import {articulatedDriver} from './motorist';
import type {OfficerPose} from './pursuit';

const phase=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const up=new T.Vector3(0,1,0);
export const openDoor=(t:number)=>phase(t,0,.29)*(1-phase(t,.73,1));

// Keep the same anatomical pivots, joint blends and face detail as the other
// pedestrians. All the tailoring below shares their single skinned draw.
function uniform(){
 const m=new Pattern(0);
 torso(m,0);
 portrait(m,4);
 limbs(m,2);
 const high=fixed(0xd5ec31),silver=fixed(0xe0e6dc),black=fixed(0x18272a),green=fixed(0x155345);
 m.joint=joint.chest;
 m.cut(high,[[.036,.166,.117],[.147,.176,.136],[.212,.185,.146,0,-.006],
  [.285,.196,.12],[.329,.173,.104],[.361,.115,.09,0,.005]],20,.8);
 m.cut(green,[[.346,.077,.093],[.39,.075,.082,0,.009]],16,.91);
 m.cut(silver,[[.094,.177,.132],[.132,.18,.139]],20,.8,undefined,false);
 m.cord(green,[[0,.038,-.121],[0,.144,-.142],[0,.211,-.157],[0,.283,-.126],[0,.36,-.09]],.005);
 // Shoulder microphone, speaker grille, curled lead and utility belt.
 m.cut(black,[[.216,.025,.015,.11,-.129],[.279,.023,.013,.11,-.116]],8,.3);
 for(let i=0;i<4;i++)m.cord(silver,[[.097,.237+.008*i,-.143+.0016*i],[.121,.237+.008*i,-.143+.0016*i]],.0014,4);
 m.cord(black,[[.12,.226,-.139],[.165,.154,-.095],[.194,.098,-.066],[.17,-.061,-.024]],.005);
 m.joint=joint.hips;
 m.cut(black,[[.068,.173,.122],[.123,.164,.119]],18,.81);
 m.cut(silver,[[.073,.028,.007,0,-.123],[.116,.028,.007,0,-.123]],8,.29);
 for(const s of side){
  m.joint=joint.hips;
  m.cut(black,[[.007,.03,.044,s*.164],[.111,.03,.047,s*.164]],8,.41);
  m.joint=s<0?joint.leftArm:joint.rightArm;
  m.cut(high,[[-.17,.064,.071],[-.057,.07,.078],[.018,.06,.065,-s*.014],[.04,.029,.04,-s*.041]],12);
  m.cut(silver,[[-.171,.067,.074],[-.138,.068,.075]],12,1,undefined,false);
  for(let i=0;i<3;i++)m.panel(fixed(i===1?0xf8c52a:0xc52e24),3,1,(u,v)=>[
   s*(.073-.006*(2*u-1)**2),-.106+.013*(i+v),.064*(u-.5)],s<0);
  m.joint=s<0?joint.leftShin:joint.rightShin;
  m.cut(silver,[[-.265,.065,.071,0,.007],[-.24,.066,.071,0,.007]],12,.85,undefined,false);
 }
 return articulatedDriver(m.bake(),[0xffffff,0x165542,0x173b31,0xcb8d66,0x352723].map(c=>new T.Color(c)));
}

export function trafficOfficer(scene:T.Scene,ground:Ground,insignia:T.Material){
 const actor=uniform();
 actor.mesh.name='Guardia Civil · Agente de tráfico';
 const badge=new T.PlaneGeometry(1,1);
 for(const s of side){
  const patch=new T.Mesh(badge,insignia);
  patch.scale.set(s>0?.253:.113,s>0?.053:.026,1);
  patch.position.set(s>0?0:-.072,.219,s>0?.147:-.154);
  if(s<0)patch.rotation.y=Math.PI;
  actor.bones[joint.chest].add(patch);
 }
 scene.add(actor.mesh);
 const person:Person={id:2,body:bodyAt(),speed:0,scale:1,yaw:0,distance:0,talk:0,look:0,stunned:false};
 const walk=gait(ground,person),pose=new Pose();
 const goal=new T.Vector3(),pole=new T.Vector3(),handle=new T.Vector3();
 const l=layout(3),pivot=new T.Vector3(...l.wall(l.doorB,l.belt,1));
 const grip=new T.Vector3(...l.wall(l.doorA+.16,l.belt-.14,1,.03)).sub(pivot);
 let reaching=0;
 // Exit is reversible. Feet clear the sill one at a time and the outside
 // hand follows the actual SUV hinge until the officer lets go.
 function dismount(p:OfficerPose,car:VehiclePose){
  const t=p.exit,sign=p.side;
  const rise=phase(t,.49,.82),turn=phase(t,.11,.46)*(1-phase(t,.56,.94));
  const yaw=car.yaw+Math.PI+sign*1.35*turn;
  pose.point[0].set(p.x,p.y+.658+.232*rise,p.z);
  pose.absolute(0,0,yaw,0);
  pose.local(1,-.4*turn,0,0);
  pose.local(2,.29*turn,.2*sign*turn,0);
  handle.copy(grip).applyAxisAngle(up,-1.047*openDoor(t)).add(pivot);
  handle.x*=sign;
  handle.applyAxisAngle(up,car.yaw).add(car);
  for(const s of side){
   const leg=s<0?9:12,arm=s<0?3:6,outside=s===-sign;
   const step=outside?phase(t,.13,.56):phase(t,.34,.81);
   goal.set(sign*(.42+1.08*step)-s*.112,.085+.242*(1-step)+.196*Math.sin(step*Math.PI),
    .384-.584*step).applyAxisAngle(up,car.yaw).add(car);
   goal.y+=step*(p.y-car.y);
   pole.set(s*.13,.18,-1).applyAxisAngle(up,yaw);
   pose.reach(leg,goal,pole);
   pose.absolute(leg+2,-.25*(1-step),yaw,0);
   goal.set(s*.26,.295-.43*step,-.32+.215*step).applyAxisAngle(up,yaw).add(pose.point[0]);
   if(outside)goal.lerp(handle,phase(t,0,.21)*(1-phase(t,.69,.97)));
   pole.set(s*.5,-1,.17).applyAxisAngle(up,yaw);
   pose.reach(arm,goal,pole);
   pose.local(arm+2,0,0,0);
  }
 }
 function update(p:OfficerPose,car:VehiclePose,dt:number,time:number){
  actor.mesh.visible=true;
  if(p.exit<1){
   walk.reset();reaching=0;
   dismount(p,car);
  }else{
   const body=person.body;
   body.x=p.x;body.y=p.y;body.z=p.z;
   person.yaw=Math.PI+p.yaw;
   person.speed=p.speed;
   person.distance+=dt*p.speed;
   walk.advance(pose,dt,time,0);
   // Signal stop with the left palm, then reach with the other arm.
   reaching=T.MathUtils.damp(reaching,phase(p.arrest,0,.33),19,dt);
   if(reaching>.001)for(const s of side){
    const arm=s<0?3:6,k=s<0?reaching:reaching*phase(p.arrest,.22,.74);
    if(!k)continue;
    goal.set(s*.149,s<0?.399:.23,s<0?-.456:-.545).applyQuaternion(pose.rotation[1]).add(pose.point[1]);
    goal.lerp(pose.point[arm+2],1-k);
    pole.set(s*.38,-1,.17).applyQuaternion(pose.rotation[1]);
    pose.reach(arm,goal,pole);
    pose.local(arm+2,s<0?.95*k:.2*k,s*1.4*k,0);
   }
  }
  actor.pose(pose);
 }
 return {update,hide(){
  if(actor.mesh.visible){actor.mesh.visible=false;walk.reset();reaching=0}
 },dispose(){badge.dispose();actor.dispose()}};
}
