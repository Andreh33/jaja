import { plazaBarbano } from './barbano';
import * as T from 'three';
import type { Furniture } from './furniture';
const lampCount = 12;
import { poolSource } from '../pools';
import { angle, bandstandApothem } from './montijo-suelo';
import { plazaLift } from './puebla-suelo';
import { period, side } from '../rainfall';
import { marketPlot, field, sector, type Valley, type Shell } from './data';
import type { RainInputs, Textures } from './geometry';
import type { Masking } from './masking';
import type { Scar } from './remains';

// A small window over the static map, aligned to half-metre cells. The window
// moves only after 32 m, never with head rotation. No scene capture or mirror pass.
const size = 256;
const width = size / 2;
const colours = [0xe7dcca, 0xe3dbc7, 0xf4eadc, 0xe2cbae, 0xebe4d4, 0xe1d1b3, 0xe5ded6, 0xcda997, 0xe2cb9c];
export function streetscape(data: Valley, props?: Furniture, masks?: Masking) {
  const bytes = new Uint8Array(size * size * 4);
  const profile = new T.DataTexture(bytes, size, size);
  profile.name = 'Alzados de Vegas Bajas';
  profile.magFilter = profile.minFilter = T.LinearFilter;
  const origin = new T.Vector2(-999, -999);
  const lamps = Array.from({ length: lampCount }, () => new T.Vector3(0, -1, 0));
  const strength = new Float32Array(lampCount);
  const active: number[] = [];
  const damaged = new Map<number, Scar>();
  function damage(id: number, scar?: Scar) {
    if (scar) damaged.set(id,scar);
    else damaged.delete(id);
    // The mask only changes on the first opening. Later breaks in the
    // same wall also change the skyline even when the camera stands still.
    silhouetteVersion = -1;
  }
  const plazas = [...data.plazas, marketPlot, plazaBarbano];
  const lanterns = plazas.flatMap((p) =>
    p.solids
      .filter(([, , r, h]) => r <= 0.23 && h >= 3.3 && !(p === marketPlot && r === 0.16))
      .map(([x, z, , h]) => new T.Vector3(x, h, z)),
  );
  let activeX = Infinity,
    activeZ = Infinity,
    version = -1,
    silhouetteVersion = -1;
  function mark(i: number, h: number, tint: number) {
    if (bytes[i + 3] >= h) return;
    bytes[i] = tint >> 16;
    bytes[i + 1] = tint >> 8;
    bytes[i + 2] = tint;
    bytes[i + 3] = h;
  }
  function building(row: Shell) {
    const [height, kind, , , id, , xy, tri] = row;
    const h = Math.min(255, Math.round(height * 0.06));
    const hue =
      kind === 1 ? 0xbcb7aa : kind >= 4 ? 0xe0bb89 : id % 7 === 0 ? 0xa46249 : colours[id % colours.length];
    const x = (j: number) => xy[2 * j] * 0.02 - origin.x * 2 - 0.5;
    const z = (j: number) => xy[2 * j + 1] * 0.02 - origin.y * 2 - 0.5;
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t],
        b = tri[t + 1],
        c = tri[t + 2];
      const ax = x(a),
        az = z(a),
        bx = x(b),
        bz = z(b),
        cx = x(c),
        cz = z(c);
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx)));
      const z0 = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
        z1 = Math.min(size - 1, Math.floor(Math.max(az, bz, cz)));
      if (x1 < x0 || z1 < z0) continue;
      const dx = bx - ax,
        dz = bz - az,
        ex = cx - ax,
        ez = cz - az,
        det = dx * ez - ex * dz;
      if (Math.abs(det) < 0.00001) continue;
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          const u = ((i - ax) * ez - (j - az) * ex) / det;
          if (u < 0 || u > 1) continue;
          const v = ((j - az) * dx - (i - ax) * dz) / det;
          if (v >= 0 && u + v <= 1) mark((j * size + i) * 4, h, hue);
        }
    }
  }
  function ruin({plan,state}: Scar) {
    const hue = plan.row[1]===1 ? 0xbcb7aa : colours[plan.row[4]%colours.length];
    // A height field stores the topmost surviving piece in each column.
    // Keep only the perimeter. Filling the old roof would cover every
    // opening again. Four samples per metre cover a diagonal half-cell.
    for (const cell of plan.base) {
      let level = plan.levels - 1;
      while (level>=0 && state.gone.has(cell.key+level*plan.n)) level--;
      const height = level<0 ? 1 : Math.min(255,Math.round((level+1)*cell.h*6));
      const n = Math.max(1,Math.ceil(cell.w*4));
      const c=Math.cos(cell.ry), s=Math.sin(cell.ry);
      for (let k=0;k<=n;k++) {
        const u=(k/n-.5)*cell.w;
        const i=Math.floor((cell.x+u*c-origin.x)*2);
        const j=Math.floor((cell.z-u*s-origin.y)*2);
        if (i>=0 && i<size && j>=0 && j<size) mark((j*size+i)*4,height,level<0?0x806454:hue);
      }
    }
  }
  function update(x: number, z: number) {
    if (x < 205) return;
    if (Math.abs(x - activeX) > 3 || Math.abs(z - activeZ) > 3 || version !== (props?.lamps.version ?? 0)) {
      activeX = x;
      activeZ = z;
      version = props?.lamps.version ?? 0;
      const score = (v: T.Vector3) => (v.x - x) ** 2 + (v.z - z) ** 2;
      const near = lanterns.filter((p) => score(p) < 67 * 67);
      if (props) for (const p of props.lamps.points) if (score(p) < 67 * 67) near.push(p);
      near.sort((a, b) => score(a) - score(b));
      // Weight the last few lamps against the next candidate so that a new
      // row does not visibly switch on at a 3 m streaming boundary.
      active.length = 0;
      for (let i = 0; i < lamps.length; i++) {
        const light = near[i];
        if (light) {
          lamps[i].copy(light);
          active.push(Math.sqrt(score(light)));
        } else lamps[i].set(0, -1, 0);
      }
      const threshold = near[lampCount] ? Math.sqrt(score(near[lampCount])) : 67;
      for (let i = 0; i < lamps.length; i++) {
        strength[i] =
          i < active.length
            ? 1 - T.MathUtils.smoothstep(active[i], Math.max(14, threshold * 0.72), Math.max(22, threshold))
            : 0;
      }
    }
    const left = Math.round(x / 32) * 32 - width / 2,
      top = Math.round(z / 32) * 32 - width / 2;
    const revision = masks?.version ?? 0;
    if (origin.x === left && origin.y === top && revision === silhouetteVersion) return;
    silhouetteVersion = revision;
    origin.set(left, top);
    bytes.fill(0);
    for (let a = field(left) - 1; a <= field(left + width) + 1; a++)
      for (let b = field(top) - 1; b <= field(top + width) + 1; b++) {
        const rows = data.tiles[sector(a, b)]?.[0];
        if (rows) for (const row of rows) {
          const scar=damaged.get(row[4]);
          if (scar) ruin(scar);
          else if (!masks?.has(row[4])) building(row);
        }
      }
    const [mx, mz, w, d, h] = marketPlot.walls[0];
    const sx = 2 * (mx - left),
      sz = 2 * (mz - top);
    for (let j = Math.max(0, Math.floor(sz - d)); j < Math.min(size, sz + d); j++)
      for (let i = Math.max(0, Math.floor(sx - w)); i < Math.min(size, sx + w); i++)
        mark((j * size + i) * 4, Math.round(h * 6), j > sz - 9 && j < sz + 9 ? 0x436d5c : 0xbdb7a1);
    for (const plaza of plazas)
      for (const [x, z, r, h] of plaza.solids) {
        if (h < 2.6 || Math.abs(x - left - 64) > 68 || Math.abs(z - top - 64) > 68) continue;
        const i = Math.floor((x - left) * 2),
          j = Math.floor((z - top) * 2);
        const radius = r > 0.23 ? Math.min(4, Math.round(r * 6)) : 1;
        for (let v = Math.max(j - radius, 0); v <= Math.min(size - 1, j + radius); v++)
          for (let u = Math.max(i - radius, 0); u <= Math.min(size - 1, i + radius); u++) {
            if ((v - j) ** 2 + (u - i) ** 2 <= radius ** 2)
              mark(4 * (v * size + u), Math.min(255, Math.round(h * 6)), r > 0.23 ? 0x536841 : 0x303a39);
          }
      }
    profile.needsUpdate = true;
  }
  return { profile, origin, lamps, strength, update, damage, dispose: () => { damaged.clear(); profile.dispose(); } };
}

