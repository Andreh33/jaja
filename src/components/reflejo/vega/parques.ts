import * as T from 'three';
import type {Part} from '../city';
import {crown} from '../orchard';
import {assembly} from '../pistas-formas';
import type {Valley} from './data';
import {level,paseo,wildlife} from './parques-vida';
import {fuente} from './parques-fuente';
import {entryLight,isaacMesh} from './parques-isaac';
import {surface} from './parques-relieve';
import type { Masking, Slice } from './masking';
import {centers,paths,trees,grass,ponds,lamps,benches,border,span,type Batch,type Pair} from './parques-plano';

export {parquesSolids} from './parques-plano';
const {PI,sin,cos}=Math;
const tau=2*PI,green=0x345245,oak=0x99512e,ivory=0xffefcf;

function pool(i:number,wake:T.Vector2[],clock:T.IUniform<T.Vector2>){
 const mat=new T.MeshStandardMaterial({color:i===0?0x32695d:0x253d2f,roughness:.224,metalness:.19});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uFlock={value:wake};shader.uniforms.uPark=clock;shader.uniforms.uSpouts={value:i};
  shader.vertexShader='varying vec2 vPond;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vPond=position.xz;');
  shader.fragmentShader='varying vec2 vPond;uniform vec2 uPark;uniform vec2 uFlock[6];uniform float uSpouts;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    float time=uPark.x;
    vec2 p=vPond;
    float ripple=0.,shadow=0.;
    for(int i=0;i<6;i++){
     vec2 q=p-uFlock[i];
     float r=dot(q,q);
     if(r<1.6){
      float d=sqrt(r);
      float amp=i>2?.53:1.;
      ripple+=amp*sin(32.*d-time*7.7)*(1.-smoothstep(.0,1.21,d));
      shadow+=amp*(1.-smoothstep(.04,.211,r));
     }
    }
    vec2 wave=vec2(sin(dot(p,vec2(4.3,9.7))+time+sin(p.y*6.4-time)),
       sin(dot(p,vec2(11.9,5.6))-time*1.4+sin(p.x*3.2+time*1.7)));
    float distant=1.-abs(dot(normalize(vViewPosition),viewMatrix[1].xyz));
    float t=.5+.5*sin(p.x*1.43+p.y*.79+sin(p.x*.871)+dot(wave,vec2(.21)));
    float ring=length(p-vec2(.096,3.456));
    ripple+=uSpouts*(1.-smoothstep(.3,2.9,ring))*sin(21.*ring-8.3*time);
    float reflected=smoothstep(.53,1.24,t+.155*wave.x+.077*wave.y)*distant;
    diffuseColor.rgb*=.739+.217*t+.093*wave.x+.055*wave.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.179,.328,.405),.037+.113*ripple+.614*reflected);
    diffuseColor.rgb*=1.-min(.82,shadow*.81);
    totalEmissiveRadiance+=vec3(.781,.929,1.)*(1.-.854*uPark.y)*
      (.008+.121*reflected+.062*max(0.,ripple)+.431*smoothstep(1.766,2.1,wave.x+wave.y+.34*ripple));
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+vec3(wave.x+ripple,wave.y-ripple,wave.y)*.055);
   `);
 };
 const mesh=new T.Mesh(surface(ponds[i],centers[i],2.5),mat);
 mesh.name='Agua · ondas concéntricas';mesh.position.y=level;mesh.receiveShadow=true;
 return mesh;
}

function planting(i:number,f:Batch,group:T.Group,canopy:T.Texture,mobile:boolean,clock:T.IUniform<T.Vector2>){
 const mat=new T.MeshStandardMaterial({map:canopy,vertexColors:true,side:T.DoubleSide,roughness:.749,alphaTest:.32});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uPark=clock;
  shader.vertexShader='attribute float flex;uniform vec2 uPark;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`
   #include <begin_vertex>
    vec3 loc=(instanceMatrix*vec4(position,1.)).xyz;
    transformed.x+=flex*(sin(loc.x*.71+uPark.x*1.816)+.319*sin(loc.y*1.45+uPark.x*3.34));
    transformed.y+=flex*.6*cos(loc.z*2.7-uPark.x*2.56);
   `);
 };
 const all:T.InstancedMesh[]=[];
 const matrix=new T.Matrix4(),tint=new T.Color(),up=new T.Vector3(0,1,0);
 const scale=new T.Vector3(),quat=new T.Quaternion(),offset=new T.Vector3();
 for(const foliage of ['palm','orange','bush'] as const){
  const rows=trees[i].filter(([, ,h])=>foliage==='bush'||(foliage==='palm')===(h>=10));
  const part:Part={x:1,y:0,z:1,w:1,d:1,h:1,foliage,color:'#87ad5b',surface:'plant'};
  const m=new T.InstancedMesh(crown(part,true),mat,rows.length);
  m.name=foliage==='palm'?'Washingtonias':foliage==='orange'?'Prunos y arboleda':'Jardinería baja';
  for(const [j,[x,z,h]] of rows.entries()){
   if(foliage==='palm'){
    const r=.156+.032*cos(j*2.49);
    f.bar([x,.038,z],[x,h,z],r*1.49,0x897560,9,r);
    f.bar([x,.041,z],[x,1.273,z],r*2.741,0x7f6f57,11,r*1.47);
    f.bar([x,h-.677,z],[x,h+.364,z],r*1.62,0x634932,9,.427);
    for(let k=0;k<8;k++){
     const a=k*tau/8;
     f.bar([x,h+.25,z],[x+.426*cos(a),h-.967+.26*cos(a*3),z+.426*sin(a)],.153,0x836637,5,.052);
    }
    const w=4.126+.46*sin(j);
    offset.set(x,h+.489,z);scale.set(w,w*1.03,w);tint.setHex(j%3?0xcbdeab:0x9aca8f);
   }else if(foliage==='orange'){
    const r=h<5?.112:.216;
    f.bar([x,.04,z],[x,h*.695,z],r*1.31,0x75634d,8,r*.741);
    for(let k=0;k<4;k++){
     const a=k*2.4+j;
     f.bar([x,h*(.394+.046*k),z],[x+h*.209*cos(a),h*.892,z+h*.211*sin(a)],r*.762,0x675948,6,.037);
    }
    const w=h*.951;
    scale.set(w,w*.92,w);offset.set(x,h*.86,z);
    tint.setHex(h<5&&j%3===0?0xc5798d:j%2?0xa9d890:0xc9d58f);
   }else{
    offset.set(x,.224,z);scale.set(1.884,.479,1.572);tint.setHex(j%2?0xa4c270:0xc8ca77);
   }
   m.setMatrixAt(j,matrix.compose(offset,quat.setFromAxisAngle(up,j*2.399),scale));
   m.setColorAt(j,tint);
  }
  m.receiveShadow=true;m.castShadow=!mobile;all.push(m);group.add(m);
 }
 return ()=>all.forEach(m=>m.dispose());
}

function playground(i:number,f:Batch){
 const [x,z]=i===0?[35,21]:[4,-26];
 const zinc=0x79878a,yellow=0xf5b942,red=0xc65136,blue=0x227e8c;
 span(f,[x-13,z],[x+13,z],i===1?.101:.058,.046,11.91,0xcca86f,centers[i]);
 for(const d of [-1,1]){
  for(const s of [-1,1]){
   f.bar([x-6.65+d*2.49,.084,z+s*1.184],[x-6.65+d*2.49,2.916,z],.081,d>0?blue:red);
   f.bar([x+3.216+d*.927,.084,z+s*.91],[x+3.216+d*.927,3.319,z+s*.91],.084,oak);
  }
  for(const s of [-1,1])f.bar([x-6.65+d*1.122+s*.306,.641,z],[x-6.65+d*1.122+s*.306,2.891,z],.016,zinc,5);
  f.box(x-6.65+d*1.122,.609,z,.709,.071,.371,green);
  f.box(x+3.216,2.06,z+.91*d,1.846,.739,.088,d>0?red:blue);
  f.bar([x+4.16,1.639,z+.497*d],[x+6.848,.337,z+.497*d],.112,yellow);
  f.bar([x+1.79,.085,z+.391*d],[x+2.35,1.61,z+.391*d],.064,zinc);
 }
 f.bar([x-9.342,2.916,z],[x-3.948,2.916,z],.082,yellow);
 f.box(x+3.216,1.61,z,1.98,.146,1.926,oak);
 f.put(new T.ConeGeometry(1.736,.891,4).rotateY(PI/4),x+3.216,3.724,z,blue);
 f.put(new T.BoxGeometry(3,.102,.976).rotateZ(-.452),x+5.504,.934,z,red);
 f.box(x+7.109,.271,z,.629,.094,1.104,red);
 for(let k=0;k<6;k++)f.bar([x+1.866+.08*k,.273+.231*k,z-.398],[x+1.866+.08*k,.273+.231*k,z+.398],.043,oak);
}

function furniture(i:number,f:Batch){
 const bulbs=assembly();
 if(i===0)entryLight(f,bulbs);
 for(const [x,z,a] of benches[i]){
  const p=(u:number,v:number):Pair=>[x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v];
  for(const d of [-1,1]){
   const k=d*.786;
   span(f,p(k,-.216),p(k,.241),.259,.373,.068,green);
   span(f,p(k,.202),p(k,.279),.725,.514,.064,green);
  }
  for(let j=0;j<4;j++){
   const v=-.193+j*.132,w=.246+j*.032;
   span(f,p(-.985,v),p(.985,v),.484,.053,.108,j%2===0?oak:0xa7693d);
   span(f,p(-.985,w),p(.985,w),.588+.103*j,.088,.055,oak);
  }
 }
 for(const [x,z] of lamps[i]){
  f.bar([x,.055,z],[x,.63,z],.119,green,8,.096);
  f.bar([x,.63,z],[x,3.814,z],.067,green,8,.046);
  f.bar([x,3.746,z],[x,3.864,z],.097,green,8,.188);
  bulbs.bar([x,3.866,z],[x,4.269,z],.166,ivory,8,.217);
  f.bar([x,4.275,z],[x,4.461,z],.313,green,8,.109);
  for(let j=0;j<4;j++){
   const a=j*PI/2;
   f.bar([x+.166*cos(a),3.833,z+.166*sin(a)],[x+.216*cos(a),4.278,z+.216*sin(a)],.018,green,4);
  }
 }
 return bulbs.mesh('Farolas del paseo');
}

export function parques(_data:Valley,mobile:boolean,canopy:T.Texture,only?:number,masks?:Masking):T.Group[]{
 return centers.flatMap(([x,z],i)=>{
  if(only!==undefined && i!==only)return [];
  const group=new T.Group(),clock={value:new T.Vector2()},f=assembly();
  group.name=i===0?'Parque Municipal de Montijo':'Parque de los Patos · Puebla';
  group.position.set(x,0,z);
  // The park meets existing 75 mm sidewalks on two sides in Puebla.
  const rise=i===1?.045:0;
  f.put(surface(grass[i],centers[i]),0,.047+rise,0,0x77994c);
  for(const [j,line] of paths[i].entries())for(let k=1;k<line.length;k++){
   const y=.058+rise+.001*j;
   span(f,line[k-1],line[k],y,.009,j===0?4.05:2.564,0xd3b989,centers[i]);
   f.bar([line[k][0],y-.008,line[k][1]],[line[k][0],y+.005,line[k][1]],1.37,0xd3b989,11);
  }
  const [u,v]=i===0?[-20,-13.097]:[-13.55,2.17];
  f.put(new T.RingGeometry(5.43,8.52,56).rotateX(-PI/2),u,.081+rise,v,0xd9bf8e);
  f.bar([u,.061,v],[u,.216,v],4.359,0xbfb5a4,32);
  f.bar([u,.217,v],[u,.242,v],4.149,0x597733,32);
  for(let k=0;k<42;k++){
   const a=k*2.399,r=3.73*Math.sqrt((k+1)/43);
   f.put(new T.IcosahedronGeometry(1,0).scale(.64,.516,.614),u+r*cos(a),.413,v+r*sin(a),k%3===0?0xb24864:0x809447);
  }
  const slices:Slice[]=[];
  border(i,undefined,f,mobile,slices);playground(i,f);
  if(i===0)group.add(isaacMesh(centers[0],masks));
  if(i===1)group.add(fuente(f,mobile,clock));
  const bulbs=furniture(i,f);
  const free=planting(i,f,group,canopy,mobile,clock);
  const land=f.mesh('Alamedas y jardines',.86,.015);
  masks?.indexed(land,slices);
  land.castShadow=!mobile;
  land.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vGarden;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vGarden=position;');
   shader.fragmentShader='varying vec3 vGarden;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 q=floor(vGarden*24.1);
    vec3 r=fract(q*vec3(.117,.141,.161));
    r+=dot(r,r.zxy+31.71);
    float textureGrain=fract((r.x+r.z)*r.y)-.5;
    float dapples=sin(vGarden.x*1.292+sin(vGarden.z*2.41))*sin(vGarden.z*.73+vGarden.x*.522);
    diffuseColor.rgb*=1.+textureGrain*.217+dapples*(vGarden.y<.089?.123:.041);
   `);
  };
  const animals=wildlife(i===0,mobile),people=paseo(i===0,mobile);
  const water=pool(i,animals.wakes,clock);
  group.add(land,water,bulbs,animals.mesh,people.group);
  group.userData.familias=people.group;
  group.userData.tick=(elapsed:number,night:number)=>{
   clock.value.set(elapsed,night);
   bulbs.material.emissive.setHex(0xffaf55).multiplyScalar(night*2.711);
   animals.tick(elapsed);people.tick(elapsed);
  };
  group.userData.dispose=()=>{free();animals.mesh.skeleton.dispose();people.mesh.skeleton.dispose()};
  group.userData.tick(0,0);
  return group;
 });
}
