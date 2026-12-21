import * as T from 'three';

// We keep the original multisampled image intact. Only the scalar occlusion
// is reconstructed at a lower resolution on mobile. Nothing accumulates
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
void main(){
 vec3 p=pointAt(uv0);
 float range=-p.z;
 // A logarithmic guide keeps the bilateral comparison accurate even on
 // devices with 8-bit colour attachments.
 float guide=clamp(.5+.124*log2(range*.15),0.,1.);
 if(range>=74.||range<.119){
   gl_FragColor=vec4(1.,guide,0.,1.);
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
 occ*=1.-smoothstep(27.,74.,range);
 gl_FragColor=vec4(exp(-occ),guide,0.,1.);
}`;
const develop=decode+`
uniform sampler2D hdr;
uniform sampler2D contacts;
uniform vec2 size;
uniform float strength;
uniform float gain;
uniform float night;
uniform float printLight;
float transmission(float guide){
 vec2 texel=1./size;
 vec2 base=floor(uv0*size-.5);
 vec2 delta=uv0*size-.5-base;
 float w=.0003,a=w;
 for(int i=0;i<4;i++){
   vec2 shift=vec2(float(i%2),float(i/2));
   vec2 c=textureLod(contacts,(base+shift+.5)*texel,0.).rg;
   vec2 dist=abs(shift-delta);
   float weight=(1.15-dist.x)*(1.15-dist.y);
   weight/=1.+pow(84.*abs(c.g-guide),2.);
   w+=weight;a+=weight*c.r;
 }
 return a/w;
}
void main(){
 vec3 colour=texture2D(hdr,uv0).rgb;
 float z=zAt(uv0);
 float guide=clamp(.5+.124*log2(z*.15),0.,1.);
 float ambient=z<74.?transmission(guide):1.;
 float luminance=dot(colour,vec3(.2126,.7152,.0722));
 float contact=clamp((1.-ambient)*strength,0.,.77);
 colour*=1.-contact*mix(vec3(.984,.938,.839),vec3(.842),smoothstep(.19,1.27,luminance));
 // Lift indirect exposure under the eaves without bleaching sunlit plaster.
 float shadow=1.-smoothstep(.0,.357,luminance);
 float shoulder=1.-smoothstep(.57,2.4,luminance);
 vec3 balance=mix(vec3(.984,1.016,1.039),vec3(1.,.992,.98),smoothstep(.045,.76,luminance));
 colour*=balance*gain*(1.+shadow*mix(.221,.082,night)*shoulder);
 colour=mix(vec3(dot(colour,vec3(.2126,.7152,.0722))),colour,.976+printLight*.024);
 gl_FragColor=vec4(colour,1.);
 #include <tonemapping_fragment>
 vec2 radial=uv0-.5;
 float falloff=smoothstep(.04,.51,dot(radial,radial));
 gl_FragColor.rgb*=1.-(.114-.06*printLight)*falloff;
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(weave(gl_FragCoord.xy)-.5)/256.;
}`;
export type Develop=(scene:T.Scene,camera:T.PerspectiveCamera,interior?:boolean,night?:number,exposure?:number)=>void;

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
 const occlusion=new T.WebGLRenderTarget(2,2,{depthBuffer:false,format:T.RGFormat,type:T.UnsignedByteType,magFilter:T.NearestFilter,minFilter:T.NearestFilter});
 occlusion.texture.name='Oclusión por distancia';
 const size=new T.Vector2();
 const quad=new T.BufferGeometry();
 quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const uniforms={
  hdr:{value:source.texture},contacts:{value:occlusion.texture},depthImage:{value:depth},
  lens:{value:new T.Vector4()},clipping:{value:new T.Vector2()},
  pixel:{value:new T.Vector2()},size:{value:new T.Vector2()},
  strength:{value:1.28},gain:{value:1},night:{value:0},printLight:{value:0}
 };
 const props={uniforms,vertexShader,depthTest:false,depthWrite:false,blending:T.NoBlending};
 const evaluate=new T.ShaderMaterial({...props,defines:{TAPS:compact?10:17},fragmentShader:visibility,toneMapped:false});
 const finish=new T.ShaderMaterial({...props,fragmentShader:develop});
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
  const scale=compact?(full?.603:.475):full?.822:.536;
  const w=Math.round(x*scale),h=Math.round(y*scale);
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
    renderer.setRenderTarget(occlusion);
    if(verify&&!valid())usable=false;
    verify=false;
    if(usable){
     panel.material=evaluate;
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
  source.dispose();occlusion.dispose();evaluate.dispose();finish.dispose();quad.dispose();
 }};
}