// Gradients are changes in millimetres across a pixel. Transform them to
// the surface plane so a rotated riser, road and wall have the same depth.
export const metricRelief = `
#ifndef REFLEJO_METRIC_RELIEF
#define REFLEJO_METRIC_RELIEF
vec3 reliefNormal(vec3 dx, vec3 dy, vec3 N, vec2 rise) {
  if(dot(rise,rise)<1.e-8)return N;
  vec3 a=cross(dy,N),b=cross(N,dx);
  float area=dot(a,dx);
  vec3 slope=(rise.x*a+rise.y*b)*.001;
  slope*=sign(area)/max(abs(area),1.e-10);
  // Smooth the transition at a sharp lip. An unresolved height step
  // otherwise flashes as an almost vertical normal in the specular pass.
  return normalize(N-slope*inversesqrt(1.+4.3*dot(slope,slope)));
}
#endif
`;

const mineralNoise = `
float mineralSeed(vec2 cell){
  vec3 r=fract(cell.xyx*vec3(.1131,.1527,.1319));
  r+=dot(r,r.zxy+23.47);
  return fract((r.x+r.z)*r.y);
}
float mineralPatch(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mineralSeed(i),mineralSeed(i+vec2(1.,0.)),f.x),
             mix(mineralSeed(i+vec2(0.,1.)),mineralSeed(i+1.),f.x),f.y);
}
`;

// Both surveyed walls and the short streamed runs receive the same finish.
// Face coordinates are in metres, including the offset of every pier.
export const boundaryFinish = metricRelief + mineralNoise + `
vec3 boundaryNormal(vec2 p, bool block, float rain, vec3 dx, vec3 dy, vec3 N,
                    inout vec3 colour, inout float rough){
  vec2 pixel=max(fwidth(p),vec2(.0001));
  float width=max(pixel.x,pixel.y);
  float closeup=1.-smoothstep(.019,.094,width);
  float mottling=mineralPatch(p*vec2(1.45,1.86));
  float run=mineralPatch(p*vec2(8.7,1.42)+mottling*.37);
  float grain=(mineralSeed(floor(p*107.))-.5)*(1.-smoothstep(.003,.011,width));
  float foot=1.-smoothstep(.026,.26+.38*mottling+.14*run,p.y);
  float drip=.133*smoothstep(.625,.933,run)*smoothstep(.76,2.38,p.y)*closeup;
  float wet=foot*(.735+.265*rain);
  colour*=1.+.149*(mottling-.5)+.086*(run-.5)*closeup+.207*grain-.235*wet-drip;
  float lift=.81*grain+.62*(run-.5);
  rough=.891+.08*grain-.214*wet*rain;
  if(block){
    // Stagger the vertical joints. Differentiate the original coordinates,
    // so the step at alternate beds cannot widen the pixel footprint.
    vec2 pitch=vec2(.405,.202);
    vec2 uv=p/pitch;
    uv.x+=.5*mod(floor(uv.y),2.);
    vec2 edge=abs(fract(uv+.5)-.5)*pitch;
    vec2 line=1.-smoothstep(vec2(.003)-.53*pixel,vec2(.007)+.53*pixel,edge);
    line*=min(vec2(1.),.012/pixel)*(1.-smoothstep(.12,.48,pixel/pitch));
    float joint=max(line.x,line.y);
    float stone=(mineralSeed(floor(uv))-.5)*(1.-smoothstep(.057,.162,width));
    colour*=1.+.263*stone-.336*joint;
    rough+=.084*joint;
    lift+=1.36*stone-5.31*joint;
  }else{
    float chips=smoothstep(.656,.807,.57*mottling+.43*run+.21*grain)*(.239+.761*foot);
    colour*=mix(vec3(1.),vec3(.69,.59,.488),chips);
    lift-=3.17*chips;
  }
  vec2 rise=vec2(dFdx(lift),dFdy(lift));
  return reliefNormal(dx,dy,N,rise*closeup);
}
`;

