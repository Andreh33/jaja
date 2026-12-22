import * as T from 'three';
import type {Avatar} from './controls';
import {glazes} from './figures/catalog';
import {palette,type Outfit} from './figures/chassis';
import {glove} from './figures/hand';
import {carbon,cloth,dampness,leather,reflector,rubber,webbing,workshop,type Kiln} from './figures/kiln';
import {aguaNavegable} from './vega/ribera';

const {PI,sin,cos,sqrt,max}=Math;
const {clamp}=T.MathUtils;
const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0);
const upper=.326,lower=.341;
export const bladeTip=1.257,bladeCurve=.046;

// The player can look straight down. Keep the lap, legs and boot soles
// supported above the ribs, with the knees below the pulling forearm.
function seated(w:Kiln,p:Outfit){
  const lap=w.bone(w.rig,'Asiento'),torso=w.bone(lap,'Chaleco',0,.562,.069);
  const dark='#1c2023',trim='#393e43';
  w.puck(lap,dark,rubber,[0,.134,.146],[.225,.059,.157],undefined,20,.36,.22);
  w.oval(lap,p.trousers,cloth,[0,.278,.131],[.177,.103,.155],undefined,18);
  w.lathe(torso,p.jacket,cloth,[0,0,0],[
    [-.3,0,0],[-.273,.143,.107,0,.045],[-.209,.151,.117,0,.023],
    [-.079,.165,.124],[.07,.183,.131],[.173,.196,.134,0,-.013],
    [.212,.193,.115,0,-.002],[.241,.154,.093,0,.01],[.255,0,0]
  ],undefined,20,.83,.003);
  w.puck(torso,dark,webbing,[0,-.157,.013],[.161,.026,.13],undefined,20,.82);
  w.lathe(torso,dark,rubber,[0,.243,.044],[
    [-.024,.117,.112],[0,.112,.113],[.017,.1,.104],[.024,.086,.084],[.039,.072,.077],[.045,0,0]
  ],undefined,22);
  w.hoop(torso,p.tone,webbing,[0,.247,.044],.113,.005,undefined,24);
  w.hoop(torso,p.paint,webbing,[0,.258,.044],.104,.003,undefined,24);
  w.puck(torso,dark,webbing,[0,.028,-.149],[.008,.158,.008],[-.114,0,0],10,.4);
  const incline:[number,number,number]=[1.145,0,0];
  for(const s of [-1,1]){
    w.puck(torso,p.vest,webbing,[s*.082,.024,-.114],[.08,.167,.043],[-.114,0,0],14,.46,.39);
    w.lathe(torso,dark,webbing,[s*.111,0,0],[
      [-.132,.025,.011,0,-.133],[.095,.025,.013,0,-.16],
      [.155,.025,.014,0,-.168],[.197,.025,.022,0,-.153],
      [.217,.025,.026,0,-.118],[.244,.025,.042,0,-.077],[.251,.024,.042,0,-.026],
      [.255,0,0,0,-.01]
    ],undefined,12,.45);
    w.puck(torso,p.pale,reflector,[s*.111,.177,-.178],[.022,.014,.006],[.36,0,0],10,.4);
    w.puck(torso,p.tone,webbing,[s*.111,.208,-.153],[.026,.018,.009],[.99,0,0],12,.4);
    w.puck(torso,p.paint,webbing,[s*.111,.213,-.155],[.026,.004,.009],[.99,0,0],12,.4);
    w.puck(torso,trim,carbon,[s*.079,-.04,-.143],[.078,.016,.018],undefined,10,.5);
    w.lathe(lap,p.trousers,cloth,[s*.112,.333,-.268],[
      [-.046,0,0],[-.033,.056,.055],[.01,.066,.073],[.078,.07,.08],
      [.106,.069,.074],[.13,.073,.085],[.25,.085,.092,-s*.014],
      [.324,.091,.099,-s*.02],[.39,.09,.093,-s*.02],[.454,0,0]
    ],[1.699,0,0],14,.91,.003);
    w.lathe(lap,p.trousers,cloth,[s*.112,.333,-.268],[
      [-.39,0,0],[-.36,.051,.056],[-.241,.054,.062],[-.176,.062,.07],
      [-.092,.064,.071],[-.078,.062,.064],[-.046,.067,.071],[.008,.06,.061],[.046,0,0]
    ],incline,14,1,.003);
    w.puck(lap,dark,webbing,[s*.112,.293,-.355],[.069,.016,.076],incline,14);
    w.puck(lap,trim,leather,[s*.112,.386,-.308],[.061,.026,.083],[.41,0,0],14,.65,.49);
    w.puck(lap,dark,carbon,[s*.112,.402,-.307],[.048,.024,.069],[.41,0,0],14,.71,.67);
    w.puck(lap,p.tone,webbing,[s*.112,.403,-.282],[.036,.016,.006],[.41,0,0],12,.49);
    const x=s*.112;
    w.puck(lap,dark,rubber,[x,.098,-.682],[.061,.018,.144],[0,s*.063,0],16,.63);
    w.lathe(lap,trim,leather,[x,0,-.682],[
      [.098,0,0],[.109,.061,.14],[.151,.06,.133],[.164,.057,.118],
      [.188,.051,.081,0,.047],[.22,.058,.068,0,.089],[.244,.055,.063,0,.106],[.25,0,0,0,.106]
    ],[0,s*.063,0],16,.69);
    w.puck(lap,dark,webbing,[x,.211,-.56],[.061,.036,.072],incline,14);
    w.puck(lap,p.tone,webbing,[x,.218,-.54],[.062,.008,.072],incline,14);
    for(let i=0;i<3;i++){
      w.bar(lap,p.pale,webbing,[x-.034,.178+.009*i,-.739+.028*i],[x+.034,.18+.009*i,-.738+.028*i],.003);
    }
  }
  return torso;
}

