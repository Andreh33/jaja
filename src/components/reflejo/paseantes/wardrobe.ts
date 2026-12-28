import * as T from 'three';
import type {radiance} from '../radiance';
import {model} from './model';
import {residentModel,applyPrint,printShader,wardrobeAtlas} from './residents';
import {neighbours} from './portrait-plaza';
import {rest,type Detail,type Person,type Rig} from './rig';
import {blinkAt,writeExpression} from './expression';
import {applyComplexion,complexionGLSL} from './complexion';

// One row per citizen. Each affine joint takes three RGBA texels. The
// next five hold build, outerwear, trousers, complexion and hair. The
// final texel carries gaze, brow lift and articulation for the face.
const dyes=rest.length*3;
const expression=dyes+5,columns=expression+1;
const {min,max,sin}=Math;

/** Match recorded dialogue to the real 34 ms audio envelope, including
 * pauses. Ambient conversations share the pose clock with a varied rhythm. */
export function articulation(person:Person,seconds:number){
 if(person.stunned)return 0;
 const voice=person.voicing??0;
 if(person.recording)return min(1,max(0,(voice-.028)*1.13));
 const beat=seconds*(19+(person.id%5)*1.59)+person.id;
 return min(1,max(voice,person.talk*(.53+.35*sin(beat+.74*sin(beat*.41))+.12*sin(beat*1.72))));
}

function handFlex(person:Person,right:boolean,seconds:number,speech:number){
 if(person.stunned)return -.33;
 if(!right&&person.bag)return .89;
 if(right){
  if(person.resident?person.resident==='andres'||person.resident==='luis':person.id%8===3||person.id%8===7)return 0;
  if(person.hostile)return 1;
 }
 const side=right?1:-1;
 const style=person.id%8;
 const strap=person.streetwear&&(right?style===1||style===6:style===4||style===5);
 const drive=min(1,max(0,(person.speed-1.6)*.47));
 const fidget=sin(seconds*2.7+side+person.id)*.045;
 return min(1,max(-.53,(strap?.32:.125)+drive*.74+fidget-.51*speech-.63*(person.applause??0)));
}
const clothes=[
 [0xd7d1b4,0x654937],[0xa7432e,0x203949],[0x344d5c,0xbaa17d],[0x3b8278,0x383a48],
 [0x476d8f,0x323039],[0xc78936,0x49594d],[0xc6b89c,0x34445b],[0x733a4b,0x473a3a],
 [0x22544d,0xecd2ab],[0x8e4637,0x422f35],[0xca7061,0x284454],[0x99a092,0x433934],
 [0xefd7b3,0x364339],[0x647594,0x4d3534],[0x5b474b,0x929784],[0x2d3e51,0x324050]
];
const skin=[0xe3ab89,0xca8965,0xa86547,0x7c4b38,0x583327,0xd39872,0xc58263];
const hair=[0x2d241d,0x413228,0x875538,0xab8052,0x9d988d,0x261d1e,0x564133];
const silver=[0x958477,0x74675e,0x544943,0xc1b8a8,0x888684,0x44332f,0x9e917d];
function paint(image:Float32Array,{id,resident}:Person){
 const group=id>>3;
 const outfit=clothes[(id%8+group*5)%clothes.length];
 const colour=!resident&&(id%8===5||id%8===2)?silver:hair;
 const palette=[0xffffff,...outfit,skin[(id*3+group)%skin.length],colour[(id*5+group*4)%colour.length]];
 for(let j=0;j<palette.length;j++)new T.Color(palette[j]).toArray(image,(id*columns+dyes+j)*4);
 // Dye zero is fixed paint, so its RGB channels can carry proportions.
 // Keep every named portrait at the original measurements.
 if(!resident){
  const k=(id*columns+dyes)*4;
  image[k]=1.038+.096*sin(id*3.71+.1);
  image[k+1]=1+.052*sin(id*4.27+.85);
  image[k+2]=1+.043*sin(id*1.61-.33);
 }
}

