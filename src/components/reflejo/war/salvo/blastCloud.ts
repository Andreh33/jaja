import * as T from 'three';

const {sin,cos,min,max,exp,sqrt}=Math;
const eye=new T.Vector3();

function field(){
 // Wrapped trilinear value noise sampled on the moving, spherical surface
 // of each lobe. The tiny volume is shared by the plume and the base dust.
 const side=32;
 const data=new Uint8Array(side**3);
 let n=8461927;
 for(let i=0;i<data.length;i++){
  n=(Math.imul(n,1664525)+1013904223)|0;
  data[i]=n>>>24;
 }
 const noise=new T.Data3DTexture(data,side,side,side);
 noise.format=T.RedFormat;
 noise.minFilter=noise.magFilter=T.LinearFilter;
 noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;
 noise.needsUpdate=true;
 return noise;
}

const vertexShader=`
 attribute vec4 lobe;
 attribute vec4 weight;
 attribute vec3 drift;
 attribute vec4 expansion;
 varying vec2 coord;
 varying vec4 state;
 varying vec3 cell;
 void main(){
  coord=position.xy;
  state=weight;
  cell=drift;
  vec4 eye=modelViewMatrix*vec4(lobe.xyz,1.);
  vec2 impulse=(mat3(viewMatrix)*expansion.xyz).xy;
  vec2 xy=coord+impulse*dot(coord,impulse)*expansion.w;
  cell.z+=(vec3(xy,0.)*mat3(viewMatrix)).y;
  eye.xy+=xy*lobe.w;
  gl_Position=projectionMatrix*eye;
 }`;
