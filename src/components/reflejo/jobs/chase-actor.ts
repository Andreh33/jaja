import * as T from 'three';
import { bodyAt, type Ground } from '../ground';
import { limbs } from '../paseantes/model-limbs';
import { Pattern, fixed, side, skin } from '../paseantes/model-pattern';
import { torso } from '../paseantes/model-torso';
import { motion } from '../paseantes/motion';
import { joint, type Person } from '../paseantes/rig';
import { articulatedDriver } from '../vehicles/motorist';

function masked() {
  const suit = new Pattern(0);
  torso(suit,0);
  limbs(suit,2);
  suit.joint = joint.head;
  const wool = fixed(0x191c25), seam = fixed(0x454954);
  suit.cut(wool,[[-.067,.064,.065],[.017,.063,.071,0,-.021],[.055,.077,.088,0,-.01],
    [.092,.086,.111,0,-.007],[.117,.088,.104],[.16,.09,.106],[.2,.078,.09],[.233,.051,.056],[.24,.006,.007]],20);
  suit.oval(wool,[0,.134,-.097],[.075,.031,.023],18,8);
  suit.oval(skin,[0,.134,-.106],[.064,.019,.018],18,8);
  for (const sign of side) {
    suit.oval(fixed(0xf6e9d7),[.031*sign,.134,-.121],[.015,.007,.006],10,5);
    suit.oval(fixed(0x171311),[.031*sign,.134,-.126],[.006,.006,.003],8,5);
    suit.cord(seam,[[.064*sign,.138,-.107],[.043*sign,.15,-.117],[.007*sign,.145,-.12]],.003);
  }
  suit.cut(seam,[[.011,.066,.074,0,-.021],[.019,.067,.075,0,-.021]],16);
  return articulatedDriver(suit.bake(),[0xffffff,0x972730,0x232737,0xb8764e,0x191c25].map(c=>new T.Color(c)));
}

function halo() {
  const path = new T.Shape();
  for (let k=0;k<10;k++) {
    const r = k%2 ? .047 : .107, angle = k*Math.PI/5;
    const x = r*Math.sin(angle), y = r*Math.cos(angle);
    if (k) path.lineTo(x,y); else path.moveTo(x,y);
  }
  path.closePath();
  const geometry = new T.ExtrudeGeometry(path,{depth:.021,bevelSegments:1,bevelSize:.006,bevelThickness:.006});
  const paint = new T.MeshStandardMaterial({color:0xffdf49,emissive:0xf99200,emissiveIntensity:.9,roughness:.3});
  const stars = new T.InstancedMesh(geometry,paint,5);
  stars.name = 'Estrellas de aturdimiento';
  stars.visible = stars.frustumCulled = false;
  const star = new T.Object3D();
  function draw(time:number, head:T.Vector3, viewer:{x:number;z:number}) {
    stars.visible = true;
    stars.position.copy(head);
    const yaw = Math.atan2(viewer.x-head.x,viewer.z-head.z);
    for (let i=0;i<stars.count;i++) {
      const a = i*2*Math.PI/stars.count + time*4.8;
      star.position.set(Math.sin(a)*.35,.47+.088*Math.sin(a*2+time),Math.cos(a)*.35);
      star.rotation.set(0,yaw+.4*Math.sin(a*2),time*2+i,'YXZ');
      star.scale.setScalar(Math.min(1,time*9)*(.87+.16*Math.cos(a*2)));
      star.updateMatrix();
      stars.setMatrixAt(i,star.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
  }
  return {stars,draw,dispose(){
    stars.removeFromParent(); stars.dispose(); geometry.dispose(); paint.dispose();
  }};
}

export function fugitive(scene:T.Scene,ground:Ground) {
  const walker: Person = {id:3,body:bodyAt(),speed:0,scale:1,yaw:0,distance:0,talk:0,look:0,stunned:false};
  const actor = masked(), orbit = halo(), figure = motion(ground,walker);
  actor.mesh.name = 'Fugitivo con pasamontañas';
  actor.mesh.visible = false;
  scene.add(actor.mesh,orbit.stars);
  function draw(dt:number,time:number,viewer:{x:number;z:number},dazed:number) {
    actor.mesh.visible = true;
    figure.update(dt,time,0);
    for (let i=0;i<figure.rig.length;i++) {
      const bone = actor.bones[i];
      figure.rig[i].decompose(bone.position,bone.quaternion,bone.scale);
    }
    if (dazed>0) orbit.draw(dazed,actor.bones[joint.head].position,viewer);
  }
  return { walker, draw, launch:figure.launch, reset(){
    actor.mesh.visible = orbit.stars.visible = false;
    walker.speed = walker.distance = 0;
    figure.reset();
  },dispose(){ actor.dispose(); orbit.dispose(); }};
}
