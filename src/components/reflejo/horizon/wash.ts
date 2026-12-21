import * as T from 'three';
import { sea } from '../ground';
import type { Palette } from './sun';

/** A short breaking wave per submerged rock. Its elliptic footprint follows
 * the actual stone, so the waterline still fits when the island is extended. */
const vertex = `
attribute vec4 patchShape;
attribute vec4 patchFrame;
uniform float uTime;
uniform float uWet;
varying vec3 vWorld;
varying vec2 vLocal;
varying float vPhase;
varying float vEnergy;
void main(){
  vec2 axis=patchFrame.xy;
  vec2 normal=vec2(-axis.y,axis.x);
  float phase=uTime*1.73+patchShape.x*.81+patchShape.y*.71+.35*patchFrame.w;
  float energy=.5+.5*sin(phase);
  float amplitude=mix(.081,.134,uWet);
  float level=.015+energy*energy*amplitude*patchFrame.z;
  vec2 q=uv*2.-1.;
  vec2 view=patchShape.xy+axis*q.x*patchShape.z+normal*q.y*patchShape.w;
  vWorld=vec3(view.x,${sea.toFixed(3)}+level,view.y);
  vPhase=phase;
  vLocal=q;
  vEnergy=energy;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

const fragment = `
uniform sampler2D uNoise;
uniform float uTime;
uniform float uWet;
uniform float uDusk;
varying vec3 vWorld;
varying vec2 vLocal;
varying float vPhase;
varying float vEnergy;
void main(){
  float distanceFromEye=length(vWorld-cameraPosition);
  float reach=1.-smoothstep(16.,61.,distanceFromEye);
  if(reach<=.0)discard;
  vec2 outward=normalize(vLocal+vec2(.0001));
  float radius=length(vLocal);
  vec2 flow=vec2(.028,-.016)*uTime+.095*sin(vPhase)*outward;
  vec2 n=texture2D(uNoise,(vWorld.xz+flow)*.017).rg;
  float grit=texture2D(uNoise,(vWorld.xz+flow*.71)*.066).b;
  float edge=.531+.063*sin(vPhase-.84)+.132*(n.r-.5);
  float wave=1.-smoothstep(.0,.326,abs(radius-edge));
  float wake=1.-smoothstep(.436,.961,radius);
  float froth=smoothstep(.72,1.37,.46*n.r+.25*n.g+.53*grit+.55*wave);
  float spray=wave*wave*froth*(.241+.716*vEnergy);
  float opacity=mix(wake*.24,.89,spray*.915);
  opacity*=reach*(.8+.28*uWet)*(1.-smoothstep(.824,.99,radius));
  if(opacity<.012)discard;
  vec3 closeWater=mix(vec3(.006,.048,.056),vec3(.001,.008,.016),uDusk);
  vec3 frost=mix(vec3(.701,.879,.839),vec3(.092,.16,.229),uDusk);
  gl_FragColor=vec4(mix(closeWater,frost,min(1.,spray*3.1)),opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function wash(root:T.Group, sunlight:Palette) {
  const size: number[]=[], frames: number[]=[];
  const material = new T.ShaderMaterial({
    uniforms: sunlight.uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  });
  const panels:T.Mesh[]=[];
  return {
    add(x:number,z:number,yaw:number,width:number,depth:number,exposed:number) {
      size.push(x,z,width*.818,depth*.828);
      frames.push(Math.cos(yaw),-Math.sin(yaw),exposed,x*3.7-z*.6);
    },
    finish() {
      if(!size.length)return;
      const quad = new T.PlaneGeometry(1,1);
      const geometry=new T.InstancedBufferGeometry();
      geometry.setIndex(quad.index);
      geometry.setAttribute('position',quad.getAttribute('position'));
      geometry.setAttribute('uv',quad.getAttribute('uv'));
      geometry.setAttribute('patchShape',new T.InstancedBufferAttribute(new Float32Array(size),4));
      geometry.setAttribute('patchFrame',new T.InstancedBufferAttribute(new Float32Array(frames),4));
      geometry.instanceCount=size.length/4;
      const box = new T.Box3(),point=new T.Vector3();
      for(let i=0;i<size.length;i+=4) box.expandByPoint(point.set(size[i],sea,size[i+1]));
      geometry.boundingSphere=box.expandByScalar(4.).getBoundingSphere(new T.Sphere());
      const mesh=new T.Mesh(geometry,material);
      mesh.name='Espuma del espigón';
      mesh.renderOrder=2;      mesh.layers.set(2);
      panels.push(mesh);
      root.add(mesh);
      size.length=frames.length=0;
    },
    update(cam:T.Camera) {
      for(const mesh of panels){
        const {center,radius}=mesh.geometry.boundingSphere!;
        mesh.visible=cam.position.distanceTo(center)-radius<62.;
      }
    },
    dispose(){material.dispose();},
  };
}
