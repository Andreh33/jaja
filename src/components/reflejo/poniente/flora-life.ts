import * as T from 'three';

const {sin,cos,hypot,atan2}=Math;
const count=11;

// A swift's leading edge bows forward at the wrist, then sweeps back.
// In metres. +Z points from the fork of the tail to the beak.
function swift(){
 const positions:number[]=[],colours:number[]=[],indices:number[]=[];
 const colour=new T.Color();
 function point(x:number,y:number,z:number,tint:number){
  positions.push(x,y,z);
  colour.setHex(tint);
  colours.push(colour.r,colour.g,colour.b);
  return positions.length/3-1;
 }
 const ink=0x302a2b,slate=0x3e3a40,throat=0x958877;
 const back=point(0,.026,.008,slate),belly=point(0,-.021,.003,ink);
 const beak=point(0,0,.088,0x151314),chin=point(0,-.013,.064,throat),head=point(0,.017,.062,slate);
 const rump=point(0,.006,-.074,ink);
 for(const side of [-1,1]){
  const root=point(.021*side,0,.028,ink),hip=point(.012*side,0,-.057,slate);
  const brow=point(.013*side,0,.066,ink),tail=point(.04*side,-.009,-.124,ink);
  const elbow=point(.053*side,.007,.041,ink),wrist=point(.111*side,.016,.047,slate);
  const bow=point(.176*side,.017,.013,ink),tip=point(.253*side,-.003,-.077,ink);
  const inner=point(.128*side,.006,-.016,0x5b5148),edge=point(.061*side,-.003,-.025,slate);
  const start=indices.length;
  indices.push(
   head,brow,beak,chin,beak,brow,head,root,brow,chin,brow,root,
   head,back,root,chin,root,belly,root,back,hip,root,hip,belly,
   hip,back,rump,hip,rump,belly,hip,rump,tail,hip,tail,belly,
   root,hip,edge,root,edge,elbow,elbow,edge,wrist,wrist,edge,inner,
   wrist,inner,bow,inner,tip,bow
  );
  if(side>0)for(let i=start;i<indices.length;i+=3){
   const first=indices[i];indices[i]=indices[i+1];indices[i+1]=first;
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setIndex(indices);
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 geometry.setAttribute('phase',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>i*2.39),1));
 geometry.computeVertexNormals();
 return geometry;
}

// One draw, with short, asynchronous bouts of flapping separated by glides.
export function swifts(scene:T.Scene){
 const seconds={value:0};
 const mesh=swift();
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=shader=>{
  shader.uniforms.flightTime=seconds;
  shader.vertexShader='attribute float phase; uniform float flightTime;\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    float beat = flightTime * (37. + 2. * cos(phase)) + phase;
    float effort = smoothstep(.01,.83,sin(flightTime * 2.17 + phase));
    effort=max(effort,1.-smoothstep(4.,14.,distance(cameraPosition,instanceMatrix[3].xyz)));
    float reach = smoothstep(.022,.224,abs(position.x));
    float sweep = (.048 + effort*(.082+.59*sin(beat-.91*reach)))*(1.+.21*reach);
    float turn = sign(position.x)*sweep*step(-.079,position.z)*step(.022,abs(position.x));
    mat2 flap = mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    objectNormal.xy = flap * objectNormal.xy;
   `)
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float shoulder = sign(position.x)*.021;
    transformed.xy = flap * (position.xy-vec2(shoulder,0.)) + vec2(shoulder,0.);
   `);
 };
 const flock=new T.InstancedMesh(mesh,material,count);
 flock.name='Vencejos · Poniente';
 flock.visible=false;
 flock.boundingSphere=new T.Sphere(new T.Vector3(-166,39,32),104);
 flock.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(flock);
 const rotation=new T.Euler(0,0,0,'YXZ'),matrix=new T.Matrix4(),scale=new T.Vector3();
 const here=new T.Vector3(),ahead=new T.Vector3(),behind=new T.Vector3();
 const climb=new Float32Array(count);
 // Two thermals. The more exposed flight rises past the
 // upper station, the lower one wheels above the southern bend.
 function path(out:T.Vector3,i:number,a:number,dusk:number,rain:number){
  const upper=i<6,phase=i*2.399;
  out.x=(upper?-170:-161)+(14+3*cos(phase))*cos(a)+3*cos(2*a+phase);
  out.z=(upper?21:95)+(upper?34:24)*sin(a)+4*cos(phase);
  out.y=(upper?48:38)+2.4*sin(phase)+4*sin(2*a-phase)+dusk*7-rain*2.1;
 }
 return {
  update(time:number,camera:T.PerspectiveCamera,night:number,wet:number){
   const scaleAtRange=Math.min(1,(20-camera.position.x)/37);
   flock.visible=scaleAtRange>0;
   if(!flock.visible)return;
   const dt=Math.max(0,Math.min(time-seconds.value,.12));
   seconds.value=time;
   for(let i=0;i<count;i++){
    const speed=(i<6?.39:.49)+.042*sin(2.2*i);
    const a=time*speed+i*.48+1.3*sin(i*.7);
    path(here,i,a,night,wet);
    path(ahead,i,a+.1,night,wet);
    path(behind,i,a-.1,night,wet);
    // A passing wing startles the flock. Damp both the climb and the
    // longer glide back into the thermal to avoid popping on fast travel.
    const threat=Math.max(0,1-camera.position.distanceToSquared(here)/144);
    const target=3.1*threat*threat;
    const rate=(target-climb[i])*(target>climb[i]?2.1:.58);
    climb[i]+=rate*dt;
    here.y+=climb[i];
    const dx=ahead.x-behind.x,dy=ahead.y-behind.y+.2*rate/speed,dz=ahead.z-behind.z;
    const ax=(ahead.x+behind.x-2*here.x)*speed*speed*100;
    const az=(ahead.z+behind.z-2*here.z)*speed*speed*100;
    const run=hypot(dx,dz);
    rotation.set(-atan2(dy,run),atan2(dx,dz),atan2(dx*az-dz*ax,9.81*run));
    matrix.makeRotationFromEuler(rotation).scale(scale.setScalar((1+.12*sin(i))*scaleAtRange)).setPosition(here);
    flock.setMatrixAt(i,matrix);
   }
   flock.instanceMatrix.needsUpdate=true;
  },
  dispose(){
   flock.removeFromParent();
   flock.dispose();mesh.dispose();material.dispose();
  }
 };
}
