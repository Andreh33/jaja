import * as T from 'three';
import { type Ground, bounds, clamp } from './ground';

const fallVertex=`
 attribute float delay;
 uniform vec3 center;
 uniform float stamp;
 uniform float amount;
 uniform sampler2D rooftops;
 varying float shade;
 void main(){
  vec3 p=position;
  p.y=mod(p.y-stamp*(11.+delay*6.),23.);
  p.xz+=center.xz;
  p.x+=p.y*.14;
  p.y+=center.y-4.;
  vec2 map=(p.xz+vec2(118.,70.8))/vec2(236.,188.8);
  float support=texture2D(rooftops,map).r*42.;
  shade=step(support,p.y)*amount;
  vec4 mv=viewMatrix*vec4(p,1.);
  shade*=smoothstep(.6,2.,-mv.z)*(1.-smoothstep(13.,29.,-mv.z));
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(23./max(.1,-mv.z),1.,4.);
 }`;
const fallFragment=`
 varying float shade;
 void main(){
  vec2 d=(gl_PointCoord-.5)*vec2(2.35,.8);
  if(dot(d,d)>.25||shade<.002)discard;
  gl_FragColor=vec4(.76,.876,.97,shade*.6);
 }`;
export function shower(scene:T.Scene,ground:Ground,mobile:boolean){
 let amount=0;
 const count=mobile?1250:2530;
 const geometry=new T.BufferGeometry();
 const coordinates=new Float32Array(count*3),delay=new Float32Array(count);
 let seed=94;
 const random=()=>{seed=(Math.imul(seed,48271)>>>0)%2147483647;return seed/2147483647};
 for(let i=0;i<count;i++){
  coordinates[i*3]=random()*38-19;
  coordinates[i*3+1]=random()*23;
  coordinates[i*3+2]=random()*38-19;
  delay[i]=random();
 }
 geometry.setAttribute('position',new T.BufferAttribute(coordinates,3));
 geometry.setAttribute('delay',new T.BufferAttribute(delay,1));
 const w=590,h=472;
 const heights=new Uint8Array(w*h);
 const rooftops=new T.DataTexture(heights,w,h,T.RedFormat);
 const material=new T.ShaderMaterial({
  uniforms:{stamp:{value:0},center:{value:new T.Vector3()},amount:{value:0},rooftops:{value:rooftops}},
  vertexShader:fallVertex,fragmentShader:fallFragment,transparent:true,depthWrite:false,
 });
 const drops=new T.Points(geometry,material);
 drops.frustumCulled=false;drops.visible=false;
 scene.add(drops);
 let dirty=-1,last=-1;
 function bake(){
  heights.fill(0);
  for(const p of ground.pieces){
   if(p.dead||p.part.solid===false||p.box.max.y<.85)continue;
   const {min,max}=p.box;
   const left=clamp(Math.round((min.x-bounds.west)*2.5),0,w);
   const right=clamp(Math.round((max.x-bounds.west)*2.5),0,w);
   const top=clamp(Math.round((min.z-bounds.north)*2.5),0,h);
   const end=clamp(Math.round((max.z-bounds.north)*2.5),0,h);
   const level=clamp(Math.ceil(max.y*255/42),0,255);
   for(let z=top;z<end;z++){
    for(let x=left;x<right;x++){
     const i=z*w+x;
     if(level>heights[i])heights[i]=level;
    }
   }
  }
  rooftops.needsUpdate=true;
 }
 return {
  update(dt:number,time:number,cam:T.Camera,rain:boolean){
   amount=clamp(amount+(rain?dt:-dt)*1.6,0,1);
   drops.visible=amount>0;
   if(drops.visible){
    if(ground.revision!==dirty&&time-last>.15){bake();dirty=ground.revision;last=time}
    material.uniforms.stamp.value=time;
    material.uniforms.amount.value=amount;
    const pos=cam.position;
    material.uniforms.center.value.set(Math.floor(pos.x/6)*6,Math.max(1,pos.y),Math.floor(pos.z/6)*6);
   }
   return amount;
  },
  dispose(){
   drops.removeFromParent();rooftops.dispose();material.dispose();geometry.dispose();
  }
 };
}