const header = `
 varying vec4 vRainSite;
 uniform vec2 valleyLower;
 uniform vec4 carsNear[4];
 uniform vec3 carsLamp[4];
 uniform int carsVisible;
 uniform vec3 valleyLights[${lampCount}];
 uniform float valleyGate[${lampCount}];
 uniform sampler2D uNoise;
 uniform float valleyRain;
 uniform float valleyNight;
 ${poolSource}
 vec3 vegaSky(vec3 eye,vec2 distort,vec2 position){
   vec3 ray=reflect(-eye,normalize(vec3(distort.x,1.,distort.y)));
   float altitude=clamp(ray.y,0.,1.);
   vec2 weatherUV=ray.xz/(altitude+.18);
   float grey=textureLod(basins,weatherUV*.15+vec2(.48,.2),2.).r;
   vec3 sky=skyRadiance(ray,valleyNight,valleyRain,grey)+1.71*solarLobe(ray,valleyNight,valleyRain,85.);
   float cover=0.;
   vec3 wall=vec3(0.);
   float depth=0.;
   for(int j=0;j<VEGA_STEPS;j++){
    float q=float(j)/float(VEGA_STEPS-1);
    float path=.39+4.25*q+28.*q*q;
    vec2 sampleAt=(position-valleyLower+ray.xz*path)/128.;
    vec4 shape=textureLod(streetProfile,sampleAt,0.);
    float rise=shape.a*42.5;
    float part=(1.-cover)*smoothstep(.32,1.3,rise)*smoothstep(-.4,.58,rise-vRainSite.y-path*altitude);
    depth+=path*part;
    wall+=shape.rgb*shape.rgb*part;
    cover+=part;
    if(cover>.982)break;
   }
   if(cover>.001){
    depth/=cover;
    vec2 at=position+ray.xz*depth;
    vec2 room=vec2(dot(at,vec2(.383,.674)),(vRainSite.y+depth*altitude)*.322);
    vec2 frame=abs(fract(room)-.5);
    float window=(1.-smoothstep(.16,.27,frame.x))*(1.-smoothstep(.17,.33,frame.y));
    float glow=textureLod(uNoise,(floor(room)+.5)/256.,0.).g;
    vec3 tint=wall/cover;
    vec3 day=(tint*vec3(.64,.62,.58)+.028)*(1.-.59*window);
    vec3 light=vec3(.013,.023,.04)+tint*.065+vec3(1.3,.57,.134)*window*smoothstep(.27,.75,glow);
    sky=mix(sky,mix(day,light,valleyNight),.926*cover);
   }
   // The reflected ray meets the fountain rim or the low plinth of the bandstand
   // before the skyline. Use their actual centres and heights, in metres.
   vec2 offset=position-vec2(2722.25,876.75);
   bool fountain=dot(offset,offset)<405.;
   if(!fountain)offset=position-vec2(3469.19,-675.32);
   if(dot(offset,offset)<405.){
    vec2 dir=normalize(ray.xz+vec2(.0001));
    float pivot=-dot(offset,dir);
    float along,coverage;
    if(fountain){
     float delta=4.38*4.38-dot(offset,offset)+pivot*pivot;
     along=pivot-sqrt(max(.0,delta));
     coverage=smoothstep(.0,.32,delta);
    }else{
     // Ray versus four slabs, the same octagonal plan as the kiosk itself.
     // This path is only reached in puddles within 20 metres of the stage.
     const vec2 axis=vec2(${Math.cos(angle).toFixed(8)},${Math.sin(angle).toFixed(8)});
     vec2 o=mat2(axis.x,axis.y,-axis.y,axis.x)*offset;
     vec2 d=mat2(axis.x,axis.y,-axis.y,axis.x)*dir;
     vec4 origin=vec4(o,(o.xx+vec2(1.,-1.)*o.yy)*.70710678);
     vec4 travel=vec4(d,(d.xx+vec2(1.,-1.)*d.yy)*.70710678);
     vec4 inv=(step(vec4(0.),travel)*2.-1.)/max(abs(travel),vec4(.00001));
     vec4 a=(-${bandstandApothem}-origin)*inv,b=(${bandstandApothem}-origin)*inv;
     vec4 entry=min(a,b),leave=max(a,b);
     along=max(max(entry.x,entry.y),max(entry.z,entry.w));
     coverage=smoothstep(.0,.25,min(min(leave.x,leave.y),min(leave.z,leave.w))-along);
    }
    float blend=1.-smoothstep(292.,404.,dot(offset,offset));
    float slope=altitude/max(.001,length(ray.xz));
    float datum=vRainSite.y-(fountain?${plazaLift.toFixed(5)}:0.);
    float yHit=datum+along*slope;
    float top=fountain?.679:.76;
    float rock=coverage*blend*smoothstep(.0,.16,along)*(1.-smoothstep(top-.048,top+.033,yHit));
    vec3 base=mix(vec3(.171,.158,.138),vec3(.417,.364,.266),smoothstep(.41,.59,yHit));
    if(fountain){
     base+=vec3(.027,.27,.39)*smoothstep(.44,.67,yHit)*valleyNight;
     vec2 q=offset+dir*pivot;
     float jet=1.-smoothstep(.18,.65,length(q));
     float height=datum+slope*pivot;
     sky+=vec3(.22,.49,.59)*blend*jet*smoothstep(.46,1.3,height)*(1.-smoothstep(3.,4.7,height));
    }
    sky=mix(sky,base*mix(1.,.165,valleyNight),rock);
   }
   if(valleyNight>.01){
    float gold=0.;
    for(int j=0;j<${lampCount};j++){
     vec3 bulb=valleyLights[j];
     if(bulb.y<0.)break;
     vec3 source=bulb-vRainSite.xyz;
     float facing=dot(ray,normalize(source));
     float lobe=1./(1.+max(0.,1.-facing)*449.);
     gold+=lobe*lobe*1.39*valleyGate[j];
    }
    sky+=vec3(1.48,.704,.183)*valleyNight*gold;
   }
   return sky;
 }
`;

