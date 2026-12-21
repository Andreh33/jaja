import * as T from 'three';
import type {Ground, Body} from '../ground';
import type {structures} from '../materials';
import {reflectionLayer} from '../shopglass';
import {bounds,glOrigin,glSize} from '../geography';
import {pigment} from '../pigment';
import {limestone} from './limestone';
import {wildlife} from './fauna';
import {springs} from './poza';
import {swifts} from './flora-life';
import {elevationGrid,grid,mantle,overburden} from './terrain';
import {noise} from './relief';
import {lowerTrail,quarryPath,ridgeTrail,road,turnout} from './routes';

const {columns,rows,west,north}=grid;
type Blocks=ReturnType<typeof structures>;

function survey(){
 const heights=elevationGrid();
 const points=[],paths=[],shading=[],indices=[];
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const k=j*columns+i,x=west+i,z=north+j,h=heights[k];
  points.push(x,h+.016,z);
  const r=road.near(x,z);
  const path=Math.min(quarryPath.near(x,z).distance*1.58,ridgeTrail.near(x,z).distance,lowerTrail.near(x,z).distance,
   Math.hypot(x+182,Math.max(0,38-z,z-47)),
   Math.hypot(x+155,Math.max(0,-97-z,z+76)),
   Math.hypot(x+147.7,Math.max(0,-65-z,z+61)),
   Math.hypot(x+195.8,Math.max(0,42-z,z-49)));
  paths.push(r.distance,r.distance*r.sign,r.at,path);
  // A low frequency sky visibility estimate in the rock crevices.
  let shelter=0;
  for(const s of [-1,1])for(const d of [1,4,9]){
   const y=heights[j*columns+Math.max(0,Math.min(columns-1,i+s*d))];
   const v=heights[Math.max(0,Math.min(rows-1,j+s*d))*columns+i];
   shelter+=Math.min(1,Math.max(0,(y-h)/d))+Math.min(1,Math.max(0,(v-h)/d));
  }
  shading.push(noise(x*.105,z*.105),noise(x*.36,z*.36),1-shelter*.044);
  if(i===columns-1||j===rows-1)continue;
  indices.push(k,k+columns,k+1,k+1,k+columns,k+columns+1);
 }
 // Extend the continuous ground material across the narrow flat strips
 // beside the coastal revetment. The playable height stays at sea datum.
 function shore(rim:number[],edge:(i:number)=>[number,number]){
  let last=-1;
  for(let i=0;i<rim.length;i++){
   const k=points.length/3,[x,z]=edge(i);
   points.push(x,.016,z);
   paths.push(14,14,0,9);
   shading.push(noise(x*.105,z*.105),noise(x*.36,z*.36),1);
   if(i)indices.push(rim[i-1],last,rim[i],rim[i],last,k);
   last=k;
  }
 }
 const southEdge=points.length/3;
 shore(Array.from({length:columns},(_,i)=>(rows-1)*columns+i),i=>[i?west+i:bounds.west,bounds.south]);
 shore(Array.from({length:columns},(_,i)=>columns-1-i),i=>[i===columns-1?bounds.west:west+columns-1-i,bounds.north]);
 const westEdge=points.length/3;
 shore(Array.from({length:rows},(_,j)=>j*columns),j=>[bounds.west,north+j]);
 indices.push(0,westEdge-1,westEdge,(rows-1)*columns,westEdge+rows-1,southEdge);
 const n=mantle.columns;
 for(let j=0;j<mantle.rows;j++)for(let i=0;i<n;i++){
  const k=points.length/3,x=mantle.west+i,z=mantle.north+j;
  points.push(x,overburden[j*n+i]+.016,z);
  paths.push(14,14,0,9);
  shading.push(noise(x*.105,z*.105),noise(x*.36,z*.36),.94);
  if(i<n-1&&j<mantle.rows-1)indices.push(k,k+n,k+1,k+1,k+n,k+n+1);
 }
 const mesh=new T.BufferGeometry();
 mesh.setIndex(indices);
 mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
 mesh.setAttribute('routes',new T.Float32BufferAttribute(paths,4));
 mesh.setAttribute('karst',new T.Float32BufferAttribute(shading,3));
 mesh.computeVertexNormals();
 return mesh;
}

