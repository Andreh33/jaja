import { isRoadStripe, roadWear } from './road-wear';
import {subwayCar} from './metro-tags';
import { civicSeal } from './city/town/seal';
import {avenue} from './avenue';
import {glOrigin,glSize} from './geography';
import * as T from 'three';
import { lighthouseBeam } from './beacon';
import { penumbra,grazing } from './beam-field';
import { shopGlass, reflectionLayer } from './shopglass';
import { showroom } from './showroom';
import { paintSignature } from './brands';
import { paintLettering } from './signs';
import { acceptsRain } from './rainfall';
import { tension,membrane } from './awning';
import { radiance } from './radiance';
import { lowTide } from './pools';
import { cars } from './vehicles/stage';
import { sightLines } from './visibility';
import { pigment } from './pigment';
import { crown, leaves, orchard } from './orchard';
import { sculpt } from './city/geometry';
import { atlas,surface } from './surfaces';
import { lightMap } from './lamps';
import type {Surface} from './city';
import {pieceAt, type Ground,type Piece} from './ground';

const finish:Record<Surface,[number,number,number,number]>={
 // Roughness, metalness, surface recipe, luminous paint.
 lime:[.83,.01,0,0],stone:[.8,.02,1,0],brick:[.86,.02,2,0],
 wood:[.63,.02,3,0],steel:[.37,.54,4,0],glass:[.14,.33,5,0],
 gold:[.31,.65,6,0],slate:[.57,.09,7,0],cloth:[.94,.01,8,0],
 plant:[.73,.01,9,0],rubber:[.88,.01,10,0],light:[.34,.04,11,1.9],
 tile:[.25,.1,12,0],
};

function grain(){
 const length=256;
 const data=new Uint8Array(length*length*4);
 let state=42;
 function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 for(let i=0;i<data.length;i+=4){
 data[i]=random()*255;
 data[i+1]=random()*255;
 data[i+2]=random()*255;
 data[i+3]=255;
 }
 const noise=new T.DataTexture(data,length,length);
 noise.magFilter=T.LinearFilter;
 noise.generateMipmaps=true;
 noise.minFilter=T.LinearMipmapLinearFilter;
 noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.needsUpdate=true;
 return noise;
}

const vary=`

// Texture coordinates are authored in metres; align neighbouring masonry
// blocks in world space while preserving the grain of movable objects.
varying vec3 vStreet;
varying vec4 vMapKind;
varying vec3 vBasis;
varying vec4 vFinish;
varying vec3 vSpace;
varying vec3 vSize;
varying vec3 vFace;
varying float vSeed;
varying float vBlock;
varying float vAltitude;
 varying vec2 vDistrict;
`;