function wakes(){
  // Two narrow crests share a draw. Leave them at the point of entry as
  // the hull moves on, never on a dry bank or attached to the paddle.
  const shapes=[.74,1].map(r=>{
    const a=new T.Shape(),b=new T.Path();
    a.absarc(0,0,r,0,2*PI,false);
    b.absarc(0,0,r-.036,0,2*PI,true);
    a.holes.push(b);
    return a;
  });
  const g=new T.ShapeGeometry(shapes,18).rotateX(-PI/2);
  const tip=new T.Vector3();
  const rings=[-1,1].map(side=>{
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xb8e6e2}));
    return {side,mesh,wet:false,age:1};
  });
  function detach(){
    for(const ring of rings){
      ring.mesh.removeFromParent();
      ring.wet=false;ring.age=1;
    }
  }
  return {
    update(dt:number,root:T.Group,oar:T.Mesh){
      for(const ring of rings){
        const {side,mesh}=ring;
        tip.set(bladeTip*side,0,bladeCurve).applyQuaternion(oar.quaternion).add(oar.position)
          .applyQuaternion(root.quaternion).add(root.position);
        if(tip.y<.047&&!ring.wet){
          const y=aguaNavegable(tip.x,tip.z);
          if(y!==undefined){
            mesh.position.set(tip.x,y+.006,tip.z);
            mesh.rotation.y=root.rotation.y;
            root.parent?.add(mesh);
            ring.age=0;
          }
        }
        ring.wet=tip.y<.047;
        if(ring.age>=1)continue;
        ring.age+=dt/.72;
        const r=.057+ring.age*(.56-.17*ring.age);
        mesh.scale.set(r,1,1.35*r);
        mesh.material.opacity=.55*(1-ring.age)**2;
        if(ring.age>=1)mesh.removeFromParent();
      }
    },
    detach,
    dispose(){detach();g.dispose();for(const ring of rings)ring.mesh.material.dispose()}
  };
}

/** A single skinned pair for the occupied canoe. Both hands follow the
 * actual shaft in boat space, even with the camera looking over the side. */
