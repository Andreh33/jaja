import type * as T from 'three'

// Positions in the vehicle frame, in metres. The three showroom vehicles
// carry a local origin per piece. Traffic uses an independent damage uniform
// per vehicle so that the geometry and shader program can remain shared.
const cracks=`
float seamHash(float seed){return fract(sin(seed*52.716)*1323.991);}
float safetyGlass(vec2 panel,float reach){
 float radial=max(.001,length(panel));
 float width=clamp(fwidth(radial),.00055,.009);
 float alpha=0.;
 if(radial<reach+.047){
  float t=atan(panel.y,panel.x);
  float spoke=t*1.909859+.523+.073*sin(83.*radial+t*7.)+.077*sin(47.*radial+t*2.)+.027*sin(176.*radial);
  float arm=floor(spoke);
  float d=abs(fract(spoke)-.5)*radial*.524;
  float limit=reach*(.27+.79*seamHash(arm+21.));
  float line=1.-smoothstep(.00041,.0011+width*.93,d);
  float radius=radial*cos((fract(spoke)-.5)*.564);
  float arc=radius*18.6+.339*seamHash(arm+6.)+.111*sin(7.*t+radial*173.);
  float hoop=abs(fract(arc)-.5)/18.6;
  float link=(1.-smoothstep(.00014,.00064+width,hoop))*(1.-smoothstep(.032,.21,radial));
  alpha=(.701*line+.412*link)*(1.-smoothstep(limit*.82,limit,radial));
  alpha+=.71*(1.-smoothstep(.001,.019,radial))+.136*(1.-smoothstep(.001,.091,radial));
 }
 return min(1.,alpha*.00165/max(.00165,width));
}`

export function wear(material:T.MeshStandardMaterial|T.MeshBasicMaterial,damage:T.IUniform<number>|undefined,glass:boolean,kind:'bus'|'car'){
 const previous=material.onBeforeCompile
 const cache=material.customProgramCacheKey()
 const bus=kind==='bus'
 const varying='varying vec4 vAbrasion;\n'
 material.customProgramCacheKey=()=>cache+'-wear-2-'+kind+Number(glass)+Number(!!damage)
 material.onBeforeCompile=(shader,renderer)=>{
  previous.call(material,shader,renderer)
  if(damage)shader.uniforms.conditionLevel=damage
  shader.vertexShader=varying+(damage?'uniform float conditionLevel;':'attribute vec4 weld;')+'\n'+shader.vertexShader.replace('#include <project_vertex>',`
   ${damage?'vAbrasion=vec4(position,conditionLevel);':'vAbrasion=vec4(vMetal+weld.xyz,weld.w);'}
   if(vAbrasion.w>.12){
    vec3 loc=vAbrasion.xyz;
    float dent=smoothstep(.12,1.,vAbrasion.w);
    float nose=smoothstep(${bus?'4.62,4.92':'1.59,2.139'},loc.z)*(1.-smoothstep(.66,1.072,loc.y));
    float form=cos(loc.x*6.71+loc.y*6.34);
    float wave=sin(loc.x*15.3+loc.y*33.21);
    vec3 buckle=vec3(.019*wave,.023*form+.015*wave,-.098-.063*form-.026*wave)*nose*dent;
    // The showroom plates and their decals have their own transforms.
    // Keep the surrounding plate mount rigid while the wings fold.
    ${!damage?'buckle*=smoothstep(.247,.458,abs(loc.x));':''}
    transformed+=${damage?'buckle':'buckle/max(vec3(.001),vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)))'};
   }
   #include <project_vertex>`)
  const wear=glass?`
   if(vAbrasion.w>.221&&vAbrasion.z>${bus?'4.47':'.191'}){
    vec2 side=vAbrasion.xy;
    float spread=smoothstep(.221,.99,vAbrasion.w);
    float fracture=safetyGlass(side-vec2(${bus?'-.357,1.872':'-.326,1.132'}),.019+.672*spread);
    if(vAbrasion.w>.61){
     fracture+=safetyGlass(side-vec2(${bus?'.699,1.535':'.525,1.064'}),.02+.841*(vAbrasion.w-.61));
    }
    outgoingLight=mix(outgoingLight,vec3(.549,.718,.779),min(.91,fracture));
    diffuseColor.a=max(diffuseColor.a,min(.981,fracture+.065*spread));
   }`:`
   if(vAbrasion.w>.025){
    vec3 p=vAbrasion.xyz;
    float bumper=smoothstep(${bus?'4.41,4.87':'1.621,2.103'},abs(p.z))*(1.-smoothstep(.72,1.05,p.y));
    float comb=p.y*113.+p.x*1.514+sin(p.x*7.31)*1.074;
    float flake=fract(23.37*sin(floor(p.x*163.)+.979*floor(p.y*91.)));
    float abrasion=smoothstep(.823,.994,sin(comb+flake*.83)*.743+.394*flake)*bumper;
    float raw=smoothstep(.081,.152,vAbrasion.w);
    outgoingLight*=1.-bumper*vAbrasion.w*(.426+.187*sin(p.x*7.47+sin(p.y*31.)));
    outgoingLight=mix(outgoingLight,vec3(.218,.23,.232),raw*abrasion);
   }`
  shader.fragmentShader=varying+(glass?cracks:'')+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',wear+'\n#include <opaque_fragment>')
 }
}
