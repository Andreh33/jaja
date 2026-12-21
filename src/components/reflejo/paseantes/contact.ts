import * as T from 'three';
import type {Ground} from '../ground';
import {joint,type Person,type Rig} from './rig';

const segments=[
 [0,2,.232],[2,2,.153],[3,4,.104],[4,5,.089],[6,7,.104],[7,8,.089],
 [9,10,.126],[10,11,.112],[12,13,.126],[13,14,.112]
];

export function contact(ground:Ground,root:T.Group,count:number,sun?:T.DirectionalLight){
 const plane=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`
    varying vec2 coord;
    varying vec2 ink;
    void main(){
     coord=uv*2.-1.;
     ink=instanceColor.rg;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 coord;
    varying vec2 ink;
    void main(){
     float f=max(0.,1.-dot(coord,coord));
     gl_FragColor=vec4(.014,.019,.027,mix(f*f,smoothstep(.04,.71,f),ink.g)*ink.r);
     #include <colorspace_fragment>
    }`
 });
 const stamps=new T.InstancedMesh(plane,material,Math.max(1,count*(sun?segments.length+4:3)));
 stamps.name='Paseantes · apoyo';
 stamps.frustumCulled=stamps.visible=false;stamps.count=0;
 stamps.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const m=new T.Matrix4(),ink=new T.Color();
 stamps.setColorAt(0,ink);stamps.instanceColor!.setUsage(T.DynamicDrawUsage);
 root.add(stamps);
 function stamp(x:number,y:number,z:number,yaw:number,w:number,d:number,density:number,hard=0){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  m.set(c*w,0,s*d,x, 0,1,0,y+.013, -s*w,0,c*d,z, 0,0,0,1);
  stamps.setMatrixAt(stamps.count,m);
  stamps.setColorAt(stamps.count++,ink.setRGB(density,hard,0));
 }
 const ray=new T.Vector3(),probe=new T.Vector3();
 const next=new Float32Array(count),sunlit=new Uint8Array(count),weight=new Float32Array(count);
 let seconds=0,light=0,blend=0;
 // The static city can reuse its depth map on a phone. Keep shoes and
 // projected limbs attached to the live pose on every intermediate frame.
 function projected(person:Person,rig:Rig,distance:number,floor:number){
  const {id,scale,body}=person;
  if(!sun||distance>=30||light<.01)return;
  if(seconds>=next[id]||next[id]>seconds+.55){
   probe.copy(body);probe.y+=.87;
   sunlit[id]=+(ground.ray(probe,ray,12,'camera').length>=12);
   if(!next[id])weight[id]=sunlit[id];
   next[id]=seconds+.31+.037*(id%6);
  }
  weight[id]+=(sunlit[id]-weight[id])*blend;
  const opacity=weight[id]*light*(1-T.MathUtils.smoothstep(distance,22,30));
  if(opacity<.003)return;
  const dx=ray.x/ray.y,dz=ray.z/ray.y;
  const detail=1-T.MathUtils.smoothstep(distance,11,16);
  if(detail<1){
   const h=rig[0].elements[13]-floor;
   stamp(body.x-dx*h,floor,body.z-dz*h,Math.atan2(dx,dz),.294*scale,
    scale*(.3+.89*Math.hypot(dx,dz)),(1-detail)*opacity,.61);
  }
  if(detail<=0)return;
  for(const [a,b,r] of segments){
   const from=rig[a].elements,to=rig[b].elements;
   const h=from[13]-floor+(a===2?.121*scale:0);
   const v=to[13]-floor+(b===2?.078*scale:0);
   const x=from[12]-dx*h,z=from[14]-dz*h;
   const u=to[12]-dx*v-x,w=to[14]-dz*v-z;
   const radius=scale*r;
   stamp(x+u*.5,floor,z+w*.5,Math.atan2(u,w),radius,
    Math.hypot(u,w)*.627+radius*(a===2?1.86:1),opacity*detail,.84);
  }
 }
 function draw(person:Person,rig:Rig,distance:number){
  const {body,scale,yaw,stunned}=person;
  if(body.swimming||distance>=44)return;
  const pelvis=rig[joint.hips].elements;
  const floor=stunned?ground.footHeight(body.x,body.z,body.y):body.y;
  const spread=Math.max(0,pelvis[13]-floor-.92*scale);
  if(spread>4)return;
  const fade=(1-Math.max(0,(distance-33)/11))/(1+spread*1.65);
  if(sun)projected(person,rig,distance,floor);
  stamp(pelvis[12],floor,pelvis[14],yaw,(.48+spread*.15)*scale,
   (.6+spread*.15)*scale,.29*fade);
  if(distance>17||spread>.6)return;
  for(let i=joint.leftFoot;i<=joint.rightFoot;i+=3){
   const e=rig[i].elements;
   const x=e[12]-e[8]*.067,z=e[14]-e[10]*.067;
   const support=ground.footHeight(x,z,body.y);
   const lift=Math.max(0,e[13]-support-.085*scale);
   if(lift<.32)stamp(x,support,z,Math.atan2(e[8],e[10]),.142*scale,.274*scale,
    .52*fade*(1-lift/.32)*(1-Math.max(0,(distance-12)/5)));
  }
 }
 return {
  begin(dt:number,clock:number){
   stamps.count=0;seconds=clock;
   if(sun){
    blend=1-Math.exp(-dt*12);
    ray.subVectors(sun.position,sun.target.position).normalize();
    light=ray.y>.22?.365*T.MathUtils.smoothstep(sun.intensity,.28,4.6):0;
   }
  },
  draw,
  end(){
   stamps.visible=stamps.count>0;
   if(stamps.visible){
    for(const attr of [stamps.instanceMatrix,stamps.instanceColor!]){
     attr.clearUpdateRanges();attr.addUpdateRange(0,stamps.count*attr.itemSize);attr.needsUpdate=true;
    }
   }
  },
  dispose(){root.remove(stamps);stamps.dispose();plane.dispose();material.dispose()}
 };
}
