import * as T from 'three';
import {assembly} from '../pistas-formas';

export const ivory=0xffefcf,red=0xd74239,blue=0x143965,brass=0xe7a342,ink=0x152338,teal=0x147378;
export const lamps=[0xffd987,0xff8152,0xff477d,0x6cebe8,0xfff1be];
export type Batch=ReturnType<typeof assembly>;
export type Power={value:number};
export function enamel(f:Batch,name:string,power:Power,strength=.19){
 const mesh=f.mesh(name,.48,.28);
 mesh.material.onBeforeCompile=(s)=>{
  s.uniforms.fairGlow=power;
  s.uniforms.fairFactor={value:strength};
  s.fragmentShader='uniform float fairGlow;uniform float fairFactor;\n'+s.fragmentShader.replace(
    '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*(fairGlow*fairFactor);`);
 };
 mesh.material.customProgramCacheKey=()=> 'fair-enamel-1';
 return mesh;
}
export function sparkle(){
 const xyz:number[]=[],tints:number[]=[],size:number[]=[];
 const c=new T.Color();
 function add(x:number,y:number,z:number,hex:number,diameter=.22){
  c.setHex(hex);
  xyz.push(x,y,z);tints.push(c.r,c.g,c.b);size.push(diameter);
 }
 function build(name:string,power:Power,clock:Power){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geometry.setAttribute('diameter',new T.Float32BufferAttribute(size,1));
  const mat=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,
   uniforms:{power,clock},
   vertexShader:`
    uniform float power,clock;
    varying vec3 vColor; varying float vIntensity;
    attribute float diameter;
    void main(){
     vec3 transformed=position;
     #include <project_vertex>
     float chase=.68+.32*cos(clock*2.7+.47*float(gl_VertexID));
     float distanceToEye=max(1.,-mvPosition.z);
     gl_PointSize=clamp(diameter*840./distanceToEye,1.35,62.);
     vColor=color;
     vIntensity=(.062+1.53*power)*chase*(1.-smoothstep(68.,205.,distanceToEye));
    }`,
   fragmentShader:`
    varying vec3 vColor; varying float vIntensity;
    void main(){
     vec2 uv=gl_PointCoord*2.-1.;float d=dot(uv,uv);
     float core=1.-smoothstep(.032,.119,d);
     float glow=.34*pow(max(0.,1.-sqrt(d)),2.);
     gl_FragColor=vec4(mix(vColor,vec3(1.),.24*core),vIntensity*(core+glow));
     #include <colorspace_fragment>
    }`,
  });
  const result=new T.Points(geometry,mat);
  result.name=name;
  return result;
 }
 return {add,build};
}
export type Sparks=ReturnType<typeof sparkle>;

// All marquees on a shared atlas, including shadow and pinstripe contours.
export function signs(power:Power){
 const entries:{x:number;y:number;z:number;w:number;h:number;angle:number;label:string;color:string}[]=[];
 function add(x:number,y:number,z:number,w:number,h:number,angle:number,label:string,color='#164357'){
  entries.push({x,y,z,w,h,angle,label,color});
 }
 function build(){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  const scale=entries.length>14?.625:1;
  canvas.width=1024*scale;canvas.height=entries.length*144*scale;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.scale(scale,scale);
  const verts:number[]=[],uv:number[]=[],ids:number[]=[];
  for(const [i,{x,y,z,w,h,angle,label,color}] of entries.entries()){
   const top=i*144;
   ctx.fillStyle=color;ctx.fillRect(0,top,1024,144);
   for(const [j,ink] of ['#ffb456','#ffe4aa'].entries()){
    const pad=4+j*5;
    ctx.strokeStyle=ink;ctx.lineWidth=j?1.7:4;ctx.strokeRect(pad,top+pad,1024-pad*2,144-pad*2);
   }
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='900 110px Georgia, serif';
   ctx.fillStyle='#451825';ctx.fillText(label,516,top+84,940);
   ctx.fillStyle='#ffae4f';ctx.fillText(label,512,top+81,940);
   ctx.fillStyle='#fff7d4';ctx.fillText(label,512,top+76,940);
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    verts.push(x+a*w*.5*Math.cos(angle),y+b*h*.5,z-a*w*.5*Math.sin(angle));
    uv.push(a>0?.998:.002,1-(i+(b>0?.013:.987))/entries.length);
   }
   const k=i*4;ids.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:texture});
  mat.onBeforeCompile=s=>{
   s.uniforms.marqueePower=power;
   s.fragmentShader='uniform float marqueePower;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb*=.71+.84*marqueePower;`);
  };
  mat.customProgramCacheKey=()=> 'fair-marquee-1';
  const mesh=new T.Mesh(geo,mat);mesh.name='Letras de feria';
  return mesh;
 }
 return {add,build};
}
export type Letters=ReturnType<typeof signs>;