const wetStone = `
 float valleyDepth=length(vViewPosition);
 float valleyBasin=0.;
 vec2 valleyWave=vec2(0.);
 float valleyChurn=0.;
 float valleyDark=0.;
 float valleyGrit=0.;
 vec2 valleyPos=vRainSite.xz;
 vec2 valleyRate=fwidth(valleyPos);
 float valleyFade=flooded*(1.-smoothstep(20.,57.,valleyDepth));
 float valleyBlur=clamp(max(valleyRate.x,valleyRate.y),.002,.7);
 #ifdef VEGA_STREET
 float valleyRoad=1.-step(.5,abs(pattern-3.));
 bool valleyPaving=vRainSite.y<.133&&(pattern==1.||pattern==8.||pattern==14.||valleyRoad>.5);
 float valleyGutter=valleyRoad*smoothstep(.21,.426,abs(vRegion.z-3.));
 #else
 float valleyRoad=0.;
 bool raisedPaving=distance(valleyPos,vec2(2722.25,876.75))<25. && vRainSite.y<=.642;
 bool islandRoad=distance(valleyPos,vec2(6172.,3040.))<34. && vRainSite.y>=0.;
 bool valleyPaving=(vRainSite.y>.018||islandRoad)&&(vRainSite.y<.133||raisedPaving);
 float valleyGutter=0.;
 #endif
 if(valleyPaving&&abs(vRainSite.w)>.99&&valleyFade>.001){
  vec3 sand=textureLod(uNoise,valleyPos*.143,clamp(log2(1.+27.*valleyBlur),0.,4.)).rgb-.5;
  vec2 uv=valleyPos/${period.toFixed(5)}+.5/${side.toFixed(1)};
  float relief=textureLod(basins,uv+sand.xy*.00086,clamp(log2(1.+12.*valleyBlur),0.,3.5)).r;
  float edge=.733-.026*valleyRoad-.066*valleyGutter-.091*flooded;
  #ifndef VEGA_STREET
  vec2 dFountain=valleyPos-vec2(2722.25,876.75);
  float radial=length(dFountain);
  edge+=.115*(1.-smoothstep(5.1,10.4,radial))-.037*(1.-smoothstep(.0,.38,abs(radial-5.22)));
  #endif
  #ifdef VEGA_STREET
  edge+=pattern==14.?.049:0.;
  #endif
  float micro=textureLod(uNoise,valleyPos*.035,clamp(log2(1.+6.*valleyBlur),0.,3.)).r-.5;
  float level=relief+.049*sand.x+.022*sand.y+.073*micro;
  float border=.013+.063*valleyBlur;
  valleyDark=smoothstep(edge-.155,edge+.064,level)*valleyFade;
  valleyBasin=smoothstep(edge-border,edge+border,level)*valleyFade;
  float wetBed=clamp(valleyDark*.42+valleyRain*.19*valleyFade+valleyGutter*.107*valleyFade,0.,1.);
  diffuseColor.rgb*=1.-wetBed;
  roughnessFactor=mix(roughnessFactor,.214,wetBed);
  valleyGrit=sand.x+.4*micro;
  roughnessFactor=mix(roughnessFactor,.17+.048*valleyGrit,valleyBasin);
  if(valleyBasin>.001){
    vec2 wind=textureLod(uNoise,valleyPos*.007+waterTime*vec2(.00033,.00016),0.).xy-.5;
    vec2 ringsHere=vec2(0.);
    if(valleyDepth<17.){
      if(rings>0)ringsHere=brokenSurface(valleyPos);
      if(valleyRain>.02){
       ringsHere+=valleyRain*drips(valleyPos*1.67,waterTime);
       #ifndef MOBILE_POOLS
       ringsHere+=.53*valleyRain*drips(valleyPos*2.34+41.,waterTime*1.26);
       #endif
      }
      ringsHere*=1.-smoothstep(8.,17.,valleyDepth);
    }
    valleyWave=wind*.014+sand.yz*.009+ringsHere*.071;
    if(tyreCount>0&&valleyDepth<26.){
      vec3 surf=tyreWash(valleyPos)*(1.-smoothstep(15.,26.,valleyDepth));
      valleyWave+=surf.xy*.117;
      valleyChurn=surf.z;
    }
    vec3 surface=normalize(mat3(viewMatrix)*vec3(valleyWave.x,1.,valleyWave.y));
    normal=normalize(mix(normal,surface,valleyBasin*.82));
  }
 }
`;
const shine = `
 // Cast a warm pool at every intact diffuser. Evaluate only the nearby
 // terrain, in the same pass as the reflections, including dry pavement.
 if(valleyNight>.127&&valleyDepth<72.&&vRainSite.y<7.23){
  vec3 illumination=vec3(0.);
  float on=smoothstep(.137,.827,valleyNight)*(1.-smoothstep(41.,72.,valleyDepth));
  for(int j=0;j<${lampCount};j++){
   vec3 bulb=valleyLights[j];
   if(bulb.y<0.)break;
   vec3 d=bulb-vRainSite.xyz;
   float range=dot(d.xz,d.xz);
   if(range>=194.)continue;
   float aperture=clamp(bulb.y*.191,.73,1.06);
   float radial=range/(aperture*aperture);
   float beam=1./(1.+radial*.047);
   float falloff=(1.-smoothstep(29.,178.,radial))*beam*beam*valleyGate[j];
   vec3 L=normalize(mat3(viewMatrix)*d+vec3(.0001));
   float incidence=max(dot(L,normal),.0);
   float spill=smoothstep(-1.5,.74,d.y);
   vec3 lamp=mix(vec3(1.,.486,.135),vec3(1.,.672,.358),step(5.,bulb.y));
   illumination+=lamp*falloff*spill*(.245+incidence*.96);
  }
  outgoingLight+=on*illumination*(diffuseColor.rgb*1.201+vec3(.048,.043,.039));
 }
 if(valleyBasin>.001){
  vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec3 mirrored=vegaSky(eye,valleyWave,valleyPos);
  vec3 pool=puddleLight(outgoingLight,totalSpecular,mirrored,eye.y,valleyRoad,valleyGrit);
  outgoingLight=mix(outgoingLight,pool,valleyBasin);
  outgoingLight+=vec3(.39,.48,.52)*valleyBasin*valleyChurn*(1.-valleyNight*.76);
 }
 if(carsVisible>0&&valleyDepth<54.&&vRainSite.y<3.8){
  // Headlight spill, two dipped beams, and much shorter red stop lights.
  // The paint is computed on the original paving and walls without captures.
  vec3 reflectedTraffic=vec3(0.);
  for(int j=0;j<4;j++){
   if(j>=carsVisible)break;
   vec2 axis=carsNear[j].zw;
   vec2 d=vRainSite.xz-carsNear[j].xy;
   float u=dot(axis,d);
   float lateral=abs(dot(vec2(axis.y,-axis.x),d));
   float dist=abs(u)-carsLamp[j].x;
   if(dist<-.1||dist>19.)continue;
   float front=step(0.,u);
   float width=mix(.32+dist*.23,.47+dist*.215,front);
   float across=abs(lateral-.675)/width;
   float beam=exp(-across*across*1.53);
   float fade=mix(1.-smoothstep(.0,4.2,dist),1.-smoothstep(3.,18.,dist),front);
   float fall=1.-smoothstep(1.05,2.1-.029*dist,vRainSite.y);
   vec3 tint=mix(vec3(1.,.026,.006)*carsLamp[j].z,vec3(.85,.91,1.)*carsLamp[j].y,front);
   float track=beam*fade*fall*smoothstep(-.1,.58,dist);
   reflectedTraffic+=tint*track*(.19+1.23*diffuseColor.rgb+.57*valleyBasin);
  }
  outgoingLight+=reflectedTraffic*(1.-smoothstep(33.,54.,valleyDepth));
 }
 #include <opaque_fragment>
`;

