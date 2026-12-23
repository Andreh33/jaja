import { Color, Float32BufferAttribute, LatheGeometry, Mesh, MeshStandardMaterial, Vector2, Vector3, type Object3D } from 'three';
import type { Body, Ground } from '../ground';
import { ease, Pose, turn } from '../paseantes/motionPose';
import { joint, type Person, type Rig } from '../paseantes/rig';
import type { Car } from '../paseantes/traffic';
import { inTraffic } from './shopper';

const {abs,atan2,cos,hypot,min,max,sin} = Math;
const contact=.38, follow=.56, recover=.99;
const detours=[0,.47,-.47,.96,-.96,1.43,-1.43,1.74,-1.74];
const up=new Vector3(0,1,0);

function woodenBat(){
  const profile=[
    [0,-.116],[.021,-.115],[.024,-.107],[.024,-.1],[.015,-.09],
    [.015,.099],[.016,.1],[.016,.113],[.016,.115],[.018,.21],
    [.031,.418],[.035,.52],[.035,.584],[.035,.585],[.035,.602],
    [.035,.603],[.035,.713],[.032,.733],[.022,.741],[0,.743],
  ];
  const geometry=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),16);
  const colors:number[]=[];
  for(let i=0;i<geometry.attributes.position.count;i++){
    const j=i%profile.length;
    const color=new Color(j>=4&&j<=5?'#302b26':j===6||j===7||j===13||j===14?'#94392c':'#d99d57');
    color.multiplyScalar(.94+.064*cos(Math.floor(i/profile.length)*Math.PI*5/8));
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  const mesh=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.43}));
  mesh.name='Cristian · bate de madera';
  mesh.visible=false;
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// Only the local player's confirmed hit starts an encounter. Vehicle
// collisions and a remote player's ragdoll snapshot never select a victim.
export function plazaReaction(root:Object3D,ground:Ground,person:Person){
  const bat=woodenBat(),arm=new Pose();
  root.add(bat);
  const goal=new Vector3(),pole=new Vector3(),axis=new Vector3(),size=new Vector3();
  const origin=new Vector3(),towards=new Vector3();
  const probe={x:0,y:0,z:0};
  let draw=0,age=0,swing=-1,retry=0,connected=false;
  let onBat:((p:Person)=>void)|undefined;
  let onStrike:((x:number,z:number)=>boolean)|undefined;
  function reset(){
    draw=age=retry=0;swing=-1;connected=false;
    person.hostile=bat.visible=false;
  }
  function provoke(){
    reset();
    person.hostile=true;
  }
  function clear(target:Body){
    const p=person.body;
    origin.set(p.x,p.y+1.12,p.z);
    towards.set(target.x-p.x,target.y-p.y,target.z-p.z);
    const length=towards.length();
    return length<.01||ground.ray(origin,towards.normalize(),length,'aim',
      part=>part.part.solid!==false).length>=length-.004;
  }
  function advance(dt:number,yaw:number,remaining:number,cars:readonly Car[]){
    const body=person.body;
    const distance=min(remaining,4.85*dt);
    // Test the whole step, including long frames and thin fences. The
    // player and the pedestrian use the same height and solid queries.
    for(const angle of detours){
      const bearing=yaw+angle;
      const count=Math.ceil(distance/.15);
      let blocked=false;
      probe.y=body.y;
      for(let i=1;i<=count;i++){
        probe.x=body.x-sin(bearing)*distance*i/count;
        probe.z=body.z-cos(bearing)*distance*i/count;
        const height=ground.footHeight(probe.x,probe.z,probe.y);
        if(abs(height-probe.y)>.31){blocked=true;break}
        probe.y=height;
        if(!ground.safe(probe)||inTraffic(probe,cars)){blocked=true;break}
      }
      if(blocked)continue;
      Object.assign(body,probe);
      person.speed=distance/dt;
      person.yaw+=turn(bearing-person.yaw)*(1-Math.exp(-dt*13));
      break;
    }
  }
  // An absent target is no longer on foot. A null target pauses the encounter.
  function update(dt:number,target:Body|null|undefined,cars:readonly Car[]){
    if(!person.hostile)return false;
    if(target===null)return true;
    if(!target||target.swimming||age>19){reset();return false}
    if(person.stunned)return true;
    const p=person.body,x=target.x-p.x,z=target.z-p.z;
    const d=hypot(x,z),desired=atan2(-x,-z);
    if(d>45||abs(target.y-p.y)>4){reset();return false}
    if(!(dt>0))return true;
    age+=dt;
    person.speed=person.talk=person.look=0;
    if(!draw)onBat?.(person);
    draw=min(1,draw+dt/.46);
    if(swing>=0){
      const before=swing;
      swing+=dt;
      // Commit to the direction of the swing. A sidestep or a wall
      // between the targets at contact time makes it miss.
      if(before<contact&&swing>=contact&&d<1.53&&abs(target.y-p.y)<.81&&
        abs(turn(desired-person.yaw))<.64&&clear(target)){
        connected=!!onStrike?.(-sin(person.yaw),-cos(person.yaw));
      }
      if(swing>=recover){
        if(connected){reset();return false}
        swing=-1;retry=.45;
      }
      return true;
    }
    retry=max(0,retry-dt);
    person.yaw+=turn(desired-person.yaw)*(1-Math.exp(-dt*15));
    if(draw<1)return true;
    if(d<=1.26&&abs(target.y-p.y)<.81&&clear(target)){
      if(!retry&&abs(turn(desired-person.yaw))<.15)swing=0;
    }else if(d>1)advance(dt,desired,d-1,cars);
    return true;
  }

  // Leave gait, foot contacts and the free arm to the normal walking rig.
  // Solve the elbow from the shoulder to the grip. The bat follows the
  // palm throughout the draw, wind-up, contact and follow-through.
  function pose(rig:Rig){
    if(!draw||person.stunned)return;
    const u=ease(draw),pull=ease(swing/.24),strike=ease((swing-.24)/(contact-.24));
    const finish=ease((swing-contact)/(follow-contact)),relax=ease((swing-follow)/(recover-follow));
    const swingValue=(ready:number,back:number,hit:number,end:number)=>
      ready+(back-ready)*pull+(hit-back)*strike+(end-hit)*finish+(ready-end)*relax;
    const a=sin(person.yaw),b=cos(person.yaw),k=person.scale;
    const side=swingValue(.34,.49,.11,-.126);
    const high=swingValue(-.31,-.025,-.186,-.38)-.15*(1-u);
    const front=swingValue(.23,-.074,.47,.25)-.28*(1-u);
    const chest=joint.chest;
    rig[chest].decompose(arm.point[chest],arm.rotation[chest],size);
    arm.scale=k;
    goal.set(b*side-a*front,high,-a*side-b*front).multiplyScalar(k).add(arm.point[chest]);
    goal.y+=.324*k;
    pole.set(b+.3*a,-.82,-a+.3*b);
    arm.reach(joint.rightArm,goal,pole);
    arm.rotation[joint.rightHand].copy(arm.rotation[joint.rightForearm]);
    for(let i=joint.rightArm;i<=joint.rightHand;i++)
      rig[i].compose(arm.point[i],arm.rotation[i],size);
    const lateral=swingValue(.35,.91,-.085,-.79),ahead=swingValue(.42,-.49,1,.46);
    axis.set(b*lateral-a*ahead,swingValue(.82,.55,-.075,-.33)-1.5*(1-u),-a*lateral-b*ahead).normalize();
    bat.quaternion.setFromUnitVectors(up,axis);
    bat.position.set(0,-.082,0).applyMatrix4(rig[joint.rightHand]);
    bat.visible=true;
  }
  return {provoke,update,pose,reset,hide(){bat.visible=false},
    onBat(fn:typeof onBat){onBat=fn},
    onStrike(fn:typeof onStrike){onStrike=fn},
    dispose(){reset();bat.removeFromParent();bat.geometry.dispose();bat.material.dispose();onBat=onStrike=undefined},
  };
}
