import {Euler,Quaternion,Vector3} from 'three';
import type {Person} from './rig';
import {bound,ease,type Pose} from './motionPose';
import {fixation} from './expression';

const {cos,sin,PI}=Math;
const target=new Vector3(),pole=new Vector3(),shoulder=new Vector3(),palm=new Quaternion(),angles=new Euler();
const pulse=(t:number,a:number,b:number,inTime:number,outTime=inTime)=>
 ease((t-a)/inTime)*ease((b-t)/outTime);

// Both phone variants hold the screen inward (-X in the hand frame).
// The call seats the handset against the moving head. Reading moves it
// into the line of sight, with the elbow still close to the jacket.
function phone(pose:Pose,call:number,read:number){
 const amount=call+read;
 if(amount<=.0001)return;
 const t=read/amount;
 const scale=pose.scale;
 shoulder.set(.125,.017,-.101).multiplyScalar(scale).applyQuaternion(pose.rotation[2]).add(pose.point[2]);
 target.set(.103,.133,-.334).multiplyScalar(scale).applyQuaternion(pose.rotation[1]).add(pose.point[1]);
 shoulder.lerp(target,t);
 target.copy(pose.point[8]).lerp(shoulder,amount);
 pole.set(.43-.35*t,-1,-.166+.376*t).applyQuaternion(pose.rotation[1]);
 pose.reach(6,target,pole);
 palm.setFromEuler(angles.set(PI+.661*(1-t),1.687*t,.522*t,'YXZ')).premultiply(call>0?pose.rotation[2]:pose.rotation[1]);
 pose.rotation[8].slerp(palm,amount);
}

// Resolve a wrist target on the moving chest rather than rotating the
// shoulder through a bag or sleeve. Keep the elbow below the shoulder.
function hold(pose:Pose,side:number,weight:number,x:number,y:number,z:number,pitch:number,roll:number,twist=0){
 if(weight<=.001)return;
 const arm=side<0?3:6;
 target.set(x,y,z).multiplyScalar(pose.scale).applyQuaternion(pose.rotation[1]).add(pose.point[1]);
 shoulder.copy(pose.point[arm+2]).lerp(target,weight);
 pole.set(.37*side,-1,-.28).applyQuaternion(pose.rotation[1]);
 pose.reach(arm,shoulder,pole);
 palm.setFromEuler(angles.set(pitch,twist,roll,'XZY')).premultiply(pose.rotation[1]);
 pose.rotation[arm+2].slerp(palm,weight);
}

