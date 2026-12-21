import * as T from 'three';

const {sin,cos,min,max,sqrt,exp}=Math;

// Asymmetric, chipped slivers. The broken faces are real triangles so their
// highlights turn with the tumbling pieces, independently of camera motion.
function chips(){
 const geometry=new T.OctahedronGeometry(1,0);
 const points=geometry.getAttribute('position');
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
  points.setXYZ(i,x+.227*y+.386*z,y*.627-.142*x,z*.319+.173*x);
 }
 geometry.computeVertexNormals();
 return geometry;
}
export function fragments(root:T.Group,mobile:boolean){
 const cap=mobile?32:87;
 const material=new T.ShaderMaterial({
  vertexShader:`
   varying vec3 pigment;
   void main(){
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    float lit=.273+.761*max(0.,dot(n,vec3(-.48,.813,.312)));
    pigment=instanceColor*(lit+vec3(.234,.119,.047));
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 pigment;
   void main(){
    gl_FragColor=vec4(pigment,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new T.InstancedMesh(chips(),material,cap);
 mesh.visible=mesh.frustumCulled=false;
 mesh.name='Guerra · Esquirlas';
 const color=new T.Color();
 mesh.setColorAt(0,color);
 mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 root.add(mesh);
 const pool=Array.from({length:cap},()=>({
  at:new T.Vector3(),v:new T.Vector3(),axis:new T.Vector3(),age:0,life:0,
  size:0,w:0,ash:0
 }));
 let cursor=0;
 function emit(at:T.Vector3,power:number,angle:number){
  const n=Math.ceil((mobile?9:21)*(.74+.31*power));
  for(let i=0;i<n;i++){
   const p=pool[cursor++%cap];
   const a=angle+i*2.39996323;
   const u=.5+.5*sin(a*22.159),v=.5+.5*cos(a*14.877);
   const up=.21+.721*v,radial=sqrt(1-up*up);
   p.at.copy(at);p.at.y+=.099;
   p.axis.set(sin(a),cos(a*3.47),cos(a)).normalize();
   p.v.set(cos(a)*radial,up,sin(a)*radial).multiplyScalar((4.7+u*9.4)*sqrt(power));
   p.w=6.17+23.4*v;
   p.ash=.067+.291*u;
   p.size=(.039+.086*(1-u))*sqrt(power);
   p.age=0;
   p.life=.53+v*.85;
  }
 }
 const mat=new T.Matrix4(),spin=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3();
 const eye=new T.Vector3();
 function update(dt:number,camera:T.PerspectiveCamera){
  const lens=camera.projectionMatrix.elements;
  let count=0;
  for(const p of pool){
   if(p.age>=p.life)continue;
   const t=p.age+=dt;
   if(t>=p.life)continue;
   const fade=min(1,(p.life-t)*5.51);
   pos.copy(p.at).addScaledVector(p.v,(1-exp(-t*.92))/.92);
   pos.y-=9.217*t*t;
   if(pos.y<min(0,p.at.y)-p.size)continue;
   eye.copy(pos).applyMatrix4(camera.matrixWorldInverse);
   const depth=-eye.z;
   if(depth<=.039||depth>117||Math.abs(eye.x)>depth/lens[0]+p.size||Math.abs(eye.y)>depth/lens[5]+p.size)continue;
   spin.setFromAxisAngle(p.axis,p.w*t);
   scale.setScalar(p.size*fade);
   mat.compose(pos,spin,scale);
   const glow=exp(-t*8.15)*max(0,p.ash-.153)*12.6;
   color.setRGB(p.ash+glow,p.ash*.823+glow*.297,p.ash*.615+glow*.044);
   mesh.setMatrixAt(count,mat);
   mesh.setColorAt(count++,color);
  }
  mesh.count=count;
  mesh.visible=count>0;
  if(count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true;
 }
 return {update,emit,dispose(){
  root.remove(mesh);mesh.geometry.dispose();material.dispose();mesh.dispose();
 }};
}
