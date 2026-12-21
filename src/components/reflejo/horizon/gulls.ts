import * as T from 'three';
import { sea } from '../ground';
import { atmosphere } from './atmosphere';
import { Batch, random, smooth, turn, type Point } from './batch';
import { shoreline, type Scenery } from './land';
import type { Palette } from './sun';

/** A single articulated bird. +X is the flight path. Fold only the
 * primaries at the wrist, leaving the body and tail in the local frame. */
const vertex = `
attribute vec4 pigment;
attribute vec4 gait;
varying vec3 vBody;
varying vec3 vNormal;
varying vec3 vWorld;
void main(){
  vec3 p=position;
  float span=abs(p.z);
  float shoulder=gait.x;
  float wrist=gait.y;
  float s=sign(p.z);
  float a=clamp(span-.068,.0,.317);
  float b=max(.0,span-.385);
  float angle=mix(shoulder,wrist,smoothstep(.262,.467,span));
  float ca=cos(angle),sa=sin(angle);
  float depth=min(.068,span)+cos(shoulder)*a+cos(wrist)*b;
  p.y+=sin(shoulder)*a+sin(wrist)*b;
  p.z=depth*s;
  p.x-=b*gait.z;
  vec3 n=vec3(normal.x,ca*normal.y+sa*normal.z*s,ca*normal.z-sa*normal.y*s);
  vec4 world=instanceMatrix*vec4(p,1.);
  vWorld=world.xyz;
  vNormal=mat3(instanceMatrix)*n;
  vBody=pigment.rgb*gait.w;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragment = `
