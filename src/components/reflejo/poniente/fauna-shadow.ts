import * as T from 'three';
import {westHeight} from './terrain';
import {legs} from './fauna-anatomy';
import type {Animal} from './fauna-roam';

// Match the height mesh, including its millimetre offset above the implicit
// floor and the NW / SE triangles. One patch covers the feet and the belly.
export const skin=.016;
export function contact(scene:T.Scene,count:number){
 const g=new T.BufferGeometry();
 function attribute(name:string,n:number){
  const field=new T.BufferAttribute(new Float32Array(count*16*n),n).setUsage(T.DynamicDrawUsage);
  g.setAttribute(name,field);
  return field;
 }
 const points=attribute('position',3),footA=attribute('hind',4),footB=attribute('fore',4);
 const footprint=attribute('footprint',4);
 const index:number[]=[];
 for(let i=0;i<count;i++)for(let v=0;v<3;v++)for(let u=0;u<3;u++){
  const p=i*16+v*4+u;
  index.push(p,p+4,p+1,p+1,p+4,p+5);
 }
 g.setIndex(index);
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-6,
  vertexShader:`
   attribute vec4 hind;
   attribute vec4 fore;
   attribute vec4 footprint;
   varying vec4 vCore;
   varying vec4 rear;
   varying vec4 front;
   void main(){
    rear = hind - position.xzxz;
    front = fore - position.xzxz;
    vCore = footprint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec4 vCore;
   varying vec4 rear;
   varying vec4 front;
   float limbs(vec4 p){return min(dot(p.xy,p.xy),dot(p.zw,p.zw));}
   void main(){
    float body=max(0.,1.-dot(vCore.xy,vCore.xy));
    float foot=max(0.,1.-min(limbs(rear),limbs(front))*vCore.z);
    float alpha=(.42*body*body+.48*foot*foot)*vCore.w;
    gl_FragColor=vec4(0.,0.,0.,alpha);
   }`
 });
 const mesh=new T.Mesh(g,mat);
 mesh.visible=false;
 mesh.frustumCulled=false;
 mesh.name='Huellas de sombra · Poniente';
 scene.add(mesh);
 let active=0;
 function add(a:Animal,bones:T.Matrix4[],distance2:number){
  if(distance2>900||a.lift>.41)return;
  const {x,z,size,yaw,kind}=a;
  const goat=kind==='ibex';
  const w=(goat?.405:.144)*size,d=(goat?.72:.253)*size;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const x0=Math.floor(x-d-.5)+.5,z0=Math.floor(z-d-.5)+.5;
  const left=bones[legs+2].elements,right=bones[legs+5].elements;
  const fl=kind==='partridge'?left:bones[legs+8].elements;
  const fr=kind==='partridge'?right:bones[legs+11].elements;
  const radius=(goat?.128:.049)*size;
  const opacity=Math.min(1,(900-distance2)/300)*(1-a.lift/.41);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const k=active*16+j*4+i,px=x0+i,pz=z0+j;
   const u=px-x,v=pz-z;
   points.setXYZ(k,px,westHeight(px,pz)+skin,pz);
   footprint.setXYZW(k,(u*c-v*s)/w,(u*s+v*c)/d,1/(radius*radius),opacity);
   footA.setXYZW(k,left[12],left[14],right[12],right[14]);
   footB.setXYZW(k,fl[12],fl[14],fr[12],fr[14]);
  }
  active++;
 }
 function finish(){
  mesh.visible=active>0;
  g.setDrawRange(0,active*54);
  if(active)points.needsUpdate=footA.needsUpdate=footB.needsUpdate=footprint.needsUpdate=true;
  active=0;
 }
 return {add,finish,dispose(){mesh.removeFromParent();g.dispose();mat.dispose();}};
}
