import * as T from 'three';

// The scene stays at native resolution. Reconstruct only scalar occlusion
// and shafts from the lower-resolution depth guide. Nothing accumulates
// across frames, even with a fast mouse turn, a moving bridge or a cut.
const vertexShader=`
varying vec2 uv0;
void main(){
 uv0=position.xy*.5+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`;
const decode=`
varying vec2 uv0;
uniform sampler2D depthImage;
uniform vec4 lens;
uniform vec2 clipping;
uniform vec2 pixel;
float zAt(vec2 uv) {
 float d=textureLod(depthImage,uv,0.).r;
 return clipping.x/(clipping.y-d);
}
vec3 pointAt(vec2 uv){
 float z=zAt(uv);
 return z*vec3((uv*2.-1.+lens.zw)/lens.xy,-1.);
}
float weave(vec2 p){
 return fract(52.982*.999999*fract(dot(p,vec2(.06711056,.00583715))));
}
`;
const visibility=decode+`
#ifdef SUN_SHAFTS
uniform highp sampler2DShadow directSun;
uniform mat4 eyeToSun;
uniform vec3 sunVector;
uniform float aerial;
// March along the actual sightline. Each sample is compared against the
// current sun depth buffer so doors, moving leaves and breaches occlude light.
// Interleaving is spatial only. No temporal history is used in this pass.
float atmosphere(vec3 eyePoint){
 if(aerial<=.001)return 0.;
 float distanceToEye=length(eyePoint);
 if(distanceToEye<.75)return 0.;
 vec3 ray=eyePoint/distanceToEye;
 float span=min(32.7,distanceToEye-.157);
 vec3 start=eyeToSun[3].xyz;
 vec3 stepRay=mat3(eyeToSun)*ray;
 float sunward=clamp(dot(ray,sunVector),.0,1.);
 float phase=.081+.546*pow(sunward,3.)+.821*pow(sunward,29.);
 float strata=weave(gl_FragCoord.xy+vec2(4.,1.));
 float density=0.;
 float obstruction=0.;
 for(int i=0;i<STEPS;i++){
  float t=(float(i)+strata)/float(STEPS);
  float dist=span*t;
  vec3 q=start+stepRay*dist;
  float border=max(abs(q.x-.5),abs(q.y-.5));
  float lit=texture(directSun,q-vec3(0.,0.,.000183));
  float visible=mix(lit,.54,smoothstep(.429,.496,border));
  float haze=(1.-dist*.0188)*smoothstep(.15,1.67,dist);
  density+=visible*haze;
  obstruction+=(1.-visible)*haze;
 }
 float contrast=smoothstep(.04,.44,obstruction/float(STEPS));
 float veil=(1.-.84*smoothstep(29.,103.,distanceToEye))*(1.-.4*smoothstep(25.,57.,distanceToEye));
 float crossLight=contrast*(.36+.84*sunward);
 return min(density*(1./float(STEPS))*min(span,25.)*.0241*(phase+crossLight)*aerial*veil,.77);
}
#endif
void main(){
 vec3 p=pointAt(uv0);
 float range=-p.z;
 #ifdef SUN_SHAFTS
 float scattering=atmosphere(p);
 #else
 float scattering=0.;
 #endif
 // A logarithmic guide keeps the bilateral comparison accurate even on
 // devices with 8-bit colour attachments.
 float guide=clamp(.5+.124*log2(range*.15),0.,1.);
 #ifdef HANDHELD
  const float horizonEnd=39.;
  const float horizonStart=16.;
 #else
  const float horizonEnd=74.;
  const float horizonStart=27.;
 #endif
 if(range>=horizonEnd||range<.119){
   gl_FragColor=vec4(1.,guide,scattering,1.);
   return;
 }
 vec3 l=p-pointAt(uv0-vec2(pixel.x,0.));
 vec3 r=pointAt(uv0+vec2(pixel.x,0.))-p;
 vec3 b=p-pointAt(uv0-vec2(0.,pixel.y));
 vec3 t=pointAt(uv0+vec2(0.,pixel.y))-p;
 vec3 norm=cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t);
 vec3 n=norm*inversesqrt(max(1.e-21,dot(norm,norm)));
 float radius=clamp(.14+.086*range,.139,1.34);
 float px=min(.175/pixel.y,radius*lens.y*.5/(range*pixel.y));
 float angle=6.283185307*weave(gl_FragCoord.xy);
 vec2 dir=vec2(cos(angle),sin(angle));
 float sum=0.;
 float jitter=.83+.27*weave(gl_FragCoord.yx);
 float offset=.0023+.0019*range;
 for(int k=0;k<TAPS;k++){
  float f=(float(k)+.589)/float(TAPS);
  float span=max(1.6,px*max(.037,f*f)*jitter);
  vec2 q=uv0+pixel*floor(span*dir+.5);
  vec3 v=pointAt(q)-p;
  float dd=dot(v,v);
  float horizon=max(0.,(dot(n,v)-offset)*inversesqrt(max(.0000001,dd))-.032);
  float power=clamp(1.-dd/(radius*radius),0.,1.);
  vec2 safe=step(abs(q-.5),vec2(.4999));
  sum+=horizon*power*safe.x*safe.y;
  dir=mat2(-.737368879,.675490294,-.675490294,-.737368879)*dir;
 }
 float occ=sum*(3.28/float(TAPS));
 occ*=1.-smoothstep(horizonStart,horizonEnd,range);
 gl_FragColor=vec4(exp(-occ),guide,scattering,1.);
}`;
const develop=decode+`
uniform sampler2D hdr;
uniform sampler2D contacts;
uniform vec2 size;
uniform float strength;
uniform float gain;
uniform float night;
uniform float printLight;
vec2 transmission(float guide){
 vec2 texel=1./size;
 vec2 base=floor(uv0*size-.5);
 vec2 delta=uv0*size-.5-base;
 float w=.0003,a=w,shaft=0.;
 for(int i=0;i<4;i++){
   vec2 shift=vec2(float(i%2),float(i/2));
   vec3 c=textureLod(contacts,(base+shift+.5)*texel,0.).rgb;
   vec2 dist=abs(shift-delta);
   float weight=(1.15-dist.x)*(1.15-dist.y);
   float deltaZ=84.*(c.g-guide);
   weight/=1.+deltaZ*deltaZ;
   w+=weight;a+=weight*c.r;shaft+=weight*c.b;
 }
 return vec2(a,shaft)/w;
}
void main(){
 vec3 colour=texture2D(hdr,uv0).rgb;
 float z=zAt(uv0);
 float guide=clamp(.5+.124*log2(z*.15),0.,1.);
 #ifdef HANDHELD
  // At the horizon the contact weight is already zero. One sample
  // preserves distant sunbeams without four depth-aware lookups per pixel.
  vec2 fields=z>=39.?vec2(1.,textureLod(contacts,uv0,0.).b):transmission(guide);
 #else
  vec2 fields=transmission(guide);
 #endif
 float ambient=z<74.?fields.r:1.;
 float luminance=dot(colour,vec3(.2126,.7152,.0722));
 float contact=clamp((1.-ambient)*strength,0.,.77);
 colour*=1.-contact*mix(vec3(.984,.938,.839),vec3(.842),smoothstep(.19,1.27,luminance));
 // Lift indirect exposure under the eaves without bleaching sunlit plaster.
 float shadow=1.-smoothstep(.0,.357,luminance);
 float shoulder=1.-smoothstep(.57,2.4,luminance);
 vec3 balance=mix(vec3(.984,1.016,1.039),vec3(1.,.992,.98),smoothstep(.045,.76,luminance));
 colour*=balance*gain*(1.+shadow*mix(.221,.082,night)*shoulder);
 colour=mix(vec3(dot(colour,vec3(.2126,.7152,.0722))),colour,.976+printLight*.024);
 float fog=fields.g;
 vec3 dust=mix(vec3(1.,.641,.362),vec3(.118,.179,.31),night);
 colour=colour*(1.-fog*.148)+dust*fog*(.439-.124*night);
 gl_FragColor=vec4(colour,1.);
 #include <tonemapping_fragment>
 vec2 radial=uv0-.5;
 float falloff=smoothstep(.04,.51,dot(radial,radial));
 gl_FragColor.rgb*=1.-(.114-.06*printLight)*falloff;
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(weave(gl_FragCoord.xy)-.5)/256.;
}`;
export type Develop=(scene:T.Scene,camera:T.PerspectiveCamera,interior?:boolean,night?:number,exposure?:number)=>void;