export function afterRain(
  data: Valley,
  mobile: boolean,
  textures: Textures & { rainSurface?: RainInputs },
  props?: Furniture,
  masks?: Masking,
) {
  const inputs = textures.rainSurface;
  if (!inputs) return;
  const skyline = streetscape(data, props, masks);
  const tyres = inputs.uniforms.tyreCount;
  const carsNear = Array.from({ length: 4 }, () => new T.Vector4());
  const carsLamp = Array.from({ length: 4 }, () => new T.Vector3());
  const count = { value: 0 };
  const nearest = new Float32Array(4);
  function lights(
    cars: Iterable<{ car: import('../network/types').VehiclePose; half: number }>,
    x: number,
    z: number,
    traffic?: Iterable<import('../vehicles/force-impact').Target>,
  ) {
    // Read after the valley's animation update, independently of headlamps.
    tyres.traffic = traffic;
    count.value = 0;
    nearest.fill(46 * 46);
    const night = textures.sunset.value;
    for (const { car, half } of cars) {
      if (!car.lights && night < 0.08) continue;
      const dist = (x - car.x) ** 2 + (z - car.z) ** 2;
      if (dist >= nearest[3]) continue;
      let i = 3;
      while (i && dist < nearest[i - 1]) {
        nearest[i] = nearest[i - 1];
        carsNear[i].copy(carsNear[i - 1]);
        carsLamp[i].copy(carsLamp[i - 1]);
        i--;
      }
      nearest[i] = dist;
      count.value = Math.min(4, count.value + 1);
      carsNear[i].set(car.x, car.z, Math.sin(car.yaw), Math.cos(car.yaw));
      carsLamp[i].set(
        half,
        (car.lights & 1 ? 1 : night) * (0.24 + 0.87 * night),
        car.lights & 10 ? 0.32 + 0.83 * night : 0.22 * night,
      );
    }
  }
  const common = {
    carsNear: { value: carsNear },
    carsLamp: { value: carsLamp },
    carsVisible: count,
    ...inputs.uniforms,
    uNoise: { value: inputs.noise },
    streetProfile: { value: skyline.profile },
    valleyLower: { value: skyline.origin },
    valleyLights: { value: skyline.lamps },
    valleyGate: { value: skyline.strength },
    valleyRain: textures.wet,
    valleyNight: textures.sunset,
  };
  const seen = new WeakSet<T.Material>();
  function bind(mat: T.Material, street = false) {
    if (seen.has(mat)) return;
    seen.add(mat);
    const old = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey() + '-despues-lluvia-04-' + Number(mobile) + '-' + Number(street);
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (s, r) => {
      old.call(mat, s, r);
      s.defines = {
        ...s.defines,
        WAVE_COUNT: inputs!.uniforms.wavelets.value.length,
        VEGA_STEPS: mobile ? 5 : 9,
      };
      if (mobile) s.defines.MOBILE_POOLS = 1;
      if (street) s.defines.VEGA_STREET = 1;
      Object.assign(s.uniforms, common);
      s.vertexShader =
        'varying vec4 vRainSite;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
     vRainSite=vec4((modelMatrix*vec4(transformed,1.)).xyz,(mat3(modelMatrix)*normal).y);
     #include <project_vertex>`,
        );
      s.fragmentShader =
        header +
        s.fragmentShader
          .replace(
            '#include <lights_physical_fragment>',
            wetStone + '\n#include <lights_physical_fragment>',
          )
          .replace('#include <opaque_fragment>', shine);
    };
  }
  function group(root: T.Group) {
    root.traverse((o) => {
      if (o instanceof T.Mesh && o.material.userData?.vegaPaving) bind(o.material);
    });
  }
  function grove(mat: T.Material) {
    if (seen.has(mat)) return;
    seen.add(mat);
    const old = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey() + '-arboleda-01';
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (s, r) => {
      old.call(mat, s, r);
      s.uniforms.valleyLights = common.valleyLights;
      s.uniforms.valleyGate = common.valleyGate;
      s.uniforms.valleyNight = common.valleyNight;
      // The light varies slowly over a tree crown. Compute it once per
      // vertex so the alpha-tested leaves pay no per-pixel light loop.
      s.vertexShader =
        'varying vec3 crownLight;uniform vec3 valleyLights[' +
        lampCount +
        '];uniform float valleyGate[' +
        lampCount +
        '];uniform float valleyNight;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
      crownLight=vec3(0.);
      if(valleyNight>.137){
       vec3 at=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
       if(length(cameraPosition-at)<74.){
        for(int i=0;i<${lampCount};i++){
         vec3 bulb=valleyLights[i];
         if(bulb.y<0.)break;
         vec3 d=bulb-at;
         float r2=dot(d,d);
         float ramp=1./(1.+.117*r2);
         float weight=ramp*(1.-smoothstep(44.,182.,r2))*valleyGate[i];
         crownLight+=vec3(1.,.728,.297)*weight;
        }
        crownLight*=smoothstep(.137,.827,valleyNight)*(1.-smoothstep(40.,73.,length(cameraPosition-at)));
       }
      }
      #include <project_vertex>`,
        );
      s.fragmentShader =
        'varying vec3 crownLight;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      outgoingLight+=crownLight*(.067+diffuseColor.rgb*2.18);
      #include <opaque_fragment>`,
        );
    };
  }
  return { skyline, lights, bind, group, grove, update: skyline.update, dispose: skyline.dispose };
}