export function rowing(mobile:boolean,avatar:Avatar){
  const {color,kind}=avatar;
  const paint=glazes[color].color,w=workshop(mobile),p=palette(paint,kind);
  const torso=seated(w,p);
  const arms=[-1,1].map(side=>{
    const arm=glove(w,paint,side,kind);
    // Finish the sleeves behind the elbow so free look down the sides
    // of the boat doesn't reveal the cut end of a first-person model.
    const elbow=w.bone(w.rig,'Codo');
    w.lathe(elbow,p.sleeves,cloth,[0,0,0],[
      [-.076,0,0],[-.045,.071,.071],[.008,.083,.086],[.057,.086,.084],
      [.073,.078,.079],[.096,.082,.084],[.245,.083,.084],[upper,.081,.083],
      [upper+.04,.063,.062],[upper+.06,.041,.039],[upper+.069,0,0]
    ],undefined,16,1,.002);
    w.puck(elbow,p.tone,webbing,[0,.184,0],[.088,.022,.09],undefined,16);
    w.puck(elbow,p.pale,reflector,[0,.194,0],[.089,.006,.091],undefined,16);
    // Centreline of the 36 mm grip in the glove's local coordinates.
    const offset=new T.Vector3(.002*side,.08054,-.03255);
    const axis=new T.Vector3(1,-.0368*side,-.0296*side).normalize();
    const fit=new T.Quaternion().setFromUnitVectors(axis,xAxis);
    return {...arm,side,elbow,offset,fit};
  });
  const cast=w.fire(1.55),rings=wakes();
  cast.root.name='Guantes de remo';
  cast.tint.value.set(paint);
  const mesh=cast.root.getObjectByName('Traje') as T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
  mesh.castShadow=false;
  mesh.material.defines={...mesh.material.defines,FIELD_GAUNTLET:1};
  mesh.material.customProgramCacheKey=()=> 'first-view-oar-1';
  for(const a of arms){
    for(const d of a.digits)d.grip(1);
    a.dial.rotation.x=.065;
    a.crest.scale.set(.61,.61,1);
    a.crest.position.y=-.0073;
  }

  const clock=new Date(),rot=new T.Euler();
  const shaft=new T.Quaternion(),pose=new T.Quaternion(),spin=new T.Quaternion();
  const grip=new T.Vector3(),wrist=new T.Vector3(),shoulder=new T.Vector3();
  const reach=new T.Vector3(),pole=new T.Vector3(),forearm=new T.Vector3(),aux=new T.Vector3();
  function solve(elbow:T.Bone,side:number,pull:number){
    reach.subVectors(wrist,shoulder);
    const d=reach.length();
    reach.normalize();
    // Two-link arm. Keep the elbow below and outside the wrist as the
    // forward hand extends and the pulling hand moves towards the hip.
    const along=(upper*upper-lower*lower+d*d)/(2*d);
    pole.set(side*.38-.225*pull,-1,.12);
    pole.addScaledVector(reach,-pole.dot(reach)).normalize();
    elbow.position.copy(shoulder).addScaledVector(reach,along)
      .addScaledVector(pole,sqrt(max(0,upper*upper-along*along)));
    forearm.subVectors(wrist,elbow.position).normalize();
  }
  return {
    color,kind,
    update(root:T.Group,oar:T.Mesh,dt:number,time:number,stroke:number,effort:number,speed:number,turn:number,aspect:number){
      if(cast.root.parent!==root)root.add(cast.root);
      dampness(cast.weather,dt,time,effort*.43);
      clock.setTime(Date.now());
      const second=clock.getSeconds()+clock.getMilliseconds()*.001;
      const minute=clock.getMinutes()+second/60,hour=clock.getHours()%12+minute/60;
      const dip=cos(stroke)*effort,drive=clamp(speed/.84,-1,1);
      // When pivoting in place, the two blades pull in opposite directions.
      const pull=sin(stroke)*effort*(drive+(1-Math.abs(drive))*turn*.67*dip);
      const width=clamp(.369*aspect,.151,.291);
      torso.rotation.y=-.173*pull;
      // Yaw sweeps the immersed blade sternward. Roll gives it purchase
      // while leaving clearance over the gunwale. Feather about X last.
      shaft.setFromEuler(rot.set(0,-.374*pull,-.595*dip,'YXZ'));
      oar.position.set(0,.622+.011*sin(2*stroke)*effort,-.56+.015*dip*pull);
      oar.quaternion.copy(shaft).multiply(spin.setFromAxisAngle(xAxis,.22*dip));
      for(const a of arms){
        const {side,arm,hand,elbow,fit,offset}=a;
        grip.set(width*side,0,0).applyQuaternion(shaft).add(oar.position);
        shoulder.set(.209*side,.761,.015+.036*pull*side);
        // First estimate the bend, then roll the palm freely around the
        // cylinder to relieve wrist strain. Recompute the exact grip once.
        pose.copy(shaft).multiply(spin.setFromAxisAngle(xAxis,-1.31)).multiply(fit);
        wrist.copy(grip).sub(aux.copy(offset).applyQuaternion(pose));
        solve(elbow,side,pull);
        aux.copy(forearm).applyQuaternion(spin.copy(shaft).invert());
        const angle=clamp(Math.atan2(aux.z,aux.y),-1.9,-.98);
        pose.copy(shaft).multiply(spin.setFromAxisAngle(xAxis,angle)).multiply(fit);
        wrist.copy(grip).sub(aux.copy(offset).applyQuaternion(pose));
        solve(elbow,side,pull);
        elbow.quaternion.setFromUnitVectors(yAxis,aux.subVectors(shoulder,elbow.position).normalize());
        arm.position.copy(wrist);
        arm.quaternion.setFromUnitVectors(aux.copy(yAxis).applyQuaternion(pose),forearm).multiply(pose);
        hand.quaternion.copy(arm.quaternion).invert().multiply(pose);
        a.hours.rotation.z=-hour*PI/6;
        a.minutes.rotation.z=-minute*PI/30;
        a.seconds.rotation.z=-second*PI/30;
        a.rotor.rotation.z=PI*.5-root.rotation.y;
        a.north.rotation.z=-a.rotor.rotation.z;
      }
      rings.update(dt,root,oar);
    },
    detach(){cast.root.removeFromParent();rings.detach()},
    dispose(){cast.dispose();rings.dispose()}
  };
}
