import * as T from 'three';
import { finish, type Pigment, type Point } from './batch';
import type { Palette } from './sun';

const vertex = `
attribute vec4 lamp;
attribute vec4 hue;
uniform float uTime;
uniform float uWet;
uniform float uDusk;
varying vec2 vUV;
varying vec3 vEnergy;
void main(){
  vec3 p=lamp.xyz;
  vec4 view=viewMatrix*vec4(p,1.);
  float r=length(cameraPosition-p);
  float intensity=smoothstep(.15,.83,uDusk);
  float pulse=hue.w>.5?smoothstep(.72,.93,sin(2.3*uTime+p.x*1.37)):1.;
  float size=(lamp.w+.0115*r)*(1.+uWet*.37);
  view.z+=min(.64,size*.39);
  view.xy+=position.xy*size*3.1;
  vUV=uv*2.-1.;
  vEnergy=hue.rgb*pulse*intensity*(1.-smoothstep(100.,300.,r));
  gl_Position=projectionMatrix*view;
}`;

const fragment = `
varying vec2 vUV;
varying vec3 vEnergy;
void main(){
  float d=length(vUV);
  float core=.31*exp(-d*d*245.);
  float glow=.111*exp(-d*5.7)+.035*(1.-smoothstep(.0,.85,d));
  gl_FragColor=vec4(vEnergy*(core+glow),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const splashVertex=`
attribute vec4 pool;
attribute vec2 phase;
uniform float uWet;
uniform float uTime;
varying vec2 vP;
varying vec3 vWorld;
varying vec2 vPhase;
void main(){
  vP=uv*2.-1.;
  vPhase=phase;
  vWorld=pool.xyz+vec3(vP.x*pool.w,.018,vP.y*pool.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

const splashFragment=`
uniform float uDusk;
uniform float uWet;
uniform sampler2D uNoise;
varying vec2 vP;
varying vec3 vWorld;
varying vec2 vPhase;
void main(){
  float d=length(vP);
  float grain=texture2D(uNoise,vWorld.xz*.031).x;
  float falloff=(1.-smoothstep(.01,.96,d))*(1.-.56*d);
  float fade=(1.-smoothstep(55.,145.,length(cameraPosition-vWorld)));
  float strength=fade*falloff*smoothstep(.23+vPhase.y*.21,.86,uDusk);
  vec3 energy=vec3(1.,.51,.19)*strength*(.058+grain*.022)*(1.+uWet*.59)*vPhase.x;
  gl_FragColor=vec4(energy,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Soft halos and pavement bounce without a shadow-casting lamp at every post. */
export function navigationLights(root:T.Group, sun: Palette) {
  const sources: number[] = [];
  const colors: number[] = [];
  const pools: number[] = [];
  const phase: number[] = [];
  const moving: { ship:T.Mesh; local:T.Vector3; i:number }[]=[];
  const materials: T.ShaderMaterial[]=[];
  const warm = new T.Color();
  const scratch = new T.Vector3();
  const lights = new T.Group();
  lights.name='Luces de navegación';
  let positions:T.InstancedBufferAttribute;
  function lamp(p: Point, radius: number, ink: Pigment, blink: boolean, ship?:T.Mesh) {
    if (ship) moving.push({ship,local:new T.Vector3(...p),i:sources.length/4});
    sources.push(...p, radius);
    const c=warm.set(ink);
    colors.push(c.r,c.g,c.b,blink?1:0);
  }
  function pool(p: Point, radius: number, gain: number) {
    pools.push(...p,radius);
    phase.push(gain,Math.abs(Math.sin(.229*p[0]+p[2]*.551)));
  }

  return {
    add(name: string, lamps: readonly { p:Point; radius:number; color:Pigment; type:number }[], ship:T.Mesh) {
      const vessel=name==='El salinero'|| name==='Calima'||name==='Tarde clara';
      for(const fixture of lamps) {
        const {p, radius, color, type}=fixture;
        lamp(p,radius,color,type===finish.buoy,vessel?ship:undefined);
        if(name.startsWith('Barrio')||name.startsWith('Cala')) {
          pool([p[0],p[1]-4.596,p[2]],3.82,1);
        }
        if(name==='Dársena de Levante')pool([p[0],p[1]-15.162,p[2]],8.34,.42);
      }
    },
    finish() {
      const quad=new T.PlaneGeometry(1,1);
      const common = (data:number[],vertexShader:string,fragmentShader:string)=>{
        const g=new T.InstancedBufferGeometry();
        g.setIndex(quad.index);
        g.setAttribute('position',quad.getAttribute('position'));
        g.setAttribute('uv',quad.getAttribute('uv'));
        g.instanceCount=data.length/4;
        const material=new T.ShaderMaterial({
          uniforms:sun.uniforms,vertexShader,fragmentShader,side:T.DoubleSide,
          depthWrite:false,transparent:true,blending:T.AdditiveBlending,forceSinglePass:true,
        });
        materials.push(material);
        const mesh=new T.Mesh(g,material);
        mesh.frustumCulled=false;
        mesh.renderOrder=4;
        lights.add(mesh);
        return g;
      };
      const halos=common(sources,vertex,fragment);
      positions=new T.InstancedBufferAttribute(new Float32Array(sources),4);
      positions.setUsage(T.DynamicDrawUsage);
      halos.setAttribute('lamp',positions);
      halos.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(colors),4));
      const ground=common(pools,splashVertex,splashFragment);
      ground.setAttribute('pool',new T.InstancedBufferAttribute(new Float32Array(pools),4));
      ground.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(phase),2));
      root.add(lights);
    },
    update(dusk:number) {
      lights.visible=dusk>.08;
      if(!lights.visible)return;
      for(const {ship,local,i} of moving) {
        scratch.copy(local).applyQuaternion(ship.quaternion).add(ship.position);
        positions.setXYZ(i,scratch.x,scratch.y,scratch.z);
      }
      positions.needsUpdate=true;
    },
    dispose(){for(const mat of materials)mat.dispose();},
  };
}