const vary=`
varying vec3 wStone;
varying vec3 wWorld;
varying vec3 wFace;
varying vec4 wRoad;
`;
const surface=`
#include <normal_fragment_begin>
vec3 N=normalize(wFace);
vec3 axis=pow(abs(N),vec3(4.));
axis/=max(.001,axis.x+axis.y+axis.z);
vec3 p=wWorld;
float tilt=1.-N.y;
vec2 ground=p.xz;
vec3 mineral=p*.093;
mineral.y+=dot(mineral.xz,vec2(.16,-.21));
vec4 raw=texture2D(wStoneMap,mineral.zy)*axis.x+
 texture2D(wStoneMap,mineral.xz)*axis.y+texture2D(wStoneMap,mineral.xy)*axis.z;
vec4 grains=texture2D(wStoneMap,ground*.33+raw.rg*.017);
vec4 layer=raw*2.-1.;
float grit=layer.b;
// The metre-scale bedding resolves into sand and hornblende underfoot.
vec2 gritUV=ground*1.76+vec2(.31,-.23)*p.y;
float aggregate=texture2D(wStoneMap,gritUV).g*2.-1.;
float closeUp=1.-smoothstep(3.,16.,length(vViewPosition));
float fleck=(grains.g*2.-1.)*(1.-closeUp*.29)+closeUp*.83*aggregate;
float grain=detailValue(3.,pickSurface(3.,ground*.46))*mapped;
float stains=layer.a*.7+layer.b*.29+.6*wStone.y;
float steep=smoothstep(.04,.44,tilt+.23*stains+.12*grit);
float strata=p.y*.56+.14*p.x-.085*p.z+wStone.x*.66+layer.r*.21+grit*.046;
float seams=(1.-smoothstep(.0,.051,abs(fract(strata)-.5)))*(1.-smoothstep(.08,.46,fwidth(strata)));
float beds=sin(strata*2.7)+sin(strata*.72);
vec3 rock=mix(vec3(.077,.059,.046),vec3(.39,.335,.268),
 clamp(.48+.065*beds+.19*grit+.29*layer.r+.28*wStone.x+.14*layer.g,0.,1.))*(1.-seams*.32);
vec3 scrub=mix(vec3(.026,.05,.023),vec3(.163,.152,.058),
 smoothstep(-.4,.51,wStone.x*.69+wStone.y*.47+fleck*.49+stains*.52));
vec3 dust=vec3(.272,.182,.1);
float foot=1.-smoothstep(1.37,2.38,wRoad.w+.44*layer.g+.35*wStone.x);
float circle=distance(p.xz,vec2(${turnout.x},${turnout.z}))-${turnout.radius};
float verge=1.-smoothstep(3.43,4.7,min(circle+3.2,wRoad.x)+.44*layer.g+.18*wStone.y);
vec3 wild=mix(scrub,rock,steep);
float beach=smoothstep(153.,163.,p.z+layer.r*1.6);
vec3 base=mix(wild,dust,max(beach,max(foot,verge)))*(1.+.25*layer.g+.25*fleck+.27*stains);
float lane=abs(wRoad.y);
float aa=max(.007,fwidth(wRoad.y)*.65);
// At the terminal cap use the full radial distance. Interpolating a
// signed distance past the endpoint would paint a spur across the verge.
float cap=smoothstep(${turnout.x}-.1,${turnout.x}+1.9,p.x)*step(circle,3.);
float kerb=min(mix(lane,wRoad.x,cap)-3.2,circle);
float edge=1.-smoothstep(.055-aa,.055+aa,abs(kerb+.25));
float dash=smoothstep(.09,.18,abs(fract(wRoad.z/5.)-.5));
float middle=(1.-smoothstep(.05-aa,.05+aa,lane))*dash*smoothstep(.1,1.,circle);
float tar=1.-smoothstep(-.02-aa,.02+aa,kerb+.046*grain);
tar*=1.-smoothstep(3.5,4.3,min(wRoad.x,circle+3.2));
float track=exp(-19.*pow(abs(abs(lane-1.54)-.78),2.));
vec3 asphalt=vec3(.062,.063,.062)*(1.+grain*.8+grit*.15-track*.135*smoothstep(.1,1.,circle));
float paint=max(middle,edge)*smoothstep(-.71,-.25,grain);
paint*=1.-smoothstep(.13,.5,aa);
asphalt=mix(asphalt,vec3(.65,.595,.42),paint);
base=mix(base,asphalt,tar);
float cavern=(1.-smoothstep(-178.,-172.,p.x))*smoothstep(-210.,-206.,p.x)*(1.-smoothstep(5.6,10.1,p.y))*(1.-smoothstep(8.,10.,abs(p.z+52.)));
base=mix(base,rock*.32*vec3(.67,.79,.87),cavern);
float wet=max(.71*cavern,wRain)*(.72+.26*wStone.y+.22*grit);
vec3 lamps=texture2D(wPool,(p.xz+${glOrigin})/${glSize}).rgb;
diffuseColor.rgb=base*wStone.z*(1.-lamps.r*.78)*(1.-.33*wet);
roughnessFactor=clamp(.917-tar*.17-wet*(.25+tar*.41)+.073*grit,.17,1.);
totalEmissiveRadiance+=vec3(.64,.31,.095)*lamps.g*wNight;
float relief=mix(.022*grit+.01*layer.g+.003*fleck,.0038*grain,tar);
vec3 ax=dFdx(-vViewPosition),az=dFdy(-vViewPosition);
vec3 r=cross(az,normal),s=cross(normal,ax);
float det=dot(ax,r);
vec3 slope=sign(det)*(dFdx(relief)*r+dFdy(relief)*s);
normal=normalize(normal-slope/max(abs(det),.0000001));
if(p.x>=-174.&&abs(p.z+76.)<6.1)discard;
`;