export function gestures(pose:Pose,person:Person,time:number,phase:number,walk:number,run:number,look:number,talk:number,acceleration=0,corner=0,elevation=0){
 const id=person.id,style=id%8;
 const ovation=(person.applause??0)*(1-.56*run);
 const clock=time+id*1.867;
 const beat=2*PI*phase;
 const breath=sin(clock*(1.46+.039*style));
 const still=1-walk;
 const bearing=person.yaw;
 const attention=fixation(time-.13,id*1.716+.49);
 const glance=look+.034*sin(clock*1.877)+.054*still*attention*(1-talk);
 const rhythm=clock*(3.92+.19*(id%7))+.67*cos(clock*1.9);
 const emphasis=.5+.5*cos(rhythm);
 const turn=person.conversation??0;
 const listen=still*ease(-turn)*(1-talk);
 const speaking=Math.max(talk,person.recording?0:.66*ease(turn))*(.47+.53*emphasis);
 const hello=(person.wave??0)*(1-ovation)*(1-run);
 const nod=(.063*sin(rhythm+.42)+.022*sin(clock*7.67))*talk-.058*hello-
  .084*listen*pulse(clock%4.36,.71,1.42,.22,.33);
 const resident=person.resident;
 const device=resident?resident==='andres'||resident==='luis':style===3||style===7;
 const relaxed=resident||person.streetwear?still*(1-speaking)*(1-ovation):0;
 const shift=relaxed*(resident==='ivan'?-.044:resident==='cristian'?.045:resident?.032:.041*sin(id*3.1+1.6))*(.68+.32*sin(clock*.81))+
  still*(.018*attention-.024*hello);
 const agenda=(time+Math.floor(id/8)*3.95+(style===3?3:12.61))%23.4;
 const free=device&&person.conversation===undefined?(1-ovation)*(1-run)*(1-ease(talk*1.65)):0;
 const call=free*pulse(agenda,0,8.47,.66,.72);
 const read=free*pulse(agenda,9.45,16.98,.61,.64);
 const available=person.streetwear?(1-run)*(1-ovation)*(1-hello)*(1-speaking):0;
 const watch=style===0&&!person.bag&&person.conversation===undefined?
  available*still*pulse(clock%23.2,5.25,7.67,.67,.72):0;
 const stoop=person.streetwear&&(style===2||style===5)?-.054:0;
 const tilt=-.109*acceleration-.031*walk-.243*run+.012*breath-.036*speaking+
   stoop-.048*listen-.041*watch;
 const swing=cos(beat)*walk;
 // Pelvis and shoulder line counter-rotate. The head cancels most of that
 // turn to keep a stable gaze on the path or the other person's face.
 const twist=-.107*swing+.184*glance+.082*sin(clock*2.39)*speaking;
 pose.attach(1);
 pose.absolute(1,tilt,bearing+twist+.086*corner,.15*corner-.031*sin(beat)*walk-.009*breath+.028*speaking+shift);
 pose.attach(2);
 pose.absolute(2,-.019+.013*breath+.017*cos(beat*2)*walk+nod-.366*read-.523*watch+
  elevation*(1-.82*read)*(1-watch)+(person.admire??0)*ovation,
  bearing+bound(glance+.19*corner,-.895,.895)*(1-read*.69)*(1-watch)-.197*read-.031*swing+.24*watch,
  .044*speaking*sin(clock*3.79)-.097*call+.021*still*cos(clock*1.721)+.069*listen*sin(clock*.85));
 for(let arm=3;arm<=6;arm+=3){
  const side=arm===3?-1:1;
  const drive=-side*((resident==='cristian'?.322:resident==='ivan'?.405:.379)+.276*run)*cos(beat-.172)*walk;
  const active=.5+.5*side*sin(clock*2.22+1.41);
  const explain=speaking*(.21+.79*active);
  const lift=still*pulse(clock%13.83,6.12,8.761,.42,.48)*(1-talk);
  const resting=arm===3?lift:0;
  const extension=explain*(.58+.18*cos(rhythm-.35));
  const abduction=.089+(resident?.032:0)+side*shift*.55+.083*Math.abs(corner)+.043*Math.abs(acceleration)+.013*sin(clock*.826)+.215*explain+.169*resting+.036*run;
  const pitch=drive-.111-.296*run+.018*sin(clock*1.112)+extension-.197*resting;
  const bag=arm===3&&person.bag;
  pose.local(arm,bag?-.141+.29*drive:pitch,side*.074,side*(bag?.21+.024*sin(beat)*walk:abduction));
  const elbow=.193+relaxed*(side===1?.1:.027)+.127*walk+1.006*run+explain*(.88+.187*emphasis)+.911*resting;
  pose.local(arm+1,bag?.236:elbow,side*(bag?.05:.094+.432*explain+.348*resting),-.037*side);
  const present=explain*(.58+.42*cos(rhythm-.62));
  pose.local(arm+2,.029+.158*explain*cos(rhythm-.74)-.098*present,side*(.13+.41*explain+.48*present),
   side*(.034+.286*sin(rhythm-.63)*explain+.024*breath));
 }
 // Use the free hand for a greeting. Lift from the shoulder first, then
 // rotate the forearm and let the wrist follow with two shorter arcs.
 if(hello>.001){
  const wrist=sin(clock*10.4),amount=hello*hello;
  pose.local(3,.53*hello+(.23*cos(beat)-.12)*(1-hello),-.22*hello,-.09-.76*hello);
  pose.local(4,.25+1.94*hello,-.16*hello,hello*(-.13+.16*wrist));
  pose.local(5,-.21*hello,-.42*hello,.35*amount*sin(clock*10.4-.58));
 }
 if(!resident&&style===4&&hello<=.001&&!person.bag){
  const grip=(1-run)*(1-.94*talk)*pulse(clock%17.9,1.42,11.98,.823,.559);
  hold(pose,-1,grip,-.137,.128,-.149,PI+.208,.32);
 }
 if(available>.001){
  if(watch>.001){
   hold(pose,-1,watch,-.116,.201,-.343,1.911,.95);
   // The dial is on the outside (-X) of the forearm. Pronation aims
   // that surface towards the face without displacing either joint.
   palm.copy(pose.rotation[4]);
   target.subVectors(pose.point[4],pose.point[5]);
   pole.subVectors(pose.point[5],pose.point[2]);
   pose.axes(4,pole,target);
   pose.rotation[4].slerp(palm,1-watch);
   pose.rotation[5].slerp(pose.rotation[4],.78*watch);
  }
  if(style===1||style===5){
   const side=style===1?1:-1;
   const clutch=available*pulse(clock%16.77,1.26,9.37,.69,.74);
   if(side>0||!person.bag)hold(pose,side,clutch,side*.142,.04,-.209,PI+.067,-side*.997,-side*1.14);
  }
  if(style===6){
   const grip=available*pulse(clock%14.78,1.03,9.42,.64,.78);
   hold(pose,1,grip,.159,.079,-.221,PI+.13,-1.19,-1.31);
  }
 }
 if(device)phone(pose,call,read);
 if(ovation>.001){
  // A pair of independently solved arms meets at one shared beat. The
  // elbows stay outside the ribs and the wrists remain at chest height.
  const beat=clock*(15.9+(id%7)*.879)+.31*sin(time*2.7);
  const clap=.5-.5*cos(beat);
  const lift=.5+.5*sin(clock*1.72);
  const raised=ease((lift-.57)/.38);
  const spacing=.026+.159*clap*clap;
  const sway=.048*sin(clock*2.11);
  const handY=.229+.078*lift+.329*raised+.022*clap;
  for(let arm=3;arm<=6;arm+=3){
   const side=arm===3?-1:1;
   const hold=device&&side>0?.019:0;
   target.set(sway+side*(spacing+hold),handY+side*.012,-.363+.116*raised+.04*clap);
   target.multiplyScalar(pose.scale).applyQuaternion(pose.rotation[1]).add(pose.point[1]);
   shoulder.copy(pose.point[arm+2]).lerp(target,ovation);
   pole.set(.61*side,-1,-.114).applyQuaternion(pose.rotation[1]);
   pose.reach(arm,shoulder,pole);
   palm.setFromEuler(angles.set(2.61+.28*raised,side*.018,side*.016,'YXZ')).premultiply(pose.rotation[1]);
   pose.rotation[arm+2].slerp(palm,ovation);
  }
 }
}
