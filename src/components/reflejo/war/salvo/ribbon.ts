import * as T from 'three';

// Two streams: hot cores add light, smoke attenuates what is behind it.
// Widths are in world metres. Expand in view space after clipping each
// segment against the eye plane, including shots fired by the camera.
const vertex=`
attribute vec4 tail;
attribute vec4 nose;
attribute vec4 pigment;
attribute vec4 state;
varying vec2 coord;
varying vec4 shade;
varying vec3 effect;
void main(){
 vec3 a=(viewMatrix*vec4(tail.xyz,1.)).xyz;
 vec3 b=(viewMatrix*vec4(nose.xyz,1.)).xyz;
 float nearZ=-.064;
 if(a.z>nearZ&&b.z>nearZ){
  gl_Position=vec4(0.,0.,2.,1.);
  return;
 }
 if(a.z>nearZ)a=mix(a,b,(nearZ-a.z)/(b.z-a.z));
 if(b.z>nearZ)b=mix(b,a,(nearZ-b.z)/(a.z-b.z));
 coord=position.xy;
 shade=pigment;
 effect=state.xyz;
 float t=.5+.5*position.x;
 vec3 p=mix(a,b,t);
 float z=-p.z;
 #ifdef VAPOUR
  float size=min(tail.w,z*.133);
  if(state.w>0.){
   vec2 axis=b.xy*(-a.z)-a.xy*(-b.z);
   float norm=length(axis);
   axis=norm>.000001?axis/norm:vec2(1.,0.);
   p.xy+=size*(axis*coord.x+vec2(-axis.y,axis.x)*coord.y);
  }else{
   vec2 rot=vec2(cos(state.y),sin(state.y));
   p.xy+=mat2(rot.x,rot.y,-rot.y,rot.x)*coord*size;
  }
  shade.a*=smoothstep(.3,1.65,z);
 #else
  vec2 delta=b.xy*(-a.z)-a.xy*(-b.z);
  float span=length(delta);
  vec2 along=span>.000001?delta/span:vec2(1.,0.);
  vec2 across=vec2(-along.y,along.x);
  float width=mix(tail.w,nose.w,t);
  float halfWidth=max(width,z*state.w);
  p.xy+=halfWidth*(position.y*across+position.x*along);
  shade.a*=clamp(width/halfWidth,.39,1.)*smoothstep(.06,.32,z);
 #endif
 shade.a*=1.-smoothstep(165.,370.,z);
 gl_Position=projectionMatrix*vec4(p,1.);
}`;
const fragment=`
varying vec2 coord;
varying vec4 shade;
varying vec3 effect;
#ifdef VAPOUR
 uniform sampler2D soot;
#endif
void main(){
 vec2 q=coord;
 float r=dot(q,q);
 float disc=max(0.,1.-r);
 vec3 colour=shade.rgb;
 float alpha=shade.a;
 #ifdef VAPOUR
  vec2 seed=vec2(effect.z,effect.z*.37);
  vec2 a=q*.39+seed+vec2(.041,.15)*effect.x;
  vec2 billow=texture2D(soot,a).rg-.5;
  float fuel=texture2D(soot,a*.71+.31*billow+seed).r;
  float plume=smoothstep(.15,.83,disc*.59+fuel*.75-.19);
  alpha*=plume*disc*(.6+.64*fuel);
  colour*=.78+.49*fuel+.26*q.y;
 #else
  if(effect.x<.5){
   float edge=1.-abs(q.y);
   float path=smoothstep(-1.,-.28,q.x)*(1.-smoothstep(.8,1.,q.x));
   float core=smoothstep(.78,1.,edge);
   float light=(.39*edge*edge+core*.94)*path;
   colour=mix(colour,vec3(3.2,2.4,1.8),core*.53);
   alpha*=light;
  }else{
   float axis=abs(q.x*q.y);
   float star=disc*disc/(1.+217.*axis);
   float glow=disc*disc*disc;
   alpha*=glow*.84+star*effect.y;
   colour+=vec3(1.,.73,.37)*glow;
  }
 #endif
 gl_FragColor=vec4(colour,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// Tileable, multi-frequency turbulence. Both channels are independent so
// the second sample can displace the first without a visible grid.
function turbulence(){
 const n=64,data=new Uint8Array(n*n*2);
 let seed=3819;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let c=0;c<2;c++){
  const out=new Float32Array(n*n);
  for(let size=4;size<=32;size*=2){
   const grid=Float32Array.from({length:size*size},random);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*size/n,v=y*size/n;
    const i=Math.floor(u),j=Math.floor(v),right=(i+1)%size,next=(j+1)%size;
    const s=T.MathUtils.smoothstep(u-i,0,1),t=T.MathUtils.smoothstep(v-j,0,1);
    const top=grid[j*size+i]*(1-s)+grid[j*size+right]*s;
    const base=grid[next*size+i]*(1-s)+grid[next*size+right]*s;
    out[y*n+x]+=(top*(1-t)+base*t)*2.12/size;
   }
  }
  for(let i=0;i<out.length;i++)data[i*2+c]=255*out[i];
 }
 const map=new T.DataTexture(data,n,n,T.RGFormat);
 map.generateMipmaps=true;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
 return map;
}

export function ribbons(root:T.Group,count:number,smoke:boolean){
 const shape=new T.InstancedBufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 shape.setIndex([0,1,2,0,2,3]);
 shape.instanceCount=0;
 function stream(name:string){
  const field=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage);
  shape.setAttribute(name,field);return field;
 }
 const tail=stream('tail'),nose=stream('nose'),pigment=stream('pigment'),state=stream('state');
 const map=smoke?turbulence():null;
 const material=new T.ShaderMaterial({
  uniforms:map?{soot:{value:map}}:{},defines:smoke?{VAPOUR:1}:{},
  transparent:true,depthTest:true,depthWrite:false,
  blending:smoke?T.NormalBlending:T.AdditiveBlending,vertexShader:vertex,fragmentShader:fragment
 });
 const mesh=new T.Mesh(shape,material);
 mesh.frustumCulled=mesh.visible=false;
 mesh.name=smoke?'Guerra · estelas':'Guerra · trazadoras';
 mesh.renderOrder=smoke?3:4;
 root.add(mesh);
 return {
  begin(){shape.instanceCount=0},
  draw(a:T.Vector3,b:T.Vector3,r1:number,r2:number,colour:T.Color,alpha:number,x:number,y:number,z=0,width=0){
   if(shape.instanceCount>=count||alpha<=.001)return;
   const i=shape.instanceCount++;
   tail.setXYZW(i,a.x,a.y,a.z,r1);
   nose.setXYZW(i,b.x,b.y,b.z,r2);
   pigment.setXYZW(i,colour.r,colour.g,colour.b,alpha);
   state.setXYZW(i,x,y,z,width);
  },
  end(){
   mesh.visible=shape.instanceCount>0;
   if(mesh.visible)for(const attr of [tail,nose,pigment,state]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,4*shape.instanceCount);attr.needsUpdate=true;
   }
  },
  dispose(){root.remove(mesh);shape.dispose();material.dispose();map?.dispose()}
 };
}
