import * as T from 'three';
import { sea } from '../ground';
import type { Palette } from './sun';

const vertex=`
attribute vec4 motion;
attribute vec4 dimensions;
attribute vec4 shape;
varying vec3 vWorld;
varying vec4 vHalf;
varying vec4 vShape;
varying vec2 vBoat;
void main(){
  vec2 u=motion.zw;
  vec2 v=vec2(-motion.w,motion.z);
  vec2 local=(2.*uv-1.)*(dimensions.xy+dimensions.ww);
  vec2 p=motion.xy+u*local.x+v*local.y;
  vBoat=local;
  vWorld=vec3(p.x,${sea.toFixed(3)}+.014,p.y);
  vHalf=dimensions;
  vShape=shape;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

const fragment=`
uniform sampler2D uNoise;
uniform float uTime;
uniform float uWet;
uniform float uDusk;
varying vec3 vWorld;
varying vec4 vHalf;
varying vec4 vShape;
varying vec2 vBoat;
void main(){
  vec2 range=vHalf.xy;
  float u=vBoat.x/range.x;
  float forward=max(.0,u);
  float aft=max(.0,-u);
  float deadrise=max(.18,.88-.48*forward*forward*forward);
  float bow=1.-pow(forward,vShape.y);
  float stern=1.-(1.-vShape.x)*aft*aft*aft;
  float width=range.y*pow(max(.0,bow*stern),.89)*deadrise;
  float excess=max(-range.x*.96-vBoat.x,vBoat.x-range.x*.87);
  float offset=max(excess,abs(vBoat.y)-width);
  vec2 current=vec2(.042,-.067)*uTime;
  vec2 grain=texture2D(uNoise,(vWorld.xz+current)*.023).rg;
  float grit=texture2D(uNoise,(vWorld.xz-current*.67)*.058).b;
  float d=offset+(.27*grain.r+.19*grain.g-.23)*vHalf.w;
  float beat=sin(d*19./vHalf.w-uTime*3.47+grain.g*.52+vShape.z);
  float wake=1.-smoothstep(-.04,vHalf.w*.93,d);
  float shade=1.-smoothstep(-.07,vHalf.w*.56,offset);
  float activity=.22+.78*vHalf.z;
  float bowWave=.27+.73*smoothstep(-.28,.78,u);
  float froth=smoothstep(.71,1.56,grain.r*.56+grain.g*.21+grit*.52+beat*.31);
  float foam=activity*bowWave*wake*froth*(.88+.12*uWet);
  float bright=pow(.5+.5*beat,5.)*wake*(.31+grit);
  float opacity=min(.78,.28*shade+.62*foam+.112*bright);
  opacity*=1.-smoothstep(42.,116.,length(vWorld-cameraPosition));
  if(opacity<.012)discard;
  vec3 dark=mix(vec3(.003,.022,.021),vec3(.001,.006,.009),uDusk);
  vec3 pale=mix(vec3(.616,.787,.728),vec3(.074,.141,.227),uDusk);
  vec3 c=mix(dark,pale,min(1.,foam*2.7+.51*bright));
  gl_FragColor=vec4(c,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** One draw for the touching shadows, dark growing wave and broken foam
 * around moving ships and the little boats moored along the quay. */
export function ripples(root:T.Group,palette:Palette) {
  const members:{hull:T.Mesh; radius:number}[]=[];
  const data:number[]=[],profile:number[]=[];
  const material=new T.ShaderMaterial({
    uniforms:palette.uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
  });
  const base=new T.PlaneGeometry(1,1);
  const buffer=new T.InstancedBufferGeometry();
  buffer.setAttribute('position',base.getAttribute('position'));
  buffer.setAttribute('uv',base.getAttribute('uv'));
  buffer.setIndex(base.index);
  const mesh=new T.Mesh(buffer,material);
  mesh.name='Agua bajo la quilla';
  mesh.frustumCulled=false;
  mesh.renderOrder=1;  mesh.layers.set(2);
  let motion:T.InstancedBufferAttribute;
  return {
    add(hull:T.Mesh,length:number,width:number,stern:number,fine:boolean,wet:number){
      const size=members.length;
      members.push({hull,radius:118+length*.5});
      data.push(length*.5,width*.5,wet,.72+length*.107);
      profile.push(stern,fine?1.82:3.17,size*1.651,0);
    },
    finish(){
      motion=new T.InstancedBufferAttribute(new Float32Array(data.length),4);
      motion.setUsage(T.DynamicDrawUsage);
      buffer.setAttribute('motion',motion);
      buffer.setAttribute('dimensions',new T.InstancedBufferAttribute(new Float32Array(data),4));
      buffer.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(profile),4));
      buffer.instanceCount=members.length;
      root.add(mesh);
    },
    move(cam:T.Camera){
      let visible=false;
      for(let i=0;i<members.length;i++){
        const pair=members[i];
        const p=pair.hull.position;
        const yaw=pair.hull.rotation.y;
        visible ||= cam.position.distanceToSquared(p)<pair.radius*pair.radius;
        motion.setXYZW(i,p.x,p.z,Math.cos(yaw),-Math.sin(yaw));
      }
      mesh.visible=visible;
      motion.needsUpdate=visible;
    },
    dispose(){ material.dispose(); },
  };
}
