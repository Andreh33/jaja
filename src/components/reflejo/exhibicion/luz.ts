import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group,
  Mesh, MeshBasicMaterial, PlaneGeometry, Points, ShaderMaterial, Sphere,
  SRGBColorSpace, Vector3
} from 'three';
import {rose, signal, type match} from './partida';

// One procedural lens, one projected pool of light, one draw for the whole
// swarm. No point lights or screen-space post process on the rest of the city.
const plane = `
  varying vec2 v;
  void main() {
    v=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const lens = `
  varying vec2 v;
  uniform float t, radius, success, miss, crew, waiting, playing;
  float line(float d,float w){
    return 1.-smoothstep(w,w+max(.004,fwidth(d)),abs(d));
  }
  void main() {
    float r=length(v);
    float a=atan(v.y,v.x+.00001);
    float speed=t*.24;
    float rim=r-1.;
    float wave=r-radius;
    float mark=step(.51,cos(32.*a));
    float vernier=step(.64,cos(8.*a))*step(-.4,cos(3.*a+speed));
    float brass=line(rim,.018)+line(rim-.069,.029)*mark*.88;
    float glow=exp(-19.*abs(rim))*.56;
    float laser=line(wave,.026)+.58*exp(-16.*abs(wave));
    float ticks=line(r-1.22,.012)*vernier*.84;
    float arcs=line(r-.69,.006)*smoothstep(.2,.8,sin(a*3.+t))*.8;
    float echo=line(r-1.-(1.-success)*1.45,.013)*success;
    vec3 cyan=vec3(.035,.87,.96), gold=vec3(1.,.51,.115);
    vec3 pulse=mix(cyan,vec3(1.,.08,.04),miss);
    float aligned=1.-smoothstep(.045,.15,abs(radius-1.));
    float strength=1.-waiting*.69;
    vec3 light=gold*(brass+glow+ticks)+pulse*(arcs+laser*strength);
    light+=vec3(.4,1.,.83)*(aligned*glow+echo+success*glow);
    float disc=1.-smoothstep(.98,1.43,r);
    float dark=.54*disc+.42*exp(-6.*abs(wave))*strength;
    float beam=(.24+.11*crew)*exp(-r*3.)+success*exp(-3.*r);
    light+=cyan*beam;
    float alpha=clamp(dark+length(light),0.,1.);
    if(alpha<.006)discard;
    gl_FragColor=vec4((light+vec3(.004,.012,.026)*disc)/max(.01,alpha),alpha);
    #include <colorspace_fragment>
  }`;
const projection = `
  varying vec2 v;
  uniform float t, success, miss, crew;
  void main() {
    float r=length(v),a=atan(v.y,v.x+.00001);
    float f=1.-smoothstep(0.,2.3,r);
    float ripple=exp(-30.*abs(r-1.4-success*.4));
    float ticks=smoothstep(.72,.93,cos(48.*a+t))*exp(-20.*abs(r-1.64));
    float points=exp(-17.*abs(r-2.14))*smoothstep(.55,.65,cos(16.*a));
    vec3 col=mix(vec3(.09,.82,.95),vec3(1.,.26,.12),miss);
    gl_FragColor=vec4(col, (.63+success*.32+crew*.11)*f+.73*ripple+ticks*.8+points);
    #include <colorspace_fragment>
  }`;
const swarm = `
  uniform float t, success, crew, miss;
  varying float power, warm;
  void main() {
    float u=position.x;
    float a=position.y+mod(t,60.)*6.2831853/5.;
    float stream=position.z;
    float f=fract(u+t*.15);
    float phi=a+f*10.;
    float r=.56*sin(3.14159*f)+.17*pow(cos(phi+f*5.),2.);
    float y=(f-.5)*1.29;
    if(stream>.66){
      r=.58+.98*pow(1.-f,4.);
      y=f*1.98-2.26;
    }
    vec3 p=vec3(r*cos(phi),y,r*sin(phi));
    p*=1.+success*(1.9+stream);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((27.+34.*stream+crew*7.)/max(1.,-eye.z),1.,22.);
    power=sin(3.14159*f)*(.75+.23*cos(10.*a+t)+.5*success);
    warm=stream<.22?1.:miss;
  }`;
const star = `
  varying float power, warm;
  void main() {
    vec2 p=gl_PointCoord*2.-1.;
    float d=dot(p,p);
    float glow=.34*pow(max(0.,1.-d),3.)+1.-smoothstep(.03,.16,d);
    gl_FragColor=vec4(mix(vec3(.08,.81,1.),vec3(1.,.54,.18),warm),power*glow);
    #include <colorspace_fragment>
  }`;

function title(){
  if (typeof document === 'undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=132;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle='#061d2a';
  ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(768,0);ctx.lineTo(740,132);ctx.lineTo(28,132);ctx.fill();
  ctx.textAlign='center';
  ctx.fillStyle='#f6cc80';ctx.fillRect(0,0,768,5);
  ctx.font='bold 30px Arial';
  ctx.fillText('L A B O R A T O R I O   /   L A T E C H',384,46);
  ctx.fillStyle='#cdfaf9';
  ctx.font='bold 68px Arial';
  ctx.fillText('P U L S O',384,114);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  const sign=new Mesh(new PlaneGeometry(2.45,.421),new MeshBasicMaterial({map,alphaTest:.5,toneMapped:false}));
  sign.position.y=1.73;
  return sign;
}

type View=ReturnType<ReturnType<typeof match>['view']>;
export function hologram(mobile:boolean){
  const root=new Group();
  root.name='Laboratorio Latech · Pulso';
  root.position.set(rose.x,rose.y,rose.z);
  const uniforms={
    t:{value:0},radius:{value:1},success:{value:0},miss:{value:0},
    crew:{value:0},waiting:{value:0},
  };
  const shared={uniforms,transparent:true,depthWrite:false,toneMapped:false};
  const ring=new Mesh(new PlaneGeometry(5.2,5.2),
    new ShaderMaterial({...shared,vertexShader:plane,fragmentShader:lens}));
  const pool=new Mesh(new PlaneGeometry(4.8,4.8),new ShaderMaterial({
    ...shared,vertexShader:plane,fragmentShader:projection,blending:AdditiveBlending
  }));
  pool.position.y=.158-rose.y;
  pool.rotation.x=-Math.PI*.5;
  const count=mobile?450:980;
  const data=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    data[i*3]=i/count;
    data[i*3+1]=(i%5)*Math.PI*.4;
    data[i*3+2]=(i*.61803398875)%1;
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(data,3));
  geo.boundingSphere=new Sphere(new Vector3(),7);
  const sparks=new Points(geo,new ShaderMaterial({
    ...shared,vertexShader:swarm,fragmentShader:star,blending:AdditiveBlending
  }));
  sparks.renderOrder=2;
  const sign=title();
  if(sign)root.add(sign);
  root.add(ring,pool,sparks);
  function draw(p:{x:number;z:number},ms:number,flash:number,peers:number,view?:View){
    const t=(ms%60000)/1000;
    root.rotation.y=Math.atan2(p.x-rose.x,p.z-rose.z);
    const u=uniforms;
    u.t.value=t;
    u.radius.value=view?.done?1+.075*Math.sin(t*2):signal(ms).radius;
    u.success.value=Math.max(0,flash);
    u.miss.value=Math.max(0,-flash);
    u.crew.value=peers;
    u.waiting.value=view?.locked?1:0;
    if(sign)sign.visible=!view || view.done;
  }
  function dispose(){
    root.removeFromParent();
    for(const obj of [sign,ring,pool,sparks]){
      if(!obj)continue;
      obj.geometry.dispose();obj.material.dispose();
    }
    sign?.material.map?.dispose();
  }
  return {root,draw,dispose};
}
