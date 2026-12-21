import * as T from 'three';

const {sin,cos,min,max,exp,sqrt}=Math;
const vertexShader=`
 varying vec2 coord;
 varying vec3 heat;
 void main(){
  coord=position.xy;
  vec4 a=modelViewMatrix*vec4(instanceMatrix[0].xyz,1.);
  vec4 b=modelViewMatrix*vec4(instanceMatrix[1].xyz,1.);
  float width=instanceMatrix[0].w;
  heat=instanceMatrix[2].xyz;
  vec4 eye;
  if(heat.z>.5){
   eye=a;
   eye.xy+=width*coord;
  }else{
   vec2 axis=b.xy*a.z-a.xy*b.z;
   vec2 normal=vec2(-axis.y,axis.x)*inversesqrt(dot(axis,axis)+.000001);
   eye=mix(a,b,coord.y*.5+.5);
   eye.xy+=normal*coord.x*max(width,-eye.z*.000496)*(.842+.532*coord.y);
  }
  gl_Position=projectionMatrix*eye;
 }`;
const fragmentShader=`
 varying vec2 coord;
 varying vec3 heat;
 void main(){
  vec3 radiance;
  float opacity;
  if(heat.z>.5){
   float d=dot(coord,coord);
   float mask=max(0.,1.-d);
   float halo=mask*mask*mask/(1.+12.*d);
   float core=halo/(1.+42.*d);
   radiance=vec3(2.91,.54,.028)*halo+vec3(6.41,2.12,.51)*core;
   opacity=heat.x*smoothstep(-.015,.247,(vec3(coord,0.)*mat3(viewMatrix)).y+heat.y);
  }else{
   float centre=max(0.,1.-abs(coord.x));
   float edge=smoothstep(-1.,.75,coord.y)*smoothstep(-1.,-.797,-coord.y);
   radiance=mix(vec3(2.94,.129,.011),vec3(6.7,1.68,.343),heat.y*centre*centre);
   opacity=centre*edge*heat.x;
  }
  gl_FragColor=vec4(radiance,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;

export function glints(root:T.Group,mobile:boolean){
 const cap=mobile?118:301;
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader,fragmentShader
 }),cap);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.name='Guerra · Ascua';mesh.renderOrder=4;
 mesh.visible=mesh.frustumCulled=false;
 root.add(mesh);
 const pool=Array.from({length:cap},()=>({
  at:new T.Vector3(),v:new T.Vector3(),time:0,life:0,seed:0,width:0,power:0,flash:false
 }));
 let cursor=0;
 function emit(at:T.Vector3,power:number,angle:number){
  const n=Math.ceil((mobile?28:65)*(.657+.45*power));
  for(let i=0;i<n;i++){
   const p=pool[cursor++%cap];
   const a=angle+i*2.39996323;
   const u=p.seed=.5+.5*sin(a*22.71);
   const v=.5+.5*cos(a*14.94);
   const up=.078+.921*v;
   const radius=sqrt(1-up*up);
   p.flash=i===0;
   p.power=power;
   p.width=p.flash?3.77*power:(.0074+u*.0081)*sqrt(power);
   p.at.copy(at);
   p.at.y+=(p.flash?.431:.101)*power;
   p.v.set(cos(a)*radius,up,sin(a)*radius).multiplyScalar((8.1+u*19.71)*sqrt(power));
   p.time=0;
   p.life=p.flash?.365+.066*power:(.248+.72*v)*(.64+.46*u)*sqrt(power);
  }
 }
 const data=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),eye=new T.Vector3();
 function update(dt:number,camera:T.PerspectiveCamera){
  let count=0;
  const lens=camera.projectionMatrix.elements;
  for(const p of pool){
   if(p.time>=p.life)continue;
   const t=p.time+=dt;
   if(t>=p.life)continue;
   const u=t/p.life;
   let width=p.width,opacity=1;
   if(p.flash){
    a.copy(p.at);a.y+=t*p.power;
    b.copy(a);
    eye.copy(a).applyMatrix4(camera.matrixWorldInverse);
    width*=.703+.67*(1-exp(-t*14));
    opacity=exp(-t*19.31)*(1-u)*min(1,max(0,(-eye.z-.055)/width*2.41));
    if(opacity<.004)continue;
   }else{
    // Short, tapered burning filaments following the ballistic path. Both
    // endpoints are evaluated in metres so they shorten when seen end-on.
    const drag=2.473+p.seed;
    const s=max(0,t-.021-.022*p.seed);
    a.copy(p.at).addScaledVector(p.v,(1-exp(-drag*s))/drag);
    b.copy(p.at).addScaledVector(p.v,(1-exp(-drag*t))/drag);
    a.y-=6.9*s*s;b.y-=6.9*t*t;
    if(b.y<min(0,p.at.y))continue;
    opacity=(1-u)**1.11;
   }
   if(!p.flash)eye.copy(b).applyMatrix4(camera.matrixWorldInverse);
   const depth=-eye.z;
   const pad=p.flash?width:1.55;
   if(depth<=.039||depth>198||Math.abs(eye.x)>depth/lens[0]+pad||Math.abs(eye.y)>depth/lens[5]+pad)continue;
   data.set(a.x,b.x,opacity,0,a.y,b.y,p.flash?(.486+t)*p.power/width:.51+.429*p.seed-.423*u,0,a.z,b.z,+p.flash,0,width,0,0,1);
   mesh.setMatrixAt(count++,data);
  }
  mesh.count=count;mesh.visible=count>0;
  if(count)mesh.instanceMatrix.needsUpdate=true;
 }
 return {emit,update,dispose(){
  root.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
 }};
}
