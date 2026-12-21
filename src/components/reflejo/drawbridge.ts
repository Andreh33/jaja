import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {pigment} from './pigment';
import type {atlas} from './surfaces';
import {canal} from './ground';

type Set=ReturnType<typeof atlas>;
type Wet={value:number};
const oak=0,iron=1,gunmetal=2,bronze=3,cable=4,paint=5,amber=6;
const tooth=`
varying vec3 local;
varying vec3 face;
varying vec3 gauge;
varying vec3 unitPos;
varying vec3 at;
varying vec2 alloy;
`;
function enamel(sheet:Set,wet:Wet,night:Wet){
 const signal={value:0};
 const mat=new T.MeshStandardMaterial({roughness:.5,metalness:.4});
 mat.name='Pasarela · tea, hierro y bronce';
 mat.customProgramCacheKey=()=> 'pasarela-03';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.finishSheet=sheet.albedo;shader.uniforms.mapped=sheet.active;
  shader.uniforms.wet=wet;shader.uniforms.night=night;shader.uniforms.signal=signal;
  shader.vertexShader='attribute vec2 alloySeed;'+tooth+shader.vertexShader.replace(
    '#include <begin_vertex>',`
    #include <begin_vertex>
    unitPos=position;face=normal;
    gauge=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    local=position*gauge;
    at=(instanceMatrix*vec4(position,1.)).xyz;
    alloy=alloySeed;
    `);
  shader.fragmentShader=tooth+pigment+`
   uniform float wet;
   uniform float night;
   uniform float signal;
   vec3 deckNormal(vec3 p,vec3 n,float h){
    vec3 a=dFdx(p),b=dFdy(p);
    vec3 i=cross(b,n),j=cross(n,a);
    float det=dot(a,i);
    vec3 grad=sign(det)*(dFdx(h)*i+dFdy(h)*j);
    return normalize(n-grad/max(.0000001,abs(det)));
   }
   `+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    bool board=alloy.x==0.;
    bool chain=alloy.x==4.;
    bool brass=alloy.x==3.;
    bool colour=alloy.x==1.||alloy.x==5.;
    bool lamp=alloy.x==6.;
    float index=board?4.:brass?15.:5.;
    float seed=alloy.y;
    vec2 g=abs(face.y)>.57?local.xz:abs(face.z)>.57?local.xy:local.zy;
    if(board)g*=vec2(.51,1.27);
    else if(chain)g=vec2(atan(local.z,local.x)*.039,local.y*.52);
    vec3 raw=pickSurface(index,g+vec2(seed*.94,seed*4.13));
    vec3 damage=pickSurface(5.,at.xy*.551+at.zy*.442+seed*.41);
    float bump=detailValue(index,raw)*mapped;
    float noise=clamp((damage.r-.653)*2.77,-.7,.7)*mapped;
    float height=bump*.00047;
    float fog=1.-smoothstep(8.,26.,length(vViewPosition));
    float rain=wet*smoothstep(-.76,.36,noise+.31*bump);
    vec3 base=diffuseColor.rgb;
    float polish=0.;
    float dirt=0.;
    float rawMetal=0.;
    if(board){
     float seam=.5-abs(unitPos.z);
     float ends=1.-smoothstep(1.48,1.98,abs(local.x));
     float tread=exp(-3.9*pow(abs(abs(local.x)-.84),2.));
     float abrasion=.23*tread+.14*noise;
     float shoulder=(1.-smoothstep(.007,.044,seam))*.27;
     dirt=(1.-ends)*.26+shoulder;
     rain*=.84;
     height*=3.37;
     base*=grainColour(index,raw,bump,mapped);
     base=mix(base,vec3(.417,.328,.236),clamp(.17+abrasion,.0,.43));
     // Two flaking paint lines are part of the wood, with no floating decals.
     float stripe=abs(abs(local.x)-1.753);
     float aa=max(.0006,fwidth(local.x));
     float painted=(1.-smoothstep(.023-aa,.023+aa,stripe))*step(.9,face.y);
     base=mix(base,vec3(.854,.657,.374),painted*smoothstep(-.27,.231,bump+noise)*.73);
     polish=.097+.09*tread;
    }else{
     float corrosion=smoothstep(.22,.72,-noise-bump*.31+.19*(1.-smoothstep(-.23,.23,at.y)));
     if(colour){
      float split=smoothstep(.21,.56,abs(bump)*.29-noise);
      base=mix(base,vec3(.083,.053,.031),split*.72);
      rawMetal=.32+.37*split;
      polish=.317;
     }else{
      rawMetal=brass?.71:.63;polish=brass?.43:.31;
      base*=grainColour(index,raw,bump,mapped*.73);
     }
     base=mix(base,brass?vec3(.067,.162,.126):vec3(.198,.062,.024),corrosion*.53);
     if(chain){
      float spiral=cos(atan(local.z,local.x)*4.+local.y*343.);
      height+=spiral*.0009;
      base*=.81+spiral*.19;
     }
    }
    diffuseColor.rgb=base*(1.-dirt)*(1.-rain*.31);
    normal=deckNormal(-vViewPosition,normal,height*fog*(1.-rain*.58));
    roughnessFactor=clamp(.742-polish-bump*.076-rain*.34,.132,.91);
    metalnessFactor=rawMetal;
    float warm=1.-smoothstep(.04,4.52,abs(at.z));
    totalEmissiveRadiance+=night*vec3(1.,.51,.19)*base*(warm*.218+.031);
    if(lamp)totalEmissiveRadiance+=vec3(1.,.39,.058)*(.78+night*.53+signal*2.83);
   `);
 };
 return {mat,signal};
}
const axis=new T.Vector3(0,1,0);
const trim='#254e4c',ironBlue='#192e35',dark='#263334',nickel='#929997',gold='#ba8c4c',ivory='#ddcba7',rubber='#191c1a';
type Row={matrix:T.Matrix4;colour:string;kind:number;seed:number};

// The two leaves are built in hinge coordinates. All their visible parts,
// including the hydraulic ram clevises, rotate around the same physical pin.
export function drawbridge(root:T.Group,sheet:Set,wet:Wet,night:Wet) {
 const {mat,signal}=enamel(sheet,wet,night);
 const box=new T.BoxGeometry();
 const board=new RoundedBoxGeometry(4.32,.137,.229,1,.0055).scale(1/4.32,1/.137,1/.229);
 const barrel=new T.CylinderGeometry(.5,.5,1,16),wire=new T.CylinderGeometry(.5,.5,1,7);
 const nut=new T.CylinderGeometry(.5,.5,1,6);
 const geometries=[box,board,barrel,wire,nut];
 const batches:T.InstancedMesh[]=[];
 const hinges:T.Group[]=[];
 let serial=0;
 const t=new T.Object3D();
 const a=new T.Vector3(),b=new T.Vector3();
 const cache=geometries.map(()=>[] as Row[]);
 const queue=(shape:number,colour:string,kind:number)=>{
  t.updateMatrix();
  const seed=Math.sin(++serial*124.64)*5739.41;
  cache[shape].push({matrix:t.matrix.clone(),colour,kind,seed:seed-Math.floor(seed)});
 };
 function part(x:number,y:number,z:number,w:number,h:number,d:number,colour:string,kind=iron,shape=0,rx=0,rz=0){
  t.position.set(x,y,z);t.scale.set(w,h,d);t.rotation.set(rx,0,rz);
  queue(shape,colour,kind);
 }
 function link(x:number,y:number,z:number,u:number,v:number,w:number,diam:number,colour:string,kind=gunmetal,shape=2){
  a.set(x,y,z);b.set(u,v,w);
  t.position.lerpVectors(a,b,.5);t.scale.set(diam,a.distanceTo(b),diam);
  t.quaternion.setFromUnitVectors(axis,b.sub(a).normalize());
  queue(shape,colour,kind);
 }
 function emit(parent:T.Group){
  for(const [shape,rows] of cache.entries()){
   if(!rows.length)continue;
   const geo=geometries[shape].clone();
   const batch=new T.InstancedMesh(geo,mat,rows.length);
   const attrs=new T.InstancedBufferAttribute(new Float32Array(rows.length*2),2);
   geo.setAttribute('alloySeed',attrs);
   const local=new T.Color();
   rows.forEach(({matrix,colour,kind,seed},i)=>{
    batch.setMatrixAt(i,matrix);batch.setColorAt(i,local.set(colour));attrs.setXY(i,kind,seed);
   });
   batch.castShadow=batch.receiveShadow=true;
   batch.name=shape===1?'Pasarela · traviesas':'Pasarela · herrajes';
   parent.add(batch);batches.push(batch);
   rows.length=0;
  }
 }
 const span=(canal.far-canal.near)*.5;
 const pins:{pivot:T.Group;sign:number;side:number}[]=[];
 for(const sign of [1,-1]){
  const pivot=new T.Group();
  pivot.position.z=-sign*span;
  root.add(pivot);hinges.push(pivot);
  const wood=['#88593c','#a47754','#957151','#8c633e','#836044','#ab7f5a','#926741'];
  const count=32;
  const length=(span-.29)/count;
  for(let i=0;i<count;i++){
   const z=sign*(.134+length*(i+.5));
   part(0,-.0685,z,4.32,.137,length-.0047,wood[(i*19+Math.floor(i*.333)+2+sign)%wood.length],oak,1);
   for(const side of [-1,1]){
    for(const x of [side*1.854,side*.811]){
     part(x,.00018,z,.035,.0026,.035,'#504942',gunmetal,4);
     part(x,.0018,z,.024,.0021,.024,'#86847a',gunmetal,4);
    }
   }
  }
  for(const z of [.058,span-.074]){
   part(0,-.084,z*sign,4.41,.167,z<1?.137:.151,ironBlue);
   part(0,.002,z*sign,4.34,.009,.101,nickel,gunmetal);
   for(let i=-14;i<=14;i++){
    part(i*.14,.0097,z*sign,.048,.008,.047,dark,gunmetal,4);
    part(i*.14,.0144,z*sign,.031,.011,.029,gold,bronze,4);
   }
  }
  for(const side of [-1,1]){
   const x=side*2.08;
   const mid=3.741*sign;
   part(x,-.207,mid,.13,.417,7.461,trim);
   for(const y of [-.396,-.137,.034])part(x,y,mid,.214,.047,7.461,ironBlue);
   part(x,.061,mid,.178,.017,7.461,gold,bronze);
   part(x,-.294,mid,.175,.038,7.46,ironBlue);
   for(const u of [.8,1.43]){
    part(u*side,-.232,mid,.122,.184,7.46,dark,gunmetal);
    part(u*side,-.316,mid,.163,.019,7.46,ironBlue);
   }
   for(let j=0;j<7;j++){
    const z=sign*(.15+j*1.193);
    const q=.15+j*1.193;
    part(x,.514,z,.084,.945,.083,trim,iron,2);
    part(x,.14,z,.145,.143,.171,ironBlue);
    part(x,.117,z,.165,.062,.197,trim);
    for(const zz of [-.061,.061])for(const dx of [-.056,.056])
     part(x+dx,.157,z+zz,.026,.029,.026,gold,bronze,4);
    for(const y of [.218,.851,.938]){
     part(x,y,z,.097,.038,.097,gold,bronze,2);
     part(x,y-.024,z,.094,.016,.094,dark,gunmetal,2);
    }
    part(x,.948,z,.103,.08,.102,trim,iron,2);
    part(x+side*.086,-.231,z,.042,.318,.186,ironBlue);
    for(const y of [-.328,-.218,-.123])for(const k of [-.055,.055])
     part(x+side*.113,y,z+k,.042,.022,.042,nickel,gunmetal,4,0,Math.PI*.5);
    if(j===6)continue;
    for(const y of [.345,.534,.723]){
     for(let i=0;i<5;i++){
      const u=i*.2,v=(i+1)*.2;
      const drop=(t:number)=>y-.041*t*(1.-t);
      link(x,drop(u),sign*(q+1.193*u),x,drop(v),sign*(q+1.193*v),.0141,nickel,cable,3);
     }
     for(const end of [.084,1.109]){
      const zz=(q+end)*sign;
      part(x,y-.002,zz,.033,.092,.032,ironBlue,gunmetal,2,Math.PI*.5);
      part(x,y-.002,zz,.036,.042,.036,gold,bronze,4,Math.PI*.5);
     }
    }
    part(x+side*.093,-.206,sign*(q+.595),.024,.033,1.21,trim,iron,0,-.169*sign);
    part(x+side*.091,-.206,sign*(q+.595),.024,.033,1.21,ironBlue,iron,0,.169*sign);
    part(0,-.229,z,4.12,.071,.089,ironBlue);
   }
   link(x,1.002,.058*sign,x,1.002,7.412*sign,.078,ivory,paint);
   for(const z of [.103,7.358]){
    part(x,1.002,z*sign,.093,.073,.093,gold,bronze,2,Math.PI*.5);
    part(x,1.002,z*sign,.084,.143,.084,trim,iron,2,Math.PI*.5);
   }
   for(const z of [1.341,3.728,6.113]){
    part(x,1.002,z*sign,.086,.036,.086,gold,bronze,2,Math.PI*.5);
   }
   for(const z of [7.31]){
    part(x,1.05,z*sign,.141,.04,.141,ironBlue,iron,2);
    part(x,1.112,z*sign,.094,.117,.094,ivory,amber,2);
    for(let i=0;i<4;i++){
     part(x,1.068+i*.028,z*sign,.098,.005,.098,gold,bronze,2);
    }
    part(x,1.181,z*sign,.111,.022,.111,trim,iron,2);
    part(x,1.198,z*sign,.083,.012,.083,gold,bronze,2);
   }
   for(const dz of [1.72,.012]){
    part(side*2.108,-.239,dz*sign,.242,.241,.205,trim);
    part(side*2.234,-.223,dz*sign,.173,.244,.173,nickel,gunmetal,2,0,Math.PI*.5);
    part(side*2.369,-.223,dz*sign,.119,.044,.119,gold,bronze,4,0,Math.PI*.5);
   }
   pins.push({pivot,sign,side});
  }
  emit(pivot);
 }
 for(const sign of [1,-1])for(const side of [1,-1]){
  const x=side*2.288,z=-sign*span;
  part(x,-.924,z,.336,1.933,.356,dark,gunmetal);
  part(x,-.562,z,.418,.213,.603,ironBlue);
  part(x,-.187,z,.294,.307,.326,ironBlue);
  for(const layer of [-.016,.031,.083]){
   part(x,layer,z,.318-.61*layer,.051,.451-.45*layer,layer<.03?trim:gold,layer<.03?iron:bronze);
  }
  for(const zz of [-.126,.126])for(const xx of [-.081,.081]){
   part(x+xx,.108,z+zz,.041,.031,.041,ironBlue,gunmetal,4);
  }
  part(x,-.963,z+sign*.236,.244,.198,.85,trim);
  part(x,-.883,z+sign*.557,.215,.292,.215,gold,bronze,2,0,Math.PI*.5);
 }
 emit(root);
 const rods=barrel.clone();
 const pinsPerRod=7;
 const hydraulics=new T.InstancedMesh(rods,mat,pins.length*pinsPerRod);
 hydraulics.frustumCulled=false;
 const alloys=new T.InstancedBufferAttribute(new Float32Array(pins.length*pinsPerRod*2),2);
 rods.setAttribute('alloySeed',alloys);
 const sheaths=[trim,nickel,ironBlue,ironBlue,gold,'#c7cac1',ironBlue];
 for(let i=0;i<hydraulics.count;i++){
  const band=i%pinsPerRod;
  alloys.setXY(i,band===4?bronze:band===0?iron:gunmetal,i/27);
  hydraulics.setColorAt(i,new T.Color(sheaths[band]));
 }
 hydraulics.castShadow=hydraulics.receiveShadow=true;
 hydraulics.name='Émbolos de la pasarela';
 root.add(hydraulics);batches.push(hydraulics);
 const rodStart=new T.Vector3(),rodEnd=new T.Vector3(),dir=new T.Vector3();
 let prior=-1;
 function piston(off:number,start:number,len:number,diam:number){
  t.position.copy(rodStart).addScaledVector(dir,start+len*.5);
  t.scale.set(diam,len,diam);t.updateMatrix();
  hydraulics.setMatrixAt(off,t.matrix);
 }
 function pistons(open:number){
  if(prior===open)return;
  prior=open;
  for(const [i,{pivot,sign,side}] of pins.entries()){
   const x=side*2.283;
   rodStart.set(x,-.883,sign*(.557-span));
   rodEnd.set(x,-.223,sign*1.72).applyQuaternion(pivot.quaternion).add(pivot.position);
   const length=rodEnd.distanceTo(rodStart);
   dir.subVectors(rodEnd,rodStart).normalize();
   t.quaternion.setFromUnitVectors(axis,dir);
   const off=i*pinsPerRod;
   piston(off,.036,1.066,.153);piston(off+1,.981,length-1.013,.079);
   piston(off+2,.069,.086,.192);piston(off+3,.899,.058,.178);
   piston(off+4,1.041,.089,.179);piston(off+5,1.13,.027,.136);
   piston(off+6,length-.132,.087,.116);
  }
  hydraulics.instanceMatrix.needsUpdate=true;
 }
 for(const g of geometries)g.dispose();
 return {hinges,update(open:number,time:number){
  pistons(open);
  signal.value=open>.001&&open<.999?Math.pow(.5+.5*Math.cos(time*7.61),3):0;
 },dispose(){
  mat.dispose();
  for(const m of batches){m.removeFromParent();m.geometry.dispose();m.dispose()}
 }};
}
