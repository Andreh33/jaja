import * as T from 'three';
import type { GraphicsLevel } from './graphics';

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
uniform int taps;
uniform bool cinema;
uniform bool bounce;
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
float depthGuide(float z){
 // Include the dash and steering wheel in the 8K guide, not just the road.
 return clamp(cinema?.398+.09*log2(z):.5+.124*log2(z*.15),0.,1.);
}
`;
const visibility=decode+`
uniform sampler2D hdr;
vec4 packFields(float visibility,float guide,float scattering,float warmth){
 // Two 8-bit channels store fractional log depth without allocating a
 // floating-point guide. Quantise explicitly before the RGBA8 conversion.
 if(cinema){
  float g=guide*255.;
  return vec4(visibility,floor(g)/255.,scattering,fract(g));
 }
 return vec4(visibility,guide,scattering,clamp((128.+127.*warmth)/255.,0.,1.));
}
#ifdef SUN_SHAFTS
uniform highp sampler2DShadow directSun;
uniform mat4 eyeToSun;
uniform vec3 sunVector;
uniform float aerial;
uniform int steps;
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
 for(int i=0;i<steps;i++){
  float t=(float(i)+strata)/float(steps);
  float dist=span*t;
  vec3 q=start+stepRay*dist;
  float border=max(abs(q.x-.5),abs(q.y-.5));
  float lit=textureGrad(directSun,q-vec3(0.,0.,.000183),vec2(0.),vec2(0.));
  float visible=mix(lit,.54,smoothstep(.429,.496,border));
  float haze=(1.-dist*.0188)*smoothstep(.15,1.67,dist);
  density+=visible*haze;
  obstruction+=(1.-visible)*haze;
 }
 float contrast=smoothstep(.04,.44,obstruction/float(steps));
 float veil=(1.-.84*smoothstep(29.,103.,distanceToEye))*(1.-.4*smoothstep(25.,57.,distanceToEye));
 float crossLight=contrast*(.36+.84*sunward);
 return min(density*(1./float(steps))*min(span,25.)*.0241*(phase+crossLight)*aerial*veil,.77);
}
#endif
void main(){
 // The half-size guide sits between pairs of full-size depth texels.
 // Sample at an exact pixel centre and reconstruct the ray from that same
 // centre. On an oblique facade a nearest-sample tie used to flip sides
 // along a column, producing false vertical shadows across the whole wall.
 vec2 sourceUV=(floor(uv0/pixel+.0008)+.5)*pixel;
 vec3 p=pointAt(sourceUV);
 float range=-p.z;
 #ifdef SUN_SHAFTS
 float scattering=atmosphere(p);
 #else
 float scattering=0.;
 #endif
 // A logarithmic guide keeps the bilateral comparison accurate even on
 // devices with 8-bit colour attachments.
 float guide=depthGuide(range);
 #ifdef HANDHELD
  const float horizonEnd=39.;
  const float horizonStart=16.;
 #else
  const float horizonEnd=74.;
  const float horizonStart=27.;
 #endif
 if(range>=horizonEnd||range<.119){
   gl_FragColor=packFields(1.,guide,scattering,0.);
   return;
 }
 // At twice the linear resolution a one-pixel baseline amplifies depth
 // quantisation on grazing surfaces. Keep the 4K world-space baseline.
 vec2 stride=pixel*(cinema?2.:1.);
 vec3 l=p-pointAt(sourceUV-vec2(stride.x,0.));
 vec3 r=pointAt(sourceUV+vec2(stride.x,0.))-p;
 vec3 b=p-pointAt(sourceUV-vec2(0.,stride.y));
 vec3 t=pointAt(sourceUV+vec2(0.,stride.y))-p;
 vec3 norm=cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t);
 vec3 n=norm*inversesqrt(max(1.e-21,dot(norm,norm)));
 float radius=clamp(.14+.086*range,.139,1.34);
 float px=min(.175/pixel.y,radius*lens.y*.5/(range*pixel.y));
 float angle=6.283185307*weave(gl_FragCoord.xy);
 vec2 dir=vec2(cos(angle),sin(angle));
 float sum=0.,bleed=0.;
 // Sample reflected colour on the existing depth spiral. Keep one signed
 // warm/cool component in the spare byte of the guide. No temporal history.
 bool gather=bounce&&range<18.;
 float jitter=.83+.27*weave(gl_FragCoord.yx);
 float offset=cinema?.0016+.0014*range:.0023+.0019*range;
 float minSpan=cinema?.019:.037;
 for(int k=0;k<taps;k++){
  float f=(float(k)+.589)/float(taps);
  float span=max(1.6,px*max(minSpan,f*f)*jitter);
  vec2 q=sourceUV+pixel*floor(span*dir+.5);
  vec3 v=pointAt(q)-p;
  float dd=dot(v,v);
  float horizon=max(0.,(dot(n,v)-offset)*inversesqrt(max(.0000001,dd))-.032);
  float power=clamp(1.-dd/(radius*radius),0.,1.);
  vec2 safe=step(abs(q-.5),vec2(.4999));
  float hit=horizon*power*safe.x*safe.y;
  sum+=hit;
  if(gather&&k%3==1&&hit>.001){
   vec3 lit=textureLod(hdr,q,0.).rgb;
   float energy=(lit.r-lit.b)/(.19+dot(lit,vec3(.48,.32,.2)));
   bleed+=hit*clamp(energy,-.95,.95);
  }
  dir=mat2(-.737368879,.675490294,-.675490294,-.737368879)*dir;
 }
 float occ=sum*(3.28/float(taps));
 occ*=1.-smoothstep(horizonStart,horizonEnd,range);
  float bounceTint=bleed*(11./float(taps))*(1.-smoothstep(8.,18.,range));
 gl_FragColor=packFields(exp(-occ),guide,scattering,bounceTint);
}`;
const develop=decode+`
uniform sampler2D hdr;
uniform sampler2D contacts;
uniform vec2 size;
uniform float strength;
uniform float gain;
uniform float night;
uniform float printLight;
uniform float localDetail;
vec3 transmission(float guide){
 vec2 texel=1./size;
 vec2 base=floor(uv0*size-.5);
 vec2 delta=uv0*size-.5-base;
 // At 8K, allow a little extra depth variation on sloping roads but
 // reject unrelated surfaces completely at silhouettes, even if none
 // of the four guide samples belong to the foreground (thin railings).
 float tolerance=cinema?.0028+min(.006,fwidth(guide)*texel.y/pixel.y):1.;
 // A missing foreground sample at a thin outline should resolve to
 // unoccluded light. Otherwise a distant wall stains wires and hair.
 float w=cinema?.006:.0012,a=w,shaft=0.,warmth=0.;
 for(int i=0;i<4;i++){
   vec2 shift=vec2(float(i%2),float(i/2));
   vec4 c=textureLod(contacts,(base+shift+.5)*texel,0.);
   vec2 dist=abs(shift-delta);
   float weight=(1.15-dist.x)*(1.15-dist.y);
   if(cinema){
    float gap=abs(c.g+c.a/255.-guide);
    weight*=1.-smoothstep(.5*tolerance,2.*tolerance,gap);
   }else{
    float deltaZ=84.*(c.g-guide);
    weight/=1.+deltaZ*deltaZ;
    #ifndef HANDHELD
     weight*=1.-smoothstep(2.4,6.1,abs(deltaZ));
    #endif
    if(bounce)warmth+=weight*(c.a*255.-128.)/127.;
   }
   w+=weight;a+=weight*c.r;shaft+=weight*c.b;
 }
 return vec3(a,shaft,warmth)/w;
}
void main(){
 vec3 colour=texture2D(hdr,uv0).rgb;
 const vec3 luma=vec3(.2126,.7152,.0722);
 #ifdef HANDHELD
 // The mobile GPU already has four neighbouring luminances in its
 // fragment quad. Only fetch two colours on a visible diagonal. Keep
 // the low-memory fallback and the performance path single-sample.
 float value=dot(colour,luma);
 float mapped=value/(value+.23);
 vec2 grad=vec2(dFdx(mapped),dFdy(mapped));
 if(taps>=6&&localDetail==0.){
   float power=dot(grad,grad);
   float corner=abs(grad.x*grad.y);
   if(power>.031&&corner>.18*power){
     vec2 offset=vec2(-grad.y,grad.x)*(.765*inversesqrt(power))*pixel;
     vec3 nearA=textureLod(hdr,uv0-offset,0.).rgb;
     vec3 nearB=textureLod(hdr,uv0+offset,0.).rgb;
     vec3 delta=(nearA+nearB)*.5-colour;
     vec3 support=vec3(.128)+.82*colour;
     colour+=smoothstep(.031,.29,power)*.46*clamp(delta,-support,support);
   }
 }
 #endif
 // A bounded local contrast pass preserves texture grain without bright
 // fringes around silhouettes or emissive headlights.
 if(localDetail>0.){
  vec3 a=texture2D(hdr,uv0+vec2(pixel.x,0.)).rgb;
  vec3 b=texture2D(hdr,uv0-vec2(pixel.x,0.)).rgb;
  vec3 c=texture2D(hdr,uv0+vec2(0.,pixel.y)).rgb;
  vec3 d=texture2D(hdr,uv0-vec2(0.,pixel.y)).rgb;
  vec3 avg=(a+b+c+d)*.25;
  vec3 spread=max(max(a,b),max(c,d))-min(min(a,b),min(c,d));
  vec3 weight=1.-smoothstep(vec3(.09),vec3(.62),spread/(.15+avg));
  vec3 limit=.22*max(colour,vec3(0.));
  vec3 delta=clamp(colour-avg,-limit,limit);
  // Use the same four samples to smooth stair steps on diagonal edges.
  // Blend along the edge, leaving flat regions and straight trim sharp.
  // Estimate the tangent from compressed luminance. Directly using
  // raw HDR makes a single reflection outweigh the entire silhouette.
  vec4 y=vec4(dot(a,luma),dot(b,luma),dot(c,luma),dot(d,luma));
  y=y/(y+.207);
  vec2 slope=y.xz-y.yw;
  float power=dot(slope,slope);
  float diagonal=abs(slope.x*slope.y)/max(.00001,power);
  float edge=smoothstep(.004,.098,power)*smoothstep(.014,.336,diagonal);
  if(edge>.025){
   vec2 along=vec2(-slope.y,slope.x)*(.796*inversesqrt(power))*pixel;
   vec3 neg=textureLod(hdr,uv0-along,0.).rgb;
   vec3 pos=textureLod(hdr,uv0+along,0.).rgb;
   // Normalised weights preserve a bright filament rather than dragging
   // it across black trim. Never export an unbounded HDR value.
   float centre=dot(colour,luma);
   vec2 diff=abs(vec2(dot(neg,luma),dot(pos,luma))-centre);
   vec2 confidence=1./(1.+diff/(.25+centre));
   vec3 pair=(pos*confidence.y+neg*confidence.x)/(confidence.x+confidence.y+.00001);
   vec3 bound=.83*(.166+colour);
   colour+=.625*edge*clamp(pair-colour,-bound,bound);
  }
  colour+=weight*delta*localDetail*(1.-edge);
 }
 float luminance=dot(colour,vec3(.2126,.7152,.0722));
 float fog=0.;
 if(taps>0){
  float z=zAt(uv0);
  float guide=depthGuide(z);
  #ifdef HANDHELD
   // At the horizon the contact weight is already zero. One sample
   // preserves distant sunbeams without four depth-aware lookups per pixel.
   vec3 fields=z>=39.&&!cinema?vec3(1.,textureLod(contacts,uv0,0.).b,0.):transmission(guide);
  #else
   vec3 fields=transmission(guide);
  #endif
  float ambient=z<74.?fields.r:1.;
  float contact=clamp((1.-ambient)*strength,0.,.77);
  // Occlusion applies to diffuse light. Protect chrome and lamps from
  // being darkened as strongly as the panel or pavement beneath them.
  contact*=1.-.72*smoothstep(.64,2.4,luminance);
  colour*=1.-contact*mix(vec3(.984,.938,.839),vec3(.842),smoothstep(.19,1.27,luminance));
  // Bright plaster receives much less chromatic spill than deep corners.
  if(bounce){
   float room=1.-smoothstep(.15,.83,luminance);
   float tint=fields.b*room*min(1.,contact*3.);
   colour+=min(colour+.03,vec3(.35))*(vec3(.088,.025,-.054)*tint+.075*abs(tint));
  }
  fog=fields.g;
 }
 // Lift indirect exposure under the eaves without bleaching sunlit plaster.
 float shadow=1.-smoothstep(.0,.357,luminance);
 float shoulder=1.-smoothstep(.57,2.4,luminance);
 vec3 balance=mix(vec3(.971,1.005,1.053),vec3(1.,.997,.989),smoothstep(.045,.76,luminance));
 colour*=balance*gain*(1.+shadow*mix(.173,.082,night)*shoulder);
 colour=mix(vec3(dot(colour,vec3(.2126,.7152,.0722))),colour,1.019-printLight*.019);
 vec3 dust=mix(vec3(1.,.641,.362),vec3(.118,.179,.31),night);
 colour=colour*(1.-fog*.148)+dust*fog*(.439-.124*night);
 if(cinema||localDetail>.29){
  // Subtle cool fill outdoors, neutral fill in the showroom. Compress
  // only the brightest highlights before ACES, keeping RGB ratios.
  vec3 fill=mix(vec3(.016,.029,.045),vec3(.024),printLight);
  colour*=1.+fill*shadow*(1.-night*.63);
  float peak=max(colour.r,max(colour.g,colour.b));
  float excess=max(0.,peak-1.42);
  colour*=1.-(excess/max(1.42,peak))*(1.-1./(1.+.18*excess));
 }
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
export function lightBudget(compact:boolean,full:boolean,x:number,y:number,samples:number,effects:GraphicsLevel='ultra',detail=false,cinema=false){
 // Shrinking a previously used target releases its attachments. At this
 // level it stays unbound, so even the placeholder costs no GPU memory.
 if(effects==='performance')return {aa:0,w:2,h:2};
 const area=x*y;
 const balanced=effects==='balanced';
 const scale=balanced
  ?compact?(full?.34:.27):full?.5:.378
  :compact?(full?.465:.352):full?.822:.536;
 const limit=balanced
  ?compact?(full?224000:136000):(full?748000:392000)
  :compact?(full?428000:256000):1730000;
 // 8K uses only the existing full-size colour/depth pair. Keep the
 // RGBA8 guide below 12 MiB, even on an ultrawide display.
 const hd=detail&&!balanced;
 const cap=hd&&cinema&&full&&!compact?3110400:limit*(hd?1.42:1);
 const ratio=Math.min(scale,Math.sqrt(cap/area));
 return {
  aa:cinema||detail||balanced||area>(compact?493000:3780000)?0:samples,
  w:Math.max(2,Math.round(x*ratio)),h:Math.max(2,Math.round(y*ratio))
 };
}

export function photometry(renderer:T.WebGLRenderer,mobile:boolean,onCinemaFailure?:()=>void,light=false){
 const gl=renderer.getContext() as WebGL2RenderingContext;
 const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??8;
 const direct:Develop=(scene,camera)=>renderer.render(scene,camera);
 let effects:GraphicsLevel='ultra',verify=true,detail=false,cinema=false;
 let requested8K=false,blocked=false;
 function graphics(level:GraphicsLevel,high=false,at8K=false){
  detail=high;
  if(level!==effects||at8K!==requested8K)verify=true;
  if(!at8K)blocked=false;
  requested8K=at8K;
  cinema=high&&at8K&&level==='ultra';
  effects=level;
 }
 // The ordinary forward renderer remains usable if float targets are missing.
 if(light||!renderer.extensions.has('EXT_color_buffer_float')||memory<3)return {
  draw:direct,graphics,quality(){},releaseTargets(){},dispose(){},
  prepare(scene:T.Scene,camera:T.PerspectiveCamera){return light?Promise.resolve(scene):renderer.compileAsync(scene,camera)}
 };
 const compact=mobile||memory<6;
 const depth=new T.DepthTexture(2,2,T.UnsignedIntType);
 // A missing multisample count does not rule out a single-sample surface.
 let counts:number[]=[];
 try{counts=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)??[])}
 catch{ /* A rejected capability probe must not block first paint. */ }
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
  aerial:{value:0},taps:{value:0},steps:{value:0},cinema:{value:false},bounce:{value:false},
  localDetail:{value:0},strength:{value:1.28},gain:{value:1},night:{value:0},printLight:{value:0}
 };
 const props={uniforms,vertexShader,depthTest:false,depthWrite:false,blending:T.NoBlending};
 const defines:Record<string,number>=compact?{HANDHELD:1}:{};
 // A shadow sampler requires a comparison depth texture even when the
 // shader's runtime branch skips it. The showroom has no directional map.
 const guide={...props,fragmentShader:visibility,toneMapped:false};
 const evaluate=new T.ShaderMaterial({...guide,defines:{...defines,SUN_SHAFTS:1}});
 const indoor=new T.ShaderMaterial({...guide,defines});
 const finish=new T.ShaderMaterial({...props,defines,fragmentShader:develop});
 const panel=new T.Mesh(quad,evaluate);
 panel.frustumCulled=false;
 const presenter=new T.OrthographicCamera(-1,1,1,-1,0,1);
 let full=true,usable=true,guideUsable=true;
 function bind(target:T.WebGLRenderTarget){
  try{
   renderer.setRenderTarget(target);
   return !verify||gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  }catch(error){
   // Only contain allocation failures. Never mask a scene render error.
   if(!verify||(!mobile&&(!requested8K||!onCinemaFailure)))throw error;
   return false;
  }
 }
 const draw:Develop=(scene,camera,interior=false,night=0,gain=1)=>{
  if(!usable||blocked||renderer.getRenderTarget())return direct(scene,camera);
  renderer.getDrawingBufferSize(size);
  const x=Math.max(2,size.x),y=Math.max(2,size.y);
  const level=guideUsable?effects:'performance';
  const {aa,w,h}=lightBudget(compact,full,x,y,samples,level,detail,requested8K);
  const resized=x!==source.width||y!==source.height;
  if(resized||aa!==source.samples||w!==occlusion.width||h!==occlusion.height)verify=true;
  if(source.samples!==aa){
   if(!resized)source.dispose();
   source.samples=aa;
  }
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
  uniforms.cinema.value=cinema;
  // At 8K the alpha channel carries extra depth precision. Handheld and
  // adaptive recovery paths keep their lightweight depth-only pass.
  uniforms.bounce.value=full&&!cinema&&!compact&&level!=='performance';
  // Keep the handheld path light. Desktop Balanced can use the same
  // bounded diagonal filter as Ultra without allocating a history buffer.
  // Native Ultra also exceeds the MSAA budget on a 4K monitor. Resolve
  // diagonal edges in the existing pass without a second 4K attachment.
  // Profiles that still have MSAA need only restrained texture contrast.
  uniforms.localDetail.value=level==='performance'?0:cinema?.34:detail?.43:
   compact?0:level==='ultra'?(aa?.31:.41):.306;
  uniforms.printLight.value=interior?1:0;
  uniforms.strength.value=interior?1.31:1.46;
  // Keep the scene in linear HDR on every live profile. Switching all
  // scene materials to canvas output would compile a second set of shaders
  // and lose night grading and showroom exposure. Performance has one
  // colour fetch per pixel, no depth lookups, guide pass or MSAA resolve.
  const balanced=level==='balanced';
  const fine=cinema&&full&&!compact;
  uniforms.taps.value=level==='performance'?0:balanced?(compact?6:10):fine?26:detail?(compact?11:22):(compact?8:17);
  uniforms.steps.value=level==='performance'?0:balanced?(compact?4:12):fine?32:detail?(compact?11:28):(compact?7:23);
  uniforms.directSun.value=null;
  uniforms.aerial.value=0;
  try{
   if(!bind(source))usable=false;
   if(usable)renderer.render(scene,camera);
   if(usable&&uniforms.taps.value){
    const key=interior?undefined:scene.children.find(o=>o instanceof T.DirectionalLight&&o.castShadow) as T.DirectionalLight|undefined;
    const texture=key?.shadow.map?.depthTexture;
    const available=texture?.compareFunction===T.LessEqualCompare;
    uniforms.directSun.value=available?texture:null;
    if(key&&available){
     uniforms.eyeToSun.value.multiplyMatrices(key.shadow.matrix,camera.matrixWorld);
     uniforms.sunVector.value.subVectors(key.position,key.target.position).transformDirection(camera.matrixWorldInverse);
     const strength=T.MathUtils.clamp(key.intensity*.226,0,1);
     uniforms.aerial.value=compact?strength*T.MathUtils.smoothstep(strength,.013,.081):strength;
    }
    if(!bind(occlusion)){
     guideUsable=false;
     uniforms.taps.value=0;
     uniforms.steps.value=0;
     uniforms.directSun.value=null;
     uniforms.aerial.value=0;
    }else{
     panel.material=available?evaluate:indoor;
     renderer.render(panel,presenter);
    }
   }
   verify=false;
  }finally{renderer.setRenderTarget(null)}
  if(requested8K&&onCinemaFailure&&(!usable||!guideUsable)){
   // Release both allocations before the host shrinks its drawing
   // buffer. Do not retry every frame while the profile change is pending.
   blocked=true;
   source.setSize(2,2);
   occlusion.setSize(2,2);
   usable=guideUsable=verify=true;
   onCinemaFailure();
   return direct(scene,camera);
  }
  if(!usable){
   // Drop failed attachments before falling back to the default canvas.
   // Never retry the same allocation on every frame of a handheld session.
   source.setSize(2,2);
   occlusion.setSize(2,2);
   return direct(scene,camera);
  }
  uniforms.contacts.value=uniforms.taps.value?occlusion.texture:source.texture;
  panel.material=finish;
  renderer.render(panel,presenter);
 };
 function prepare(scene:T.Scene,camera:T.PerspectiveCamera){
  const before=renderer.getRenderTarget();
  try{
   renderer.setRenderTarget(source);
   // Prime both guide variants even when starting in performance mode.
   // All live level changes use uniforms on these same programs.
   const guides=new T.Mesh(quad,[evaluate,indoor]);
   return Promise.all([renderer.compileAsync(scene,camera),renderer.compileAsync(guides,presenter)])
    .then(([world])=>world);
  }finally{renderer.setRenderTarget(before)}
 }
 // Drop the old renderer's dispose listeners before the replacement WebGL
 // context can resize these same targets (for instance after rotation).
 function releaseTargets(){
  source.dispose();
  occlusion.dispose();
  verify=true;
 }
 return {draw,prepare,graphics,releaseTargets,quality(value:boolean){full=value},dispose(){
  source.dispose();occlusion.dispose();evaluate.dispose();indoor.dispose();finish.dispose();quad.dispose();
 }};
}