const poseGLSL=`
 int citizenId = int(getIndirectIndex(gl_DrawID));
 ivec2 address = ivec2(int(joint)*3,citizenId);
 mat4 batchingMatrix = transpose(mat4(
    texelFetch(citizens,address,0),
    texelFetch(citizens,address+ivec2(1,0),0),
    texelFetch(citizens,address+ivec2(2,0),0),
    vec4(0.,0.,0.,1.)));
 if(bend.w>0.){
  mat4 distal=transpose(mat4(
    texelFetch(citizens,address+ivec2(3,0),0),
    texelFetch(citizens,address+ivec2(4,0),0),
    texelFetch(citizens,address+ivec2(5,0),0),
    vec4(0.,0.,0.,1.)));
  distal[3]+=distal*vec4(bend.xyz,0.);
  batchingMatrix=batchingMatrix*(1.-bend.w)+distal*bend.w;
 }
`;
const fabricGLSL=`
 varying vec3 vSurface;
 varying float vShelter;
 uniform float damp;
`;
const surfaceGLSL=`
 float finishType=vSurface.z;
 float cotton=1.-step(.5,finishType);
 float hide=step(2.5,finishType)*(1.-step(3.5,finishType));
 float chrome=step(3.5,finishType)*(1.-step(4.5,finishType));
 float glass=step(4.5,finishType)*(1.-step(5.5,finishType));
 vec2 thread=vSurface.xy*380.;
 float visibility=1.-smoothstep(.15,.83,max(fwidth(thread.x),fwidth(thread.y)));
 float seam=sin(thread.x*6.283185)*sin(thread.y*6.283185);
 float textile=sin(vSurface.x*396.+vSurface.y*36.)*.033+sin(vSurface.x*221.-vSurface.y*91.)*.02;
 float fibreNoise=fract(sin(dot(floor(vSurface.xy*720.),vec2(12.9898,78.233)))*43758.5453)-.5;
 float strands=1.-step(.5,abs(finishType-2.));
 float skin=1.-step(.5,abs(finishType-1.));
 float threadFade=1.-smoothstep(.75,2.4,max(fwidth(thread.x),fwidth(thread.y)));
 diffuseColor.rgb*=1.+cotton*textile*threadFade+visibility*fibreNoise*(cotton*.25+strands*.5+skin*.087);
 diffuseColor.rgb*=1.+strands*.14*threadFade*sin(1130.*vSurface.x+131.*vSurface.y);
 diffuseColor.rgb+=vec3(.0028,.0031,.0039)*cotton;
 float dampCloth=damp*(1.-vShelter);
 diffuseColor.rgb*=1.+cotton*(.065*seam*visibility-.19*dampCloth);
 roughnessFactor=clamp(.65+.2*cotton-.23*hide-.37*chrome-.49*glass-.082*skin-.115*strands-.19*dampCloth,.13,.92);
 metalnessFactor=.73*chrome;
`;

const streetGLSL=`
 varying vec3 vStreet;
 uniform highp sampler3D irradianceField;
 uniform vec3 fieldBias,fieldFactor;
 uniform float dusk;
`;
const bounceGLSL=`
 vec3 ambientStreet=texture(irradianceField,(vStreet.xzy+fieldBias)*fieldFactor).rgb;
 float above=1.-smoothstep(8.7,11.3,vStreet.y);
 float facingUp=dot(normal,viewMatrix[1].xyz);
 float bounce=.34+.66*clamp(facingUp+.71,0.,1.);
 vec3 skyFill=vec3(.034,.051,.084)*dusk*(.7+.3*facingUp);
 totalEmissiveRadiance+=diffuseColor.rgb*(skyFill+ambientStreet*above*(.358+2.598*dusk)*bounce);
 // Small edge glints on hair, woven cloth and lenses.
 float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 float fibre=.026*cotton+.061*float(abs(finishType-2.)<.5)+glass*.27;
 totalEmissiveRadiance+=grazing*fibre*mix(vec3(1.,.84,.62),vec3(.34,.48,.68),dusk)*bounce;
`;

function batch(detail:Detail,people:readonly Person[],material:T.Material,depth:T.MeshDepthMaterial){
 const locals=neighbours.filter(name=>people.some(p=>p.resident===name));
 const styles=Array.from({length:8},(_,style)=>model(style,detail,undefined,locals.length>0));
 for(const name of locals)styles.push(residentModel(name,detail,detail===0));
 let vertices=0,indices=0;
 for(const g of styles){
  vertices+=g.attributes.position.count;
  indices+=g.index?.count??0;
 }
 // One shared close-up slot. Other residents remain drawable with the
 // street silhouette even when a new character comes into the foreground.
 if(detail===0&&locals.length){vertices+=portraitVertices;indices+=portraitIndices}
 const mesh=new T.BatchedMesh(people.length,vertices,indices,material);
 mesh.name='Distrito · paseantes · '+detail;
 mesh.sortObjects=mesh.perObjectFrustumCulled=mesh.frustumCulled=false;
 mesh.castShadow=detail!==2;
 mesh.receiveShadow=true;
 mesh.customDepthMaterial=depth;
 for(const g of styles){mesh.addGeometry(g);g.dispose()}
 for(const person of people){
  const style=person.resident?8+locals.indexOf(person.resident):person.id%8;
  mesh.setVisibleAt(mesh.addInstance(style),false);
 }
 return mesh;
}

