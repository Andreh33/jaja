import * as T from 'three';
import type {Part} from './city';
import {assembly} from './pistas-formas';

// Puebla. The long axis follows Enebro and Aliso, with the southern
// pedestrian gate facing C. Madroño. Keep the two cross aisles clear.
export const madrono={x:3257.5,z:585.4,yaw:.088};
export const courts=[-21,0,21];
const {sin,cos,hypot,PI}=Math;
const {x,z,yaw}=madrono,c=cos(yaw),s=sin(yaw);
const iron=0x455b52,paint=0xffeed2;
const fence:number[][]=[];
for(const side of [-1,1]){
 fence.push([-13.5,32*side,-11,32*side],[-8.4,32*side,13.5,32*side]);
 for(const [a,b] of [[-32,-11.8],[-9.2,9.2],[11.8,32]])fence.push([13.5*side,a,13.5*side,b]);
}
export function courtWalls(){
 const parts:Part[]=[];
 function wall(i:number,j:number,w:number,d:number,h:number){
  parts.push({x:x+c*i+s*j,z:z+c*j-s*i,y:h*.5,w,d,h,ry:yaw,surface:'steel',color:'#455b52',fixed:true});
 }
 for(const [a,b,u,v] of fence)wall((a+u)/2,(b+v)/2,u-a+.073,v-b+.073,2.31);
 for(const j of courts)for(const d of [-1,1])wall(12.32*d,j,.195,.195,3.376);
 return parts;
}

function wiring(){
 const p:number[]=[],uv:number[]=[],index:number[]=[];
 for(const [a,b,u,v] of fence){
  const i=p.length/3,h=2.297,w=hypot(u-a,v-b);
  p.push(a,.106,b,u,.106,v,u,h,v,a,h,b);
  uv.push(0,0,w,0,w,h,0,h);
  index.push(i,i+1,i+2,i,i+2,i+3);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(index);
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,color:0x344c43,transparent:true,opacity:.88,depthWrite:false,forceSinglePass:true});
 // Analytic coverage fades to the average wire density beyond pixel size.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vLink;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vLink=vec2(uv.x+uv.y,uv.x-uv.y)*8.6;');
  shader.fragmentShader='varying vec2 vLink;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   vec2 w=max(fwidth(vLink),vec2(.001));
   vec2 edge=abs(fract(vLink+.5)-.5);
   vec2 wires=clamp((.033+.5*w-edge)/w,0.,1.)*min(vec2(1.),.098/w);
   diffuseColor.a*=mix(max(wires.x,wires.y),.103,smoothstep(.35,1.08,max(w.x,w.y)));
  `);
 };
 const mesh=new T.Mesh(geometry,material);
 mesh.name='Malla de simple torsión';
 return mesh;
}

export function madronoGround(mobile:boolean){
 const f=assembly(),r=new T.Group();
 r.position.set(x,0,z);r.rotation.y=yaw;r.name='Pistas de Madroño';
 f.box(0,.028,0,32,.056,78,0x699043);
 f.box(0,.045,0,26.99,.052,64,0xa65543);
 const stripe=(a:number,b:number,w:number,d:number,h=.077)=>f.box(a,h,b,w,.004,d,paint);
 function circle(a:number,b:number,radius:number,start=0,len=2*PI){
  f.put(new T.RingGeometry(radius-.031,radius+.031,mobile?44:72,1,start,len).rotateX(-PI/2),a,.081,b,paint);
 }
 for(const j of courts){
  f.box(0,.072,j,24,.005,15,0xc96a50);
  stripe(0,j,.058,15);circle(0,j,1.704);
  for(const d of [-1,1]){
   stripe(d*12,j,.061,15);stripe(0,j+7.5*d,24,.061);
   f.box(d*9.504,.075,j,4.929,.003,4.306,0xac4936);
   stripe(7.042*d,j,.055,4.3);
   for(const side of [-1,1]){
    stripe(d*9.52,j+2.149*side,4.96,.055);
    stripe(d*11.365,j+6.748*side,1.27,.055);
    for(let k=0;k<4;k++)stripe((8.122+k*.886)*d,j+2.228*side,.052,.138);
   }
   circle(d*7.042,j,1.697);
   circle(d*10.73,j,6.75,d>0?PI/2:-PI/2,PI);
   f.box(d*12.32,1.73,j,.147,3.342,.147,iron);
   f.box(d*12.32,.792,j,.192,1.454,.192,0x35596d);
   f.box(d*11.835,3.421,j,1.1,.128,.097,iron);
   f.bar([12.32*d,2.066,j],[11.295*d,3.35,j],.043,iron);
   f.box(d*11.295,3.399,j,.08,.063,1.417,iron);
  }
 }
 for(const [a,b,u,v] of fence){
  const count=Math.ceil(hypot(a-u,b-v)/4.5);
  for(let i=0;i<=count;i++){
   const x=a+(u-a)*i/count,z=b+(v-b)*i/count;
   f.bar([x,.061,z],[x,2.341,z],.038,iron);
  }
  f.bar([a,2.3,b],[u,2.3,v],.025,iron);
  f.box((a+u)/2,.095,(b+v)/2,u-a+.12,.086,v-b+.12,0x927c6c);
 }
 for(const side of [-1,1])f.box(-9.7,.064,side*35.55,2.5,.018,7.1,0xc4bda9);
 const pavement=f.mesh('Cemento rojo · tres pistas',.84,.01);
 pavement.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vAsphalt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vAsphalt=position.xz;');
  shader.fragmentShader='varying vec2 vAsphalt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 g=floor(vAsphalt*17.53);
   vec3 p=fract(g.xyx*vec3(.1231,.1019,.1423));
   p+=dot(p,p.yzx+19.23);
   float grain=fract((p.x+p.y)*p.z)-.5;
   float mottle=sin(vAsphalt.x*2.35+cos(vAsphalt.y*1.73))*sin(vAsphalt.y*2.744);
   diffuseColor.rgb*=1.+(diffuseColor.g>diffuseColor.r?.39:.147)*(grain+.23*mottle);
  `);
 };
 r.add(pavement,wiring());
 return r;
}
