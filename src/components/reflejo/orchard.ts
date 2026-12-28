import {westCrown} from './poniente/flora-mesh';
import * as T from 'three';
import type {Part} from './city';

type Species=NonNullable<Part['foliage']>;
type Vec=T.Vector3;
const {sin,cos,sqrt,pow}=Math;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const golden=Math.PI*(3-sqrt(5));

export function leaves(part:Part){
 const kind=part.foliage!;
 const stretch=kind==='bush'?Math.min(10,Math.max(1,Math.round(part.w/part.d))):1;
 return 'grove-'+kind+'-'+stretch+(part.x+part.z<0?'a':'b');
}

// Offset different crowns deterministically. All offsets are part-local, so
// picking up, throwing or repairing a tree preserves each leaf's attachment.
export function crown(part:Part,compact:boolean){
 const kind=part.foliage!;
 if(kind==='pinar'||kind==='jara')return westCrown(kind);
 const vertices:number[]=[],normals:number[]=[],tints:number[]=[],coords:number[]=[],triangles:number[]=[],bends:number[]=[];
 let state=part.x+part.z<0?872283:382712;
 const next=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const variance=(factor:number)=>factor*(next()-.5);
 const swatch=new T.Color();
 function vertex(p:Vec,n:Vec,u:number,t:number,light:number,bend:number){
  vertices.push(p.x,p.y,p.z);
  normals.push(n.x,n.y,n.z);
  coords.push(u,t);
  bends.push(bend);
  tints.push(swatch.r*light,swatch.g*light,swatch.b*light);
 }
 // The silhouette lives on curled, folded shoots with radial normals.
 function sprig(index:number,stem:Vec,axis:Vec,width:number,roll:number,radial:Vec,sag:number,light:number){
  const u0=index%2*.5,v0=index<2?.5:0;
  const up=axis.clone().normalize();
  const tangent=V().crossVectors(up,Math.abs(up.y)>.94?V(0,0,1):V(0,1,0)).normalize().applyAxisAngle(up,roll);
  const front=V().crossVectors(tangent,up).normalize();
  let j=vertices.length/3;
  const l=axis.length(),columns=compact?1:2,rows=compact?1:2;
  const shade=next()*.39+.86;
  if(index===1)swatch.setRGB(.52,.67,.91);
  else if(index===3)swatch.setRGB(.54,.65,.79);
  else swatch.setRGB(.92,.93,.84);
  swatch.multiplyScalar(shade);
  for(let y=0;y<=rows;y++){
   const h=y/rows;
   const ridge=stem.clone().addScaledVector(axis,h);
   ridge.y-=h*h*sag;
   ridge.addScaledVector(front,sin(h*Math.PI)*l*.087);
   const v=v0+.006+h*.488;
   for(let x=0;x<=columns;x++){
    const u=x/columns;
    const k=u-.5;
    const p=ridge.clone().addScaledVector(tangent,width*k);
    p.addScaledVector(front,-Math.abs(k)*width*.177);
    const n=radial.clone().addScaledVector(front,.19).addScaledVector(tangent,k*.58).addScaledVector(up,.17*h).normalize();
    vertex(p,n,u0+.006+u*.488,v,light*(.42+.69*h),h*h*.012);
    if(y&&x)triangles.push(j-columns-2,j-columns-1,j,j-columns-2,j,j-1);
    j++;
   }
  }
 }

 function orange(){
  const count=compact?109:167;
  for(let i=0;i<count;i++){
   const a=i*golden+variance(.43);
   const height=2*(i+.5)/count-1;
   const r=sqrt(1-height*height);
   const radial=V(cos(a)*r,height,sin(a)*r);
   const outer=i%4!==0;
   const len=(outer?.34:.32)+variance(.08);
   const radius=outer?.265+variance(.134):.1+variance(.06);
   const stem=radial.clone().multiplyScalar(radius*(.946+.135*sin(a*3.1+height)));
   const axis=radial.clone().add(V(variance(.38),.28+variance(.47),variance(.42))).normalize().multiplyScalar(len);
   sprig(0,stem,axis,len*(.8+variance(.22)),variance(2.84),radial,.041+next()*.036,(outer?.77:.36)+.18*height);
  }
 }

 function spire(){
  const count=compact?64:97;
  for(let i=0;i<count;i++){
   const a=golden*i+variance(.26);
   const t=(i+next())/count;
   const side=V(cos(a),0,sin(a));
   const width=(.42+variance(.08))*(1-pow(t,1.67)*.79)*Math.min(1,.75+t*5);
   const axis=side.clone().multiplyScalar(width*(.59+next()*.32));
   axis.y=.213+variance(.047);
   const stem=side.clone().multiplyScalar(width*.25);stem.y=-.513+t*.813;
   sprig(1,stem,axis,.19+.63*width,variance(1.63),side.clone().setY(.16+t*.57).normalize(),.014,.66+t*.28);
  }
 }

 // A date palm is a graded spiral of young upright fronds and
 // long, ageing lower branches. Follow the bent midrib when folding
 // each pair of leaflets so the silhouette opens up against the sky.
 function palms(){
  const count=compact?26:34,rows=compact?5:9;
  for(let i=0;i<count;i++){
   const age=1-(i+.55)/count;
   const a=golden*i+variance(.43);
   const cx=cos(a),cz=sin(a);
   const length=(.186+.363*sqrt(age))*(.981+variance(.264));
   const rise=.608+variance(.125);
   const bend=.114+.884*age**1.25+variance(.145);
   const twist=variance(.74),drift=variance(.159);
   const breadth=(.051+.024*age)*(1+variance(.31));
   const bleach=age*age*(.53+next()*.39);
   swatch.setRGB(.729+.58*bleach,.877+.008*bleach,.982-.364*bleach);
   swatch.multiplyScalar(.81+next()*.42);
   let j=vertices.length/3;
   for(let k=0;k<=rows;k++){
    const u=k/rows;
    const run=.011+length*(.766*u+.234*u*u);
    const y=-.069+rise*u-bend*u*u;
    const slope=(rise-2*bend*u)/(length*(.766+.468*u));
    const curve=drift*u*u;
    const nadir=V(-cx*slope,1,-cz*slope).normalize();
    const span=breadth*(.79+.27*sin(Math.PI*u)-.179*u);
    for(let b=-1;b<=1;b++){
     const fold=.382+.123*sin(a*3+u*5)+twist*u*b;
     const w=span*b;
     const p=V(cx*run-cz*(curve+w),y,cz*run+cx*(curve+w));
     p.addScaledVector(nadir,-Math.abs(w)*fold);
     const n=nadir.clone().addScaledVector(V(cx,.38,cz),.464)
       .addScaledVector(V(-cz,0,cx),fold*b).normalize();
     const tint=(.443+.553*Math.sqrt(u))*(1.12-.33*age)+.071*(1-Math.abs(b));
     vertex(p,n,.25+b*.244,.006+u*.488,tint,u*u*(.015+.009*age));
     if(k&&b>-1)triangles.push(j-4,j-3,j,j-4,j,j-1);
     j++;
    }
   }
  }
 }
 function shrub(species:Species){
  const stretch=species==='bush'?Math.min(10,Math.max(1,Math.round(part.w/part.d))):1;
  const count=stretch*(compact?32:48);
  for(let i=0;i<count;i++){
   const a=golden*i+variance(.47);
   const t=next();
   const radial=V(sin(a),t*.72,cos(a)).normalize();
   const level=radial.clone().multiplyScalar(next()*.24);
   level.y=t*.27-.234;
   const outward=V(.29*sin(a),.39+variance(.12),.29*cos(a)).normalize();
   const base=vertices.length/3;
   sprig(3,level,outward.multiplyScalar(.47+variance(.21)),.43+variance(.14),variance(1.43),radial,.085,.47+.51*t);
   const dx=i%stretch-(stretch-1)*.5;
   for(let j=base*3;j<vertices.length;j+=3)vertices[j]=(vertices[j]+dx)/stretch;
  }
 }
 switch(kind){
  case 'orange':orange();break;
  case 'cypress':spire();break;
  case 'palm':palms();break;
  default:shrub(kind);
 }
 const mesh=new T.BufferGeometry();
 mesh.setIndex(triangles);
 mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 mesh.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 mesh.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
 mesh.setAttribute('flex',new T.Float32BufferAttribute(bends,1));
 return mesh;
}