function stone(blocks:Blocks,texture:T.DataTexture){
 const mat=new T.MeshStandardMaterial({roughness:.88,polygonOffset:true,polygonOffsetUnits:-2});
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   wStoneMap:{value:texture},finishSheet:blocks.atlasSet.albedo,mapped:blocks.atlasSet.active,wPool:{value:blocks.light.sheet},
   wRain:blocks.wet,wNight:blocks.sunset
  });
  shader.vertexShader=vary+'attribute vec4 routes; attribute vec3 karst;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   wStone=karst;wWorld=position;wFace=normal;wRoad=routes;`);
  shader.fragmentShader=vary+pigment+`
   uniform sampler2D wPool,wStoneMap;
   uniform float wRain,wNight;
  `+shader.fragmentShader.replace('#include <normal_fragment_begin>',surface);
 };
 return mat;
}

export function landscape(scene:T.Scene,ground:Ground,blocks:Blocks){
 const birds=swifts(scene),animals=wildlife(scene,ground),water=springs(scene,ground);
 const texture=limestone();
 const ridge=new T.Mesh(survey(),stone(blocks,texture));
 ridge.name='Sierra de Poniente · caliza y esparto';
 ridge.castShadow=ridge.receiveShadow=true;
 ridge.layers.enable(reflectionLayer);
 scene.add(ridge);
 return {
  update(dt:number,time:number,body:Body,camera:T.PerspectiveCamera,night:number,wet:number){
   animals.update(dt,time,body,camera,night,wet);
   water.update(dt,time,body,camera,night,wet);
   birds.update(time,camera,night,wet);
  },
  dispose(){
   water.dispose();animals.dispose();birds.dispose();texture.dispose();
   ridge.removeFromParent();ridge.geometry.dispose();ridge.material.dispose();
  }
 };
}
