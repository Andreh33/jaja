import {Bone,Color,Float32BufferAttribute,Matrix4,MeshStandardMaterial,Skeleton,SkinnedMesh,Uint16BufferAttribute,type Scene} from 'three';
import type {VehiclePose} from '../network/types';
import {model} from '../paseantes/model';
import type {Pose} from '../paseantes/motionPose';
import {rest} from '../paseantes/rig';

// Only the driver getting out needs an independent skeleton. Moving traffic
// keeps its much cheaper baked driver. Match the clothes in custom/saloon.
export function motorist(scene:Scene,car:VehiclePose,variant:number){
 const dyes=[
  0xffffff,
  [0x497f95,0xb27244,0x6b9683,0xcab79d,0xbd4841,0x456d68,0x475469][variant],
  0x343b45,
  [0xbd7e57,0x9b5942,0xe1b594,0xd29c71,0x7b4937,0xbd8758,0xd6a889][variant],
  [0x382821,0x181818,0x4a3326,0x6d5443,0x241c1a,0x754f35,0x302e28][variant]
 ].map(rgb=>new Color(rgb));
 const actor=articulatedDriver(model(0,0),dyes);
 actor.mesh.name='Conductor saliendo';
 actor.mesh.position.set(car.x,car.y,car.z);
 actor.mesh.rotation.y=car.yaw;
 scene.add(actor.mesh);
 return actor;
}

export function articulatedDriver(g:ReturnType<typeof model>,dyes:readonly Color[]){
 const {position,color,dye,joint,bend}=g.attributes;
 const ids=new Uint16BufferAttribute(position.count*4,4);
 const weights=new Float32BufferAttribute(position.count*4,4);
 // Convert the pedestrian batch's local vertices to bind space once.
 for(let i=0;i<position.count;i++){
  const j=joint.getX(i),[x,y,z]=rest[j],f=bend.getW(i),c=dyes[dye.getX(i)]??dyes[0];
  position.setXYZ(i,position.getX(i)+x,position.getY(i)+y,position.getZ(i)+z);
  color.setXYZ(i,color.getX(i)*c.r,color.getY(i)*c.g,color.getZ(i)*c.b);
  ids.setXYZW(i,j,f?j+1:j,0,0);
  weights.setXYZW(i,1-f,f,0,0);
 }
 g.setAttribute('skinIndex',ids);
 g.setAttribute('skinWeight',weights);
 const material=new MeshStandardMaterial({vertexColors:true,roughness:.82});
 const mesh=new SkinnedMesh(g,material);
 const bones=rest.map(()=>new Bone());
 const skeleton=new Skeleton(bones,rest.map(([x,y,z])=>new Matrix4().makeTranslation(-x,-y,-z)));
 mesh.add(...bones);
 mesh.bind(skeleton,new Matrix4());
 mesh.frustumCulled=false;
 mesh.castShadow=mesh.receiveShadow=true;
 return {
  mesh,bones,
  pose(p:Pose){
   for(let i=0;i<bones.length;i++){
    bones[i].position.copy(p.point[i]);
    bones[i].quaternion.copy(p.rotation[i]);
   }
  },
  dispose(){
   mesh.removeFromParent();
   skeleton.dispose();
   g.dispose();
   material.dispose();
  }
 };
}
