import {bakeTiles,regionUpload,type Patch} from './bake';
import {glOrigin,glSize} from './geography';
import * as T from 'three';
import { type Ground, bounds, clamp } from './ground';
import { rainCover, rainSide, rainCell, sheltered as underRoof } from './weather-contact';

const fallVertex=`
 attribute float delay;
 uniform vec3 center;
 uniform float stamp;
 uniform float amount;
 uniform sampler2D rooftops;
 uniform sampler2D canopy;
 varying float shade;
 varying float oblique;
 varying float rim;
 void main(){
  vec3 p=position;
  float speed=7.1+delay*3.55;
  float height=p.y-stamp*speed;
  // Wrap only outside the visible volume. Nothing in front of the player
  // moves with the camera, including droplets seen from stairs or a car.
  p.y=mod(height-center.y+6.,23.)-6.+center.y;
  vec2 wind=vec2(2.14+.51*sin(stamp*1.387)+1.08*sin(stamp*.524),
                 .492+.41*cos(stamp*.847)+.72*sin(stamp*.384));
  // Analytic integral of the wind. Retain the same trajectory and
  // acceleration on both sides of the wrap, also when the camera flies.
  vec2 drift=vec2(2.14*stamp-.51/1.387*cos(stamp*1.387)-1.08/.524*cos(stamp*.524),
                  .492*stamp+.41/.847*sin(stamp*.847)-.72/.384*cos(stamp*.384));
  p.xz=mod(position.xz+drift+19.-center.xz,38.)-19.+center.xz;
  vec2 map=(p.xz+${glOrigin})/${glSize};
  float support=texture2D(rooftops,clamp(map,.0,1.)).r*60.;
  if(any(greaterThan(abs(map-.5),vec2(.5))))support=0.;
  if(p.x>350.)support=texture2D(canopy,p.xz/${rainSide*rainCell}.).r*60.;
  shade=step(support,p.y)*amount;
  vec4 mv=viewMatrix*vec4(p,1.);
  vec3 local=mat3(viewMatrix)*vec3(wind.x,-speed,wind.y);
  vec2 projected=local.xy+local.z*mv.xy/max(.01,-mv.z);
  oblique=atan(projected.x,-projected.y);
  rim=delay;
  float distanceToEye=length(mv.xyz);
  shade*=smoothstep(.26,1.43,distanceToEye)*(1.-smoothstep(12.,18.64,distanceToEye));
  float gust=smoothstep(1.37,3.54,wind.x);
  shade*=(.47+.53*delay)*(.86+.49*gust);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp((11.6+delay*8.)/max(.1,-mv.z),1.6,6.3);
 }`;
const fallFragment=`
 uniform float dusk;
 varying float shade;
 varying float oblique;
 varying float rim;
 void main(){
  vec2 q=gl_PointCoord-.5;
  float s=sin(oblique),c=cos(oblique);
  vec2 p=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  p.x*=2.02+.47*p.y;
  float d=dot(p,p);
  if(d>.245||shade<.002)discard;
  float light=1.-smoothstep(.051,.213,d);
  float glint=smoothstep(.04,.44,p.y);
  vec3 hue=mix(vec3(.735,.847,.947),vec3(.205,.337,.457),dusk);
  gl_FragColor=vec4(hue*(.83+glint*rim),shade*light*.57);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function shower(scene:T.Scene,ground:Ground,mobile:boolean){
 let amount=0;
 const count=mobile?3650:7940;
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
 const grid=bakeTiles(ground,2.5);
 const {width:w,height:h}=grid;
 const heights=new Uint8Array(w*h);
 const rooftops=new T.DataTexture(heights,w,h,T.RedFormat);
 const cover=rainCover(ground);
 const canopy=new T.DataTexture(cover.data,rainSide,rainSide,T.RedFormat);
 canopy.wrapS=canopy.wrapT=T.RepeatWrapping;
 canopy.needsUpdate=true;
 const upload=regionUpload(rooftops);
 const material=new T.ShaderMaterial({
  uniforms:{dusk:{value:0},stamp:{value:0},center:{value:new T.Vector3()},amount:{value:0},rooftops:{value:rooftops},canopy:{value:canopy}},
  vertexShader:fallVertex,fragmentShader:fallFragment,transparent:true,depthWrite:false,
 });
 const drops=new T.Points(geometry,material);
 drops.frustumCulled=false;drops.visible=false;
 scene.add(drops);
 const covers=ground.pieces.filter(p=>p.part.solid!==false&&p.box.max.y>=.85&&p.part.carrier===undefined&&!p.part.automobile)
 .map(({id,box:{min,max}},i)=>{
  const left=Math.round(grid.u(min.x)),right=Math.round(grid.u(max.x));
  const top=Math.round(grid.v(min.z)),end=Math.round(grid.v(max.z));
  const level=clamp(Math.ceil(max.y*255/60),0,255);
  if(left<right&&top<end)grid.register(id,i,left,top,right,end);
  return {id,left,right,top,end,level};
 });
 function bake({x,z,w:width,h:height}:Patch,indices:number[]){
  for(let i=z;i<z+height;i++)heights.fill(0,i*w+x,i*w+x+width);
  for(const index of indices){
   const o=covers[index];
   if(ground.pieces[o.id].dead)continue;
   const left=Math.max(x,o.left),right=Math.min(x+width,o.right);
   const top=Math.max(z,o.top),end=Math.min(z+height,o.end);
   for(let b=top;b<end;b++){
    for(let a=left;a<right;a++){
     const i=b*w+a;
     if(o.level>heights[i])heights[i]=o.level;
    }
   }
  }
 }
 return {
  prime(renderer:T.WebGLRenderer){
   grid.update(bake,upload.send,renderer,7);
   upload.prime(renderer);
   drops.visible=true;
   return ()=>{drops.visible=false};
  },
  exposure(x:number,y:number,z:number){
   if(amount<=0||underRoof(ground,x,y,z))return 0;
   const i=Math.floor((x-bounds.west)*2.5),j=Math.floor((z-bounds.north)*2.5);
   if(i<0||j<0||i>=w||j>=h)return amount;
   return y+1.79<heights[j*w+i]*(60/255)?0:amount;
  },
  update(dt:number,time:number,cam:T.Camera,rain:boolean,dusk=0,renderer?:T.WebGLRenderer,sheltered=false){
   amount=clamp(amount+(rain?dt:-dt)*1.6,0,1);
   drops.visible=amount>0&&!sheltered;
   if(drops.visible){
    grid.update(bake,upload.send,renderer,7);
    material.uniforms.dusk.value=dusk;
    material.uniforms.stamp.value=time;
    material.uniforms.amount.value=amount;
    const pos=cam.position;
    if(cover.update(pos.x,pos.z))canopy.needsUpdate=true;
    material.uniforms.center.value.copy(pos);
   }
   return sheltered?0:amount;
  },
  dispose(){
   drops.removeFromParent();upload.dispose();canopy.dispose();material.dispose();geometry.dispose();
  }
 };
}
