import * as T from 'three';
import { compressedPaving } from './paving-compression';
// One ready bit per texture, so a missing normal never hides a loaded colour.
// Roads: asphalt, cement, sandstone, then their normals. Walls: lime, granite, then normals.
export function paving(schedule?:{parallel:number;renderer?:T.WebGLRenderer;compact?:boolean}) {
  const blank = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  const slot = () => ({ value: blank as T.Texture });
  const asphalt = slot(),
    cement = slot(),
    sandstone = slot(),
    asphaltN = slot(),
    cementN = slot(),
    sandstoneN = slot();
  const amount = { value: 0 },
    faces = { value: 0 },
    lime = slot(),
    granite = slot(),
    limeN = slot(),
    graniteN = slot();
  let finished = 0;
  let started = false,
    disposed = false;
  const loader = new T.TextureLoader();
  const compressed = compressedPaving(schedule?.renderer);
  const jobs: (()=>void)[] = [];
  const uploads: (()=>void)[] = [];
  const limit = schedule ? Math.max(1, Math.min(10, schedule.parallel)) : 10;
  let active=0;
  function pump() {
    // Count decoded images awaiting upload as well as requests. On a warm
    // cache ten JPEGs could otherwise be decoded before the next frame.
    while(!disposed && active+uploads.length<limit && jobs.length) {
      active++;
      jobs.shift()!();
    }
  }
  const maps: T.Texture[] = [];
  const retries = new Set<ReturnType<typeof setTimeout>>();
  const cinema = { value: 0 };
  let filter = 4, cursor = 0;
  function graphics(active: boolean) {
    if (disposed || cinema.value === Number(active)) return;
    cinema.value = Number(active);
    // Three clamps this to the device maximum. Do not upload all ten
    // surfaces in the frame that also reallocates the drawing buffer.
    filter = active ? 8 : 4;
    cursor = 0;
  }
  function stepFilter() {
    if (!disposed && uploads.length) {
      uploads.shift()!();
      pump();
      return;
    }
    while (!disposed && cursor < maps.length) {
      const map = maps[cursor++];
      if (map.anisotropy === filter) continue;
      map.anisotropy = filter;
      map.needsUpdate = true;
      break;
    }
  }
  function load() {
    if (
      started ||
      disposed ||
      typeof document === 'undefined' ||
      typeof document.createElementNS !== 'function'
    )
      return;
    started = true;
    const keys = [
      'asphalt_01',
      'concrete_pavement_02',
      'square_concrete_pavers',
      'white_stucco',
      'granite_tile_04',
    ];
    for (const [i, target] of [
      asphalt,
      cement,
      sandstone,
      asphaltN,
      cementN,
      sandstoneN,
      lime,
      granite,
      limeN,
      graniteN,
    ].entries()) {
      const face = i >= 6,
        normal = face ? i >= 8 : i >= 3;
      const url =
        '/district/reflejo/vega/' +
        keys[face ? 3 + (i % 2) : i % 3] +
        (normal ? '_nor_gl_1k.jpg' : face ? '_diff_1k.jpg' : '_diff_2k.jpg');
      const accept = (t: T.Texture) => {
        active--;
        if (disposed) {
          t.dispose();
          return;
        }
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.colorSpace = normal ? T.NoColorSpace : T.SRGBColorSpace;
        maps.push(t);
        const publish=()=>{
          t.anisotropy = filter;
          finished++;
          target.value = t;
          if (face) faces.value |= 1 << (i - 6);
          else amount.value |= 1 << i;
        };
        if (schedule) uploads.push(publish);
        else publish();
        pump();
      };
      const jpeg = (retry=false) => loader.load(url, accept, undefined, () => {
        active--;
        if (disposed) return;
        pump();
        if(retry){finished++;return}
        // Stagger a single retry per failed file, even if the whole connection dropped.
        const timer = setTimeout(() => {
          retries.delete(timer);
          if (!disposed) { jobs.push(()=>jpeg(true));pump(); }
        }, 650 + i * 80);
        retries.add(timer);
      });
      // After a transcoder or capability failure keep the base road material
      // on iOS instead of expanding three 2K JPEGs while memory is tight.
      function fallback(){
        if(i<3 && schedule?.compact){active--;finished++;pump();return}
        jpeg();
      }
      jobs.push(()=>i<3&&compressed ? compressed.load(url,accept,fallback) : fallback());
    }
    pump();
  }
  return {
    cinema,
    graphics,
    stepFilter,
    ready: () => !started || finished === 10,
    faces,
    lime,
    granite,
    limeN,
    graniteN,
    amount,
    asphalt,
    cement,
    sandstone,
    asphaltN,
    cementN,
    sandstoneN,
    load,
    dispose() {
      disposed = true;
      compressed?.dispose();
      jobs.length=uploads.length=0;
      for (const timer of retries) clearTimeout(timer);
      retries.clear();
      for (const m of maps) m.dispose();
      blank.dispose();
    },
  };
}
export const pavingHead = `
 uniform sampler2D vegaTar,vegaSlabs,vegaSand,vegaTarN,vegaSlabsN,vegaSandN,vegaNormal;
 uniform float vegaScans,vegaLift,vegaCinema;
 varying vec3 vStreetWorld;
 vec3 vegaBump(vec3 dp1,vec3 dp2,vec2 duv1,vec2 duv2,vec3 n,vec2 relief){
  vec3 q1=cross(dp2,n),q2=cross(n,dp1);
  vec3 t=q1*duv1.x+q2*duv2.x;
  vec3 b=q1*duv1.y+q2*duv2.y;
  return normalize(n+(t*relief.x+b*relief.y)*inversesqrt(max(1.e-20,max(dot(t,t),dot(b,b)))));
 }
`;
export const roadFinish = `
 // Derivatives before the material branches avoid mip discontinuities at kerbs.
 float proximity=1.-smoothstep(27.,92.,length(vViewPosition)/(1.+.42*vegaCinema));
 vec2 streetUV=vStreetWorld.xz/(road>.5?2.1:1.8);
 vec2 du=dFdx(streetUV),dv=dFdy(streetUV);
 vec2 stu=dFdx(vRegion.xy),stv=dFdy(vRegion.xy);
 vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
 bool track=road>.5;
 bool slab=stone>.5&&vStreetWorld.y<.14;
 bool warm=slab&&vStreetWorld.z>390.;
 // Decode albedo and normal readiness without GLSL integer bit operators.
 bool useScan=proximity>.001&&(track||slab);
 float scanBit=track?1.:(warm?4.:2.);
 vec2 scanReady=mod(floor((vegaScans/scanBit)*vec2(1.,.125)),2.);
 if(useScan&&scanReady.x>.5){
    vec3 realColour=track?textureGrad(vegaTar,streetUV,du,dv).rgb:
      (warm?textureGrad(vegaSand,streetUV,du,dv).rgb:textureGrad(vegaSlabs,streetUV,du,dv).rgb);
    vec3 coat=realColour;
    if(track){
     vec2 where=streetUV*.226;
     vec3 aging=textureGrad(vegaTar,where,du*.226,dv*.226).rgb;
     float tire=abs(vRegion.z-3.)/.45;
     float rolling=1.-smoothstep(.012,.139,min(abs(tire-.244),abs(tire-.774)));
     float gutter=smoothstep(.818,1.,tire);
     float oldTar=smoothstep(.078,.132,aging.r);
     coat=mix(coat,vec3(dot(coat,vec3(.2126,.7152,.0722))),.72);
     coat*=vec3(.845,.926,1.067)*(.933+.225*oldTar+.34*aging.r-.104*rolling-.224*gutter);
     roughnessFactor-=.068*rolling*proximity;
    }else{
     float salt=mod(vegaScans,2.)>.5?textureGrad(vegaTar,streetUV*.37,du*.37,dv*.37).r:.11;
     coat*=mix(vec3(1.05,1.03,1.),vec3(1.06,1.02,.985),float(warm))*(.84+salt*.94);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,coat,proximity*(1.-storm*(road*.29+stone*.21))*.946);
 }
 if(useScan&&scanReady.y>.5){
    vec2 bump=track?textureGrad(vegaTarN,streetUV,du,dv).xy:
      (warm?textureGrad(vegaSandN,streetUV,du,dv).xy:textureGrad(vegaSlabsN,streetUV,du,dv).xy);
    vec2 slope=(bump*2.-1.)*(track?.54:.69);
    if(vegaCinema>.5 && mod(floor(vegaScans*.125),2.)>.5){
      // Aggregate sits below the slab joints. Reuse the seamless tar grain,
      // never a second set of joints. Rotate gradients and undo the rotation
      // on the sampled tangent normal. Fade out below the projected texel.
      float micro=1.-smoothstep(.0012,.006,max(length(du),length(dv)));
      if(micro>.001){
        mat2 turn=mat2(.8,.6,-.6,.8);
        mat2 fine=3.63*turn;
        vec2 grit=(textureGrad(vegaTarN,fine*streetUV,fine*du,fine*dv).rg*2.-1.)*turn;
        float pits=min(1.,dot(grit,grit)*4.);
        slope+=grit*(track?.23:.12)*micro;
        roughnessFactor+=micro*(pits-.24)*(track?.095:.061);
        diffuseColor.rgb*=1.-micro*pits*.056;
      }
    }
    normal=vegaBump(px,py,du,dv,normal,slope*proximity);
 }else if(pattern<16.&&proximity>.001&&vegaLift>.5){
   vec2 atlasUV=vec2(mod(pattern,4.),floor(pattern*.25))*.25+.00390625+fract(vRegion.xy)*.2421875;
   vec2 bumps=textureGrad(vegaNormal,atlasUV,stu*.2421875,stv*.2421875).xy*2.-1.;
   normal=vegaBump(px,py,stu,stv,normal,bumps*proximity*(.66+.36*tiles));
 }
 if(pattern==1.)diffuseColor.rgb*=1.0-clamp(1.0-vRegion.z,0.,.45);
 if((pattern==0.||pattern==2.)&&vStreetWorld.y<1.6){
    float plinth=1.-smoothstep(.12,.84,vStreetWorld.y+.087*lift);
    diffuseColor.rgb*=1.-plinth*vec3(.29,.335,.37);
 }
`;