uniform float uDusk;
uniform float uWet;
uniform vec3 uSun;
varying vec3 vWorld;
varying vec3 vBody;
varying vec3 vNormal;
${atmosphere}
void main() {
  vec3 V=normalize(cameraPosition-vWorld);
  vec3 N=normalize(vNormal);
  if(dot(N,V)<.0)N=-N;
  float facing=max(.0,dot(N,uSun));
  float silver=.22*max(0.,dot(-N,uSun));
  vec3 sky=mix(vec3(.171,.21,.258),vec3(.027,.047,.086),uDusk);
  vec3 sun=mix(vec3(1.63,1.12,.68),vec3(.147,.205,.317),uDusk);
  vec3 plumage=vBody*(sky+(facing+silver)*sun*(1.-.73*uWet));
  vec4 air=airLayer(vWorld,V,length(cameraPosition-vWorld));
  gl_FragColor=vec4(mix(air.rgb,plumage,air.a),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function bird(material:T.ShaderMaterial){
  const bone=0xece7da, mantle=0xa7adb0, band=0x31383e;
  const b=new Batch();
  b.beam([-.246,.018,0],[.009,0,0],.044,bone,undefined,.089,7);
  b.beam([.009,0,0],[.174,.024,0],.089,bone,undefined,.053,7);
  b.beam([.164,.021,0],[.248,.053,0],.058,bone,undefined,.046,7,true);
  b.beam([.227,.042,0],[.329,.029,0],.023,0xd99024,undefined,.005,5);
  b.quad([-.363,.035,-.106],[-.363,.035,.106],[-.118,.015,.057],[-.118,.015,-.057],bone);
  for(const s of [-1,1]){
    const shape:Point[]=[
      [.112,.041,s*.048],[.096,.036,s*.178],[.101,.031,s*.291],[.129,.017,s*.385],
      [.105,.003,s*.474],[.042,-.011,s*.581],[-.025,-.017,s*.673],[-.11,-.023,s*.736],
    ];
    const trail:Point[]=[
      [-.113,.016,s*.048],[-.139,.009,s*.178],[-.117,.009,s*.291],[-.087,.002,s*.385],
      [-.094,-.017,s*.474],[-.11,-.014,s*.581],[-.124,-.023,s*.673],[-.134,-.029,s*.736],
    ];
    for(let i=1;i<shape.length;i++){
      const lo=trail[i-1],hi=trail[i];
      const p=shape[i-1],q=shape[i];
      const l:Point=[lo[0]+.026,lo[1]+.018,lo[2]],r:Point=[hi[0]+.021,hi[1]+.018,hi[2]];
      b.quad(p,q,r,l,i<6?mantle:band);
      b.quad(lo,hi,r,l,i===6?band:bone);
    }
    for(let i=0;i<4;i++){
      const t=i*.025;
      b.tri([-.064,-.012,s*(.684-t)],[-.156,-.039,s*(.723-t)],[-.128,-.021,s*(.689-t)],band);
    }
  }
  return b.mesh(material,'Gaviota patiamarilla').geometry;
}

export function gulls(root:T.Group, sunlight:Palette, context:Scenery, vessel:T.Object3D,shipVelocity:T.Vector3) {
  const {east,south,x,w}=shoreline(context.edges);
  const total=context.compact?8:13;
  const seed=random(6731);
  const material=new T.ShaderMaterial({
    uniforms:sunlight.uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
  });
  const geometry=bird(material);
  const group=new T.InstancedMesh(geometry,material,total);
  group.name='Gaviotas de la lonja';
  group.frustumCulled=false;
  group.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const flight=new T.InstancedBufferAttribute(new Float32Array(total*4),4);
  flight.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('gait',flight);
  root.add(group);

  const route=Array.from({length:total},(_,i)=>({
    angle:turn*seed(), rate:1.04+seed()*.24, radius:13+seed()*7, elevation:6+seed()*8.6,
    follow:i%3===0, dive:i%4===1,
    size:.92+.22*seed(), phase:i===1?10:17+seed()*26, cycle:35+seed()*26,
  }));
  function point(out:T.Vector3,i:number,time:number,wind:number) {
    const path=route[i];
    const theta=path.rate*time*.379+path.angle;
    const t=time-path.phase;
    const age=t-path.cycle*Math.round(t/path.cycle);
    const plunge=path.dive?1.-smooth(0,age<0?2.45:3.88,Math.abs(age)):0;
    let x0:number,z0:number;
    if(path.follow){
      x0=vessel.position.x;
      z0=vessel.position.z;
    }else if(i%2===0){
      x0=east+8;
      z0=south+32;
    }else{
      x0=x+(i===1?.021:Math.sin(path.angle)*.52)*w;
      z0=south+16.8;
    }
    const a=path.radius*(path.follow?.78:1.);
    const b=path.follow?9.8:11.2;
    const dx=Math.cos(theta)*a+Math.sin(theta*2.7)*1.57, dz=Math.sin(theta)*b;
    const swell=Math.sin(theta*1.53)*1.54+Math.cos(theta*.66)*1.13;
    const height=path.elevation+swell+.57*wind*Math.sin(theta*2.9);
    const clearance=path.follow?.0:(1.-smooth(7.5,12.,Math.hypot(
      x0+dx-vessel.position.x,z0+dz-vessel.position.z)));
    out.set(x0+dx,sea+.421+height*(1.-plunge)+clearance*7.7,z0+dz);
    return age;
  }
  const pos=new T.Vector3(), ahead=new T.Vector3(), behind=new T.Vector3();
  const temp=new T.Object3D();
  const velocity = new T.Vector3();
  temp.rotation.order='YZX';
  return {
    move(time:number,wind:number) {
      for(let i=0;i<total;i++){
        const info=route[i];
        const age=point(pos,i,time,wind);
        point(ahead,i,time+.083,wind);
        point(behind,i,time-.083,wind);
        velocity.subVectors(ahead,behind);
        if(info.follow)velocity.addScaledVector(shipVelocity,.166);
        const speed=Math.hypot(velocity.x,velocity.z);
        const bearing=-Math.atan2(velocity.z,velocity.x);
        const tilt=Math.atan2(velocity.y,speed);
        const ax=(ahead.x+behind.x-2.*pos.x)/(.083*.083);
        const az=(ahead.z+behind.z-2.*pos.z)/(.083*.083);
        const centripetal=(az*velocity.x-ax*velocity.z)/Math.max(.179,speed);
        const turn=Math.atan(centripetal*.094);
        const diving=info.dive?1.-smooth(.13,2.4,Math.abs(age+1.)):0;
        const climbing=info.dive?smooth(.09,.48,age)*(1.-smooth(2.,3.8,age)):0;
        const glide=smooth(.3,.78,Math.sin(.77*time+info.angle))*(1.-diving);
        const power=Math.min(1,climbing+glide);
        const phase=time*(13.9+info.rate)+info.angle;
        const bank=turn*(1.-.84*diving)+.081*Math.sin(i+time*.72);
        temp.position.copy(pos);
        temp.rotation.set(bank,bearing,tilt);
        temp.scale.setScalar(info.size);
        temp.updateMatrix();
        group.setMatrixAt(i,temp.matrix);
        flight.setXYZW(i,.21+.68*Math.sin(phase)*power-.35*diving,
          -.23+.81*Math.sin(phase-.65)*power-.19*diving,.086+.85*diving,.93+.073*Math.cos(i));
      }
      group.instanceMatrix.needsUpdate=flight.needsUpdate=true;
    },
    dispose(){group.dispose();material.dispose();},
  };
}
