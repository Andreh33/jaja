import * as T from 'three';
import { sea } from '../ground';
import { random, turn } from './batch';
import { shoreline, type Scenery } from './land';
import type { Palette } from './sun';

const capVertex = `
uniform float uTime;
uniform float uWet;
attribute vec4 wave;
attribute vec4 shape;
varying vec2 vUV;
varying vec3 vWorld;
varying float vPhase;
varying float vLife;
void main(){
  float phase = uTime*shape.y+shape.x;
  vec2 p = uv*2.-1.;
  float fade = 1.-p.x*p.x;
  float life = smoothstep(.07,.89,sin(phase));
  float bow = shape.w * (.8*sin(phase+p.x*3.)+.31*cos(phase*1.72+p.x*6.));
  float advance = sin(phase-1.6)*1.6;
  float y = .018 + life*shape.z*(1.+uWet*.73)*fade*(1.-abs(p.y)*.86);
  vWorld = vec3(wave.x+wave.z*p.x, ${sea.toFixed(3)}+y, wave.y+advance+bow+wave.w*p.y);
  vLife = life;
  vPhase = shape.x;
  vUV = p;
  gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

const capFragment = `
uniform float uTime;
uniform float uDusk;
uniform float uWet;
uniform sampler2D uNoise;
varying vec2 vUV;
varying vec3 vWorld;
varying float vPhase;
varying float vLife;
void main(){
  vec2 p=vWorld.xz;
  float noise=texture2D(uNoise,p*.018+vec2(vPhase*.14,uTime*.002)).r;
  float small=texture2D(uNoise,p*.08-vec2(uTime*.004)).g;
  float ridge=1.-abs(vUV.y+.37*noise+.15*small-.21);
  float breakup=smoothstep(.75,1.51,ridge+noise*.42+small*.32);
  float fade=max(0.,1.-vUV.x*vUV.x);
  float eye=length(vWorld-cameraPosition);
  float a=fade*vLife*breakup*(.67+.36*uWet)*(1.-smoothstep(88.,219.,eye));
  if(a<.018)discard;
  vec3 froth=mix(vec3(.974,1.03,1.),vec3(.118,.19,.26),uDusk);
  gl_FragColor=vec4(froth,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Individual breaking crests, only on the seaward side of the district. */
export function whitecaps(root: T.Group, sun: Palette, context: Scenery) {
  const { south, x, w } = shoreline(context.edges);
  const next = random(10669);
  const area = Math.max(1,w/118);
  const n = Math.round(area * (context.compact ? 117 : 258));
  const waves = new Float32Array(n*4);
  const shapes = new Float32Array(n*4);
  for (let i=0;i<n;i++) {
    const d = 8+Math.pow(next(),1.82)*141;
    const run = (w-15)*Math.min(1,1.85-d*.0073);
    const length = (1.3+next()*6.41);
    waves.set([x+(next()-.5)*run*2,south+d,length,.23+.61*next()],i*4);
    shapes.set([next()*turn,.67+next()*.42,.072+.22*next(),.22+.42*next()],i*4);
  }
  const quad = new T.PlaneGeometry(1,1,context.compact?6:11,2);
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position',quad.getAttribute('position'));
  geometry.setAttribute('uv',quad.getAttribute('uv'));
  geometry.setIndex(quad.index);
  geometry.setAttribute('wave', new T.InstancedBufferAttribute(waves,4));
  geometry.setAttribute('shape', new T.InstancedBufferAttribute(shapes,4));
  geometry.instanceCount=n;
  geometry.boundingSphere=new T.Sphere(new T.Vector3(x,0,south+73),Math.hypot(w,79));
  const material = new T.ShaderMaterial({
    uniforms: sun.uniforms, vertexShader: capVertex, fragmentShader: capFragment,
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  });
  const mesh = new T.Mesh(geometry,material);
  mesh.name='Crestas de la bahía';
  mesh.renderOrder=2;  mesh.layers.set(2);
  root.add(mesh);
  return material;
}

const trailVertex = `
uniform float uTime;
uniform float uBreadth;
uniform float uLength;
uniform float uTurn;
uniform float uPower;
varying vec2 vUV;
varying vec3 vWorld;
varying float vTrail;
void main(){
  float t=uv.x;
  float side=uv.y*2.-1.;
  float x=uLength*(.38-t*2.59);
  float s=sin(t*12.-uTime*2.8);
  float width=uBreadth*(.29+1.93*t+.043*s);
  float y=.025+.135*(1.-t)*(.69+.31*s)*uPower;
  float bank=uTurn*t*t;
  vec3 v=vec3(x,y,bank+width*side);
  vWorld=(modelMatrix*vec4(v,1.)).xyz;
  vUV=vec2(t,side);
  vTrail=s;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

const trailFragment = `
uniform float uDusk;
uniform float uWet;
uniform float uPower;
uniform float uTime;
uniform sampler2D uNoise;
varying vec2 vUV;
varying vec3 vWorld;
varying float vTrail;
void main(){
  float s=abs(vUV.y),t=vUV.x;
  vec2 p=vWorld.xz*.052 + vec2(uTime*.003,-uTime*.002);
  vec2 noise=texture2D(uNoise,p).xy;
  float detail=texture2D(uNoise,p*2.4).z;
  float arm=abs(s-(.77-.18*t+.12*noise.x+.045*vTrail));
  float feather=1.-smoothstep(.0,.32-.11*t,arm);
  float turbulent=(1.-smoothstep(.02,.42,s))*smoothstep(.26,.39,t);
  float lace=smoothstep(.4,.96,noise.x*.53+noise.y*.18+detail*.36+.17);
  float alpha=max(feather*.95,turbulent*.77)*(.23+.91*lace)*uPower;
  alpha*=smoothstep(.0,.07,t)*(1.-smoothstep(.29,1.,t));
  if(alpha<.025) discard;
  vec3 c=mix(vec3(.89,1.,.98),vec3(.16,.27,.39),uDusk);
  gl_FragColor=vec4(c,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function trail(root: T.Group, sun: Palette, length: number, breadth: number) {
  const material = new T.ShaderMaterial({
    uniforms:{...sun.uniforms,uTurn:{value:0},uPower:{value:1},uLength:{value:length},uBreadth:{value:breadth}},
    vertexShader:trailVertex,fragmentShader:trailFragment,
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,26,2),material);
  mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(),length*2.6);
  mesh.name='Estela';
  mesh.renderOrder=3;  mesh.layers.set(2);
  root.add(mesh);
  return {
    follow(vessel:T.Mesh, power:number, curve:number) {
      mesh.position.copy(vessel.position);
      mesh.position.y=sea;
      mesh.rotation.y=vessel.rotation.y;
      material.uniforms.uPower.value=power;
      material.uniforms.uTurn.value=curve;
    },
    dispose() { material.dispose(); },
  };
}