function paint(noise:T.Texture,wet:{value:number},lumen:T.Texture,sunset:{value:number},sheet:ReturnType<typeof atlas>,spill:ReturnType<typeof radiance>,beacon:ReturnType<typeof lighthouseBeam>){
 const material=new T.MeshStandardMaterial({roughness:1,metalness:0});
 material.customProgramCacheKey=()=> 'glaze-02';
 material.onBeforeCompile=shader=>{
 shader.uniforms.finishNormal=sheet.normalSheet;shader.uniforms.heightActive=sheet.heightActive;
 shader.uniforms.finishSheet=sheet.albedo;shader.uniforms.mapped=sheet.active;
 shader.uniforms.uWet=wet;
 shader.uniforms.uLumen={value:lumen};shader.uniforms.uDusk=sunset;
 shader.uniforms.uNoise={value:noise};
 Object.assign(shader.uniforms,spill.uniforms,beacon.uniforms);
 shader.vertexShader= 'attribute vec4 materialInfo; attribute vec4 finish; attribute float block;\n'+vary+shader.vertexShader.replace(
 '#include <begin_vertex>',
 `
 #include <begin_vertex>
 vSize = max(vec3(.0001),vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)));
 vSpace = position*vSize;
 vFace=abs(normal);
 vBlock=block;
 vec3 street=(instanceMatrix*vec4(position,1.)).xyz;
 vStreet=street;vMapKind=materialInfo;vBasis=normalize(mat3(instanceMatrix)*(normal/(vSize*vSize)));
 vAltitude=street.y;vDistrict=(street.xz+${glOrigin})/${glSize};
 vSeed=fract(0.594*instanceMatrix[3].x+0.791*instanceMatrix[3].z+0.254*instanceMatrix[3].y);
 vFinish=finish;
 `
 );
 shader.fragmentShader= 'uniform sampler2D uNoise; uniform float uWet;uniform sampler2D uLumen;uniform float uDusk;\n' +vary+ `
${pigment}
${roadWear}
${penumbra}
uniform highp sampler3D irradianceField;
uniform vec3 fieldBias;
uniform vec3 fieldFactor;
uniform sampler2D finishNormal;
uniform float heightActive;
vec3 normalTexel(float index,vec2 coord,vec2 dx,vec2 dy) {
 vec2 cell=vec2(mod(index,4.),floor(index*.25));
 vec2 uv=cell*.25+.00390625+fract(coord)*.2421875;
 return textureGrad(finishNormal,uv,dx*.2421875,dy*.2421875).rgb;
}
// Recover the two metric tangents after each per-instance UV projection.
// Preserve the axis of the authored grain on rotated and mirrored pieces.
mat3 surfaceFrame(vec3 P, vec3 N,vec2 coord) {
 vec3 dx=dFdx(P),dy=dFdy(P);
 vec2 du=dFdx(coord),dv=dFdy(coord);
 vec3 a=cross(dy,N),b=cross(N,dx);
 vec3 tangent=a*du.x+b*dv.x;
 vec3 side=a*du.y+b*dv.y;
 float k=max(dot(tangent,tangent),dot(side,side));
 float scale=inversesqrt(max(.0000000000000001,k));
 return mat3(tangent*scale,side*scale,N);
}
vec2 displace(vec2 coord,vec2 dx,vec2 dy,float index,mat3 basis,vec3 look,float strength) {
 // Parallax is restricted to arm's length. The height never changes object
 // outlines, ray intersection, or where the player's feet touch the surface.
 float cosine=max(dot(basis[2],look),.24);
 vec2 delta=vec2(dot(look,basis[0]),dot(look,basis[1]))*(strength/cosine);
 float h=normalTexel(index,coord,dx,dy).b;
 vec2 p=coord-(.78-h)*delta;
 float at=normalTexel(index,p,dx,dy).b;
 return coord-delta*clamp(.78-mix(h,at,.59),-.15,.71);
}
vec3 microNormal(vec3 P, vec3 N, float z){
 vec3 ax=dFdx(P),ay=dFdy(P);
 vec3 a=cross(ay,N),b=cross(N,ax);
 float k=dot(ax,a);
 vec3 v=sign(k)*(dFdx(z)*a+dFdy(z)*b);
 return normalize(N-v/max(abs(k),.0000001));
}
`+shader.fragmentShader
 .replace('#include <normal_fragment_begin>',`
 #include <normal_fragment_begin>
 roughnessFactor=vFinish.x;
 metalnessFactor=vFinish.y;
 float recipe = floor(.5+vFinish.z);
 vec3 outer = vSize*.5-abs(vSpace)+vFace*200.;
 float edge=min(min(outer.x,outer.y),outer.z);
 float distanceToLens=length(vViewPosition);
 float visibility=1.-smoothstep(20.,85.,distanceToLens);

 float materialIndex=floor(vMapKind.x+.5);
 bool alongY=vFace.y>.65;
 vec3 axis=abs(vBasis);
 vec2 world=axis.y>.65?vStreet.xz:(axis.x>.65?vStreet.zy:vStreet.xy);
 vec2 local=alongY?vSpace.xz:(vFace.x>.65?vSpace.zy:vSpace.xy);
 bool mineral=recipe==1.||recipe==2.||recipe==0.||recipe==7.;
 vec2 source=mineral?world:local;
 vec2 metric=source/vMapKind.y;
 if(recipe==3.&&vSize.y>vSize.x&&materialIndex!=12.)metric=metric.yx;
 if(!mineral)metric.x+=vSeed;
 vec2 stepX=dFdx(metric),stepY=dFdy(metric);
 float weight=mapped*vMapKind.w;
 float detailStrength=weight*heightActive;
 float footprint=max(length(stepX),length(stepY));
 float angular=1.-smoothstep(.017,.086,footprint);
 float proximity=1.-smoothstep(2.4,8.5,distanceToLens);
 bool reliefSurface=materialIndex==2.||materialIndex==7.||materialIndex==8.||materialIndex==9.||materialIndex==14.;
 mat3 tbnSurface=surfaceFrame(-vViewPosition,normal,metric);
 if(reliefSurface&&proximity>.01&&detailStrength>.01){
   float power=vMapKind.z/max(.1,vMapKind.y);
   metric=displace(metric,stepX,stepY,materialIndex,tbnSurface,normalize(vViewPosition),power*detailStrength*angular*proximity*.69);
 }
 vec3 reliefTexel=normalTexel(materialIndex,metric,stepX,stepY);
 vec2 gradients=reliefTexel.rg*2.-1.;
 vec3 raw=readPigment(materialIndex,metric,stepX,stepY);
 float distortion=detailValue(materialIndex,raw);
 vec3 grain=texture2D(uNoise,source*.182).rgb-.5;
 float haze=texture2D(uNoise,world*.00145+vAltitude*.00038).g-.5;
 float largeScale=texture2D(uNoise,world*.00067).b-.5;

 float shade=1.+(.085*haze+.176*largeScale+.116*grain.y);

 float polish=(1.-smoothstep(.0,.018,edge))*max(vBlock,0.)*visibility;
 float interior=(1.-smoothstep(-2.,-.05,vAltitude))*step(vStreet.z,-72.)*step(-152.,vStreet.z)*step(abs(vStreet.x),77.);
 float nearBase=(1.-smoothstep(.06,.68,vAltitude))*(1.-interior);
 float weather=clamp((.31+grain.b*.08+haze*.24)*nearBase,0.,.51);
 float wetness=(1.-interior)*uWet*smoothstep(-.45,.31,haze+.29*largeScale)*step(.65,vFace.y)*step(recipe,7.);
 float absorb=weather+wetness*.21;
 vec3 modulate=grainColour(materialIndex,raw,distortion,weight)*shade;
 diffuseColor.rgb*=mix(vec3(1.),modulate,vMapKind.w)*(1.-absorb);
 diffuseColor.rgb+=polish*vec3(.039,.032,.024);
 if(vBlock<-.5 && alongY) diffuseColor.rgb=trafficPaint(diffuseColor.rgb,vStreet.xz);
 if(recipe==9.)diffuseColor.rgb*=.79+.41*vSpace.y/vSize.y;
 float closeClip=1.-smoothstep(8.,34.,distanceToLens);
 float surfaceHeight=(distortion*(materialIndex==2.?-.66:.53)+grain.r*.05)*vMapKind.z*weight*(.27+.73*closeClip);
 float attenuation=1.-wetness*.73;
 vec3 bumpNormal=microNormal(-vViewPosition,normal,surfaceHeight*attenuation);
 float pit=clamp((.59-reliefTexel.b)*1.6,0.,.61)*detailStrength;
 vec2 slope=gradients*detailStrength*angular*.79*attenuation;
 vec3 glazed=normalize(tbnSurface*vec3(slope,sqrt(max(.095,1.-dot(slope,slope)))));
 normal=normalize(mix(bumpNormal,glazed,detailStrength*(reliefSurface?.91:.59)));
 diffuseColor.rgb*=1.-pit*.238;
 roughnessFactor=clamp(vFinish.x+grain.g*.055+weight*(.063*haze-distortion*.104)+pit*.26,.203,1.);
 if(materialIndex==14.&&recipe!=7.){
   // Mica and feldspar in the polished entrance stone. Coverage is filtered
   // against the lens footprint to avoid sparkling pixels at street distance.
   float flakes=texture2D(uNoise,source*.318).r;
   float crystal=texture2D(uNoise,source*.15+.12).b;
   float finishMask=angular*smoothstep(.02,.84,visibility);
   float veins=clamp((crystal-.5)*1.6+(flakes-.5)*.8+(raw.b-.35)*.92,-.71,1.);
   float mica=smoothstep(.19,.62,veins)*finishMask;
   diffuseColor.rgb*=1.+veins*finishMask*.7;
   diffuseColor.rgb+=vec3(.132,.126,.118)*mica;
   roughnessFactor=mix(.371,.182,mica);
   metalnessFactor=.098+.031*mica;
   normal=normalize(normal+vec3((flakes-.5)*.078,(crystal-.5)*.086,.0)*finishMask);
 }
 if(recipe==13.){
   roughnessFactor=.22+grain.g*.021;
   float facing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   diffuseColor.rgb*=1.08-.54*facing;
   totalEmissiveRadiance+=vec3(.049,.073,.091)*facing*facing;
 }
 roughnessFactor=mix(roughnessFactor,.12,wetness*.87);
 metalnessFactor=mix(metalnessFactor,.27,wetness);
 vec2 groundInfo=texture2D(uLumen,vDistrict).rg;
 float fade=(1.-interior)*(1.-smoothstep(.06,1.35,vAltitude));
 diffuseColor.rgb*=1.-groundInfo.r*fade*.79;
 if(recipe==5.){
  float lit=step(.51,vSeed);
  float shutters=.66+.25*smoothstep(-.4,.4,vSpace.y/vSize.y);
  vec3 windows=mix(vec3(.022,.086,.095),vec3(.76,.38,.115),lit);
  totalEmissiveRadiance+=(1.-interior)*uDusk*shutters*windows;
 }
 ${grazing}
 vec3 lampEnergy=texture(irradianceField,(vStreet.xzy+fieldBias)*fieldFactor).rgb;
 lampEnergy*=1.-smoothstep(8.7,11.3,vAltitude);
 float diffuseBounce=.34+.66*clamp(vBasis.y+.71,.0,1.);
 totalEmissiveRadiance+=diffuseColor.rgb*lampEnergy*mix(.358+2.598*uDusk,3.98,interior)*diffuseBounce;
 totalEmissiveRadiance+=diffuseColor.rgb*vFinish.w*(1.+mix(uDusk,.927,interior));
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.35,.67,.24)*groundInfo.g*fade*(uDusk+.026);
 `).replace('#include <lights_fragment_end>',`
 #include <lights_fragment_end>
 reflectedLight.directDiffuse*=1.-interior*.34;
 reflectedLight.directSpecular*=1.-interior*.49;
 reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.183,.235,.284),interior);
 reflectedLight.indirectSpecular*=1.-interior*.63;
 totalEmissiveRadiance+=interior*diffuseColor.rgb*vec3(.071,.098,.117);
 `);
 };
 return material;
}

