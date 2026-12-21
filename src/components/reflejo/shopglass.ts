import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { Ground } from './ground';

// One view of the opposite pavement, shared by every pane on the same
// frontage. The reflected camera excludes all other mirrors and the water.
// The shader can continue to reproject the last view between captures.
export const reflectionLayer=5;
const glassVertex=`
varying vec3 worldPoint;
varying vec3 face;
varying vec3 dye;
varying vec2 tile;
varying float depth;
varying float tall;
varying vec3 gauge;
varying vec3 localFace;
void main(){
 vec4 vertex=instanceMatrix*vec4(position,1.);
 vec4 eye=viewMatrix*vertex;
 worldPoint=vertex.xyz;
 gauge=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 face=normalize(mat3(instanceMatrix)*(normal/max(gauge*gauge,vec3(.0000001))));
 localFace=abs(normal);
 tile=uv;
 depth=-eye.z;
 dye=instanceColor.rgb;
 tall=length(instanceMatrix[1].xyz);
 gl_Position=projectionMatrix*eye;
}
`;
const glassFragment=`
varying vec3 worldPoint;
varying vec3 face;
varying vec3 dye;
varying vec2 tile;
varying float depth;
varying float tall;
varying vec3 gauge;
varying vec3 localFace;
uniform float time;
uniform float wet;
uniform float dusk;
uniform mat4 opposite;
uniform vec4 facade;
uniform float strength;
uniform sampler2D street;
uniform sampler2D noiseMap;
// Radial optical thickness of a bead on a vertical pane. A thin crescent
// on the lower rim picks up the shop lights. The smaller adhered drops stay
// in place as the larger drop below them gathers speed.
vec4 bead(vec2 centre,float radius,float strength){
 vec2 uv=centre/max(.0001,radius);
 float q=dot(uv,uv);
 float aa=clamp(fwidth(q)*.61,.14,.62);
 float shape=(1.-smoothstep(.88-aa,.92+aa,q))*strength;
 float lens=sqrt(max(.0,1.-q));
 float glint=1.-smoothstep(.0,.24,length(uv-vec2(-.26,.39)));
 float caustic=(1.-smoothstep(.0,.18,abs(q-.62)))*smoothstep(.15,.55,-uv.y);
 return vec4(uv*shape*(.68+q*.3),shape*(.53+.47*lens),shape*(caustic*.48+glint*1.52));
}
vec4 holding(vec2 p,float t){
 vec2 cell=floor(p);
 vec3 grain=textureLod(noiseMap,(cell+.5)/256.,0.).rgb;
 vec2 center=grain.rg*.704+.145;
 vec2 d=(fract(p)-center)*vec2(1.13,.862);
 float growing=fract(grain.r*2.7+t*.101);
 float a=smoothstep(.04,.32,growing)*(1.-smoothstep(.91,1.,growing));
 return bead(d,.037+.077*grain.b*grain.b,a*smoothstep(.31,.55,grain.g+grain.b*.199));
}
vec4 trickle(vec2 p,float t){
 float path=floor(p.x);
 vec3 lane=textureLod(noiseMap,(vec2(path,79.)+.5)/256.,0.).rgb;
 float shift=.11*sin(p.y*8.+lane.x*51.)+.036*sin(p.y*23.+lane.z*49.);
 float droptime=t*(.29+.33*lane.b)+24.*lane.g;
 float fall=droptime+.081*sin(droptime*5.9)+.023*sin(droptime*13.);
 float y=p.y+fall;
 float row=floor(y);
 vec3 v=textureLod(noiseMap,(vec2(path,row)+.5)/256.,0.).rgb;
 vec2 d=vec2(fract(p.x)-.27-.42*lane.r-shift,fract(y)-.15);
 vec4 drop=bead(d*vec2(1.,4.82),.061+.063*v.x,.93);
 float w=clamp(1.0-d.y*1.76,0.,1.);
 float radius=(.011+.027*v.g)*w;
 float stem=(1.-smoothstep(radius*.36,radius+.007,abs(d.x)))*w*smoothstep(.0,.04,d.y);
 drop.x+=.43*sign(d.x)*stem;
 drop.z+=.128*stem;
 return drop*smoothstep(.36,.61,v.z);
}
void main(){
 vec3 n=normalize(face);
 vec3 eye=normalize(cameraPosition-worldPoint);
 float side=abs(dot(eye,n));
 float sheen=pow(1.-side,4.);
 vec3 r=reflect(-eye,n);
 vec2 p=vec2(dot(worldPoint,vec3(n.z,0.,-n.x)),worldPoint.y);
 vec2 edge=min(tile,1.-tile);
 vec2 extents=localFace.z>.78?gauge.xy:(localFace.y>.78?gauge.xz:gauge.zy);
 vec2 distance=edge*extents;
 float edgeDistance=min(distance.x,distance.y);
 float sidewall=step(.51,max(gauge.x,gauge.y))*step(gauge.z,.209)*(1.-smoothstep(.19,.57,localFace.z));
 float seal=1.-smoothstep(.002,.026,edgeDistance);
 float bevel=1.-smoothstep(.001,.0058,abs(edgeDistance-.014));
 float roll=1.-smoothstep(.0,.11,edgeDistance);
 float nearSurface=1.-smoothstep(.67,3.98,length(cameraPosition-worldPoint));
 float upright=1.-abs(n.y);
 vec2 cloudy=texture2D(noiseMap,p*vec2(.007,.0019)).rg;
 vec4 beads=vec4(0.);
 if(wet>.01&&depth<13.&&upright>.37){
  float focus=1.-smoothstep(3.,10.,depth);
  beads=holding(p*vec2(23.,19.),time)+.7*holding(p*vec2(42.,35.)+13.,time);
  beads+=trickle(p*vec2(16.1,2.1),time);
  beads*=wet*focus;
 }
 float running=beads.z;
 vec2 wave=(cloudy-.5)*.0031+beads.xy*.048;
 wave.x+=.004*roll*sign(.5-tile.x)*side;
 wave.y+=.003*roll*sign(.5-tile.y)*side;
 vec3 ambient=mix(vec3(.171,.164,.143),vec3(.497,.631,.776),smoothstep(-.048,.116,r.y+wave.x));
 ambient=mix(ambient,vec3(.35,.571,.772),smoothstep(.13,.41,r.y));
 float beam=pow(max(0.,dot(r,normalize(vec3(.72,.389,.52)))),182.);
 ambient*=mix(1.,.088,dusk);
 ambient+=vec3(1.,.783,.51)*(.92*beam+.078*step(.381,cloudy.y)*seal)*(1.-dusk);
 float offset=abs(dot(facade.xyz,worldPoint)+facade.w);
 float weight=(1.-smoothstep(.038,.292,offset))*smoothstep(.89,.99,abs(dot(n,facade.xyz)))*strength;
 if(weight>.0001){
  vec4 q=opposite*vec4(worldPoint,1.);
  vec2 st=q.xy/max(q.w,.0001)+wave;
  float mask=smoothstep(.0,.052,.5-max(abs(st.x-.5),abs(st.y-.5)));
  vec3 capture=textureLod(street,clamp(st,.002,.998),0.).rgb;
  vec2 separation=normalize(n.xz+vec2(.0001))*.0016*(1.-side);
  vec3 second=textureLod(street,clamp(st+separation,.002,.998),0.).rgb;
  ambient=mix(ambient,mix(capture,second,.127),weight*mask);
 }
 float deposits=smoothstep(.86,1.,cloudy.x+cloudy.y*.164)*.064;
 float opacity=.234+.486*sheen+.117*seal+.441*running+deposits+.291*sidewall;
 opacity*=1.-.41*nearSurface*side;
 opacity+=.079*weight*(1.-nearSurface)+.192*bevel;
 float coverage=smoothstep(.19,1.36,tall);
 vec3 srfc=mix(dye*.442,ambient*vec3(.829,.957,.985),.52+.399*sheen+.244*weight);
 srfc=mix(srfc,vec3(.019,.085,.075),clamp(.17*seal+.5*sidewall,0.,.77));
 srfc+=vec3(.161,.208,.201)*bevel*(1.-.83*dusk)+vec3(.029,.049,.043)*sidewall;
 srfc+=vec3(.28,.361,.425)*beads.w+vec3(.038,.063,.071)*beads.z;
 srfc*=1.-.27*beads.y;
 float mist=1.-exp(-depth*depth*mix(.000045,.000121,wet));
 srfc=mix(srfc,mix(vec3(.69,.613,.482),vec3(.022,.048,.095),dusk),mist);
 gl_FragColor=vec4(srfc,clamp(opacity*(.866+.214*coverage)*mix(1.,.756,dusk),.084,.85));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;
export function shopGlass(ground:Ground,compact:boolean,wet:{value:number},dusk:{value:number},grain:T.Texture){
 const opposite={value:new T.Matrix4()};
 const facade={value:new T.Vector4()};
 const strength={value:0},time={value:0};
 const mask=new T.PlaneGeometry();
 const view=new Reflector(mask,{textureWidth:compact?392:760,textureHeight:compact?249:471,clipBias:.00009,multisample:0});
 const street={value:view.getRenderTarget().texture};
 const mat=new T.ShaderMaterial({
  uniforms:{time,wet,dusk,opposite,facade,street,strength,noiseMap:{value:grain}},
  vertexShader:glassVertex,fragmentShader:glassFragment,transparent:true,depthWrite:false,side:T.FrontSide
 });
 const panes=ground.pieces.filter(o=>{
  const p=o.part;
  return p.surface==='glass'&&!p.opaque&&!p.automobile&&p.carrier===undefined&&p.h>=.89&&p.w>=.526&&p.d<=.32&&!p.rx&&!p.rz&&(!p.shape||p.shape==='box');
 }).map(o=>{
  const {x,y,z,ry=0}=o.part;
  return {o,normal:new T.Vector3(Math.sin(ry),0,Math.cos(ry)),point:new T.Vector3(x,y,z)};
 });
 const facing=new T.Vector3(),offset=new T.Vector3(),point=new T.Vector3(),normal=new T.Vector3(),lastPoint=new T.Vector3(),lastAim=new T.Vector3();
 const plus=new T.Vector3(0,0,1);
 const inverse=new T.Matrix4();
 const shell=new T.Group();
 let then=-10,revision=-1,intensity=0;
 function update(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,seconds:number,quality:boolean){
  time.value=seconds;
  camera.getWorldDirection(facing);
  let best=-1;
  let next:typeof panes[number]|undefined;
  const reach=compact?13:18;
  for(const entry of panes){
   if(entry.o.dead)continue;
   offset.subVectors(entry.point,camera.position);
   const length=offset.lengthSq();
   if(length>reach**2||length<.01)continue;
   offset.normalize();
   const front=facing.dot(offset);
   if(front<.37)continue;
   const cosine=Math.abs(offset.dot(entry.normal));
   if(cosine<.083)continue;
   const priority=(front-.37)*(.47+cosine*.53)/(1+.105*length);
   if(priority>best){next=entry;best=priority}
  }
  if(!next){intensity*=.61;strength.value=intensity;return}
  normal.copy(next.normal);
  if(offset.subVectors(camera.position,next.point).dot(normal)<0)normal.negate();
  point.copy(next.point).addScaledVector(normal,next.o.part.d*.5);
  const height=-point.dot(normal);
  const old=facade.value;
  const planeChanged=Math.abs(old.w-height)>.163||old.x*normal.x+old.z*normal.z<.999;
  const cameraMoved=lastPoint.distanceToSquared(camera.position)>.0001||lastAim.dot(facing)<.999842;
  const gap=cameraMoved||ground.revision!==revision?(quality?(compact?.084:.034):.138):compact?.187:.081;
  if(planeChanged||seconds-then>gap){
   view.position.copy(point);
   view.quaternion.setFromUnitVectors(plus,normal);
   view.updateMatrixWorld(true);
   const virtual=view.getReflectionCamera(camera);
   virtual.layers.set(reflectionLayer);
   // No mesh sampled by this pass reads the target it writes into.
   view.onBeforeRender(renderer,scene,camera,mask,view.material as T.Material,shell);
   const matrix=(view.material as T.ShaderMaterial).uniforms.textureMatrix.value as T.Matrix4;
   opposite.value.multiplyMatrices(matrix,inverse.copy(view.matrixWorld).invert());
   facade.value.set(normal.x,normal.y,normal.z,height);
   then=seconds;
   lastPoint.copy(camera.position);lastAim.copy(facing);revision=ground.revision;
  }
  const target=1.-T.MathUtils.smoothstep(camera.position.distanceTo(next.point),reach*.607,reach);
  intensity=planeChanged?.54*target:Math.min(target,intensity+.15);
  strength.value=intensity;
 }
 return {material:mat,update,dispose(){mat.dispose();view.dispose();mask.dispose()}};
}
