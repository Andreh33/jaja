import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { Ground } from './ground';
import { reflectionLayer } from './shopglass';
import { catchment, period, side } from './rainfall';

const poolSource=`
uniform sampler2D basins;
uniform sampler2D lookingGlass;
uniform mat4 floorProjection;
uniform float waterTime;
uniform float flooded;
uniform float reflected;
uniform int rings;
uniform vec4 wavelets[10];

vec2 drips(vec2 p,float seconds){
 vec2 cell=floor(p);
 vec3 variables=textureLod(uNoise,(cell+.5)/256.,0.).rgb;
 vec2 q=fract(p)-(.23+variables.xy*.54);
 float age=fract(seconds*1.63+variables.z*26.);
 float radial=sqrt(dot(q,q)+.0001);
 float u=radial-.342*age;
 float val=sin(u*65.)*exp(-abs(u)*25.)*(1.-smoothstep(.24,.93,age));
 return val*q/radial;
}
vec2 brokenSurface(vec2 pos){
 vec2 bend=vec2(0.);
 for(int i=0;i<10;i++){
  if(i>=rings)break;
  vec4 point=wavelets[i];
  float age=waterTime-point.z;
  vec2 q=pos-point.xy;
  float d2=dot(q,q);
  if(age>1.17||age<0.||d2>1.51)continue;
  float radius=sqrt(d2+.00001);
  float nearEdge=radius-.803*age-.033;
  float ripple=sin(nearEdge*44.)*exp(-abs(nearEdge)*14.);
  ripple+=.535*sin(nearEdge*47.+1.47)*exp(-abs(nearEdge+.133)*18.);
  bend+=point.w*ripple*(q/radius)*(1.-smoothstep(.16,1.17,age));
 }
 return bend;
}
`;
const weather=`
 // Course boundaries collect more moisture than crowns. Capillary wetting
 // darkens the porous material just beyond the reflective part of a pool.
 vec2 loc=vStreet.xz;
 vec2 basinCoords=loc/${period.toFixed(5)}+.5/${side.toFixed(1)};
 float level=texture2D(basins,basinCoords+grain.rg*.000763).r;
 float road=1.-step(.5,abs(materialIndex-3.));
 float shelter=texture2D(uLumen,vDistrict).b;
 float openAir=(1.-smoothstep(.15,.83,shelter))*smoothstep(.81,.985,vBasis.y);
 float gutter=1.-smoothstep(.19,.97,edge);
 float aggregate=texture2D(uNoise,loc*.019+vec2(.129,.371)).b-.5;
 float rim=.645-.027*road-.083*flooded-.053*gutter;
 float rippleGain=1.-smoothstep(15.,52.,distanceToLens);
 float sump=level+.047*grain.r+.023*grain.b+.048*pit+.073*aggregate;
 float darkEdge=smoothstep(rim-.218,rim+.06,sump)*openAir;
 float width=.022+.017*(1.-angular);
 float basin=smoothstep(rim-width,rim+width,sump)*openAir;
 float remaining=clamp(basin+darkEdge*.37+uWet*.16*openAir,0.,1.);
 diffuseColor.rgb*=1.-(.357+.012*road)*darkEdge;
 roughnessFactor=mix(roughnessFactor,.226+.06*grain.r,remaining);
 roughnessFactor=mix(roughnessFactor,.112,basin);
 metalnessFactor=mix(metalnessFactor,.056+.058*road,remaining);
 vec2 disturbance=vec2(0.);
 vec2 rippled=texture2D(uNoise,.00624*loc+vec2(.00023,.000145)*waterTime).rg-.5;
 if(basin>.001&&rippleGain>.0){
  disturbance=brokenSurface(loc);
  if(uWet>.02&&distanceToLens<17.){
   vec2 droplets=drips(loc*1.67,waterTime)+drips(2.34*loc+41.3,waterTime*1.26);
   disturbance+=uWet*droplets*.77*(1.-smoothstep(8.,17.,distanceToLens));
  }
  vec2 slopeWater=.0107*rippled+.052*disturbance+.009*grain.rg;
  vec3 waterNormal=normalize(mat3(viewMatrix)*vec3(slopeWater.x,1.,slopeWater.y));
  normal=normalize(mix(normal,waterNormal,basin*.967));
 }
`;
const optical=`
 float wash=basin*reflected*rippleGain;
 if(wash>.001){
  vec4 q=floorProjection*vec4(vStreet,1.);
  vec2 uv=q.xy/max(q.w,.001);
  vec2 shift=vec2(.745,1.)*(.009*rippled+.041*disturbance+.0067*grain.rg);
  uv+=shift*clamp(7.5/distanceToLens,.291,1.33);
  float clip=smoothstep(.002,.047,.5-max(abs(uv.x-.5),abs(uv.y-.5)));
  vec3 incoming=textureLod(lookingGlass,clamp(uv,.001,.999),0.).rgb;
  vec3 direction=normalize(cameraPosition-vStreet);
  float grazed=pow(1.-clamp(direction.y,.0,1.),3.42);
  vec3 waterTint=vec3(.943,.982,1.);
  float mask=wash*clip;
  float coverage=(.069+.776*grazed+.042*road)*(.94+.113*grain.r-.14*pit);
  float patches=.65+smoothstep(.5,.85,sump)*.35;
  coverage*=patches;
  // Retain a specular core from the sun and street lamps.
  vec3 attenuated=totalDiffuse*.63+totalSpecular*.386+totalEmissiveRadiance;
  vec3 glass=attenuated*(1.-coverage)+incoming*waterTint*coverage;
  outgoingLight=mix(outgoingLight,glass,mask);
 }
 #include <opaque_fragment>
`;