function lettering(items:Piece[],sunset:{value:number},art:T.ImageLoader,limited:boolean){
 const cols=4;
 const rows=Math.max(1,Math.ceil(items.length/cols));
 const c=document.createElement('canvas');
 // Four full sheets otherwise retain ~78 MiB in canvas backing stores
 // alone. Scale the shared brush coordinates, never the number of signs.
 const dpi=Math.min(limited?.625:navigator.maxTouchPoints?1.25:2,4096/(rows*88));
 c.width=Math.floor(2048*dpi);c.height=Math.floor(rows*88*dpi);
 const ctx=c.getContext('2d',{alpha:true});
 if(!ctx){c.width=c.height=1;return}
 ctx.scale(c.width/2048,c.height/(rows*88));
 items.forEach(({part},i)=>paintLettering(ctx,part,i%cols*512,Math.floor(i/cols)*88));
 const sheet=new T.CanvasTexture(c);
 let disposed=false;

 if(items.some(o=>o.part.brand))art.load('/district/reflejo/firmas.webp',image=>{
  if(disposed)return;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  items.forEach(({part},i)=>{
   if(part.brand)paintSignature(ctx,image,part,i%cols*512,Math.floor(i/cols)*88);
  });
  sheet.needsUpdate=true;
 });
 sheet.colorSpace=T.SRGBColorSpace;
 sheet.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map:sheet,roughness:.48,alphaTest:.47,emissive:'#463f39',emissiveMap:sheet});
 const base=new T.PlaneGeometry(1,1);
 const offset=new T.InstancedBufferAttribute(new Float32Array(items.length*2),2);
 base.setAttribute('tileOffset',offset);
 mat.customProgramCacheKey=()=> 'shop-names-'+rows;
 mat.onBeforeCompile=shader=>{
 shader.uniforms.uTwilight=sunset;
 shader.fragmentShader='uniform float uTwilight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*uTwilight*.49;
 `);
 shader.vertexShader='attribute vec2 tileOffset;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
 #include <uv_vertex>
 vMapUv=tileOffset+(vec2(.02,.036)+uv*vec2(.96,.928))/vec2(4.,${rows}.);
 vEmissiveMapUv=vMapUv;
 `);
 };
 const batch=new T.InstancedMesh(base,mat,items.length);
 const index=new Map<number,number>();
 const transforms:T.Matrix4[]=[];
 items.forEach(({part,id,matrix},i)=>{
 index.set(id,i);
 offset.setXY(i,i%cols/cols,1-(1+Math.floor(i/cols))/rows);
 transforms[i]=matrix.clone().multiply(new T.Matrix4().makeTranslation(0,0,.5+(part.decal?.0015:.009)/part.d));
 batch.setMatrixAt(i,transforms[i]);
 });
 batch.computeBoundingSphere();
 batch.receiveShadow=true;
 const moving=new T.Matrix4(),offsetZ=new T.Matrix4();
 return {batch,update(o:Piece,hidden:T.Matrix4,pose?:T.Matrix4){
  const i=index.get(o.id);if(i===undefined)return;
  const vehicle=o.part.carrier!==undefined||o.part.automobile!==undefined;
  // When the workshop restores a moving plate it sends just the Piece.
  // Its current socket, not the showroom's original decal, is the target.
  const source=pose??(vehicle&&!o.dead?o.matrix:undefined);
  const transform=source?moving.multiplyMatrices(source,offsetZ.makeTranslation(0,0,.5+(o.part.decal?.0015:.009)/o.part.d)):o.dead?hidden:transforms[i];
  if(vehicle)batch.boundingSphere=null;
  batch.setMatrixAt(i,transform);batch.instanceMatrix.needsUpdate=true;
 },dispose(){disposed=true;batch.removeFromParent();sheet.dispose();c.width=c.height=1;base.dispose();mat.dispose();batch.dispose()}};
}