// Keep the signed recess available to the rain pass on both town squares.
// Water collects in the engraved lines before it covers their shoulders.
export const stoneFinish = metricRelief + mineralNoise + `
#define REFLEJO_CUT_STONE
float stoneRecess=0.;
vec3 stoneRelief(vec3 eyePosition, vec3 N, float millimetres) {
  stoneRecess=smoothstep(.22,3.8,-millimetres);
  vec2 rise=vec2(dFdx(millimetres),dFdy(millimetres));
  return reliefNormal(dFdx(eyePosition),dFdy(eyePosition),N,rise);
}
// Variation follows the cut, including on the rotated courses and ramps.
// The same grain wears down the lip and breaks up the colour of the grout.
vec3 dressedStone(vec3 eyePosition, vec3 N, float millimetres, vec2 metres,
                  float coverage, inout vec3 colour, inout float rough){
  vec2 pixel=fwidth(metres);
  float width=max(pixel.x,pixel.y);
  float weight=coverage*(1.-smoothstep(.085,.387,width));
  if(weight>.001){
    vec2 p=mat2(.8,.6,-.6,.8)*metres;
    float grain=0.;
    #if defined(MOBILE_POOLS) && defined(VEGA_STEPS)
    // The mobile pass already supplies a coarse basin and 27 mm grain.
    // Use one additional filtered tap for the middle scale.
    vec2 weathered=textureLod(uNoise,p*(5.28/256.),0.).rg;
    float wash=weathered.r,mottling=weathered.g;
    #elif defined(MOBILE_POOLS)
    // The fountain can run without the optional rain pass. Only that
    // pass declares uNoise. Keep a single procedural octave in its place.
    float wash=mineralPatch(.836*p),mottling=wash;
    #else
    float wash=mineralPatch(p*.836);
    float mottling=mineralPatch(5.28*p+.57*wash);
    float fine=1.-smoothstep(.004,.019,width);
    if(fine>.001)grain=(mineralPatch(p*61.7)-.5)*fine;
    #endif
    float salt=smoothstep(.492,.807,.57*wash+.43*mottling);
    float hollow=smoothstep(.26,2.13,-millimetres);
    float abrasion=hollow*smoothstep(.28,.704,mottling+.42*grain);
    float lip=smoothstep(.14,.66,-millimetres)*(1.-smoothstep(.66,1.58,-millimetres));
    float patina=(mottling-.5)*.177+(wash-.5)*.161;
    colour*=1.+weight*(patina+.282*grain+.228*abrasion+.106*lip);
    colour*=1.+weight*(salt-.32)*vec3(.114,.077,.034);
    rough=clamp(rough+weight*(.106*salt+.153*hollow-.071*mottling-.112*grain),.24,1.);
    millimetres+=weight*(1.17*grain+.94*abrasion+.72*(mottling-.5));
  }
  return stoneRelief(eyePosition,N,millimetres);
}
`;

// The atlas brick has pale mortar, whereas the lowest parts of the roof
// tile are dark clay. Use the same response on the shell and applied panels.
export const firedClay = `
void clayFinish(inout vec3 colour, inout float rough, float recipe,
                vec3 sampleRGB, float amount, float rain) {
  if(recipe==2.){
    float bed=smoothstep(.415,.648,sampleRGB.g);
    colour*=1.-amount*bed*(.151+.117*rain);
    rough=mix(rough,.762+.185*bed-rain*(.216-.083*bed),amount);
  }else if(recipe==7.){
    float crown=smoothstep(.209,.397,sampleRGB.g);
    colour*=mix(vec3(1.),mix(vec3(.81,.784,.733),vec3(1.071,1.065,1.04),crown),amount);
    rough=mix(rough,.866-.179*crown-rain*(.151+.137*crown),amount);
  }
}
`;
