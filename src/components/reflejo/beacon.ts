import * as T from 'three';
import type {Ground} from './ground';
import {beaconShadows,penumbra} from './beam-field';
import {beacon} from './city/lighthouse';
import {reflectionLayer} from './shopglass';

// Radiance in the two opposing Fresnel lenses. The mesh rotates with the
// physical carrier and is viewed through the lantern's actual steel mullions.
const vertex=`
 varying vec3 world;
 varying float level;
 void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  level=position.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const fragment=penumbra+`
 varying vec3 world;
 varying float level;
 uniform vec3 axis;
 uniform vec3 origin;
 uniform float strength;
 uniform float seconds;
 uniform float rain;
 uniform float night;
 void main(){
  vec3 ray=world-cameraPosition;
  float d=length(ray);
  ray/=max(.0001,d);
  float parallel=dot(ray,axis);
  vec3 side=cross(ray,axis);
  // Integrate the luminous chord across the cone instead of shading its
  // silhouette. Fall back to an axial view from the gallery.
  float sinAngle=max(.003,length(side));
  float b=abs(dot(origin-cameraPosition,side))/sinAngle;
  float radius=1.04+level*.054;
  float s=clamp(b/radius,0.,1.);
  float veil=exp(-4.75*s*s)*(1.-smoothstep(.59,1.,s));
  float core=.31*exp(-31.*s*s);
  float t=seconds;
  float swath=.956+.044*cos(level*.53-t*.84+sin(world.x*.21-t*.43)*1.3);
  float farFade=1.-smoothstep(112.,250.,level);
  float falloff=5.1/(5.1+level*.47);
  float phase=.81+.32/(.18+sinAngle)+pow(max(0.,-parallel),17.)*1.6;
  float mist=(.76+rain*.81)*swath*exp(-d*(.005+.002*rain));
  float passage=smoothstep(1.43,2.1,level)*smoothstep(.42,3.8,d);
  vec3 projected=origin+level*axis;
  float lit=castLight(projected-origin,length(projected.xz-origin.xz));
  float power=(.06+.94*lit)*(veil+core)*falloff*phase*farFade*mist*passage*strength;
  vec3 tint=mix(vec3(1.,.766,.443),vec3(1.,.675,.383),night);
  gl_FragColor=vec4(tint*power,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
const haloVertex=`
 varying vec2 st;
 void main(){
  st=position.xy*2.;
  vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
  v.xy+=position.xy*length(modelMatrix[0].xyz);
  gl_Position=projectionMatrix*v;
 }`;
const haloFragment=`
 varying vec2 st;
 uniform float radiance;
 void main(){
  float r=length(st);
  float lens=exp(-29.*r*r)*.73+.276*exp(-7.3*r*r);
  float bar=exp(-1021.*st.y*st.y-7.2*st.x*st.x)*.18;
  gl_FragColor=vec4(vec3(1.,.675,.37)*(lens+bar)*radiance*(1.-smoothstep(.61,.995,r)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;

export function lanternOptics(ground:Ground){
 const x=0,z=beacon.z;
 const rings=ground.pieces.filter(({part:p})=>p.surface==='light'&&p.y>beacon.levels*beacon.rise&&Math.hypot(p.x-x,p.z-z)<2);
 const bulb=rings.find(p=>p.part.shape==='disc');
 const lenses=rings.filter(p=>p.part.motion?.axis==='y');
 const center=new T.Vector3().fromArray(lenses[0]?.part.motion?.pivot??[0,0,0]);
 const north=new T.Vector3(),south=new T.Vector3();
 const vectors=[north,south];
 const bearing=new T.Vector4();
 function rotate(){
  for(let i=0;i<2;i++){
   const piece=lenses[i];
   const dir=vectors[i];
   if(!piece||piece.dead||!bulb||bulb.dead){dir.set(0,0,0);continue}
   dir.setFromMatrixPosition(piece.matrix).sub(center).normalize();
   dir.y=-.117;
   dir.normalize();
  }
  bearing.set(north.x,north.z,south.x,south.z);
 }
 return {center,vectors,bearing,rotate,bulb,lenses};
}

const range=250;
const spread=.054;
const waist=1.04;
export function lighthouseBeam(scene:T.Scene,ground:Ground) {
 const optics=lanternOptics(ground);
 const {center,vectors,bearing,rotate}=optics;
 const map=beaconShadows(ground,center);
 const uniforms={angularField:{value:map.map},lampOrigin:{value:center},lampDirection:{value:bearing}};
 const hull=new T.CylinderGeometry(waist+range*spread,waist,range,40,1,true)
  .rotateX(Math.PI*.5).translate(0,0,range*.5);
 const quad=new T.PlaneGeometry(1,1);
 const light=new T.PointLight(0xffcc88,0,9.12,1.82);
 light.position.copy(center);light.layers.enable(reflectionLayer);scene.add(light);
 const night={value:0},rain={value:0},seconds={value:0};
 const props={
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   depthTest:true,toneMapped:true
 };
 const shafts=vectors.map((dir,i)=>{
  const strength={value:0},radiance={value:0};
  const cone=new T.Mesh(hull,new T.ShaderMaterial({...props,vertexShader:vertex,fragmentShader:fragment,
   uniforms:{...uniforms,strength,axis:{value:dir},origin:{value:center},night,rain,seconds}}));
  const halo=new T.Mesh(quad,new T.ShaderMaterial({...props,vertexShader:haloVertex,fragmentShader:haloFragment,uniforms:{radiance}}));
  cone.name='Faro de Letras · haz '+(i+1);
  halo.name='Faro de Letras · óptica '+(i+1);
  for(const node of [cone,halo]){
   node.layers.enable(reflectionLayer);node.renderOrder=10;scene.add(node);
  }
  cone.position.copy(center);
  return {dir,cone,halo,radiance,strength};
 });
 const side=new T.Vector3();
 const forward=new T.Vector3(0,0,1);
 return {
  bearing,center,uniforms,
  update(camera:T.Camera,time:number,u:number,wet:number){
   rotate();if(u>.001||wet>.001)map.update(time);
   night.value=u;rain.value=wet;seconds.value=time;
   const radial=side.subVectors(camera.position,center).length();
   side.normalize();
   light.intensity=optics.bulb&&!optics.bulb.dead?1.56+u*52:0;
   for(const {dir,cone,halo,radiance,strength} of shafts){
    const powered=dir.lengthSq()>.9;
    const power=(.001+.342*u+.041*wet)*T.MathUtils.smoothstep(radial,1.1,5.93);
    cone.visible=halo.visible=powered&&power>.006;
    if(!powered)continue;
    cone.quaternion.setFromUnitVectors(forward,dir);
    strength.value=power;
    const face=Math.max(0,dir.dot(side));
    halo.position.copy(center).addScaledVector(dir,1.72);
    halo.scale.setScalar(Math.min(14.5,4.2+radial*.112));
    radiance.value=power*(.367+1.53*face*face+3.46*Math.pow(face,51))*Math.exp(-radial*.0075);
   }
  },
  dispose(){
   for(const {cone,halo} of shafts){
    cone.removeFromParent();halo.removeFromParent();cone.material.dispose();halo.material.dispose();
   }
   map.dispose();hull.dispose();quad.dispose();light.removeFromParent();
  }
 };
}
