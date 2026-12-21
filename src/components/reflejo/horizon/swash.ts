import * as T from 'three';
import { sea } from '../ground';
import { strand, wetTop } from '../city/alto-strand';
import type { Palette } from './sun';

/** A continuous wet film hugs the exposed sand. The outer half of the same
 * strip follows the water instead. No extra ocean render or height texture. */
const vertex=`
attribute vec2 shore;
uniform float uTime;
uniform float uWet;
varying vec3 vPosition;
varying vec3 vSurf;
void main(){
  float phase=1.583*uTime+.231*position.z;
  float surge=.54+.31*sin(phase)+.15*sin(phase*1.41+position.x*.162);
  float near=1.-smoothstep(.0,.73,abs(shore.x));
  vSurf=vec3(shore,surge);
  vPosition=position+vec3(0.,(.023+.028*surge+.019*uWet)*near,0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPosition,1.);
}`;

const fragment=`
uniform sampler2D uNoise;
uniform float uTime;
uniform float uDusk;
uniform float uWet;
uniform vec3 uSun;
varying vec3 vPosition;
varying vec3 vSurf;
void main(){
  vec2 p=vPosition.xz;
  float d=vSurf.x,a=vSurf.y,runup=vSurf.z;
  vec2 flow=vec2(-.84,.22)*uTime;
  vec3 eddies=texture2D(uNoise,p*.0071-flow*.0041).xyz;
  vec3 fleck=texture2D(uNoise,p*.042+flow*.0191+eddies.xz*.011).rgb;
  vec3 foam=texture2D(uNoise,p*.123+flow*.071+fleck.xz*.046).rgb;
  float warble=(eddies.r-.5)*.341+(fleck.g-.5)*.166+.036*sin(a*79.3+uTime*2.7);
  float offset=d+.364*runup+warble;
  float line=1.-smoothstep(.023,.361+.073*runup,abs(offset));
  float backwash=.49+.47*sin(d*11.4+uTime*2.87+eddies.g*3.1+fleck.r*2.6);
  float retreat=1.-smoothstep(-.044,1.31,d);
  float grit=.539*foam.g+.457*fleck.r+.224*foam.r;
  float value=clamp(.721*line+.261*backwash+.133*runup,0.,1.);
  float bubbles=smoothstep(.991,1.487,grit+value);
  vec3 eye=normalize(cameraPosition-vPosition);
  vec3 wave=normalize(vec3((fleck.r-.5)*.179,1.,(foam.g-.5)*.192));
  float glint=pow(max(0.,dot(eye,reflect(-uSun,wave))),77.);
  float edge=smoothstep(-.892,-.298,d)*(1.-smoothstep(1.191,2.411,d));
  float stain=1.-smoothstep(-.589,.249,d);
  float transparency=mix(.24,.451,stain)+bubbles*.48*retreat;
  transparency*=edge*(1.-smoothstep(43.,109.,length(cameraPosition-vPosition)));
  if(transparency<.008)discard;
  vec3 shallows=mix(vec3(.036,.278,.252),vec3(.007,.031,.047),uDusk);
  vec3 sand=mix(vec3(.191,.126,.069),vec3(.039,.032,.031),uDusk);
  vec3 foamTint=mix(vec3(.956,.969,.874),vec3(.072,.148,.209),uDusk);
  vec3 water=mix(shallows*(.8+.28*backwash),sand,stain);
  vec3 finalColor=mix(water,foamTint,min(1.,bubbles*retreat*(.806+uWet*.18)+line*.211));
  gl_FragColor=vec4(finalColor+vec3(1.,.817,.59)*glint*(.81-.77*uDusk),transparency);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function swash(root:T.Group,palette:Palette){
  const sections=68;
  const xyz:number[]=[],local:number[]=[],indices:number[]=[];
  const {x,z,rx,rz,rise,y}=strand;
  const offsets=[-1.071,-.781,-.59,-.34,-.16,-.041,.051,.23,.419,.77,1.33,2.532];
  const n=offsets.length;
  for(let i=0;i<=sections;i++){
    const angle=Math.PI*(i/sections*1.16-.08);
    const u=Math.sin(angle),v=Math.cos(angle);
    const length=Math.hypot(u*rx,v*rz);
    const height=(r:number)=>y+.013+rise*(Math.sqrt(1.-r*r)+wetTop(angle,r)*Math.pow(2*r*Math.sqrt(1.-r*r),.63));
    let bank=.77,deep=.9999;
    for(let j=0;j<10;j++){
      const radius=.5*(bank+deep);
      if(height(radius)>sea)bank=radius;else deep=radius;
    }
    const ledge=.5*(bank+deep);
    for(let k=0;k<n;k++){
      const d=offsets[k];
      const r=ledge+d/length;
      const h=d>0?sea:height(r);
      xyz.push(x+rx*u*r,.016+h,z+rz*v*r);
      local.push(d,angle);
      if(!i||!k)continue;
      const j=i*n+k;
      indices.push(j-n-1,j-n,j,j-n-1,j,j-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('shore',new T.Float32BufferAttribute(local,2));
  geo.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms:palette.uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='Flujo y reflujo de la cala';
  mesh.layers.set(2);
  mesh.renderOrder=2;
  root.add(mesh);
  geo.computeBoundingSphere();
  return {
    update(cam:T.Camera){
      const sphere=geo.boundingSphere!;
      mesh.visible=sphere.center.distanceToSquared(cam.position)<(109+sphere.radius)**2;
    },
    dispose(){material.dispose();},
  };
}