const fragmentShader=`
 uniform highp sampler3D grit;
 varying vec2 coord;
 varying vec4 state;
 varying vec3 cell;
 float flow(vec3 p){return texture(grit,p).r-.5;}
 void main(){
  float r2=dot(coord,coord);
  if(r2>=1.)discard;
  float thick=sqrt(1.-r2);
  vec3 n=vec3(coord,thick)*mat3(viewMatrix);
  vec3 c=n*vec3(.098,.117,.098)+vec3(cell.x,-cell.y,cell.x*.367);
  float curl=flow(c);
  float detail=flow(c*2.83+curl*.19);
  float f=curl*.57+detail*.32;
  #ifdef LITE
   f+=flow(c*7.42+detail*.171)*.126;
  #else
   f+=flow(c*6.35+detail*.137)*.175;
   f+=flow(c*15.3+curl*.184)*.081;
  #endif
  float den=thick-.51+f*.79;
  float density=smoothstep(-.123,.351,den)*smoothstep(0.,.39,thick);
  float altitude=cell.z;
  density*=smoothstep(-.013,.32,altitude);
  float heat=state.y;
  // The light comes from inside while the outside cools to soot. A slight
  // upper rim remains sunlit after the incandescent front has broken up.
  float face=clamp(.38+.45*n.y-.19*n.x+.34*f,0.,1.);
  float rim=(1.-thick)*face;
  vec3 soot=mix(vec3(.026,.021,.022),vec3(.202,.183,.16),face*face+rim*.51);
  vec3 sand=mix(vec3(.175,.112,.072),vec3(.512,.397,.281),face+rim*.36);
  vec3 smoke=mix(soot,sand,state.z)*state.w;
  float fire=clamp(heat*(.653+.321*thick+1.23*f)-.154,0.,1.47);
  vec3 coal=vec3(2.17,.169,.005)*fire*fire;
  vec3 hot=vec3(1.368,.447,.032)*pow(fire,4.);
  hot+=vec3(2.11,1.34,.284)*smoothstep(1.29,1.47,fire);
  vec3 glow=(coal+hot)*(1.12-.29*n.y);
  float alpha=state.x*density;
  gl_FragColor=vec4(smoke+glow,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;

interface Lobe {
 origin:T.Vector3;
 pos:T.Vector3;
 seed:number;
 age:number;
 life:number;
 size:number;
 rise:number;
 dx:number;
 dz:number;
 scale:number;
 dust:boolean;
 jet:boolean;
 stretch:number;
 depth:number;
 radius:number;
 opacity:number;
 heat:number;
}
const farFirst=(a:Lobe,b:Lobe)=>b.depth-a.depth;

export function cloud(root:T.Group,mobile:boolean){
 const cap=mobile?72:144;
 const pool:Lobe[]=Array.from({length:cap},()=>({
  origin:new T.Vector3(),pos:new T.Vector3(),
  seed:0,age:0,life:0,size:0,rise:0,dx:0,dz:0,scale:0,dust:false,jet:false,stretch:0,
  depth:0,radius:0,opacity:0,heat:0
 }));
 const sorted:Lobe[]=[];
 const noise=field();
 const geometry=new T.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,2,3,0]);
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const attribute=(name:string,width:number)=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(width*cap),width);
  geometry.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
  return a;
 };
 const lobe=attribute('lobe',4),weight=attribute('weight',4),drift=attribute('drift',3);
 const expansion=attribute('expansion',4);
 const mat=new T.ShaderMaterial({
  uniforms:{grit:{value:noise}},defines:mobile?{LITE:1}:{},
  transparent:true,depthWrite:false,vertexShader,fragmentShader
 });
 const mesh=new T.Mesh(geometry,mat);
 mesh.name='Guerra · Convección';
 mesh.renderOrder=3;mesh.frustumCulled=mesh.visible=false;
 root.add(mesh);
 let cursor=0;
 function emit(at:T.Vector3,power:number,seed:number){
  const count=Math.ceil((mobile?9:17)*(.77+.27*power));
  const dust=Math.ceil((mobile?5:10)*(.72+.28*power));
  const tongues=mobile?4:8;
  // Emit the centre last so a burst of simultaneous explosions retires
  // the oldest fine dust before recycling any central lobes.
  for(let i=count+dust+tongues-1;i>=0;i--){
   const p=pool[cursor++%cap];
   const jet=p.jet=i>=count+dust;
   const ground=p.dust=!jet&&i>=count;
   const theta=seed+i*2.39996323;
   const u=p.seed=.5+.5*sin(theta*17.314);
   const v=.5+.5*cos(theta*(jet?13.957:12.862));
   const stem=i===0||i===1;
   const radius=jet?1.151+u*.728:ground?1.73+.89*u:stem?.193:.47+1.031*u;
   p.origin.copy(at);
   p.scale=power;
   p.dx=cos(theta)*radius;
   p.dz=sin(theta)*radius;
   p.size=ground?.53+.44*v:stem?1.276:.592+.497*v;
   p.rise=ground?.083+.22*v:stem?1.18+v:.365+1.329*v;
   p.age=ground?-.054*u:stem?0:-.134*u;
   p.life=ground?.93+.673*v:(2.71+2.18*u)*(.81+.24*power);
   // Narrow jets of entrained dust precede the slower rising centre.
   if(jet){
    p.size=.227+.162*v;
    p.rise=.418+1.81*v;
    p.age=-.024*v;
    p.life=.431+.537*u;
   }
  }
 }
 function update(dt:number,camera:T.PerspectiveCamera){
  const lens=camera.projectionMatrix.elements;
  sorted.length=0;
  for(const p of pool){
   if(p.age>=p.life)continue;
   const t=p.age+=dt;
   if(t<0||t>=p.life)continue;
   const u=t/p.life;
   const spread=1-exp(-t*(p.jet?11.2:p.dust?6.6:8.31));
   const rise=p.rise*(spread+t*(p.dust?.12:.408));
   const drift=p.dust?.138*t:t*(.428+.127*p.seed);
   const range=p.scale*(spread+.155*t);
   p.pos.set(p.origin.x+p.dx*range+drift,
    p.origin.y+p.scale*(.056+rise),
    p.origin.z+p.dz*range+.087*t*sin(1.75*t+6*p.seed));
   const r=p.radius=p.scale*p.size*(.275+.87*spread+.56*sqrt(u));
   eye.copy(p.pos).applyMatrix4(camera.matrixWorldInverse);
   const z=p.depth=-eye.z;
   if(z<max(.081,r*.624)||z>178||Math.abs(eye.x)>z/lens[0]+r||Math.abs(eye.y)>z/lens[5]+r)continue;
   const attenuation=min(1,(z/r-.624)*.88)*min(1,(178-z)/32);
   p.heat=p.dust?.577*exp(-t*6.48):1.39*exp(-t*(1.53+3.04*p.seed)/p.scale);
   p.opacity=(p.dust?.48:.815)*min(1,.24+t*23)*(1-u)**1.64*attenuation;
   p.stretch=p.jet?2.36*(1-u):0;
   if(p.jet)p.heat*=.629+.48*p.seed;
   if(p.opacity>.012)sorted.push(p);
  }
  sorted.sort(farFirst);
  let count=0,area=0;
  for(const p of sorted){
   // Budget in projected screen area, independent of pixel ratio. Thin
   // nearby wisps before spending the fill rate of multiple full screens.
   const projected=(p.radius/p.depth)**2*lens[0]*lens[5]*(1+p.stretch);
   const fade=min(1,max(0,((mobile?1.05:2.84)-area)/max(.001,projected)));
   if(fade<=.01)continue;
   area+=projected;
   const inv=p.jet?1/sqrt(p.dx*p.dx+p.rise*p.rise+p.dz*p.dz):0;
   expansion.setXYZW(count,p.dx*inv,p.rise*inv,p.dz*inv,p.stretch);
   lobe.setXYZW(count,p.pos.x,p.pos.y,p.pos.z,p.radius);
   weight.setXYZW(count,p.opacity*fade,p.heat,p.dust?1:0,.83+.38*p.seed);
   drift.setXYZ(count++,p.seed,p.age*(.096+.051*p.seed),(p.pos.y-p.origin.y+.038)/p.radius);
  }
  geometry.instanceCount=count;
  mesh.visible=count>0;
  if(count)expansion.needsUpdate=lobe.needsUpdate=weight.needsUpdate=drift.needsUpdate=true;
 }
 return {
  update,emit,
  dispose(){
   root.remove(mesh);geometry.dispose();mat.dispose();noise.dispose();
  }
 };
}
