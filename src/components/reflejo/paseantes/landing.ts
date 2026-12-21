import * as T from 'three';
import type {Ground} from '../ground';
import type {Person,Rig} from './rig';

// A short, pooled spray on hard landings. Dry dust expands with drag.
// Droplets rise in arcs and disappear when they return to the surface.
export function landing(root:T.Group,ground:Ground,compact:boolean){
 const cap=compact?48:96;
 let mesh:T.InstancedMesh<T.PlaneGeometry,T.ShaderMaterial>|undefined;
 const seed=new T.Vector3(),position=new T.Vector3(),matrix=new T.Matrix4(),ink=new T.Color();
 const cloud=Array.from({length:cap},()=>({
  start:-2,life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,wet:false
 }));
 let cursor=0,last=-2,until=-2;
 function prepare(){
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`
    varying vec2 coord;
    varying vec3 pigment;
    void main(){
     coord=uv*2.-1.;
     pigment=instanceColor;
     vec4 origin=modelViewMatrix*instanceMatrix[3];
     origin.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
     gl_Position=projectionMatrix*origin;
    }`,
   fragmentShader:`
    varying vec2 coord;
    varying vec3 pigment;
    void main(){
     float edge=max(0.,1.-dot(coord,coord));
     vec3 dust=vec3(.53,.364,.208);
     vec3 spray=vec3(.675,.816,.93);
     gl_FragColor=vec4(mix(dust,spray,pigment.b)*pigment.g,edge*edge*pigment.r);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  });
  mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,cap);
  mesh.name='Paseantes · aterrizaje';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0,ink);mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  root.add(mesh);
 }
 function burst(person:Person,rig:Rig,now:number,energy:number,rain:number){
  if(energy<.22||now-last<.045)return;
  const {body}=person;
  let low=Infinity;
  for(const bone of rig){
   const e=bone.elements;
   if(e[13]<low){
    low=e[13];seed.set(e[12],e[13],e[14]);
   }
  }
  seed.y=body.swimming?body.y:ground.footHeight(seed.x,seed.z,body.y);
  if(low-seed.y>.41)return;
  const wet=body.swimming||rain>.22;
  const amount=Math.ceil((compact?8:15)*(.53+energy));
  last=now;until=now+.65;
  for(let i=0;i<amount;i++){
   const p=cloud[cursor];
   cursor=(cursor+1)%cap;
   const a=2.399963*i+person.id,f=.5+.5*Math.sin(i*37.64+person.id);
   const v=(.73+1.6*energy)*(.45+.55*f);
   p.start=now;p.life=.29+.26*f;p.wet=wet;
   p.x=seed.x;p.y=seed.y+.032;p.z=seed.z;
   p.vx=Math.cos(a)*v+body.vx*.12;p.vz=Math.sin(a)*v+body.vz*.12;
   p.vy=wet?1.12+1.85*f:.35+.26*f;
   p.size=wet?.022+.039*f:.16+.21*f;
  }
 }
 function update(now:number,night:number){
  if(now>until){if(mesh)mesh.visible=false;return}
  if(!mesh)prepare();
  const batch=mesh!;
  batch.count=0;
  for(const p of cloud){
   const t=now-p.start;
   if(t<0||t>=p.life)continue;
   const u=t/p.life,s=p.wet?t:(1-Math.exp(-4.2*t))/4.2;
   const y=p.vy*t-(p.wet?4.9*t*t:0);
   if(y<0)continue;
   position.set(p.x+s*p.vx,p.y+y,p.z+s*p.vz);
   const size=p.size*(p.wet?1:.56+1.31*u);
   matrix.makeScale(size,size*(p.wet?1.68:.71),1).setPosition(position);
   ink.setRGB((1-u)**1.4*(p.wet?.89:.36),.94-.71*night,+p.wet);
   batch.setMatrixAt(batch.count,matrix);
   batch.setColorAt(batch.count++,ink);
  }
  batch.visible=batch.count>0;
  if(batch.visible){batch.instanceMatrix.needsUpdate=true;batch.instanceColor!.needsUpdate=true}
 }
 return {
  update,burst,
  reset(){
   last=until=-2;cursor=0;
   for(const p of cloud)p.start=-2;
   if(mesh)mesh.visible=false;
  },
  dispose(){
   if(mesh){root.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}
  }
 };
}
