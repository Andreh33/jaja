import * as T from 'three';
import { atmosphere } from './atmosphere';
import { Batch, finish, limit, random, turn, type Point } from './batch';
import type { Frame } from './frame';
import type { Palette } from './sun';

/** The far quay is unplayable scenery. Retain only its central pedestrian
 * lane, well behind the bollards and in front of the shopfronts. */
export type Walk = { center:Point; yaw:number; width:number };
export function walkway(quay: Frame,width:number):Walk {
  return { center:quay.p(0,.154,-3.883), yaw:quay.yaw,width };
}

const vertex=`
attribute vec4 pigment;
attribute vec4 gaitA;
attribute vec4 gaitB;
attribute vec4 outfit;
attribute vec4 flex;
varying vec3 vBody;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vShadow;
uniform vec3 uSun;
vec2 swing(vec2 p,float a) {
  float s=sin(a), c=cos(a);
  return vec2(p.x*c-p.y*s,p.y*c+p.x*s);
}
void main() {
  vec3 p=position;
  vec3 n=normal;
  float part=pigment.a;
  vShadow=0.;
  float side=sign(p.z);
  float gait=flex.x;
  float hip=flex.y;
  vec3 dye=pigment.rgb;
  if(part<.5) {
    vShadow=1.;
  } else if (part<3.5) {
    vec4 leg=side<.0?gaitA:gaitB;
    float thigh=leg.x;
    float shin=leg.y;
    if(part<1.5) {
      p.xy=swing(p.xy-vec2(0.,.902),thigh)+vec2(0.,hip);
      n.xy=swing(n.xy,thigh);
    } else if(part<2.5) {
      vec2 knee=vec2(0.,hip)+swing(vec2(0.,-.43),thigh);
      p.xy=swing(p.xy-vec2(0.,.472),shin)+knee;
      n.xy=swing(n.xy,shin);
    } else {
      p.xy+=leg.zw-vec2(0.,.061);
    }
    if(part<2.5)dye*=mix(vec3(.83,.79,.91),vec3(.39,.326,.244),outfit.w);
  } else {
    if(part>=4.5&&part<6.5){
      float a=side*gait*.347-.131;
      float b=a+.256+.11*(1.-abs(gait));
      if(part<5.5) {
        p.xy=swing(p.xy-vec2(.014,1.396),a)+vec2(.014,1.396);
        n.xy=swing(n.xy,a);
        if(p.y>1.196)dye*=outfit.rgb;
        else dye*=flex.z;
      } else {
        vec2 elbow=vec2(.014,1.396)+swing(vec2(0.,-.314),a);
        p.xy=swing(p.xy-vec2(.014,1.082),b)+elbow;
        n.xy=swing(n.xy,b);
        dye*=flex.z;
      }
    } else if(part<4.5) dye*=outfit.rgb;
    else if(part<7.5)dye*=flex.z;
    else {
      p.y-=(1.-flex.w)*.048;
      dye*=.47+outfit.w*.7;
    }
    float torso=.082*gait;
    p.xz=swing(p.xz,torso);
    n.xz=swing(n.xz,torso);
    if(part>6.5) {
      float look=flex.w*.49-.19+gait*.043;
      p.xz=swing(p.xz,look);
      n.xz=swing(n.xz,look);
    }
    p.y+=hip-.902;
  }
  vec4 world=instanceMatrix*vec4(p,1.);
  if(vShadow>.5)world.xz-=uSun.xz*.08;
  vWorld=world.xyz;
  vNormal=mat3(instanceMatrix)*n;
  vBody=dye;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;

const fragment=`
uniform float uDusk;
uniform float uWet;
uniform vec3 uSun;
varying vec3 vWorld;
varying vec3 vBody;
varying vec3 vNormal;
varying float vShadow;
${atmosphere}
void main() {
  vec3 V=normalize(cameraPosition-vWorld);
  vec3 N=normalize(vNormal);
  if(dot(N,V)<.0)N=-N;
  float sun=max(.0,dot(N,uSun));
  vec3 ambient=mix(vec3(.163,.19,.252),vec3(.042,.063,.099),uDusk);
  vec3 light=mix(vec3(1.11,.79,.51),vec3(.11,.18,.228),uDusk);
  vec3 cloth=vBody*(ambient+sun*light*(1.-.73*uWet));
  if(vShadow>.5){
    float dither=fract(52.982*fract(dot(vec2(.06711,.005837),gl_FragCoord.xy)));
    if(dither>.489)discard;
    cloth=vec3(.057,.048,.036)*(1.-uDusk*.88);
  }
  vec4 air=airLayer(vWorld,V,length(cameraPosition-vWorld));
  gl_FragColor=vec4(mix(air.rgb,cloth,air.a),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// The pigment channels carry the bone index. Keep rigid hands and head
// separate from the sleeves and legs, even in a 30-pixel silhouette.
function walker(material:T.ShaderMaterial){
  const b=new Batch();
  const skin=0xe7ad88,hair=0x422a20,jeans=0x49535a;
  const top=finish.trees, face=finish.canvas;
  const torso=[
    [.85,.121,.189],[.963,.132,.179],[1.079,.119,.151],[1.265,.137,.178],
    [1.39,.126,.212],[1.452,.096,.164],[1.473,.082,.084],
  ];
  b.grid(7,torso.length-1,(i,j)=>{
    const [y,rx,rz]=torso[j],angle=turn*i/7;
    return [[Math.cos(angle)*rx+.014,y,Math.sin(angle)*rz],0xffffff,j<2?.59:.93];
  },top);
  b.beam([.019,1.392,0],[.044,1.566,0],.068,skin,face,.062,6);
  b.beam([.069,1.504,0],[.049,1.566,0],.054,skin,face,.101,7,true);
  b.beam([.049,1.566,0],[.025,1.677,0],.109,skin,face,.102,7);
  b.beam([.038,1.657,0],[.019,1.729,0],.119,hair,finish.shade,.081,7,true);
  b.beam([-.021,1.682,0],[-.062,1.581,0],.089,hair,finish.shade,.046,6,true);
  b.beam([.117,1.605,0],[.174,1.587,0],.028,skin,face,.016,5,true);
  for(const s of [-1,1]){
    const z=.102*s;
    b.beam([0,.956,z],[0,.693,z],.086,jeans,finish.tile,.081,6,true);
    b.beam([0,.694,z],[0,.468,z],.081,jeans,finish.tile,.065,6);
    b.beam([0,.491,z],[0,.321,z],.063,jeans,finish.masonry,.066,6,true);
    b.beam([0,.321,z],[0,.086,z],.066,jeans,finish.masonry,.044,6,true);
    b.beam([-.054,.069,z],[.158,.048,z],.061,0xb7af9b,finish.cement,.042,6,true);
    b.beam([.014,1.398,.196*s],[.014,1.219,.215*s],.078,0xfcf9f2,finish.hill,.069,6,true);
    b.beam([.014,1.216,.212*s],[.014,1.079,.209*s],.048,skin,finish.hill,.043,5,true);
    b.beam([.014,1.093,.209*s],[.014,.836,.218*s],.047,skin,finish.metal,.029,5,true);
    b.beam([.014,.839,.218*s],[.014,.733,.219*s],.035,skin,finish.metal,.027,6,true);
  }
  for(let i=0;i<9;i++){
    const p=(u:number):Point=>[.384*Math.cos(u),.004,.225*Math.sin(u)];
    b.tri([0,.004,0],p(i*turn/9),p((i+1)*turn/9),0x241d19);
  }
  return b.mesh(material,'Paseante').geometry;
}

const garments=[0x963c2b,0x354653,0xead8b4,0x514f38,0xc97942,0x809786,0x4c8387,0xd2d4d0,0x50516a];

export function promenade(root:T.Group,palette:Palette,walks:Walk[],compact:boolean) {
  const people=walks.flatMap((walk,k)=>{
    const seed=random(39831+k*493);
    const radius=.709;
    const run=walk.width-7.;
    const half=run*.5;
    const path=2*run+turn*radius;
    const count=Math.max(1,Math.floor(walk.width/(compact?24:16)));
    return Array.from({length:count},(_,i)=>{
      const scale=.927+.139*seed();
      const stride=1.242+.067*seed();
      return {
        walk,scale,phase:seed(),stride,radius,half,run,path,offset:path*(i/count+seed()*.128),
        pace:1.04+.04*(k%5),shirt:new T.Color(garments[Math.floor(seed()*garments.length)]),
        pants:seed(),skin:.63+.42*seed(),hair:.42+seed()*.55,
        forward:Math.cos(walk.yaw),across:Math.sin(walk.yaw),
      };
    });
  });
  const n=people.length;
  const mat=new T.ShaderMaterial({
    uniforms:palette.uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
  });
  const geometry=walker(mat);
  const mesh=new T.InstancedMesh(geometry,mat,n);
  mesh.name='Paseo de la ribera';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  root.add(mesh);
  const attribute=(name:string)=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
    attr.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name,attr);
    return attr;
  };
  const gaitA=attribute('gaitA'),gaitB=attribute('gaitB'),flex=attribute('flex'),outfit=attribute('outfit');
  const temp=new T.Object3D();
  const arc=Math.PI*.709;
  // Hip-to-ankle inverse kinematics. Feet have zero ground velocity
  // throughout stance. In swing the toe clears the pavement by 12 cm.
  function step(leg:T.InstancedBufferAttribute,i:number,cycle:number,stride:number,hip:number){
    const t=cycle-Math.floor(cycle),stance=.541;
    const u=limit((t-stance)/(1.-stance));
    const dx=stride*(stance*.5-t+u*u*(3.-2.*u));
    const y=.061+.122*Math.sin(u*Math.PI)**2;
    const reach=Math.min(.841,Math.hypot(dx,hip-y));
    const base=Math.atan2(dx,hip-y);
    const thigh=base+Math.acos(Math.min(1,(.43**2+reach**2-.411**2)/(.86*reach)));
    const shin=base-Math.acos(Math.min(1,(.411**2+reach**2-.43**2)/(.822*reach)));
    leg.setXYZW(i,thigh,shin,dx,y);
  }
  return {
    move(time:number,cam:T.Camera){
      let visible=0;
      for(const p of people){
        const {walk,run,half,radius,shirt}=p;
        const [cx,cy,cz]=walk.center;
        if(Math.abs(cam.position.x-cx)>half+115||Math.abs(cam.position.z-cz)>half+115)continue;
        const u=(p.offset+p.pace*time)%p.path;
        const v=u%(run+arc),s=u<run+arc?1:-1;
        const tilt=Math.max(0,(v-run)/radius);
        const x=s*(v<run?v-half:half+radius*Math.sin(tilt));
        const z=s*radius*Math.cos(tilt);
        temp.position.set(cx+x*p.forward+z*p.across,cy,cz+z*p.forward-x*p.across);
        if(cam.position.distanceToSquared(temp.position)>(compact?63*63:94*94))continue;
        const cycle=time*p.pace/(p.stride*p.scale)+p.phase;
        const gait=Math.cos(cycle*turn);
        const hip=.808+.037*(1.-gait*gait);
        step(gaitA,visible,cycle,p.stride,hip);
        step(gaitB,visible,cycle+.5,p.stride,hip);
        temp.rotation.y=walk.yaw+tilt+(s<0?Math.PI:0);
        temp.scale.setScalar(p.scale);
        temp.updateMatrix();
        mesh.setMatrixAt(visible,temp.matrix);
        flex.setXYZW(visible,gait,hip,p.skin,p.hair);
        outfit.setXYZW(visible,shirt.r,shirt.g,shirt.b,p.pants);
        visible++;
      }
      mesh.count=visible;
      mesh.visible=visible>0;
      if(visible) {
        mesh.instanceMatrix.needsUpdate=gaitA.needsUpdate=gaitB.needsUpdate=true;
        flex.needsUpdate=outfit.needsUpdate=true;
      }
    },
    dispose(){mesh.dispose();mat.dispose();},
  };
}
