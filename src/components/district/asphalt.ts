import { Color, Matrix4, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { lamps } from './spill';
import type { Workshop } from './studio';
import { count } from './street';

// The puddle highlights, patches, worn stripes and asphalt grain are all in street space.
// Hashing screen pixels for the grain would shimmer throughout the drive.
const fragmentShader=`
  uniform sampler2D tDiffuse;
  uniform vec3 color;
  uniform float offset;
  uniform float illuminated;
  uniform float seconds;
  uniform float seasonal;
  uniform vec3 lamps[${count}];
  varying vec4 vUv;
  varying vec3 vWorld;
  float hash(vec2 p) {
    vec3 n=fract(vec3(p.xyx)*.1031);
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
  }
  float ellipse(vec2 p){
    return smoothstep(.032,.0,abs(length(p)-.38));
  }
  float paint(vec2 at, vec2 extent){
    vec2 edge=abs(at)-extent;
    vec2 aa=fwidth(at)*.52+vec2(.0041,.0032);
    vec2 inside=1.-smoothstep(-aa,aa,edge);
    return inside.x*inside.y;
  }
  float wavelets(vec2 p){
    vec2 cell=floor(p);
    float h=hash(cell);
    vec2 centre=vec2(h,hash(cell+21.33))*.53+.235;
    float t=fract(seconds*.543+h*8.331);
    float dist=length(fract(p)-centre)-t*.226;
    return exp(-abs(dist)*76.)*sin(dist*182.)*(1.-t)*smoothstep(.0,.13,t);
  }
  void main(){
    vec2 p=vWorld.xz+vec2(offset,0.);
    float cell=floor((p.x+5.9)/11.8);
    float bay=mod(cell,${count}.);
    float x=p.x-cell*11.8;
    float z=p.y;
    float night=smoothstep(.376,.997,illuminated);
    float grit=noise(p*123.7);
    float aggregate=noise(p*51.19);
    float stain=noise(p*.686+noise(p*2.35)*.812);
    float cracks=noise(p*vec2(1.7,3.8))+noise(p*16.)*.089;
    float crack=1.-smoothstep(.003,.018,abs(cracks-.536));
    crack*=smoothstep(.23,.783,stain);
    float slick=smoothstep(.355,.793,stain*.521+.453*noise(p*vec2(.896,1.966))+.092*aggregate);
    float tire=abs(abs(mod(z-4.383,3.941)-1.973)-.79);
    float path=1.-smoothstep(.041,.283,tire);
    float puddle=clamp(slick+.421*(1.-smoothstep(4.231,5.082,z))-.189*path,0.,1.);
    float gritVar=(aggregate-.51)*.463+(grit-.5)*.417;
    vec3 base=color*(.783+.24*stain+gritVar-.17*path-.533*crack)*(1.-.336*puddle);
    float ruts=noise(vec2(12.,97.)*p)+noise(vec2(4.,35.)*p)*.57-.785;
    float drift=noise(vec2(4.48,2.31)*p)*.452-.232;
    float ripple=seasonal*puddle*wavelets(p*1.83);
    float scuff=ruts*(1.12-.524*puddle)+gritVar+drift+ripple*.784;
    float rough=.0014+.016*(1.-puddle);
    vec2 st=vUv.xy/max(vUv.w,.001);
    vec2 uv=st+vec2(.0047,.023)*scuff;
    vec3 bounce=vec3(0.);
    #ifdef REAL_REFLECTION
      bounce=texture2D(tDiffuse,uv).rgb*.26;
      bounce+=texture2D(tDiffuse,uv+vec2(0.,rough)).rgb*.21;
      bounce+=texture2D(tDiffuse,uv-vec2(0.,rough)).rgb*.21;
      bounce+=texture2D(tDiffuse,uv+vec2(rough*.434,0.)).rgb*.112;
      bounce+=texture2D(tDiffuse,uv-vec2(rough*.434,0.)).rgb*.112;
      bounce+=texture2D(tDiffuse,uv+vec2(rough*.723,rough*1.938)).rgb*.048;
      bounce+=texture2D(tDiffuse,uv-vec2(rough*.723,rough*1.938)).rgb*.048;
    #else
      float glass=pow(smoothstep(.22,.993,noise(vec2(p.x*1.252+scuff*.522,p.y*.295))),1.362);
      bounce=mix(vec3(.149,.231,.336),lamps[int(bay+.16)],glass)*.388;
    #endif
    vec3 eye=normalize(cameraPosition-vWorld);
    float grazing=.061+.94*pow(1.-eye.y,3.);
    vec3 diffuse=lamps[int(bay+.16)]*night*.047*exp(-abs(z-4.36)*.661);
    diffuse*=.763+.227*stain-.323*crack;
    float lampX=x+(x>2.91?-6.813:4.987);
    float lampIndex=x>2.91?mod(bay+1.,${count}.):bay;
    if(mod(lampIndex,2.)<.5||lampIndex==15.){
      float glow=max(.0,1.-dot(vec2(lampX,z-3.68),vec2(lampX,z-3.68))*.028);
      diffuse+=vec3(.11,.055,.022)*night*glow*glow;
    }
    // A row of zebra bars every third frontage, interrupted curb stripe and worn centre line.
    float crossStreet=1.-step(.5,mod(cell,3.));
    float stripeZ=mod(z-4.388,.713)-.351;
    float crossing=paint(vec2(x+4.411,stripeZ),vec2(1.229,.177))*step(4.424,z)*step(z,11.526)*crossStreet;
    float centre=paint(vec2(abs(x)-2.744,z-8.389),vec2(1.478,.066))*(1.-step(.21,-x)*crossStreet);
    float stripe=paint(vec2(x,z-4.645),vec2(5.884,.054))*(1.-crossStreet);
    float failure=.213*crack+.18*path+.062*stain;
    float erosion=smoothstep(.174+failure,.396+failure,.491*aggregate+.338*grit+.249*noise(p*18.27));
    float coverage=max(max(crossing,centre),stripe)*erosion;
    vec3 pigment=mix(vec3(.624,.677,.692),vec3(.881,.584,.175),stripe);
    base=mix(base,pigment*(.732-.469*night)*(1.+gritVar),coverage);
    base+=diffuse*(.934+gritVar);
    float dark=1.-.397*exp(-abs(z-4.276)*13.316);
    float reflectivity=(.079+.642*puddle+.437*grazing)*(.564+.418*night);
    vec3 result=base*dark+bounce*reflectivity*(1.-coverage*.76)*(.919+gritVar*.592);
    gl_FragColor=vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const vertexShader=`
  uniform mat4 textureMatrix;
  varying vec4 vUv;
  varying vec3 vWorld;
  void main(){
    vUv=textureMatrix*vec4(position,1.);
    vWorld=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;

export function wetRoad(s:Workshop, mobile:boolean, halfFloat:boolean, rain:boolean) {
  const shape=new PlaneGeometry(160,28);
  const uniforms={
    color:{value:new Color()},tDiffuse:{value:null},textureMatrix:{value:new Matrix4()},offset:s.distance,
    illuminated:s.exposure,seconds:s.time,seasonal:{value:rain?1:0},lamps:{value:lamps},
  };
  if(halfFloat) {
    const shader={uniforms,vertexShader,fragmentShader:'#define REAL_REFLECTION\n'+fragmentShader};
    const road=new Reflector(shape,{shader,textureWidth:mobile?502:858,textureHeight:mobile?366:534,multisample:0,clipBias:.001});
    // Reflector clones uniforms. Restore references to the street clock and time of day.
    const active=(road.material as ShaderMaterial).uniforms;
    active.illuminated=s.exposure;
    active.seconds=s.time;
    active.offset=s.distance;
    road.position.z=14;
    road.rotation.x=-Math.PI/2;
    s.root.add(road);
    return {
      surface:road,color:active.color.value as Color,
      dispose(){road.dispose();shape.dispose();},
    };
  }
  const paint=new ShaderMaterial({vertexShader,fragmentShader,uniforms});
  const road=new Mesh(shape,paint);
  road.position.z=14;
  road.rotation.x=-Math.PI/2;
  s.root.add(road);
  return {surface:road,color:uniforms.color.value,dispose(){paint.dispose();shape.dispose();}};
}