type Shape=NonNullable<Piece['part']['shape']>;
export function baseShape(shape:Shape){
 const mesh=sculpt(shape);if(mesh)return mesh;
 if(shape==='box')return new T.BoxGeometry();
 if(shape==='wedge'){
  const profile=new T.Shape();
  profile.moveTo(-.5,-.5);profile.lineTo(.5,-.5);profile.lineTo(.5,.5);profile.closePath();
  return new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
 }
 if(shape==='dome')return new T.SphereGeometry(.5,32,12,0,Math.PI*2,0,Math.PI/2);
 if(shape==='sphere')return new T.SphereGeometry(.5,14,9);
 if(shape==='disc')return new T.CylinderGeometry(.5,.5,1,64);
 if(shape==='cylinder')return new T.CylinderGeometry(.5,.5,1,16);
 return new T.ConeGeometry(.5,1,16);
}

export function structures(scene:T.Scene,ground:Ground,textureLimit=8192,manager?:T.LoadingManager,limited=false){
 const beacon=lighthouseBeam(scene,ground);
 const spill=radiance(ground);
 const light=lightMap(ground),sunset={value:0};
 const atlasSet=atlas(textureLimit,manager);const wet={value:0},noise=grain(),mat=paint(noise,wet,light.sheet,sunset,atlasSet,spill,beacon);
 const compact=limited||navigator.maxTouchPoints>0;
 // A painted trim mesh supplies its own per-vertex tints. Plain geometry
 // has no colour buffer, so it only multiplies the per-instance pigment.
 const inlay=paint(noise,wet,light.sheet,sunset,atlasSet,spill,beacon);
 inlay.vertexColors=true;
 const pools=lowTide(ground,compact,wet);
 const paving=pools.bind(paint(noise,wet,light.sheet,sunset,atlasSet,spill,beacon));
 const marble=pools.bind(paint(noise,wet,light.sheet,sunset,atlasSet,spill,beacon));
 marble.vertexColors=true;
 const grove=orchard(compact,wet,sunset,manager);
 const fabric={
  sheet:tension('sheet',paint(noise,wet,light.sheet,sunset,atlasSet,spill,beacon),grove.seconds,wet),
  hem:tension('hem',paint(noise,wet,light.sheet,sunset,atlasSet,spill,beacon),grove.seconds,wet)
 };
 const seal=civicSeal(scene,ground,reflectionLayer,manager);
 const displays=showroom(scene,ground,compact || textureLimit<4096,sunset,manager);
 const storefront=shopGlass(ground,compact,wet,sunset,noise,pools.field);
 const crystal=storefront.material;
 const probe=avenue(manager);
 const fleet=cars({scene,ground,probe,lumen:light.sheet,baseShape,inlay,mat,crystal,finish,surface,reflectionLayer,lettering(o,matrix){for(const board of boards)board.update(o,blank,matrix)}});
 type Address={batch:T.InstancedMesh;i:number;rest:T.Matrix4};
 const idx:Address[]=[];
 const selection=sightLines(compact);
 const trim=new Map<number,Address[]>();
 const relative=new T.Matrix4(),attachment=new T.Matrix4();
 const trainRest=new Map<number,T.Matrix4>();
 const parent=new Map<Piece,number>();
 const batches:T.InstancedMesh[]=[];
 const blank=new T.Matrix4().makeScale(.00001,.00001,.00001).setPosition(0,-500,0);
 const groups=new Map<string,Piece[]>();
 function include(o:Piece,host=o.part){
 const {shape='box',w,h,d,surface,opaque}=o.part;
 const trans=surface==='glass'&&!opaque;
 const key=o.part.canvas?'fabric-'+o.part.canvas:o.part.foliage?leaves(o.part):(trans?'window-':acceptsRain(o.part,host)?'wet-':'')+shape+ (Math.max(w,h,d)<1.5||o.id<0?'detail-':'')+(subwayCar.has(o.part)?'rail':'');
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key)!.push(o);
 }
 for(const o of ground.pieces){
  if(o.part.automobile||o.part.carrier!==undefined)continue;
  if(subwayCar.has(o.part))trainRest.set(o.id,o.inverse.clone());
  include(o);
  for(const p of o.part.extra??[]){
   const detail=pieceAt(p,-1);parent.set(detail,o.id);include(detail,o.part);
  }
 }
 for(const [key,items] of groups){
 const shape=items[0].part.shape??'box';
 const shrub=items[0].part.foliage;
 const canvas=items[0].part.canvas;
 const geo=canvas?membrane(canvas,compact):shrub?crown(items[0].part,compact):baseShape(shape);
 const fin=new T.InstancedBufferAttribute(new Float32Array(items.length*4),4);
 const info=new T.InstancedBufferAttribute(new Float32Array(items.length*4),4);geo.setAttribute('materialInfo',info);
 const corners=new T.InstancedBufferAttribute(new Float32Array(items.length),1);
 geo.setAttribute('finish',fin);geo.setAttribute('block',corners);
 const windowPane=key.startsWith('window-');
 const mirror=key.startsWith('wet-');
 const stone=geo.hasAttribute('color')?mirror?marble:inlay:mirror?paving:mat;
 const batch=new T.InstancedMesh(geo,canvas?fabric[canvas].surface:shrub?grove.mat:windowPane?crystal:stone,items.length);
 if(mirror)batch.name='Pavimento · '+key;
 if(shrub)batch.customDepthMaterial=grove.depth;
 if(canvas){
  batch.customDepthMaterial=fabric[canvas].depth;
  batch.name='Lona · '+canvas;
 }
 batch.castShadow=!windowPane;
 if(!windowPane&&!mirror&&(
  !key.includes('detail-')||shape==='cone'||shape==='turning'||
  (!compact&&shape==='cylinder')||!!shrub
 ))batch.layers.enable(reflectionLayer);
 batch.receiveShadow=true;
 items.forEach(({id,part,matrix},i)=>{
 const address={batch,i,rest:matrix};
 if(id>=0)idx[id]=address;
 else{
  const owner=parent.get(items[i])!;
  if(!trim.has(owner))trim.set(owner,[]);
  trim.get(owner)!.push(address);
 }
 info.setXYZW(i,...surface(part));if(part.map==='esmalte')fin.setXYZW(i,.219,.405,13,0);else fin.setXYZW(i,...finish[part.surface]);corners.setX(i,isRoadStripe(part)?-1:shape==='box'&&part.map!=='calzada'?1:0);
 batch.setColorAt(i,new T.Color(shrub?'#ffffff':part.color));
 batch.setMatrixAt(i,part.decal&&part.d<.005?blank:matrix);
 selection.add(address,part,id>=0);
 });
 batch.computeBoundingSphere();
 // The train's matrices have their own upload range. The full swept
 // volume, not the initial parking position, bounds its moving instances.
 if(subwayCar.has(items[0].part)){
  batch.boundingSphere!.set(new T.Vector3(0,-9,-130.65),138);
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 scene.add(batch);batches.push(batch);
 }
 const plates=ground.pieces.filter(o=>o.part.text),boards:NonNullable<ReturnType<typeof lettering>>[]=[];
 const art=new T.ImageLoader(manager);
 for(let i=0;i<plates.length;i+=80){
  const board=lettering(plates.slice(i,i+80),sunset,art,limited);
  if(!board)continue;
  board.batch.layers.enable(reflectionLayer);boards.push(board);scene.add(board.batch);
 }
 return {
 prime(renderer:T.WebGLRenderer){
  pools.update(0,renderer);
  spill.prime(renderer);light.prime(renderer);pools.prime(renderer);
 },
 probe,irradiance:spill.uniforms,signals:fleet.signals,prepare(camera:T.PerspectiveCamera,pixels=1080){selection.prepare(camera,pixels);fleet.prepare(camera)},wet,sunset,light,atlasSet,beacon,spill:pools.contact,rainSurface:{uniforms:pools.uniforms,noise},
 reflect(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,time:number,quality:boolean,detail=false,cinema=false){
  pools.update(time,renderer,camera.position);
  storefront.update(renderer,scene,camera,time,quality,detail,cinema);
 },canopy:grove.image,wind(time:number,renderer?:T.WebGLRenderer){grove.seconds.value=time;spill.update(renderer)},
 update(o:Piece,matrix?:T.Matrix4){
 if(o.part.automobile||o.part.carrier!==undefined){
  fleet.update(o,matrix);
  return;
 }
 const {batch,i}=idx[o.id];
 // The inverse of a moving coach is a live collision transform. Decorative
 // mouldings instead use the original socket, even during a repair.
 const carriage=trainRest.get(o.id);
 if(carriage&&!o.dead)matrix??=o.matrix;
 if(!o.part.decal||o.part.d>=.005){batch.setMatrixAt(i,matrix??(o.dead?blank:o.matrix));batch.instanceMatrix.needsUpdate=true;}
 const attached=trim.get(o.id);
 if(attached){
  if(matrix)relative.multiplyMatrices(matrix,carriage??o.inverse);
  for(const d of attached){
   const pose=matrix?attachment.multiplyMatrices(relative,d.rest):o.dead?blank:d.rest;
   d.batch.setMatrixAt(d.i,pose);d.batch.instanceMatrix.needsUpdate=true;
  }
 }
 if(o.part.brand==='latech')seal?.update(o,matrix);
 if(o.part.showroom)displays.update(o,matrix);
 if(o.part.text)for(const board of boards)board.update(o,blank,matrix);
 },
 dispose(){
 seal?.dispose();fleet.dispose();probe.dispose();displays.dispose();grove.dispose();for(const board of boards)board.dispose();
 for(const mesh of batches){mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose()}
 fabric.hem.dispose();fabric.sheet.dispose();
 beacon.dispose();marble.dispose();paving.dispose();spill.dispose();pools.dispose();
 mat.dispose();inlay.dispose();noise.dispose();light.dispose();atlasSet.dispose();storefront.dispose();
 }
 };
}