export function lowTide(ground:Ground,compact:boolean,wet:{value:number}){
 const {field,at}=catchment();
 const texture=new T.DataTexture(field,side,side,T.RedFormat);
 texture.generateMipmaps=true;
 texture.anisotropy=4;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;
 texture.minFilter=T.LinearMipmapLinearFilter;
 texture.name='Depresiones del pavimento';texture.needsUpdate=true;
 const projection=new T.Matrix4(),inverse=new T.Matrix4();
 const geo=new T.PlaneGeometry(1,1);
 const reflector=new Reflector(geo,{textureWidth:compact?512:1024,textureHeight:compact?320:600,clipBias:.000103,multisample:0});
 // The mirror is never inserted into the scene. The capture layer only
 // contains the façades, street furniture, players and sky. Ground batches
 // use a separate program so the texture being filled cannot sample itself.
 reflector.rotation.x=-Math.PI*.5;
 reflector.position.y=.117;
 reflector.updateMatrixWorld(true);
 inverse.copy(reflector.matrixWorld).invert();
 const entries=Array.from({length:10},()=>new T.Vector4());
 const uniforms={
  basins:{value:texture},lookingGlass:{value:reflector.getRenderTarget().texture},
  floorProjection:{value:projection},waterTime:{value:0},flooded:{value:0},reflected:{value:0},
  rings:{value:0},wavelets:{value:entries}
 };
 const view=new T.Vector3(),previousAim=new T.Vector3(),previousEye=new T.Vector3();
 const shell=new T.Group();
 let then=-20,previous=-2,ring=0,disturbance=-10,revision=-1;
 function update(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,time:number,quality:boolean){
  const dt=Math.max(.001,Math.min(.15,time-previous));
  previous=time;
  uniforms.waterTime.value=time;
  const amount=uniforms.flooded;
  amount.value=T.MathUtils.damp(amount.value,wet.value,amount.value<wet.value?.78:.071,dt);
  if(time-disturbance>1.17)uniforms.rings.value=ring=0;
  camera.getWorldDirection(view);
  if(camera.position.y<.153||camera.position.y>50||view.y>.72){
   uniforms.reflected.value=0;
   return;
  }
  const moving=previousEye.distanceToSquared(camera.position)>.00025||previousAim.dot(view)<.999856;
  const interval=moving?(quality?(compact?.081:.032):.127):(compact?.235:.125);
  if(time-then<interval&&revision===ground.revision&&previousAim.dot(view)>.935&&previousEye.distanceToSquared(camera.position)<2.06)return;
  then=time;revision=ground.revision;
  previousAim.copy(view);previousEye.copy(camera.position);
  reflector.getReflectionCamera(camera).layers.set(reflectionLayer);
  reflector.onBeforeRender(renderer,scene,camera,geo,reflector.material as T.Material,shell);
  const local=(reflector.material as T.ShaderMaterial).uniforms.textureMatrix.value as T.Matrix4;
  projection.multiplyMatrices(local,inverse);
  uniforms.reflected.value=1;
 }
 function contact(x:number,y:number,z:number,t:number,weight:number){
  if(y<-.085||y>.218)return 0;
  const h=at(x,z)+.083*uniforms.flooded.value;
  const volume=T.MathUtils.smoothstep(h,.544,.698);
  if(volume>.13){
   disturbance=t;
   entries[ring++%entries.length].set(x,z,t,weight*(.44+.56*volume));
   uniforms.rings.value=Math.min(entries.length,ring);
  }
  return volume;
 }
 function bind(material:T.MeshStandardMaterial){
  const paint=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'wet-paving-02';
  material.onBeforeCompile=(shader,renderer)=>{
   paint.call(material,shader,renderer);
   Object.assign(shader.uniforms,uniforms);
   shader.fragmentShader=shader.fragmentShader
    .replace('uniform sampler2D finishNormal;',poolSource+'\nuniform sampler2D finishNormal;')
    .replace('vec2 groundInfo=',weather+'\nvec2 groundInfo=')
    .replace('#include <opaque_fragment>',optical);
  };
  return material;
 }
 return {update,bind,contact,dispose(){reflector.dispose();geo.dispose();texture.dispose()}};
}