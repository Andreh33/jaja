import * as T from 'three';
import type { atlas } from '../surfaces';
import { random } from './batch';
import { atmosphere } from './atmosphere';
import { fabrics } from './fabric';
import { interior } from './interior';

function noiseMap() {
  const size = 256;
  const bytes = new Uint8Array(size * size * 4);
  const next = random(10756);
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(next() * 256);
  const data = new T.DataTexture(bytes, size, size);
  data.wrapS = data.wrapT = T.RepeatWrapping;
  data.minFilter = T.LinearMipmapLinearFilter;
  data.magFilter = T.LinearFilter;
  data.generateMipmaps = true;
  data.needsUpdate = true;
  return data;
}

const vertex = `
attribute vec4 pigment;
varying vec2 vPane;
varying vec4 vPigment;
varying vec3 vLocal;
varying vec3 vWorld;
varying vec3 vNormal;
void main(){
  vPigment = pigment;
  vPane = uv;
  vLocal = position;
  vWorld = (modelMatrix * vec4(position,1.)).xyz;
  vNormal = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.);
}`;

// Height-dependent extinction leaves the upper ridges visible even on a hazy afternoon.
// A shared, mipmapped material deals with all weathering beyond the playable area.
const fragment = `
uniform float uTime;
uniform float uWet;
uniform float uDusk;
uniform vec3 uSun;
uniform sampler2D uNoise;
uniform sampler2D uAtlas;
uniform float uMapped;
varying vec2 vPane;
#ifdef BAKE_HARBOR
uniform sampler2DShadow uSunMap;
uniform mat4 uShadow;
uniform float uShadowOffset;
#endif
varying vec4 vPigment;
varying vec3 vLocal;
varying vec3 vWorld;
varying vec3 vNormal;

${interior}
${fabrics}
${atmosphere}
float hash(vec2 p) {
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.z)*v.y);
}
float relief(float i, vec2 p, float midpoint, float gain) {
  vec2 cell = vec2(mod(i,4.),floor(i*.25));
  vec2 uv = cell*.25+.00390625+fract(p)*.2421875;
  vec2 dx = dFdx(p)*.2421875, dy = dFdy(p)*.2421875;
  vec3 c=textureGrad(uAtlas,uv,dx,dy).rgb;
  float luma=dot(c,vec3(.35,.52,.13));
  float weight = 1.-smoothstep(.016,.14,max(length(dx),length(dy)));
  return weight*clamp((luma-midpoint)*gain,-.67,.66);
}
void main() {
  float family = floor(vPigment.a+.5);
  vec3 toward = cameraPosition-vWorld;
  float range = length(toward);
  vec3 V = toward/max(.001,range);
  vec3 N = normalize(vNormal);
  if(family!=14. && family!=5. && dot(N,V)<0.) N=-N;
  vec3 base = vPigment.rgb;
  vec3 a = abs(N);
  vec2 p = a.y>.65?vLocal.xz:(a.x>a.z?vLocal.zy:vLocal.xy);
  if(family==5. || family==14.)p=vWorld.xz+vWorld.y*vec2(.347,.529);
  vec3 grain = texture2D(uNoise,p*.136).rgb-.5;
  float dust = texture2D(uNoise,p*.0035).a-.5;
  float coarse = texture2D(uNoise,p*.016).r-.5;
  float rough = 1.;
  float closeup = 1.-smoothstep(70.,175.,range);
  vec3 emission = vec3(0.);
  if (family==5. || family==4.) {
    // Layered exposed limestone and wind-shaped crowns. Keep the two scales separate.
    vec2 uv = (vWorld.xz + vWorld.y*vec2(.73,.38))*.008;
    vec3 n = texture2D(uNoise,uv).rgb-.5;
    vec3 f = texture2D(uNoise,uv*3.1).gbr-.5;
    if(family==5.){
      vec3 weathering = texture2D(uNoise,uv*.091).rgb-.5;
      vec3 band = texture2D(uNoise,vec2(vWorld.x*.00059+vWorld.z*.00041,vWorld.y*.0043)).rgb-.5;
      float layer = sin(vWorld.y*1.72 + vWorld.x*.24 + vWorld.z*.23 + weathering.x*2.4 + .96*f.x);
      float rock = 1.-smoothstep(.327,.77,a.y+.25*n.x + .21*f.y+.39*weathering.z);
      float fir = smoothstep(.301,.813,a.y-.23*weathering.y+.12*n.z)*(1.-smoothstep(17.,46.,vWorld.y));
      base = mix(base,vec3(.118,.108,.086),rock*.38);
      base = mix(base,vec3(.039,.065,.044),fir*.67);
      vec3 weather = vec3(.51,.35,.21)*weathering.y;
      base *= max(vec3(.23), 1.+weather+.67*n.b+.39*f.g+rock*(.057*layer+.24*band.y));
      N = normalize(N + .19*n + .11*f + rock*.29*weathering + .12*band);
    }else{
      base *= 1.+.51*n.b+.34*f.g+.5*grain.y;
      N = normalize(N + .22*n + .14*f);
    }
  } else if (family==2. || family==1. || family==13.) {
    vec2 q = p*(family==1.?vec2(4.3,2.4):vec2(.81,1.67));
    vec2 px = max(fwidth(q), vec2(.003));
    if(family!=1.) q.x += .5*mod(floor(q.y),2.);
    vec2 fence = abs(fract(q)-.5);
    float seam = max(smoothstep(.454-px.x,.463+px.x,fence.x),smoothstep(.444-px.y,.466+px.y,fence.y));
    float level = 1.-smoothstep(.09,.62,max(px.x,px.y));
    if(family==13.){
      float rib = sin(p.x*24.);
      base *= 1.+rib*.22*(1.-smoothstep(.03,.16,fwidth(p.x)));
      rough=.57;
    }else{
      base *= 1.+level*(.17*(hash(floor(q))-.5)-.28*seam+sin(q.x*6.283)*.12);
      base *= 1.+dust*.28+coarse*.18;
    }
  } else if (family==15.) {
    base = shutters(base,vPane,range);
  } else if (family==16.) {
    base = cotton(base,vPane);
  } else if (family==17.) {
    base = joinery(base,vPane);
  } else if (family==6.) {
    rough=.41;
    base *= 1.+.19*dust+.24*coarse;
  } else if (family==7.) {
    base *= .93+.12*sin(vLocal.y*1.7 + vLocal.x*.3)+.21*coarse;
  } else if (family==8.) {
    base *= .65;
  } else if (family==9. || family==10.) {
    rough=.18;
    float tag = vPigment.a-family;
    if(tag>.01) {
      base = behindGlass(vPane,tag,V,N,step(9.5,family),range,emission);
    }else if(family==10.) emission = vec3(.87,.53,.26)*smoothstep(.37,.79,uDusk);
  } else if (family==11. || family==12.) {
    float pulse = family==12.?smoothstep(.72,.93,sin(2.3*uTime+vWorld.x*1.37)):1.;
    emission = base*(.16+4.4*smoothstep(.12,.76,uDusk))*pulse;
    if(family==12.) emission+=base*pulse*2.2;
  }
  base *= 1.+(.135*grain.x+.113*coarse+.09*dust)*closeup;
  if(family==14.){
    vec2 tideUV = vWorld.xz + vWorld.y*vec2(.31,-.23);
    vec3 vein=texture2D(uNoise,tideUV*.021).rgb-.5;
    float height=vWorld.y+coarse*.044+vein.b*.076+dust*.081;
    float wet=1.-smoothstep(-.94,-.344,height);
    float weed=1.-smoothstep(-.85,-.54,height+vein.x*.29);
    float quartz=.46+.32*sin(4.79*vWorld.x+3.68*vWorld.z+vWorld.y*7.7+vein.r*.51);
    base*=1.+grain.x*.24+coarse*.31+vein.y*.22+.124*quartz;
    base=mix(base,vec3(.074,.074,.033),weed*.42);
    base*=(1.-.45*wet);
    rough = 1.-wet*.39;
  }
  if(uMapped>.5 && (family<8. || family==14.)){
    float graininess=0.;
    if(family==5.) {
      vec3 wt=a*a;
      vec3 layers=vec3(relief(6.,vWorld.zy*.031,.704,1.735),
        relief(13.,vWorld.xz*.054,.68,1.91),relief(6.,vWorld.xy*.047,.704,1.81));
      graininess=dot(wt,layers);
    }else if(family==14.) {
      vec3 wt=a*a;
      vec3 layers=vec3(relief(6.,vWorld.zy*.44,.704,1.92),
        relief(13.,vWorld.xz*.327,.68,1.766),relief(6.,vWorld.xy*.379,.704,1.711));
      graininess=dot(wt,layers) + relief(13.,p*.617,.68,1.185);
    }else if(family==2.) graininess=relief(6.,p*.5,.70378,1.9);
    else if(family==1.) graininess=relief(7.,p*vec2(.49,-.49),.39593,3.8);
    else if(family==6.) graininess=relief(5.,p*.61,.65878,1.6);
    else if(family==3.) graininess=relief(3.,p*.4,.31719,2.3);
    else if(family==7.) graininess=relief(10.,p*.37,.69855,1.8);
    else if(family==0.) graininess=relief(0.,p*.31,.88651,3.18);
    base*=1.+graininess;
    vec3 dp=dFdx(vWorld),dq=dFdy(vWorld);
    vec3 x=cross(dq,N),y=cross(N,dp);
    float k=dot(dp,x);
    float lift=family==5.?.108:family==14.?.0038:family==1.?.05:.018;
    vec3 slope=sign(k)*(dFdx(graininess)*x+dFdy(graininess)*y);
    vec3 bend = slope*lift/max(abs(k),.000001);
    N=normalize(N-bend/max(1.,length(bend)*2.65));
  }
  float ndl = max(0.,dot(N,uSun));
  float sky = clamp(.53+.42*N.y,.16,1.);
  float cover = 1.;
  #ifdef BAKE_HARBOR
    vec3 sc = (uShadow*vec4(vWorld + N*uShadowOffset*(family==14.?.53:1.), 1.)).xyz;
    sc.z-= .00009;
    if(family!=5. && all(greaterThan(sc,vec3(.0))) && all(lessThan(sc,vec3(1.)))) {
      cover = texture(uSunMap,sc);
      if(range<69. && family!=14.){
        vec2 shift=vec2(.68)/vec2(textureSize(uSunMap,0));
        cover*=.28;
        cover+=.18*texture(uSunMap,vec3(sc.xy+shift,sc.z));
        cover+=.18*texture(uSunMap,vec3(sc.xy-shift,sc.z));
        shift.y=-shift.y;
        cover+=.18*texture(uSunMap,vec3(sc.xy+shift,sc.z));
        cover+=.18*texture(uSunMap,vec3(sc.xy-shift,sc.z));
      }
    }
  #endif
  vec3 ambient = mix(vec3(.184,.223,.292),vec3(.026,.05,.101),uDusk)*(.64+sky*.76);
  vec3 beam = mix(vec3(1.38,.896,.479),vec3(.072,.129,.19),uDusk)*(1.-uWet*.67)*cover;
  float reflection = pow(max(dot(reflect(-uSun,N),V),.0),mix(56.,14.,rough));
  vec3 radiance = base * (ambient + beam*ndl) * (1.-.19*uWet);
  radiance += beam*reflection*(.21*uWet+.39*(1.-rough))*ndl*(family==14.?.24:1.);
  if(family==7. || family==16.) radiance += base*beam*.24*max(0.,dot(-N,uSun));

  vec4 air = airLayer(vWorld,V,range);
  float transmission = air.a;
  radiance = mix(air.rgb,radiance,transmission);
  radiance += emission*pow(transmission,.68);
  gl_FragColor = vec4(radiance,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function pigments() {
  const noise = noiseMap();
  const uniforms = {
    uNoise: { value: noise }, uTime: { value: 0 }, uWet: { value: 0 }, uDusk: { value: 0 },
    uAtlas: { value: noise as T.Texture }, uMapped: { value: 0 },
    uSun: { value: new T.Vector3(.65, .29, .59).normalize() },
  };
  const paint = new T.ShaderMaterial({
    name: 'Sierra de poniente', uniforms,
    vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide,
  });
  return {
    uniforms, paint,
    atlas(sheet: Pick<ReturnType<typeof atlas>, 'active' | 'albedo'>) {
      // Borrow the scene's existing atlas and release it only in its owner.
      paint.uniforms.uAtlas = sheet.albedo;
      paint.uniforms.uMapped = sheet.active;
    },
    update(time: number, dusk: number, wet: number) {
      uniforms.uTime.value = time;
      uniforms.uDusk.value = dusk;
      uniforms.uWet.value = wet;
    },
    dispose() {
      paint.dispose();
      noise.dispose();
    },
  };
}

export type Palette = ReturnType<typeof pigments>;
