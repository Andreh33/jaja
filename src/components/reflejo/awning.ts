import * as T from 'three';

export type Rig='sheet'|'hem';
export function membrane(style:Rig,compact:boolean){
 // Grid lines meet at the edge of each woven strip. No extra physics IDs.
 return style==='sheet'?new T.BoxGeometry(1,1,1,compact?9:17,1,compact?11:21):
  new T.BoxGeometry(1,1,1,compact?9:19,compact?4:6,1);
}

const wind=`
uniform float squall;
uniform float windClock;
varying vec3 loom;
varying vec3 clothMeasures;
varying float swell;
vec3 tailor(vec3 point){
 vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 rest=(instanceMatrix*vec4(point,1.)).xyz;
 float t=windClock;
 float run=rest.x*.78+rest.z*.52;
 float push=sin(run*.63-t*1.52-1.6)+.63*sin(run*1.23-t*2.71);
 float fold=sin(run*3.23-t*4.38+1.81*sin(run*.8-t*.66));
 float gust=(.42+.58*smoothstep(-1.,1.,sin(run*.38-t*.749)))*(1.+.68*squall);
 float billow=push*gust;
 vec3 offset=vec3(0.);
 #ifdef VALANCE
   float load=clamp(.5-point.y,0.,1.);
   float extent=load*load;
   float scallop=.5+.5*cos(point.x*6.283185307);
   offset.y+=extent*(.021*abs(billow)+.051*(1.-scallop));
   offset.z+=extent*(.026+.074*billow+.019*gust*fold);
   offset.x+=extent*.013*billow;
   offset.z-=point.z*size.z*.788;
   swell=extent*billow;
 #else
   float load=clamp(cos(point.z*3.141592654),0.,1.);
   float tension=sin(5.1*rest.x+4.3*rest.z+.76*push-t*1.1);
   float lift=load*(-.042+.029*billow+.009*fold*gust+.006*tension);
   offset.y+=lift;
   offset.y-=point.y*max(size.y-.024,0.);
   swell=load*billow;
 #endif
 clothMeasures=size;
 loom=point;
 return point+offset/max(size,vec3(.001));
}
`;
const stitch=`
 float borderDist;
 float along;
 #ifdef VALANCE
  borderDist=(.5+loom.y)*clothMeasures.y;
  along=loom.x*clothMeasures.x;
 #else
  borderDist=(.5-abs(loom.x))*clothMeasures.x;
  along=loom.z*clothMeasures.z;
 #endif
 float bound=1.-smoothstep(.007,.018,borderDist);
 float stitch=(1.-smoothstep(.0007,.00154,abs(borderDist-.0095)))*smoothstep(.33,.51,fract(along*122.));
 float weaveCoverage=1.-smoothstep(.0012,.0046,fwidth(along));
 float warp=sin(along*1360.2)+cos(borderDist*1318.);
 diffuseColor.rgb*=1.-bound*.25+.058*warp*weaveCoverage+.043*swell;
 diffuseColor.rgb+=vec3(.291,.254,.198)*stitch*weaveCoverage;
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(.206,.157,.089)*(1.-uDusk*.94);
 // The spun cotton catches light on the shoulders of each fold. The dark
 // inner face keeps the hem legible when viewed from the pavement.
 vec3 textile=cross(dFdx(-vViewPosition),dFdy(-vViewPosition));
 normal=normalize(normal+textile*inversesqrt(max(1.e-20,dot(textile,textile)))*3.76);
 roughnessFactor=.89;
 metalnessFactor=.017;
`;

export function tension(style:Rig,surface:T.MeshStandardMaterial,time:{value:number},wet:{value:number}){
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 const before=surface.onBeforeCompile;
 const defs=style==='hem'?'#define VALANCE 1\n':'';
 function sway(shader:T.WebGLProgramParametersWithUniforms){
  shader.uniforms.windClock=time;
  shader.uniforms.squall=wet;
  shader.vertexShader=defs+wind+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=tailor(position);')
   .replace('vec3 street=(instanceMatrix*vec4(position,1.)).xyz;', 'vec3 street=(instanceMatrix*vec4(transformed,1.)).xyz;');
 }
 depth.onBeforeCompile=sway;
 depth.customProgramCacheKey=()=> 'awning-depth-'+style;
 surface.customProgramCacheKey=()=> 'awning-colour-'+style;
 surface.onBeforeCompile=(shader,renderer)=>{
  before.call(surface,shader,renderer);
  sway(shader);
  shader.fragmentShader=defs+'varying vec3 loom; varying vec3 clothMeasures; varying float swell;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_maps>',stitch+'\n#include <normal_fragment_maps>');
 };
 return {depth,surface,dispose(){depth.dispose();surface.dispose()}};
}