// Branch tips flex most. The colour and depth passes use exactly the same bend,
// so a patch of sun follows the movement of the leaves above it.
export function orchard(compact:boolean,wet:{value:number},dusk:{value:number},manager?:T.LoadingManager){
 const seconds={value:0};
 const image=new T.TextureLoader(manager).load('/district/reflejo/hojas-'+(compact?1:2)+'k.webp');
 image.colorSpace=T.SRGBColorSpace;
 image.anisotropy=2;
 const mat=new T.MeshStandardMaterial({map:image,vertexColors:true,roughness:.71,metalness:.015,alphaTest:.32,side:T.DoubleSide});
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:image,alphaTest:.31,side:T.DoubleSide});
 mat.shadowSide=T.DoubleSide;
 mat.customProgramCacheKey=()=> 'ramas-02';
 depth.customProgramCacheKey=()=> 'sombras-ramas-01';
 const bend=(shader:T.WebGLProgramParametersWithUniforms)=>{
  shader.uniforms.seconds=seconds;
  shader.uniforms.storm=wet;
  shader.vertexShader='attribute float flex; uniform float seconds; uniform float storm;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>', `
   #include <begin_vertex>
   vec3 crown=(instanceMatrix*vec4(position,1.)).xyz;
   float broad=sin(crown.x*.75+crown.z*.43+seconds*1.6)+.5*sin(crown.z*.347-seconds*2.7);
   float soft=sin(crown.x*4.32+crown.y*4.8+crown.z*2.94+seconds*4.4);
   float push=flex*(.79+storm*.81);
   transformed.x+=push*(broad+soft*.39);
   transformed.y+=push*soft*.46;
   transformed.z+=push*(.35*broad+.46*soft);
   `);
 };
 mat.onBeforeCompile=shader=>{
  bend(shader);
  shader.uniforms.evening=dusk;
  shader.fragmentShader='uniform float evening;uniform float storm;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal*=faceDirection;
   normal=normalize(normal+mat3(viewMatrix)*vec3(.05,.06,.02));
   `)
   .replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=.68-.26*storm;
   `)
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    float saturation=dot(diffuseColor.rgb,vec3(.24,.69,.07));
    diffuseColor.rgb=mix(vec3(saturation),diffuseColor.rgb,.859)*1.12;
    vec3 shineDir=mat3(viewMatrix)*normalize(vec3(.72,.389,.52));
    float through=pow(max(0.,dot(-normalize(vViewPosition),shineDir)),3.);
    vec3 bounce=vec3(.107,.143,.098)+vec3(1.05,.81,.34)*through*(1.-storm*.83);
    totalEmissiveRadiance+=diffuseColor.rgb*bounce*(1.-evening*.92);
   `);
 };
 depth.onBeforeCompile=bend;
 return {mat,depth,seconds,image,dispose(){image.dispose();mat.dispose();depth.dispose()}};
}