// Capacity for the densest haircut, outfit and accessories. The geometry
// budget is checked against every resident by the crowd tests.
export const portraitVertices=15800,portraitIndices=25000*3;

export function wardrobe(people:readonly Person[],root:T.Group,irradiance?:ReturnType<typeof radiance>['uniforms'],projected=false){
 const image=new Float32Array(columns*4*Math.max(1,people.length));
 for(const person of people)paint(image,person);
 const map=new T.DataTexture(image,columns,Math.max(1,people.length),T.RGBAFormat,T.FloatType);
 map.needsUpdate=true;
 const material=new T.MeshStandardMaterial({vertexColors:true});
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 const damp={value:0},dusk={value:0};
 const portraits=people.some(p=>p.resident);
 const readyFabric={value:0},localFabric:{value:T.Texture|null}={value:null};
 let released=false;
 function loadFabric(){
  if(localFabric.value||typeof document==='undefined'||!document.createElementNS)return;
  const cloth=new T.TextureLoader().load(wardrobeAtlas,()=>{
   if(released){cloth.dispose();return}
   readyFabric.value=1;
  });
  cloth.colorSpace=T.SRGBColorSpace;
  cloth.anisotropy=4;
  localFabric.value=cloth;
 }
 for(const pass of [material,depth]){
  const lit=pass===material;
  pass.customProgramCacheKey=()=>lit?(irradiance?'Distrito-lit':'Distrito-walk')+(portraits?'-print':''):'Distrito-silhouette';
  pass.onBeforeCompile=shader=>{
   shader.uniforms.citizens={value:map};
   shader.vertexShader='uniform highp sampler2D citizens;\nattribute float joint;\nattribute vec4 bend;\nattribute float expression;\n'+shader.vertexShader
    .replace('#include <batching_vertex>',poseGLSL)
    .replace('#include <begin_vertex>',`
     #include <begin_vertex>
     if(joint==5.||joint==8.){
      transformed+=bend.xyz*texelFetch(citizens,ivec2(${dyes+3}+int(joint==8.),citizenId),0).a;
     }else if(expression>0.&&expression<.82){
      transformed.y+=.0039*texelFetch(citizens,ivec2(${expression},citizenId),0).b;
     }else if(expression>0.){
      float blink=texelFetch(citizens,ivec2(${dyes},citizenId),0).a;
      if(expression>.94&&expression<.98){
       transformed.x-=.0036*texelFetch(citizens,ivec2(${expression},citizenId),0).r*(1.-blink);
      }
      transformed.y=mix(transformed.y,.1138,blink);
     }else if(expression<0.){
      float syllable=texelFetch(citizens,ivec2(${dyes+1},citizenId),0).a;
      transformed.y+=expression*.0082*syllable;
      transformed.z-=expression*.0014*syllable;
     }
     // Scale the soft tissue and its clothing together. Taper at the
     // shoulder and knee so the skin still joins at the joint centre.
     vec3 build=texelFetch(citizens,ivec2(${dyes},citizenId),0).rgb;
     if(joint<1.5){
      float waist=joint==0.?.77:1.-.89*smoothstep(.07,.38,position.y);
      transformed.xz*=mix(1.,build.x,waist);
     }else if(joint==2.){
      transformed.x*=build.y;
      transformed.z*=build.z;
      transformed.y+=(build.z-1.)*(transformed.y-.09);
     }else if(joint==3.||joint==6.||joint==9.||joint==12.){
      transformed.xz*=mix(1.,build.x,.64*smoothstep(-.32,-.05,position.y));
     }`);
   if(lit){
    shader.uniforms.damp=damp;
    shader.vertexShader='attribute float dye;\nattribute float finish;\nvarying vec3 vSurface;\nvarying float vShelter;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
       if(dye>0.)vColor.rgb *= texelFetch(citizens,ivec2(${dyes}+int(dye),citizenId),0).rgb;
       vShelter=texelFetch(citizens,ivec2(${dyes+2},citizenId),0).a;
       vSurface = vec3(uv,finish);
       #include <beginnormal_vertex>`);
    shader.fragmentShader=fabricGLSL+shader.fragmentShader
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+surfaceGLSL);
    if(portraits){
     Object.assign(shader.uniforms,{readyFabric,localFabric});
     shader.vertexShader='varying vec4 vTailor;\nvarying vec4 vLook;\n'+shader.vertexShader.replace('vSurface = vec3(uv,finish);',
      `vSurface = vec3(uv,finish);
       vTailor=vec4(position,texelFetch(citizens,ivec2(${dyes},citizenId),0).a);
       vLook=joint==2.?texelFetch(citizens,ivec2(${expression},citizenId),0):vec4(0.);`);
     shader.fragmentShader=printShader+complexionGLSL+shader.fragmentShader.replace('float finishType=vSurface.z;',
      'float finishType=vSurface.z;\n'+applyComplexion+applyPrint);
    }
    if(irradiance){
     Object.assign(shader.uniforms,irradiance,{dusk});
     shader.vertexShader='varying vec3 vStreet;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`
       #include <project_vertex>
       vStreet=(batchingMatrix*vec4(transformed,1.)).xyz;`);
     shader.fragmentShader=streetGLSL+shader.fragmentShader
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+bounceGLSL);
    }
   }
  };
 }
 const batches:T.BatchedMesh[]=[];
 const previous=new Int8Array(people.length).fill(-1);
 const counts=[0,0,0];
 let slot=-1,owner=-1,original=-1,cached=-1;
 function show(id:number,detail:Detail|-1,portrait=true){
  const was=previous[id];
  const resident=people[id]?.resident;
  const close=detail===0&&resident&&portrait;
  if(was===detail&&(!resident||!!close===(id===owner)))return;
  if(owner===id&&!close){
   batches[0].setGeometryIdAt(owner,original);
   owner=-1;
  }
  if(was!==-1){
   batches[was].setVisibleAt(id,false);
   batches[was].visible=--counts[was]>0;
  }
  if(detail!==-1){
   if(people[id]?.resident)loadFabric();
   if(!batches[detail]){
    batches[detail]=batch(detail,people,material,depth);
    if(projected)batches[detail].castShadow=false;
    root.add(batches[detail]);
   }
   if(close&&resident&&id!==owner){
    const mesh=batches[0];
    if(owner!==-1)mesh.setGeometryIdAt(owner,original);
    original=mesh.getGeometryIdAt(id);
    owner=id;
    if(cached!==id){
     const face=residentModel(resident,0);
     if(slot===-1)slot=mesh.addGeometry(face,portraitVertices,portraitIndices);
     else mesh.setGeometryAt(slot,face);
     face.dispose();
     cached=id;
    }
    mesh.setGeometryIdAt(id,slot);
   }
   batches[detail].setVisibleAt(id,true);
   counts[detail]++;
   batches[detail].visible=true;
  }
  previous[id]=detail;
 }
 function pose(person:Person,rig:Rig,seconds:number,sheltered=false){
  const {id,stunned}=person;
  let k=id*columns*4;
  // Use the five spare alpha channels of the citizen's palette.
  const blink=blinkAt(seconds,id);
  const mouth=articulation(person,seconds);
  image[k+dyes*4+3]=stunned?1:blink;
  image[k+dyes*4+11]=Number(sheltered);
  image[k+dyes*4+7]=mouth;
  image[k+dyes*4+15]=handFlex(person,false,seconds,mouth);
  image[k+dyes*4+19]=handFlex(person,true,seconds,mouth);
  if(previous[id]===0||person.resident)writeExpression(image,k+expression*4,person,rig[2],seconds,mouth);
  for(const m of rig){
   const e=m.elements;
   for(let j=0;j<3;j++){
    image[k++]=e[j];image[k++]=e[j+4];image[k++]=e[j+8];image[k++]=e[j+12];
   }
  }
 }
 function update(wet:number,night:number){
  dusk.value=night;
  damp.value=wet;
  if(counts[0]+counts[1]+counts[2])map.needsUpdate=true;
 }
 function dispose(){
  released=true;
  localFabric.value?.dispose();
  for(const mesh of batches)if(mesh){root.remove(mesh);mesh.dispose()}
  map.dispose();material.dispose();depth.dispose();
 }
 return {show,pose,update,dispose};
}
