import * as T from 'three';
import type {Part} from './city';
import {assembly} from './pistas-formas';
import {pavingFace} from './vega/firme-local';

// Puebla. The long axis follows Enebro and Aliso, with the southern
// pedestrian gate facing C. Madroño. Keep the two cross aisles clear.
export const madrono={x:3257.5,z:585.4,yaw:.088,floor:.113};
export const courts=[-21,0,21];
const {sin,cos,hypot,PI}=Math;
const {x,z,yaw}=madrono,c=cos(yaw),s=sin(yaw);
const iron=0x848887,paint=0xffeed2;
const coping=.704;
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
 for(const [a,b,u,v] of fence)wall((a+u)/2,(b+v)/2,u-a+.192,v-b+.192,2.34);
 for(const j of courts)for(const d of [-1,1])wall(12.32*d,j,.195,.195,3.376);
 return parts;
}

function wiring(){
 const p:number[]=[],uv:number[]=[],index:number[]=[];
 for(const [a,b,u,v] of fence){
  const h=2.297,w=hypot(u-a,v-b),n=Math.ceil(w/2);
  for(let k=0;k<=n;k++){
   const i=p.length/3,t=k/n,x=a+t*(u-a),z=b+t*(v-b);
   p.push(x,coping-.017,z,x,h,z);
   uv.push(w*t,0,w*t,h-coping);
   if(k)index.push(i-2,i,i+1,i-2,i+1,i-1);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(index);
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,color:0x68706e,transparent:true,opacity:.94,depthWrite:false,forceSinglePass:true});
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
 // Register the court and its attached hoop and ball for terrain displacement.
 r.position.set(x,0,z);r.rotation.y=yaw;r.name='Vegas Bajas · Pistas de Madroño';
 function slab(j:number,w:number,d:number,y:number,tint:number,step:number){
  const geo=pavingFace([[-w/2,j-d/2],[w/2,j-d/2],[w/2,j+d/2],[-w/2,j+d/2]],[x,z],yaw,step);
  f.put(geo,0,y,0,tint);
 }
 slab(0,32,78,.091,0x699043,5);
 slab(0,26.99,64,.105,0xa65543,2.5);
 const stripe=(a:number,b:number,w:number,d:number,h=.126)=>
  f.put(new T.PlaneGeometry(w,d,Math.ceil(w/1.35),Math.ceil(d/1.35)).rotateX(-PI/2),a,h,b,paint);
 function circle(a:number,b:number,radius:number,start=0,len=2*PI){
  f.put(new T.RingGeometry(radius-.031,radius+.031,mobile?44:72,1,start,len).rotateX(-PI/2),a,.127,b,paint);
 }
 for(const j of courts){
  slab(j,24,15,madrono.floor,0xc96a50,2.5);
  stripe(0,j,.058,15);circle(0,j,1.704);
  for(const d of [-1,1]){
   stripe(d*12,j,.061,15);stripe(0,j+7.5*d,24,.061);
   f.put(new T.PlaneGeometry(4.929,4.306,5,5).rotateX(-PI/2),d*9.504,.119,j,0xac4936);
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
  const count=Math.ceil(hypot(a-u,b-v)/3.35);
  for(let i=0;i<=count;i++){
   const x=a+(u-a)*i/count,z=b+(v-b)*i/count;
   f.bar([x,coping-.071,z],[x,2.341,z],.038,iron);
   f.bar([x,2.338,z],[x,2.366,z],.043,0x576566,6,.034);
   if(i===count)continue;
   const w=(u-a)/count,d=(v-b)/count;
   f.box(x+w/2,.374,z+d/2,w+(w?0:.19),.592,d+(d?0:.19),0xb2cb96);
   f.box(x+w/2,.69,z+d/2,w+(w?0:.227),.057,d+(d?0:.227),0xa7ba9c);
   f.bar([x,2.3,z],[x+w,2.3,z+d],.025,iron,5);
  }
 }
 for(const side of [-1,1])f.put(new T.PlaneGeometry(2.5,7.1,3,7).rotateX(-PI/2),-9.7,.109,side*35.55,0xc4bda9);
 const pavement=f.mesh('Cemento rojo · tres pistas',.84,.01);
 pavement.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vAsphalt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vAsphalt=position;');
  shader.fragmentShader='varying vec3 vAsphalt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 g=floor(vAsphalt.xz*17.53);
   vec3 p=fract(g.xyx*vec3(.1231,.1019,.1423));
   p+=dot(p,p.yzx+19.23);
   float grain=fract((p.x+p.y)*p.z)-.5;
   float mottle=sin(vAsphalt.x*2.35+cos(vAsphalt.z*1.73))*sin(vAsphalt.z*2.744);
   diffuseColor.rgb*=1.+(diffuseColor.g>diffuseColor.r ? .39 : .147)*(grain+.23*mottle);
   vec2 pitch=fwidth(vec2((vAsphalt.x+vAsphalt.z)/.394,vAsphalt.y/.196));
   if(vAsphalt.y>.11 && vAsphalt.y<.668 && diffuseColor.g>diffuseColor.r){
    float row=(vAsphalt.y-.084)/.196;
    vec2 joint=vec2((vAsphalt.x+vAsphalt.z)/.394+.5*mod(floor(row),2.),row);
    vec2 dist=abs(fract(joint+.5)-.5);
    vec2 grout=1.-smoothstep(vec2(.006),vec2(.022)+pitch,dist);
    diffuseColor.rgb*=1.-.24*max(grout.x,grout.y)*(1.-smoothstep(.15,.55,length(pitch)));
   }
  `);
 };
 r.add(pavement,wiring());
 return r;
}