// The colour attachment and geometry always match the drawing buffer.
// Avoid a second full multisample colour/depth pair on dense touch screens.
export function lightBudget(compact:boolean,full:boolean,x:number,y:number,samples:number){
 const area=x*y;
 const scale=compact?(full?.465:.352):full?.822:.536;
 const limit=compact?(full?428000:256000):1730000;
 const ratio=Math.min(scale,Math.sqrt(limit/area));
 return {
  aa:area>(compact?493000:3780000)?0:samples,
  w:Math.max(2,Math.round(x*ratio)),h:Math.max(2,Math.round(y*ratio))
 };
}

export function photometry(renderer:T.WebGLRenderer,mobile:boolean){
 const gl=renderer.getContext() as WebGL2RenderingContext;
 const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??8;
 const direct:Develop=(scene,camera)=>renderer.render(scene,camera);
 // The ordinary forward renderer remains usable if float targets are missing.
 if(!renderer.extensions.has('EXT_color_buffer_float')||memory<3)return {
  draw:direct,quality(){},dispose(){},
  prepare(scene:T.Scene,camera:T.PerspectiveCamera){return renderer.compileAsync(scene,camera)}
 };
 const compact=mobile||memory<6;
 const depth=new T.DepthTexture(2,2,T.UnsignedIntType);
 const counts=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES) as Int32Array);
 const samples=counts.filter(x=>x<=4&&x>0).sort((a,b)=>a-b)[0]??0;
 const source=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples,depthTexture:depth,magFilter:T.LinearFilter,minFilter:T.LinearFilter});
 source.texture.name='Radiancia';
 const occlusion=new T.WebGLRenderTarget(2,2,{depthBuffer:false,format:T.RGBAFormat,type:T.UnsignedByteType,magFilter:T.NearestFilter,minFilter:T.NearestFilter});
 occlusion.texture.name='Oclusión por distancia';
 const size=new T.Vector2();
 const quad=new T.BufferGeometry();
 quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const uniforms={
  hdr:{value:source.texture},contacts:{value:occlusion.texture},depthImage:{value:depth},
  lens:{value:new T.Vector4()},clipping:{value:new T.Vector2()},
  pixel:{value:new T.Vector2()},size:{value:new T.Vector2()},
  directSun:{value:null as T.DepthTexture|null},eyeToSun:{value:new T.Matrix4()},sunVector:{value:new T.Vector3()},
  aerial:{value:0},
  strength:{value:1.28},gain:{value:1},night:{value:0},printLight:{value:0}
 };
 const props={uniforms,vertexShader,depthTest:false,depthWrite:false,blending:T.NoBlending};
 const defines:Record<string,number>=compact?{HANDHELD:1}:{};
 // A shadow sampler requires a comparison depth texture even when the
 // shader's runtime branch skips it. The showroom has no directional map.
 const guide={...props,fragmentShader:visibility,toneMapped:false};
 const contacts={...defines,TAPS:compact?8:17};
 const evaluate=new T.ShaderMaterial({...guide,defines:{...contacts,SUN_SHAFTS:1,STEPS:compact?7:23}});
 const indoor=new T.ShaderMaterial({...guide,defines:contacts});
 const finish=new T.ShaderMaterial({...props,defines,fragmentShader:develop});
 const panel=new T.Mesh(quad,evaluate);
 panel.frustumCulled=false;
 const presenter=new T.OrthographicCamera(-1,1,1,-1,0,1);
 let full=true,usable=true,verify=true;
 function valid(){
  return gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 }
 const draw:Develop=(scene,camera,interior=false,night=0,gain=1)=>{
  if(!usable||renderer.getRenderTarget())return direct(scene,camera);
  renderer.getDrawingBufferSize(size);
  const x=Math.max(2,size.x),y=Math.max(2,size.y);
  if(x!==source.width||y!==source.height)verify=true;
  const {aa,w,h}=lightBudget(compact,full,x,y,samples);
  if(source.samples!==aa){source.dispose();source.samples=aa;verify=true}
  source.setSize(x,y);
  occlusion.setSize(w,h);
  const mat=camera.projectionMatrix.elements;
  const near=camera.near,far=camera.far;
  uniforms.pixel.value.set(1/x,1/y);
  uniforms.size.value.set(w,h);
  uniforms.lens.value.set(mat[0],mat[5],mat[8],mat[9]);
  uniforms.clipping.value.set(near*far/(far-near),far/(far-near));
  uniforms.night.value=night;
  uniforms.gain.value=gain;
  uniforms.printLight.value=interior?1:0;
  uniforms.strength.value=interior?1.31:1.39;
  try{
   renderer.setRenderTarget(source);
   if(verify&&!valid())usable=false;
   if(usable){
    renderer.render(scene,camera);
    const key=interior?undefined:scene.children.find(o=>o instanceof T.DirectionalLight&&o.castShadow) as T.DirectionalLight|undefined;
    const texture=key?.shadow.map?.depthTexture;
    const available=texture?.compareFunction===T.LessEqualCompare;
    uniforms.directSun.value=available?texture:null;
    uniforms.aerial.value=0;
    if(key&&available){
     uniforms.eyeToSun.value.multiplyMatrices(key.shadow.matrix,camera.matrixWorld);
     uniforms.sunVector.value.subVectors(key.position,key.target.position).transformDirection(camera.matrixWorldInverse);
     const strength=T.MathUtils.clamp(key.intensity*.226,0,1);
     uniforms.aerial.value=compact?strength*T.MathUtils.smoothstep(strength,.013,.081):strength;
    }
    renderer.setRenderTarget(occlusion);
    if(verify&&!valid())usable=false;
    verify=false;
    if(usable){
     panel.material=available?evaluate:indoor;
     renderer.render(panel,presenter);
    }
   }
  }finally{renderer.setRenderTarget(null)}
  if(!usable)return direct(scene,camera);
  panel.material=finish;
  renderer.render(panel,presenter);
 };
 function prepare(scene:T.Scene,camera:T.PerspectiveCamera){
  const before=renderer.getRenderTarget();
  try{
   renderer.setRenderTarget(source);
   return renderer.compileAsync(scene,camera);
  }finally{renderer.setRenderTarget(before)}
 }
 return {draw,prepare,quality(value:boolean){full=value},dispose(){
  source.dispose();occlusion.dispose();evaluate.dispose();indoor.dispose();finish.dispose();quad.dispose();
 }};
}
