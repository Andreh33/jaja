import * as T from 'three';
import { parishPalm, rosarioCanvas, rosarioSign } from './rosario';
import { paneCoordinates, panelLight, panelVertex } from './miradores';
import { basinLight, poolProfile, plazaLights, streams } from './puebla-agua';
import { roadInk, roadWear } from '../road-wear';
import { reflectedSky } from '../horizon/reflected';
import { stoneFinish } from './stone-finish';
import { crown } from '../orchard';
import { plazaBreeze } from './montijo-breeze';
import { pueblaPalms } from './montijo-palms';
import { churchDoor, fountainSides, plazaLift, plazaPaving, thresholdSteps, townHall } from './puebla-suelo';
import { beds, flowerRing, magnolia, palmStem } from './puebla-jardines';
import { bench, fountainFence, gardenFence, rail } from './puebla-hierro';
import { extraSeats, parkingPuebla, streetEdge } from './puebla-calle';

type XY = readonly [number, number];
type Point = [number, number, number];
const { cos, sin, PI, hypot, min, max } = Math;
const tau = PI * 2;
const white = 0xf6f2e7,
  gold = 0xd9a343,
  honey = 0xe7a834,
  shell = 0xebe0cb;
const red = 0xad654a,
  black = 0x242829,
  zinc = 0x51544f,
  dark = 0x1d201f;
const stone = 0x938776,
  shade = 0x433f37,
  frame = 0x574034,
  glass = 0x314749;
const granite = 0xb7afa2;
const lr = [-1, 1];
const plaster = 1,
  tile = 2,
  brick = 3,
  reflect = 4,
  blind = 5,
  marble = 6,
  water = 8,
  spray = 9,
  bulb = 10,
  bronze = 11,
  awning = 13,
  timber = 26;
const shader = `
  varying vec3 vSite;
  varying float vFinish;
  uniform vec2 uPuebla;
`;
const grain = stoneFinish + `
float dust(vec2 s) {
 vec3 p=fract(s.xyx*vec3(.1432,.1783,.1387));
 p+=dot(p,p.yzx+31.179);
 return fract((p.x+p.y)*p.z);
}
float chip(vec2 st){
 vec2 a=floor(st),t=fract(st);t=t*t*(3.-2.*t);
 return mix(mix(dust(a),dust(a+vec2(1.,0.)),t.x),mix(dust(a+vec2(0.,1.)),dust(a+1.),t.x),t.y);
}
float joint(vec2 q,float width) {
 vec2 thin=abs(fract(q+.5)-.5);
 vec2 a=fwidth(q)*.65+.001;
 vec2 line=(1.-smoothstep(vec2(width)-a,vec2(width)+a,thin))*(1.-smoothstep(.15,.43,a));
 return max(line.x,line.y);
}
`;
const finish = `
vec3 plane=inverseTransformDirection(normal,viewMatrix);
vec3 axes=abs(plane);
vec2 face=axes.y>.72 ? vSite.xz : vec2(dot(vSite.xz,normalize(vec2(plane.z,-plane.x)+.0001)),vSite.y);
int k=int(vFinish+.5);
float pavingLift=0.;
if(k==${roadInk})diffuseColor.rgb=trafficPaint(diffuseColor.rgb,vSite.xz);
if(k==1||k==3||k==6||k==7||k==2){
 float wash=chip(face*1.52)*.078+chip(face*5.87)*.06+chip(face*20.)*.086;
 float splash=1.-smoothstep(.03,.93+wash*1.66,vSite.y);
 diffuseColor.rgb*=.872+wash-.09*splash;
 if(k==3){
  vec2 q=face/vec2(.271,.073);q.x+=.5*mod(floor(q.y),2.);
  diffuseColor.rgb*=.83+.28*dust(floor(q));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.244,.191),joint(q,.043)*.76);
 }
 if(k==2) {
  vec2 q=face*vec2(5.36,3.54);
  float flute=sin(q.x*6.2831853);
  diffuseColor.rgb*=(.937+.178*dust(floor(q)))*(1.+flute*.22*(1.-smoothstep(.17,.57,fwidth(q.x)))-.26*joint(q,.066));
 }
 if(k==7){
  // Pink cast paving visible in the SER 2022 photograph. Three engraved
  // circles per tile and diagonal cuts are filtered in screen space.
  vec2 q=vec2(dot(face,vec2(.993,.118)),dot(face,vec2(-.118,.993)))*1.66667;
  vec2 st=fract(q)-.5;
  float px=max(fwidth(q.x),fwidth(q.y));
  float r=length(st);
  float groove=min(abs(r-.465),min(abs(r-.324),abs(r-.181)));
  float crosscut=abs(abs(st.x)-abs(st.y))*.7071;
  float curve=min(groove,crosscut);
  float filterWidth=.0001+px*.57;
  float line=(1.-smoothstep(.004-filterWidth,.004+filterWidth,curve))*min(1.,.009/filterWidth);
  float seam=joint(q,.0075);
  float worn=dust(floor(q))-.5;
  float coarse=1.-smoothstep(.17,.6,px);
  float grainy=chip(face*55.)-.5;
  float flecks=(dust(floor(face*268.))-.5)*(1.-smoothstep(.001,.006,px));
  diffuseColor.rgb*=1.08+coarse*(.145*worn-.53*line-.3*seam)+.19*grainy*(1.-smoothstep(.012,.06,px))+.4*flecks;
  diffuseColor.rgb+=vec3(.014,.017,.024)*coarse*worn;
  float nearby=1.-smoothstep(.012,.065,px);
  float shoulder=1.-smoothstep(.008,.028+filterWidth,curve);
  pavingLift=nearby*(.88*grainy+.19*flecks-1.22*shoulder-1.48*line-2.67*seam);
  diffuseColor.rgb*=1.+nearby*(.034*shoulder-.034*line+.09*worn);
  roughnessFactor=.655+.16*grainy+.14*line+.08*seam;
 }
 if(k==6) diffuseColor.rgb*=1.039-.176*joint(face*vec2(1.82,3.88),.012);
 if(k==1) {
  float drip=chip(vec2(face.x*6.,face.y*.44));
  float lime=chip(face*71.)-.5;
  float nearby=1.-smoothstep(.004,.028,max(fwidth(face.x),fwidth(face.y)));
  diffuseColor.rgb*=1.-.079*drip-.079*splash+.17*lime*nearby;
  pavingLift=(lime*.44+wash)*nearby;
 }
}
if((k>=16&&k<=20)||k==23||k==24){
 vec2 p=face;
 float px=max(fwidth(p.x),fwidth(p.y));
 float coarse=1.-smoothstep(.03,.16,px);
 float relief=chip(p*4.3)-.5;
 float chips=(chip(p*43.)-.5)*(1.-smoothstep(.007,.039,px));
 float flecks=(dust(floor(p*191.))-.5)*(1.-smoothstep(.001,.006,px));
 diffuseColor.rgb*=1.+.17*relief+.245*chips+.51*flecks;
 if(k==16){
  // Stagger the rough-hewn courses on the retaining wall.
  vec2 block=p*vec2(2.62,5.45);
  block.x+=.43*mod(floor(block.y),2.);
  block+=.072*vec2(chips,relief);
  float line=joint(block,.027);
  diffuseColor.rgb*=.888+(.31*(dust(floor(block))-.5)-.462*line)*coarse;
  pavingLift=coarse*(2.9*chips+1.7*relief-5.3*line);
  roughnessFactor=.927;
 }else if(k==23){
  // Rough granite setts with sand-filled joints in Calle Rosario.
  vec2 q=mat2(.969,-.247,.247,.969)*p/vec2(.152,.119);
  q+=.108*vec2(relief,chips);
  q.x+=.5*mod(floor(q.y),2.);
  float seam=joint(q,.04);
  float aa=1.-smoothstep(.013,.072,px);
  float block=dust(floor(q));
  diffuseColor.rgb*=1.02+aa*((block-.5)*.51-.54*seam);
  roughnessFactor=.79+.126*chips;
  pavingLift=aa*(.65*chips+1.91*(block-.5)-3.36*seam);
 }else if(k==24){
  // Patched bitumen around the plaza. Warp the joints at two scales and
  // filter the very fine grain at grazing angles to avoid crawling lines.
  vec2 scar=p+.105*relief+.019*chips;
  float span=scar.x+.41*scar.y+.58*chip(p*.401);
  float d=abs(fract(span*.194)-.5)*5.15;
  float fissure=1.-smoothstep(.006,.026+px,d);
  float repairTint=chip(p*.655);
  fissure*=smoothstep(.32,.68,repairTint)*(1.-smoothstep(.023,.16,px));
  diffuseColor.rgb*=.91+.39*chips+.25*relief+.24*repairTint-.48*fissure;
  // Blend the patched apron into the darker lane at both approaches.
  float edge=smoothstep(15.,19.,p.y+relief)+1.-smoothstep(-6.,-1.,p.y+relief);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.604,.68),edge);
  roughnessFactor=.85+.14*chips;
  pavingLift=1.26*chips+.41*flecks-3.1*fissure;
 }else if(k==20){
  diffuseColor.rgb*=.87+chips*.36+.18*relief;
 }else{
  vec2 q=p/(k==17?vec2(1.02,1.18):k==19?vec2(.36,.176):vec2(.61,.312));
  if(k==18)q.x+=.5*mod(floor(q.y),2.);
  float seam=joint(q,.009);
  diffuseColor.rgb*=1.016+coarse*(.125*(dust(floor(q))-.5)-.322*seam);
  roughnessFactor=.731+.14*chips;
  pavingLift=(1.-smoothstep(.011,.05,px))*(.8*chips+.26*flecks-2.38*seam);
 }
}
normal=dressedStone(-vViewPosition,normal,pavingLift,face,k==7?1.:0.,diffuseColor.rgb,roughnessFactor);
if(k==4){
 diffuseColor.rgb*=.21;
 if(vPane.z>0.)totalEmissiveRadiance+=windowLight(vSite,plane,vViewPosition,uPuebla.y,pueblaRain);
 roughnessFactor=.213;
}
if(k==5){
 float l=fract(face.y*15.);
 diffuseColor.rgb*=.76+.24*smoothstep(.11,.29,l)-.10*smoothstep(.59,.98,l);
}
if(k==26){
 // Vertical grain on the two walnut leaves. Keep the grain independent
 // of the rolling shutters used on the rest of the block.
 float grain=chip(face*vec2(13.71,.86));
 float ray=chip(face*vec2(137.,4.18)+grain*3.67);
 float near=1.-smoothstep(.004,.023,fwidth(face.x));
 float vein=.78+.38*grain+.27*near*(ray-.5);
 diffuseColor.rgb*=vein*(.75+.25*smoothstep(.1,.48,vSite.y));
 roughnessFactor=.51+.114*grain+.064*ray;
}
if(k==21){
 // Tapered granite segments following the coping. One shading pass keeps
 // the fine radial seams on the actual stone, even in distant views.
 float phi=atan(vSite.z,vSite.x)*6.68450761;
 float jointWidth=min(fwidth(phi),.36)+.0001;
 float groove=abs(fract(phi+.5)-.5);
 float seam=(1.-smoothstep(.007-jointWidth,.007+jointWidth,groove))*min(1.,.017/jointWidth);
 diffuseColor.rgb*=.963+.125*(dust(vec2(floor(phi),0.))-.5)-.33*seam;
 roughnessFactor=.67;
 // Only the inside edge catches stray droplets. Leave the outside steps dry.
 float inward=1.-smoothstep(3.977,4.163,length(vSite.xz)+.068*chip(vSite.xz*26.));
 float speck=smoothstep(.22,.69,chip(vSite.xz*8.46));
 diffuseColor.rgb*=1.-.235*inward*speck;
 roughnessFactor-=.32*inward*speck;
}
if(k==22){
 float wet=1.-smoothstep(1.165,1.385,vSite.y+.082*chip(vSite.xz*12.));
 diffuseColor.rgb*=1.-.365*wet;
 roughnessFactor=mix(.56,.19,wet);
}
if(k==8){
 vec2 q=vSite.xz;
 float d=length(q);
 float t=uPuebla.x;
 // Cross waves and short capillaries from the 24 landing points.
 vec2 flow=vec2(.17,-.14)*t;
 float eddy=chip(q*4.86+flow);
 float breakers=chip(q*10.4-flow*2.7+.58*eddy);
 float wave=sin(d*15.3-t*6.3+eddy*2.37)+.62*cos(q.x*14.+q.y*3.1+t*2.7);
 float angle=atan(q.y,q.x+.00001)*3.819718634;
 float nozzle=mod(floor(angle+.5),24.);
 float impact=.788+.079*sin(nozzle*2.35)+.051*cos(nozzle*1.71);
 float reach=length(vec2(d-impact,(fract(angle+.5)-.5)*.212));
 float froth=(1.-smoothstep(.06,.278,reach))*(.36+.64*breakers);
 float turbulence=1.-smoothstep(.7,1.66,d);
 float ripple=sin(reach*53.-t*9.4+nozzle*.33)*turbulence;
 vec2 slope=vec2(eddy-.5,breakers-.5)*(.122+.19*turbulence+.074*pueblaRain);
 slope+=.021*vec2(wave,cos(d*15.3-t*6.3+eddy*2.1));
 slope+=q/max(.23,d)*(.032*wave+.061*ripple);
 #ifndef MOBILE_POOLS
 vec2 capillary=vec2(chip(q*29.-flow*4.8),chip(q*34.7+flow*8.9))-.5;
 slope+=.085*capillary*(1.-smoothstep(.014,.049,length(fwidth(q))));
 #endif
 float tile=joint((q+.39*slope)*4.,.013);
 float network=abs((eddy-.5)*1.12+(breakers-.5)*.83+.18*wave);
 float caustic=(1.-smoothstep(.01,.109,network))*(.4+.6*eddy);
 float waterEdge=smoothstep(3.47,4.,d);
 vec3 stone=mix(vec3(.043,.203,.212),vec3(.033,.127,.106),waterEdge);
 diffuseColor.rgb=stone*(.91+.29*wave+.31*eddy+.58*caustic-.172*tile);
 normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
 float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 vec3 bank=surroundings(q,reflected,uPuebla.y,pueblaRain,eddy,breakers);
 float fresnel=.032+.68*grazing*grazing*grazing*grazing;
 float flash=pow(max(0.,dot(reflected,normalize(vec3(.72,.389,.52)))),470.);
 float lip=1.-smoothstep(.0,.046,abs(d-3.923+.035*wave));
 froth+=.36*lip*(.29+.7*breakers);
 diffuseColor.rgb*=1.-fresnel;
 totalEmissiveRadiance+=bank*fresnel+vec3(1.,.8,.52)*flash*(1.-uPuebla.y)*(1.-pueblaRain);
 vec3 blue=vec3(.032,.21,.258)*(.78+.36*caustic+.14*wave);
 totalEmissiveRadiance+=vec3(.41,.57,.53)*froth+blue*uPuebla.y*(.86+.11*cos(d*3.1));
 roughnessFactor=.325+.097*eddy+.26*froth;
}
if(k==10) totalEmissiveRadiance+=vec3(1.,.596,.219)*(.078+smoothstep(.18,.8,uPuebla.y)*1.85);
if(k==11){metalnessFactor=.47;roughnessFactor=.461;}
if(k==12) diffuseColor.rgb*=.834+.25*chip(face*9.);
if(k==14){
 // Layered cut fronds taper up towards the crown of the date palm.
 float angle=atan(plane.z,plane.x)*2.22817;
 vec2 grid=vec2(angle,vSite.y*6.37);
 float course=floor(grid.y);
 float x=abs(fract(grid.x+course*.5)-.5);
 float cut=fract(grid.y+.73*x);
 float scar=smoothstep(.35,.91,cut)*(1.-smoothstep(.76,.994,cut));
 float detail=1.-smoothstep(.12,.7,fwidth(grid.y));
 diffuseColor.rgb*=.84+.27*dust(vec2(floor(grid.x+.5*course),course))+.15*chip(face*27.);
 diffuseColor.rgb+=detail*scar*vec3(.118,.061,.031);
}
if(k==15){
 float moss=chip(vSite.xz*4.2);
 float tuft=dust(floor(vSite.xz*48.));
 diffuseColor.rgb*=.71+.42*moss+.24*(tuft-.5)*(1.-smoothstep(.01,.033,fwidth(vSite.x)));
}
if(k==13) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.794,.701,.588),.81*step(.49,fract(face.x*8.46)));
`;

// The principal plane of each facade is its local XY, with +Z outwards.
// Bake all masonry, metalwork, trees, water and furniture in a shared mesh.
export class Yard {
  lift = 0;
  pos: number[] = [];
  normal: number[] = [];
  tone: number[] = [];
  material: number[] = [];
  ids: number[] = [];
  panes: number[] = [];
  x = 0;
  z = 0;
  c = 1;
  s = 0;
  w = 0;
  ink = new T.Color();
  private seed = 8472;
  random() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  place(x = 0, z = 0, a = 0) {
    this.x = x;
    this.z = z;
    this.c = cos(a);
    this.s = sin(a);
  }
  face(a: number, b: number, x: number, z: number) {
    this.place((a + x) * 0.5, (b + z) * 0.5, Math.atan2(z - b, x - a));
    this.w = hypot(a - x, b - z);
    return this.w;
  }
  point(x: number, y: number, z: number): Point {
    return [this.x + this.c * x - this.s * z, y + this.lift, this.z + this.s * x + this.c * z];
  }
  private put(x: number, y: number, z: number, nx: number, ny: number, nz: number, t: number, k: number) {
    this.pos.push(this.x + this.c * x - this.s * z, y + this.lift, this.z + this.s * x + this.c * z);
    this.normal.push(this.c * nx - this.s * nz, ny, this.c * nz + this.s * nx);
    const { r, g, b } = this.ink;
    this.tone.push(t * r, t * g, t * b);
    this.material.push(k);
  }
  quad(a: Point, b: Point, c: Point, d: Point, col: number, k = 0, power = 1) {
    const u = b[0] - a[0],
      v = b[1] - a[1],
      w = b[2] - a[2],
      x = c[0] - a[0],
      y = c[1] - a[1],
      z = c[2] - a[2];
    let A = v * z - w * y,
      B = w * x - u * z,
      C = u * y - v * x;
    const r = 1 / (hypot(A, B, C) || 1);
    A *= r;
    B *= r;
    C *= r;
    const at = this.material.length;
    this.ink.setHex(col);
    for (const p of [a, b, c, d]) {
      const ao = k === 9 || k === 10 ? 1 : 0.86 + min(1, max(0, p[1]) * 0.76) * 0.14;
      this.put(p[0], p[1], p[2], A, B, C, ao * power, k);
    }
    this.ids.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: number, k = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      t = y + h / 2,
      i = z - d / 2,
      o = z + d / 2;
    this.quad([a, l, o], [b, l, o], [b, t, o], [a, t, o], col, k);
    this.quad([b, l, i], [a, l, i], [a, t, i], [b, t, i], col, k);
    this.quad([b, l, o], [b, l, i], [b, t, i], [b, t, o], col, k, 0.965);
    this.quad([a, l, i], [a, l, o], [a, t, o], [a, t, i], col, k, 0.965);
    this.quad([a, t, o], [b, t, o], [b, t, i], [a, t, i], col, k);
    this.quad([a, l, i], [b, l, i], [b, l, o], [a, l, o], col, k, 0.69);
  }
  panel(x: number, y: number, z: number, w: number, h: number, col: number, k = 0) {
    if (k === reflect) this.panes.push(this.material.length);
    this.quad(
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      col,
      k,
    );
  }
  rod(a: Point, b: Point, r: number, col: number, k = 0, end = r, steps = 6) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = new T.Vector3(0, 0, 1);
    if (Math.abs(dir.z) > 0.78) u.set(1, 0, 0);
    u.cross(dir).normalize();
    const v = new T.Vector3().crossVectors(dir, u);
    const base = this.material.length;
    this.ink.setHex(col);
    for (let i = 0; i < steps; i++) {
      const c = cos((tau * i) / steps),
        s = sin((tau * i) / steps);
      const x = u.x * c + v.x * s,
        y = u.y * c + v.y * s,
        z = u.z * c + v.z * s;
      this.put(a[0] + x * r, a[1] + y * r, a[2] + z * r, x, y, z, 0.89, k);
      this.put(b[0] + x * end, b[1] + y * end, b[2] + z * end, x, y, z, 1, k);
      const p = base + i * 2,
        q = base + ((i + 1) % steps) * 2;
      this.ids.push(p, q, q + 1, p, q + 1, p + 1);
      if (i > 0 && i < steps - 1) this.ids.push(base + 1, p + 1, q + 1, base, q, p);
    }
  }
  ring(x: number, y: number, z: number, r: number, w: number, col: number, k = 0, n = 48) {
    const at = (i: number, rad: number): Point => [
      x + rad * cos((tau * i) / n),
      y,
      z + rad * sin((tau * i) / n),
    ];
    for (let i = 0; i < n; i++) this.quad(at(i, r - w), at(i + 1, r - w), at(i + 1, r), at(i, r), col, k);
  }
  arch(x: number, y: number, z: number, w: number, rise: number, breadth: number, col: number, k = 0) {
    const pt = (a: number, t: number): Point => [x + cos(a) * (w * 0.5 + t), y + sin(a) * (rise + t), z];
    for (let j = 0; j < 20; j++) {
      const a = (PI * j) / 20,
        b = (PI * (j + 1)) / 20;
      this.quad(pt(a, 0), pt(a, breadth), pt(b, breadth), pt(b, 0), col, k);
    }
  }
  ground(path: number[], y: number, col: number, k = 0, holes: number[][] = []) {
    const loops = [path, ...holes].map((ring) => {
      const curve: T.Vector2[] = [];
      for (let i = 0; i < ring.length; i += 2) curve.push(new T.Vector2(ring[i], ring[i + 1]));
      return curve;
    });
    const base = this.material.length;
    this.ink.setHex(col);
    for (const path of loops) for (const p of path) this.put(p.x, y, p.y, 0, 1, 0, 1, k);
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(loops[0], loops.slice(1)))
      this.ids.push(base + c, base + b, base + a);
  }
  wall(path: number[], lo: number, hi: number, col: number, k = 0, inner = false) {
    for (let i = 0; i < path.length; i += 2) {
      const j = (i + 2) % path.length;
      const x = path[i],
        z = path[i + 1],
        u = path[j],
        v = path[j + 1];
      if (inner) this.quad([x, lo, z], [u, lo, v], [u, hi, v], [x, hi, z], col, k);
      else this.quad([u, lo, v], [x, lo, z], [x, hi, z], [u, hi, v], col, k);
    }
  }
  prism(path: number[], lo: number, hi: number, col: number, k = 0) {
    this.wall(path, lo, hi, col, k);
    this.ground(path, hi, col, k);
  }
  finish() {
    const geo = new T.BufferGeometry();
    geo.setIndex(this.ids);
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.tone, 3));
    geo.setAttribute('coat', new T.Float32BufferAttribute(this.material, 1));
    paneCoordinates(geo, this.panes);
    geo.computeBoundingSphere();
    return geo;
  }
}

// Hand-checked local block bases. East is +X, south is +Z, distances in metres.
const bases: number[][] = [
  [
    -53.01, 26.26, -53.4, 8.93, -26.44, 8.86, -29.21, 27.85, -39.18, 26.94, -38.14, 19.41, -38.74, 19.74,
    -39.75, 20.09, -41.21, 20.18, -42.52, 19.86, -43.75, 19.12, -43.66, 26.88,
  ],
  [
    -12.97, 38.04, -15.3, 58.08, -16.72, 60.51, -17.06, 62.49, -27.51, 61.76, -23.5, 27.09, -21.07, 27.2,
    -21.06, 26.68, -20.58, 26.59, -18.96, 26.44, -17.23, 26.53, -15.64, 26.88, -14.02, 27.52, -14.07, 28.11,
    -9.54, 28.66, -9.65, 33.46, -10.15, 38.42,
  ],
  [
    -10.68, 42.18, -10.15, 38.42, -9.65, 33.46, -9.54, 28.66, -0.62, 29.55, -1.12, 34.08, -0.53, 34.14,
    -1.29, 42, -2.69, 41.92, -2.81, 43.15,
  ],
  [
    -1.23, 41.15, -0.53, 34.14, -1.12, 34.08, -0.62, 29.55, 7.46, 28.78, 7.93, 37.16, 2.06, 37.22, 2.31,
    40.98,
  ],
  [30.26, 29.13, 17.54, 28.25, 17.84, 23, 20.32, 20.58, 34.97, 21.87, 34.33, 28.96],
  [47.92, 28.85, 43.63, 29.07, 38.35, 29.66, 39.08, 22.42, 49.26, 23.39, 51.71, 25.56, 52.4, 28.47],
  [
    44.85, 7.65, 39.24, 8.48, 39.13, 7.6, 33.78, 8.29, 31.96, -4.11, 49.96, -7.34, 53.68, -7.74, 54.67,
    -2.49, 43.76, 2.61,
  ],
  [48.27, -7.04, 31.69, -4.11, 29.72, -17.07, 46.92, -19.11],
  [
    46.6, 7.39, 45.63, 3.69, 51.52, 1.75, 55.16, 0.39, 64.42, -2.57, 80.22, -6.93, 82.19, 0.91, 83.98, 1.9,
    84.64, 1.58, 85.22, 2.5, 84.63, 2.75, 85.19, 5.3, 85.97, 5.34, 85.92, 6.4, 85.3, 6.41, 84.08, 8.85,
    84.78, 9.43, 84.28, 9.94, 85.95, 15.72, 70.56, 20.11, 65.31, 19.84, 64.89, 16.09, 55.59, 19.04, 54.57,
    16, 51.2, 16.52, 50.12, 12.5, 48.46, 13.09,
  ],
  [
    3.66, -26.19, 4.24, -30.71, 4.52, -34.04, 4.93, -34.04, 5, -43.99, 12.28, -43.01, 13.46, -43.5, 28,
    -41.76, 25.79, -22.34, 3.43, -25.14,
  ],
  [
    -15.81, -26.76, -14.4, -41.33, -13.5, -47.95, -7.48, -47.28, -7.61, -46.48, -4.92, -46.2, -5.44, -40.24,
    4.91, -39.13, 4.93, -34.04, 4.52, -34.04, 4.24, -30.71, 3.66, -26.19, 3.43, -25.14,
  ],
  [-38.61, -19.94, -35.61, -34.89, -31.1, -34.07, -22.04, -33.11, -25.46, -17.64],
  [
    -39.65, -13.17, -45.77, -13.82, -45.18, -19.08, -42.77, -19.02, -38.82, -18.51, -38.61, -19.94, -25.46,
    -17.64, -27.66, -4.76, -36.45, -5.42, -36.44, -4.97, -40.11, -4.9, -39.95, -9.15,
  ],
  [
    -58.41, -4.55, -52.32, -4.6, -52.27, -2.2, -43.24, -2.06, -43.22, -4.84, -36.44, -4.97, -36.45, -5.42,
    -27.66, -4.76, -27.51, 0.07, -27.75, 0.85, -28.2, 1.46, -28.96, 1.8, -30.52, 2.08, -57.85, 2.37,
  ],
  [
    25.79, -22.34, 28.14, -43.03, 34.08, -42.87, 34.01, -37.51, 32.34, -37.47, 32.49, -33.31, 37.3, -33.38,
    36.63, -42.69, 42.08, -42.74, 42.88, -22.29,
  ],
];
const [canopy, lamps]: XY[][] = [
  [
    [-16.62, -7.38],
    [-17.13, -1.47],
    [-6.6, 13.93],
    [0.67, 14.95],
    [14.5, 4.2],
    [15.4, -2.62],
    [0.68, -16.3],
    [-10.15, -17.98],
  ],
  [
    [-13.43, -14.5],
    [-15.46, 7.44],
    [9.68, 13.53],
    [13.11, -11.55],
    [-14, -3.3],
    [11.27, 1.66],
    [0.9, 11.31],
    [1.68, -13.1],
  ],
];

export function letters() {
  const canvas = typeof document === 'undefined' ? undefined : document.createElement('canvas');
  if (canvas) {
    canvas.width = 2048;
    canvas.height = 1024;
  }
  const ctx = canvas?.getContext('2d');
  const geometry = new T.BufferGeometry();
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  let count = 0;
  function add(
    f: Yard,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    text: string,
    bg: string,
    ink = '#232827',
    serif = false,
    bare = false,
  ) {
    if (!ctx) return;
    const u = (count % 4) * 512,
      v = Math.floor(count / 4) * 112;
    count++;
    ctx.fillStyle = bg;
    ctx.fillRect(u, v, 512, 112);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    if (!bare) ctx.strokeRect(u + 8, v + 7, 496, 98);
    ctx.fillStyle = ink;
    ctx.font = bare ? 'bold 98px Arial,sans-serif' : serif ? 'bold 68px Georgia,serif' : 'bold 71px Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if(bare){
      ctx.save();
      ctx.translate(u+256,v+61);
      ctx.scale(2.62,1);
      ctx.fillText(text,0,0,162);
      ctx.restore();
    }else ctx.fillText(text, u + 256, v + 59, 462);
    const a = pos.length / 3;
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      pos.push(...f.point(x + (i - 0.5) * w, y + (j - 0.5) * h, z));
      uv.push((u + 2 + 508 * i) / 2048, 1 - (v + 2 + 108 * (1 - j)) / 1024);
    }
    indices.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  function append(root: T.Group) {
    if (!canvas || !count) return;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    geometry.setIndex(indices);
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const signage = new T.Mesh(geometry, new T.MeshBasicMaterial({ map, toneMapped: false }));
    signage.name = 'Cartelería de la plaza';
    root.add(signage);
  }
  return { add, append };
}

function blocks(f: Yard, mobile: boolean) {
  const walls = [
    honey,
    0xca8d36,
    0xe3d6c1,
    0xd7b171,
    white,
    0xe3dfcd,
    0x985139,
    0xc49243,
    white,
    white,
    white,
    0xf0dfbb,
    0xead5bb,
    shell,
    0xe8c476,
  ];
  const levels = [9.58, 10.22, 7.89, 7.78, 8.15, 7.44, 13.43, 7.02, 7.8, 9.81, 9.41, 7.84, 7.47, 4.55, 7.91];
  for (const [i, path] of bases.entries()) {
    const hi = levels[i];
    const coat = i === 6 ? brick : plaster;
    const hole = [43.93, -3.7, 40.36, -3.11, 40.88, 1.18, 44.23, 0.58];
    f.wall(path, 0, 0.51, granite, marble);
    f.wall(path, 0.51, hi - 0.22, walls[i], coat);
    f.wall(path, hi - 0.22, hi, i === 6 ? shell : white, marble);
    if (i === 6) f.wall(hole, 0.01, hi, white, plaster, true);
    f.ground(
      path,
      hi,
      [1, 4, 6].includes(i) ? 0x94897b : red,
      [1, 4, 6].includes(i) ? marble : tile,
      i === 6 ? [hole] : [],
    );
  }
  return poolProfile(bases, levels, walls, canopy, pueblaPalms, mobile);
}
type Labels = ReturnType<typeof letters>;

function balcony(f: Yard, x: number, y: number, width: number, depth = 0.68, metal = black) {
  f.box(x, y - 0.14, depth * 0.44, width + 0.16, 0.17, depth * 1.14, white, marble);
  f.box(x, y - 0.039, depth * 0.5, width + 0.22, 0.057, depth * 1.1, granite);
  for (const side of lr) {
    const u = x + side * width * 0.5;
    f.box(u, y + 0.45, depth * 0.5, 0.04, 0.89, depth, metal, bronze);
    f.box(u - side * 0.17, y - 0.29, 0.127, 0.106, 0.29, 0.247, shell);
  }
  const n = Math.ceil(width / 0.125);
  for (let i = 0; i <= n; i++) {
    const u = x + width * (i / n - 0.5);
    f.panel(u, y + 0.456, depth, 0.021, 0.924, metal, bronze);
    if (i % 2 === 0) f.panel(u, y + 0.634, depth + 0.005, 0.05, 0.083, metal, bronze);
  }
  for (const v of [0.073, 0.155, 0.768, 0.837, 0.923])
    f.box(x, y + v, depth, width + 0.064, v > 0.9 ? 0.041 : 0.019, 0.039, metal, bronze);
}
function glazing(
  f: Yard,
  x: number,
  b: number,
  w: number,
  h: number,
  lintel = white,
  door = false,
  grille = false,
  offset = 0,
) {
  const y = b + h / 2,
    d = offset;
  f.box(x, y, d + 0.039, w + 0.24, h + 0.245, 0.109, lintel, marble);
  f.panel(x, y, d + 0.102, w + 0.057, h + 0.057, dark);
  f.panel(x, y, d + 0.113, w - 0.052, h - 0.072, door ? frame : glass, door ? 5 : reflect);
  f.box(x, b - 0.061, d + 0.126, w + 0.348, 0.134, 0.305, lintel, marble);
  f.box(x, b + h + 0.153, d + 0.078, w + 0.4, 0.112, 0.235, lintel);
  f.panel(x, y, d + 0.133, 0.058, h, door ? black : lintel);
  f.panel(x, y + h * 0.27, d + 0.133, w, 0.057, door ? black : lintel);
  if (door) {
    for (const s of lr) {
      const u = x + s * w * 0.25;
      f.panel(u, y - 0.07, d + 0.151, w * 0.39, h * 0.525, 0x493122);
      f.panel(u, b + 0.213, d + 0.151, w * 0.39, 0.225, 0x362319);
      f.rod([x + s * 0.093, b + 1.11, d + 0.12], [x + s * 0.093, b + 1.11, d + 0.216], 0.037, gold, bronze);
    }
  } else if (grille) {
    for (let i = 0; i <= 10; i++) f.panel(x + (i / 10 - 0.5) * w, y, d + 0.155, 0.026, h, black, bronze);
    for (const v of [-0.4, -0.342, 0.17, 0.333, 0.39])
      f.panel(x, y + h * v, d + 0.164, w + 0.065, 0.041, black, bronze);
  }
}

function pediment(f: Yard, x: number, y: number, w: number, curved: boolean, col = gold) {
  f.box(x, y, 0.141, w + 0.13, 0.088, 0.29, col, marble);
  if (curved) {
    f.arch(x, y + 0.071, 0.201, w - 0.1, 0.418, 0.098, col);
  } else {
    for (const s of lr)
      f.rod([x, y + 0.536, 0.153], [x + s * w * 0.5, y + 0.071, 0.153], 0.078, col, marble, 0.071);
  }
  f.rod([x, y + 0.178, 0.14], [x, y + 0.178, 0.219], 0.089, col, bronze, 0.09, 9);
}
function flag(f: Yard, x: number, y: number, colors: number[], height: number) {
  f.rod([x, y, 0.863], [x + 0.25, y + 2.17, 2.1], 0.031, 0xbd9861, bronze);
  const at = (u: number, v: number): Point => [
    x + 0.244 + 0.933 * u,
    y + 2.12 - u * 0.15 - v * height + 0.117 * sin(u * 6.28),
    2.06 - 0.58 * v * height + u * 0.247 + 0.094 * sin(u * 8.46 + v * 1.471),
  ];
  for (let j = 0; j < colors.length; j++)
    for (let i = 0; i < 8; i++) {
      const v = j / colors.length,
        w = (j + 1) / colors.length;
      f.quad(at(i / 8, w), at((i + 1) / 8, w), at((i + 1) / 8, v), at(i / 8, v), colors[j]);
    }
}
// Preserve the tread heights and footprints used by the collision map.
function hall(f: Yard, sign: Labels) {
  // Five-bay saffron facade. The single continuous wrought-iron balcony
  // clears the three central doorways, below a small clock and open bell cage.
  const w = f.face(...townHall.face);
  for (const [y, h, d] of [
    [0.72, 0.13, 0.16],
    [4.312, 0.13, 0.2],
    [8.216, 0.17, 0.26],
    [8.484, 0.235, 0.31],
    [9.507, 0.163, 0.34],
  ]) {
    if (y < 1) {
      // The stone string course returns into each jamb, never across the door.
      const span = (w + 0.13) * 0.5 - 1.33;
      for (const side of lr) f.box(side * (1.33 + span * 0.5), y, d * 0.45, span, h, d, white, marble);
    } else f.box(0, y, d * 0.45, w + 0.13, h, d, white, marble);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.554;
    if (i === 0) {
      f.panel(x, 1.463, 0.127, 2.32, 2.828, shade);
      f.arch(0, 2.875, 0.121, 2.71, 1.475, -0.41, white);
      f.arch(0, 2.875, 0.117, 2.31, 1.207, -1.13, dark);
      for (const side of lr) f.box(side * 1.276, 1.454, 0.185, 0.29, 2.856, 0.46, white, marble);
      f.panel(0, 1.58, 0.141, 2.24, 2.534, 0x44332c);
      f.panel(0, 2.704, 0.154, 2.27, 0.241, 0x382820);
      f.box(0, 2.59, 0.18, 2.26, 0.072, 0.089, 0x694730);
      for (const s of lr) {
        const u = s * 0.544;
        f.box(u, 1.435, 0.144, 1.064, 2.21, 0.049, 0x66442d);
        for (const [rise, height] of [[0.622, 0.405], [1.637, 1.275]]) {
          f.panel(u, rise, 0.171, 0.806, height, 0x362b25);
          f.panel(u, rise, 0.173, 0.738, height - 0.068, 0x855634);
          f.panel(u, rise, 0.176, 0.706, height - 0.104, rise > 1 ? glass : 0x68412a, rise > 1 ? reflect : 0);
        }
        for (const offset of [-0.174, 0, 0.174]) f.panel(u + offset, 1.637, 0.186, 0.018, 1.204, black, bronze);
        for (const y of [1.32, 1.84, 2.11]) f.panel(u, y, 0.184, 0.727, 0.019, black, bronze);
        f.rod([s * 0.098, 1.224, 0.17], [s * 0.098, 1.224, 0.231], 0.042, 0xb9975a, bronze, 0.031, 7);
        f.rod([s * 0.098, 1.224, 0.229], [s * 0.098, 1.451, 0.23], 0.017, 0x976937, bronze);
      }
      thresholdSteps(f, townHall);
      // The recessed arch returns over the two pilasters. Reveal the
      // lower part of the fanlight through a fan of fine ribs.
      f.arch(0, 2.875, 0.333, 2.35, 1.21, 0.078, shell, marble);
      f.arch(0, 2.875, 0.345, 2.65, 1.384, 0.072, white, marble);
      for (let j = 1; j <= 7; j++) {
        const a = PI * j / 8;
        f.rod([0, 2.875, 0.18], [1.113 * cos(a), 2.875 + 1.166 * sin(a), 0.18], 0.021, black, bronze, 0.013, 4);
      }
      f.box(0, 2.855, 0.195, 2.28, 0.074, 0.054, frame);
      f.rod([0, 2.877, 0.189], [0, 2.877, 0.24], 0.108, 0x836748, bronze, 0.116, 14);
      f.quad([-0.126, 3.985, 0.366], [0.126, 3.985, 0.366], [0.183, 4.282, 0.372], [-0.183, 4.282, 0.372], white, marble);
      for (const s of lr) {
        f.box(s * 1.277, 2.846, 0.196, 0.411, 0.115, 0.47, shell, marble);
        f.box(s * 1.277, 2.766, 0.18, 0.349, 0.052, 0.429, white);
        f.box(s * 1.277, 0.55, 0.215, 0.399, 0.455, 0.423, shell, marble);
      }
    } else {
      glazing(f, x, 0.653, 1.35, 2.434, shell, false, true);
      f.panel(x, 3.126, 0.223, 1.51, 0.173, white);
    }
    glazing(f, x, 4.59, 1.578, 2.878, white);
    if (Math.abs(i) === 2) balcony(f, x, 4.512, 2.37, 0.647);
    const pilaster = i * 3.554 + 1.781;
    for (const u of i === -2 ? [pilaster, -8.932] : [pilaster]) {
      f.box(u, 4.344, 0.062, 0.243, 7.894, 0.159, 0xe9b960, plaster);
      f.box(u, 8.039, 0.109, 0.389, 0.24, 0.271, white);
      f.box(u, 8.96, 0.14, 0.212, 1.143, 0.314, white);
    }
  }
  balcony(f, 0, 4.512, 9.66, 1.08);
  flag(f, -2.16, 4.948, [0x00875c, white, black], 0.993);
  flag(f, -0.52, 4.96, [0xb5342b, 0xf5c62c, 0xf5c62c, 0xb5342b], 1.28);
  flag(f, 1.29, 4.953, [0x233d83], 0.987);
  sign.add(f, 0, 8.012, 0.192, 3.69, 0.374, 'AYUNTAMIENTO', '#e7ad55', '#41392f', true);
  sign.add(f, 2.118, 2.055, 0.179, 0.807, 0.454, 'PLAZA DE ESPAÑA', '#f9f1d8', '#204371', true);
  f.box(-2.152, 1.817, .132, 1.04, .471, .113, 0xbc9b5b, bronze);
  sign.add(f, -2.152, 1.817, .193, .978, .407, 'POLICÍA LOCAL', '#17375d', '#fff8e9');
  f.box(0, 9.736, 0.07, 4.11, 2.64, 0.387, honey, plaster);
  for (const s of lr) {
    f.box(s * 2.013, 9.88, 0.161, 0.266, 2.916, 0.436, white);
    f.box(s * 1.894, 11.316, 0.11, 0.364, 0.26, 0.535, white);
    f.rod([s * 1.892, 11.44, 0.102], [s * 1.892, 11.886, 0.102], 0.167, white, marble, 0.019, 8);
    f.rod([s * 1.6, 11.22, 0.07], [0, 12.148, 0.07], 0.069, black, bronze);
    f.rod([s * 0.62, 11.22, 0.07], [s * 0.485, 12.195, 0.07], 0.062, black, bronze);
  }
  f.box(0, 11.136, 0.129, 4.342, 0.189, 0.581, white);
  f.rod([0, 9.831, 0.25], [0, 9.831, 0.41], 0.826, 0x4f452f, bronze, 0.817, 36);
  f.rod([0, 9.831, 0.39], [0, 9.831, 0.439], 0.754, 0xfffaeb, 0, 0.746, 36);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    f.rod(
      [sin(a) * 0.681, 9.831 + cos(a) * 0.681, 0.457],
      [sin(a) * 0.549, 9.831 + cos(a) * 0.549, 0.457],
      0.032,
      black,
    );
  }
  f.rod([0, 9.831, 0.489], [0.434, 10.236, 0.489], 0.029, black);
  f.rod([0, 9.831, 0.493], [-0.302, 10.003, 0.493], 0.043, dark);
  f.rod([0, 11.472, 0.07], [0, 11.925, 0.07], 0.345, 0x705238, bronze, 0.102, 18);
  for (const s of lr) f.rod([s * 1.47, 11.237, 0.089], [0, 12.32, 0.089], 0.05, zinc, bronze);
  f.rod([0, 12.148, 0.07], [0, 12.917, 0.07], 0.038, black);
  f.rod([-0.207, 12.657, 0.07], [0.207, 12.657, 0.07], 0.036, black);
  // Long return facing Calle Badajoz
  const depth = f.face(-26.44, 8.86, -53.4, 8.93);
  for (let i = 0; i < 7; i++) {
    const u = -10.89 + 3.516 * i;
    glazing(f, u, 0.679, 1.365, 2.503, shell, false, true);
    glazing(f, u, 4.635, 1.435, 2.823, shell);
    if (i < 3) balcony(f, u, 4.49, 2.2, 0.444);
  }
  for (const y of [4.464, 8.437, 9.5]) f.box(0, y, 0.098, depth, 0.187, 0.241, white, marble);
}

function school(f: Yard, signs: Labels) {
  const w = f.face(3.43, -25.14, 25.79, -22.34);
  for (const [y, h, d] of [
    [0.897, 0.112, 0.12],
    [4.234, 0.137, 0.224],
    [4.431, 0.143, 0.27],
    [8.574, 0.172, 0.252],
    [8.883, 0.178, 0.277],
    [9.765, 0.193, 0.33],
  ]) {
    f.box(0, y, d * 0.39, w, h, d, y < 1 ? granite : gold, marble);
  }
  f.box(0, 0.465, 0.023, w, 0.735, 0.111, 0xcac6b9, marble);
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.18;
    glazing(f, x, i === 0 ? 0.146 : 0.318, 1.3, 3.019, white, !i, true, 0.081);
    f.arch(x, 3.084, 0.269, 1.32, 0.239, 0.133, white);
    f.panel(x, 3.296, 0.29, 1.75, 0.066, gold);
    f.rod([x, 3.46, 0.163], [x, 3.46, 0.276], 0.084, gold, bronze, 0.09, 9);
    glazing(f, x, 4.618, 1.296, 2.788, white);
    f.panel(x, 5.994, 0.143, 1.33, 0.047, white);
    pediment(f, x, 7.819, 1.986, Math.abs(i) <= 1);
    if (Math.abs(i) > 1) balcony(f, x, 4.537, 2.244, 0.534);
    f.box(x, 9.37, 0.092, 0.384, 0.991, 0.324, white);
    f.box(x, 9.893, 0.087, 0.533, 0.083, 0.46, shell);
    for (const s of lr) f.box(x + s * 0.88, 4.011, 0.095, 0.134, 0.401, 0.24, shell);
  }
  balcony(f, 0, 4.537, 8.29, 0.625);
  signs.add(f, 0, 3.768, 0.156, 2.74, 0.301, 'NTRA. SRA. DEL CARMEN', '#eee9db', '#3c352b', true);
  // School classrooms next door.
  const wing = f.face(-15.81, -26.76, 3.43, -25.14);
  f.box(0, 8.641, 0.065, wing, 0.417, 0.294, gold);
  f.box(0, 4.425, 0.055, wing, 0.131, 0.241, gold);
  for (let i = -3; i <= 3; i++) {
    const x = i * 2.569;
    glazing(f, x, 0.329, 1.331, 2.837, shell, i === 0, true);
    glazing(f, x, 4.611, 1.387, 2.536, shell);
    f.panel(x, 6.982, 0.143, 1.406, 0.493, 0xcac6b3, blind);
    balcony(f, x, 4.557, 1.913, 0.352);
  }
  f.face(-14.405, -41.33, -15.81, -26.76);
  for (let i = -2; i <= 2; i++) {
    glazing(f, i * 2.7, 0.626, 1.446, 2.515, shell, false, true);
    glazing(f, i * 2.7, 4.596, 1.319, 2.765, shell);
  }
}
function church(f: Yard, sign: Labels) {
  const trim = 0xe0ceb3;
  // Bell tower stands on the projecting bay, on the western edge of the nave.
  f.face(...churchDoor.face);
  const w = 5.988;
  f.box(0, 11.23, -3, w, 22.46, 6, white, plaster);
  for (const y of [11.06, 16.913, 22.32]) {
    f.box(0, y, -3, w + 0.236, 0.237, 6.22, trim);
    f.box(0, y + 0.142, -3, w + 0.302, 0.061, 6.322, white);
  }
  // The photograph shows a blank brick roundel, not a second clock.
  f.rod([0, 5.544, 0], [0, 5.544, 0.073], 0.864, trim, marble, 0.864, 24);
  f.rod([0, 5.544, 0.068], [0, 5.544, 0.096], 0.716, 0x293030, reflect, 0.716, 24);
  f.panel(0, 5.576, 0.113, 1.256, 0.069, frame);
  f.panel(0, 5.576, 0.112, 0.085, 1.372, frame);
  f.panel(-1.06, 8.652, 0.041, 0.641, 1.12, dark);
  for (const s of lr) {
    f.box(s * 1.748, 2.157, 0.034, 0.165, 4.221, 0.184, trim);
    f.box(s * 1.307, 1.303, 0.075, 0.377, 2.452, 0.239, trim);
    f.box(s * 1.287, 2.372, 0.118, 0.612, 0.113, 0.291, 0xbca784);
  }
  f.box(0, 4.183, 0.03, 3.644, 0.213, 0.194, trim);
  f.arch(0, 2.35, 0.143, 2.139, 1.168, 0.435, trim);
  f.arch(0, 2.35, 0.16, 2.528, 1.393, 0.062, 0xa38d6e);
  f.arch(0, 2.35, 0.097, 2.152, 1.196, -1.082, 0x472015);
  f.panel(0, 1.237, 0.109, 2.193, 2.322, 0x50251d);
  for (let i = -5; i <= 5; i++) f.panel(i * 0.189, 1.286, 0.122, 0.016, 2.301, dark);
  for (const s of lr) {
    f.panel(s*.506,1.738,.127,.862,.912,0x603322,5);
    for (const u of [.113,.905])f.panel(s*u,1.738,.136,.045,.882,frame);
    for (const v of [1.32,2.155])f.panel(s*.51,v,.137,.839,.046,frame);
  }
  for (const y of [1.124, 2.264]) f.panel(0, y, 0.124, 2.151, 0.053, 0x2b221c);
  thresholdSteps(f, churchDoor);
  for (let i = 0; i < 13; i++) {
    const a = PI * i / 13 + 0.012, b = PI * (i + 1) / 13 - 0.012;
    const edge = (t: number, outer: boolean): Point => [(outer ? 1.45 : 1.101) * cos(t),
    2.35 + (outer ? 1.544 : 1.205) * sin(t), 0.168 + (outer ? 0.019 : 0)];
    f.quad(edge(a, false), edge(a, true), edge(b, true), edge(b, false), i % 3 === 0 ? 0xd4c19e : trim, marble);
  }
  for (const s of lr) {
    f.rod([s * 0.143, 1.22, 0.171], [s * 0.143, 1.22, 0.22], 0.046, 0x987247, bronze, 0.039, 8);
    f.rod([s * 0.143, 1.209, 0.208], [s * 0.143, 1.046, 0.224], 0.014, 0x67472e, bronze);
    f.box(s * 1.351, 0.418, 0.114, 0.522, 0.477, 0.351, trim, marble);
  }
  const [x, , z] = f.point(0, 0, -3);
  const angle = Math.atan2(f.s, f.c);
  for (let i = 0; i < 4; i++) {
    f.place(x, z, angle + i * PI * 0.5);
    for (const s of lr) {
      f.box(s * 2.753, 13.988, 3.024, 0.333, 5.721, 0.082, trim);
      f.box(s * 1.731, 19.65, 3.025, 0.322, 5.341, 0.152, trim);
    }
    f.rod([2.695, 22.31, 2.695], [2.695, 23.817, 2.695], 0.213, 0xae9c84, marble, 0.018, 8);
    f.rod([0, 14.04, 3], [0, 14.04, 3.053], 1.034, red, brick, 1.034, 27);
    f.rod([0, 14.04, 3.044], [0, 14.04, 3.069], 0.836, white, plaster, 0.836, 27);
    f.panel(0, 18.922, 3.048, 1.863, 3.66, 0x23211f);
    f.arch(0, 20.738, 3.047, 1.863, 0.952, -0.948, 0x242425);
    f.arch(0, 20.738, 3.072, 2.008, 1.042, 0.335, red, brick);
    for (const s of lr) f.box(s * 0.995, 18.987, 3.069, 0.132, 3.666, 0.172, trim);
    f.box(0, 20.372, 3.122, 1.994, 0.265, 0.377, frame);
    f.rod([0, 19.249, 3.152], [0, 20.294, 3.152], 0.525, 0x79644b, bronze, 0.257, 14);
    f.rod([0, 19.12, 3.152], [0, 19.308, 3.152], 0.636, 0x9a8151, bronze, 0.556, 14);
    f.rod([0, 18.871, 3.152], [0, 19.187, 3.152], 0.088, dark);
    f.quad([-2.998, 22.481, 3], [2.998, 22.481, 3], [0.02, 27.28, 0], [0, 27.28, 0], 0x984f3b, tile);
  }
  f.rod([0, 27.137, 0], [0, 28.781, 0], 0.055, dark);
  f.box(0, 28.293, 0, 1.037, 0.048, 0.067, dark);
  f.face(45.635, 3.689, 46.605, 7.389);
  f.box(0, 4.524, -2.62, 3.8, 9.048, 5.236, white, plaster);
  f.box(0, 9.044, 0.009, 3.986, 0.24, 0.374, red, tile);
  sign.add(f, 0, 3.667, 0.079, 2.331, 0.325, 'NTRA. SRA. DE LA ENCARNACIÓN', '#e6e5d7', '#3e5770', true);
  sign.add(f, 0, 2.149, 0.081, 1.175, 0.242, 'PARROQUIA', '#ebe8db', '#3f6073');
  f.box(0, 2.958, 0.06, 0.669, 0.878, 0.092, 0x5b826d);
  f.rod([0, 2.607, 0.121], [0, 3.244, 0.121], 0.228, shell, marble, 0.071);
  f.rod([0, 3.159, 0.07], [0, 3.159, 0.176], 0.106, gold);
  // White nave with reddish pitched roof and an octagonal lantern.
  f.face(80.225, -6.931, 49.12, 2.818);
  f.box(0, 8.181, -6.26, 31.132, 2.611, 11.349, white, plaster);
  for (const s of lr) {
    const u = -6.26;
    f.quad(
      [-15.9, 9.487, u + s * 5.982],
      [15.9, 9.487, u + s * 5.982],
      [15.9, 11.327, u],
      [-15.9, 11.327, u],
      red,
      tile,
    );
  }
  f.rod([-14.49, 10.06, -6.232], [-14.49, 15.863, -6.232], 1.536, white, plaster, 1.536, 8);
  for (let j = 0; j < 8; j++) {
    const a = (j + 0.5) * PI * 0.25,
      p = cos(a) * 1.411 - 14.49,
      q = sin(a) * 1.411 - 6.232;
    f.rod([p, 12.387, q], [p, 15.083, q], 0.329, 0x463832, plaster, 0.328);
  }
  f.rod([-14.49, 15.724, -6.232], [-14.49, 17.63, -6.232], 1.714, white, plaster, 0.055, 8);
  f.rod([-14.49, 17.63, -6.232], [-14.49, 18.551, -6.232], 0.042, black);
  f.face(50.122, 12.499, 51.199, 16.516);
  f.box(0, 4.538, -0.236, 4.168, 7.685, 0.493, white, plaster);
  f.box(0,.387,-.222,4.168,.713,.539,0xd7cbb4,marble);
  f.quad(
    [-2.099, 8.368, 0.043],
    [2.109, 8.368, 0.043],
    [-2.09, 9.862, 0.043],
    [-2.099, 9.862, 0.043],
    white,
    plaster,
  );
  f.rod([-2.096, 9.866, 0.045], [2.122, 8.343, 0.045], 0.112, red, tile);
  f.box(0.226, 4.929, 0.188, 0.104, 0.104, 0.47, black);
  f.rod([0.226, 4.988, 0.386], [0.226, 5.437, 0.386], 0.13, 0xffe6bc, bulb, 0.213, 5);
  f.rod([0.226, 5.436, 0.386], [0.226, 5.576, 0.386], 0.255, black, bronze, 0.019, 5);
  // South entrance on Rosario. The paired leaves sit inside three
  // concentric stone mouldings, returning onto the long limewashed wall.
  const length = f.face(65.31,19.84,70.56,20.11);
  const walnut=0x5b3024;
  f.box(0,3.443,.016,length,6.879,.052,0xfdf8ed,plaster);
  f.box(0,.348,.066,length,.542,.086,0xcebd9f,marble);
  f.box(0,6.842,.078,length+.17,.171,.218,trim);
  f.box(0,6.973,.091,length+.26,.084,.256,red,tile);
  f.panel(0,1.31,.119,2.139,2.412,0x331e18);
  f.arch(0,2.507,.117,2.145,1.072,-1.072,0x331e18);
  f.arch(0,2.507,.129,2.017,1.008,-1.008,walnut,timber);
  for (const [radius,thick,d,col] of [[1.052,.059,.19,0xc0ad8e],[1.113,.065,.222,0xf0dfbb],[1.179,.122,.184,trim]]){
    f.arch(0,2.507,d,radius*2,radius,thick,col,marble);
    for(const s of lr)f.box(s*(radius+thick*.5),1.308,d*.5,thick,2.401,d,col,marble);
  }
  for(const s of lr){
    f.panel(s*.504,1.332,.135,.99,2.356,walnut,timber);
    f.panel(s*.04,2.654,.155,.067,1.677,0x61362a,timber);
    for (const [v,h] of [[1.257,1.804],[2.32,.161]]) {
      f.box(s*.502,v,.154,.802,h,.028,0x42241c,timber);
      f.box(s*.502,v,.169,.749,h-.052,.035,0x82533d,timber);
      f.box(s*.502,v,.185,.644,Math.max(.03,h-.151),.021,walnut,timber);
      if(h>1){
        for(const d of lr){
          f.rod([s*.502+d*.348,v-.832,.195],[s*.502+d*.348,v+.832,.195],.014,0x9e6d44,timber,.014,5);
          f.rod([s*.502-.348,v+d*.832,.195],[s*.502+.348,v+d*.832,.195],.014,0x9e6d44,timber,.014,5);
        }
      }
    }
    for(const v of [1.209,1.465]){
      f.rod([s*.142,v,.203],[s*.142,v,.259],.027,0x957247,bronze);
    }
    f.rod([s*.142,1.209,.259],[s*.142,1.465,.259],.016,0xb99459,bronze);
    f.rod([s*.138,2.61,.156],[s*.138,3.408,.156],.025,0x83563c);
    f.rod([s*.138,2.61,.156],[s*.907,2.61,.156],.025,0x83563c);
  }
  f.box(1.94,1.762,.073,1.04,.917,.045,0x375681);
  f.panel(1.94,1.762,.101,.968,.851,0xe4ded5);
  sign.add(f,1.94,2.056,.109,.899,.177,'PARROQUIA','#eeebde','#314263',true);
  for (const s of lr){
    f.panel(1.94+s*.228,1.662,.108,.392,.495,s>0?0xc0b596:0x9a6a4e);
    for(let i=0;i<5;i++)f.panel(1.94+s*.228,1.843-i*.089,.112,i%2?.227:.31,.018,0xf4ead8);
  }
  const along = f.face(70.56,20.11,85.95,15.72);
  f.box(0,3.455,.016,along,6.866,.056,0xfffcf4,plaster);
  f.box(0,.374,.121,along,.578,.236,0xc8b89e,marble);
  const sections=Math.round(along/.42);
  for(let i=0;i<sections;i++){
    const x=(i/sections-.5)*along;
    f.rod([x,.663,.138],[x+along/sections-.009,.663,.138],.121,
      [0xccb091,0xc79975,0xbda288,0xc5ac93,0xd3c2a8][(i*7)%5],marble,.121,8);
  }
  f.rod([-along*.5,.657,.132],[along*.5,.657,.132],.109,0x796c5c,marble,.109,8);
  f.box(0,6.832,.047,along,.142,.25,trim);
  f.box(0,6.945,.092,along+.159,.091,.304,red,tile);
  glazing(f,.6,2.742,1.412,2.234,trim,false,true,.04);
  f.face(55.586, 19.04, 64.895, 16.088);
  for (const u of [-3.23, 0, 3.23]) {
    f.box(u, 3.93, -0.161, 0.582, 7.85, 0.961, white, plaster);
    f.box(u, 7.862, -0.11, 0.739, 0.184, 1.07, red);
  }
}
function storefront(f: Yard, sign: Labels) {
  // The rounded events board and narrow ticket window belong to the theatre.
  f.face(-9.544, 28.658, -23.503, 27.088);
  const relief = (u: number) => 1.376 - 0.049 * (u - 1.11) ** 2;
  for (const u of [-4.68, 5.75]) {
    glazing(f, u, 0.36, u < 0 ? 3.183 : 1.955, 2.901, white, false, false, 0.155);
    for (const s of lr) f.panel(u + s * 0.862, 1.799, 0.345, 0.056, 2.826, shell);
    glazing(f, u, 4.41, u < 0 ? 2.949 : 1.71, 2.816, white, false, false, 0.143);
  }
  for (const u of [-1.327, 1.08, 3.49]) {
    const dist = relief(u) + 0.165;
    f.box(u, 2.186, dist - 0.193, 2.421, 3.729, 0.437, honey, plaster);
    glazing(f, u, 0.22, 1.789, 2.917, shell, false, false, dist + 0.041);
    f.panel(u, 1.773, dist + 0.19, 1.805, 0.091, white);
    f.panel(u, 1.072, dist + 0.195, 0.937, 0.397, 0xb88967);
    f.panel(u, 1.073, dist + 0.197, 0.829, 0.124, white);
  }
  f.box(0, 4.053, 0.445, 13.923, 0.276, 1.326, white);
  balcony(f, -4.63, 4.212, 3.916, 0.808);
  balcony(f, 5.742, 4.212, 2.164, 0.808);
  for (let i = 0; i < 8; i++) {
    const a = -2.487 + 0.89 * i,
      b = a + 0.896;
    const band = (l: number, h: number, d: number, c: number) =>
      f.quad([a, l, relief(a) + d], [b, l, relief(b) + d], [b, h, relief(b) + d], [a, h, relief(a) + d], c);
    band(4.054, 9.197, 0.312, honey);
    band(8.284, 9.258, 0.328, white);
    band(4.011, 4.178, 0.367, white);
    band(4.831, 8.243, 0.354, shell);
    f.box(a + 0.438, 4.053, 1.173, 0.96, 0.234, 1.34, white);
  }
  const poster = [0xc34a32, 0xcda445, 0x728a6c, 0x568b9b, 0x886491, 0x415265];
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 3; j++) {
      const u = 1.061 + 0.641 * (i - 4.5),
        v = 6.441 + (j - 1) * 0.674;
      f.panel(u, v, relief(u) + 0.49, 0.536, 0.617, poster[(i + j * 2) % 6]);
      f.panel(u, v + 0.048, relief(u) + 0.498, 0.442, 0.034, shell);
      f.panel(u - 0.051, v - 0.056, relief(u) + 0.498, 0.334, 0.021, white);
    }
  sign.add(
    f,
    1.068,
    7.748,
    1.812,
    5.84,
    0.456,
    'PROGRAMACIÓN CULTURAL  ·  PUEBLA DE LA CALZADA',
    '#f7f2e7',
    '#312925',
  );
  for (const [i, t] of ['CASA', 'DE LA', 'CULTURA'].entries())
    sign.add(f, 5.867, 9.6 - 0.758 * i, 0.251, 1.992, 0.691, t, '#c98e38', '#302e27', true);
  sign.add(f, -4.76, 2.449, 0.36, 1.876, 0.48, 'TAQUILLA', '#f9f0e2', '#65523d', true);
  f.face(-23.503, 27.088, -27.514, 61.759);
  for (let i = 0; i < 10; i++) {
    f.box(i * 3.32 - 14.64, 5.585, 0.067, 0.115, 8.923, 0.136, shell);
    f.panel(i * 3.32 - 15.663, 2.432, 0.141, 1.017, 0.859, shade);
  }
  f.face(-0.624, 29.548, -9.544, 28.658);
  for (const u of [-2.808, 0, 2.808]) {
    glazing(f, u, 0.36, 2.046, 2.964, white);
    glazing(f, u, 4.318, 1.675, 2.65, shell);
    balcony(f, u, 4.133, 2.217, 0.375);
  }
  f.face(7.456, 28.779, -0.624, 29.548);
  for (const u of [-2.5, 0, 2.5]) {
    glazing(f, u, 0.277, 1.917, 2.806, shell);
    glazing(f, u, 4.293, 1.438, 2.476, shell);
  }
  balcony(f, 0, 4.127, 7.818, 0.421);
  sign.add(f, 0, 3.629, 0.222, 6.687, 0.631, 'HOGAR ADELA CUPIDO', '#f3e7d0', '#60422b', true);
  // The casino and adjoining bank overlook the church forecourt.
  f.face(29.716, -17.071, 31.686, -4.111);
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.49;
    glazing(f, x, 4.319, 1.866, 1.881, white);
    if (i < 2) glazing(f, x, 0.256, 2.013, 2.561, white);
    else f.panel(x, 1.527, 0.043, 2.16, 2.937, shade);
  }
  f.box(-1.201, 3.752, 0.337, 9.561, 0.637, 0.817, white);
  f.box(-1.201, 3.432, 0.421, 9.66, 0.076, 0.804, 0xc5ac88, marble);
  f.box(-1.201, 3.95, 0.681, 9.624, 0.105, 0.224, white);
  // Narrow striped canvas and the exposed return of the casino balcony.
  for (const u of [-4.98, -2.49]) {
    f.quad([u - 1.09, 6.461, 0.274], [u + 1.09, 6.461, 0.274],
      [u + 1.09, 4.79, 0.891], [u - 1.09, 4.79, 0.891], 0xc79c4f, awning);
    f.box(u, 4.717, 0.893, 2.18, 0.158, 0.028, 0xc79c4f, awning);
    for (const d of lr) f.rod([u + d, 4.401, 0.092], [u + d, 4.777, 0.88], 0.017, zinc, bronze, 0.013, 4);
  }
  for (let i = 0; i < 58; i++) f.panel(-5.952 + i * 0.164, 4.206, 0.758, 0.029, 0.561, black);
  f.box(-1.192, 4.507, 0.724, 9.543, 0.059, 0.089, black);
  sign.add(f, -1.173, 3.127, 0.18, 8.666, 0.446, 'CAFÉ  ·  BAR EL CASINO', '#f6eed9', '#66422d', true);
  f.box(0, 7.013, 0.064, 13.106, 0.215, 0.334, shell);
  f.box(0, 7.131, 0.106, 13.14, 0.063, 0.43, 0x937557);
  f.quad(
    [-6.563, 7.115, 0.313],
    [6.563, 7.115, 0.313],
    [5.892, 8.483, -4.896],
    [-5.889, 8.483, -4.896],
    0x99745b,
    tile,
  );
  f.face(31.956, -4.111, 33.785, 8.288);
  f.box(0, 1.99, 0.024, 12.649, 3.934, 0.147, 0xd3c5b7, marble);
  for (const u of [-4.201, -1.62, 1.45, 4.146])
    glazing(f, u, 0.324, 1.989, 2.684, white, false, false, 0.123);
  sign.add(f, -2.526, 3.504, 0.233, 6.801, 0.71, 'BANCA PUEYO', '#183972', '#eef2ff', true);
  f.box(0.54, 1.256, 0.325, 0.918, 1.742, 0.433, 0x254571);
  f.panel(0.54, 1.483, 0.546, 0.592, 0.438, glass, reflect);
  f.panel(0.54, 1.016, 0.553, 0.349, 0.089, 0xb0bec3);
  for (let i = 0; i < 3; i++) {
    const b = 4.028 + i * 2.924;
    f.box(0, b, 0.119, 12.562, 0.204, 0.387, white);
    for (const s of lr) {
      glazing(f, s * 2.083, b + 0.264, 2.67, 2.061, white);
      balcony(f, s * 2.058, b + 0.183, 3.936, 0.638);
      const drop = 0.294 + (i === 0 ? 1.294 : 0.109) + f.random() * 0.38;
      f.quad(
        [s * 2.056 - 1.833, b + 2.598, 0.217],
        [s * 2.056 + 1.833, b + 2.598, 0.217],
        [s * 2.056 + 1.833, b + 2.598 - drop, 0.922],
        [s * 2.056 - 1.833, b + 2.598 - drop, 0.922],
        0x913e35,
        awning,
      );
      f.box(s * 2.055, b + 2.549 - drop, 0.936, 3.717, 0.186, 0.036, 0x9c4339, awning);
    }
  }
  f.box(0, 12.916, 0.074, 12.544, 0.213, 0.237, white);
  f.face(39.239, 8.479, 44.849, 7.648);
  for (const y of [4.1, 7.027, 9.953]) {
    glazing(f, -0.774, y + 0.34, 1.723, 1.681, white);
    f.panel(-0.774, y + 1.543, 0.162, 1.712, 0.896, shell, blind);
    f.box(0, y, 0.098, 5.672, 0.118, 0.301, white);
  }
  f.face(33.784, 8.288, 39.128, 7.601);
  for (const y of [4.1, 7.027, 9.953]) {
    glazing(f, 0.27, y + 0.34, 2.187, 2.021, white);
    balcony(f, 0.27, y + 0.153, 3.619, 0.522);
  }
  f.face(33.784, 8.288, 44.849, 7.648);
  f.box(0, 1.815, 0.18, 11.115, 3.522, 0.813, 0xcac1b2, marble);
  for (const s of lr) glazing(f, 2.82 * s, 0.324, 3.192, 2.777, shell, false, false, 0.626);
  // The corner facing the fountain has a continuous dark sun screen,
  // returned across the diagonal bay, with shallow metal window grilles.
  function corner(span:number, windows:number[], upstairs:number[]) {
    const trim=0x293533;
    f.box(0,1.97,.022,span,3.8,.072,0xfff8e9,plaster);
    f.box(0,.263,.057,span,.367,.085,0x44483f,20);
    for(const x of windows) {
      f.box(x,1.61,.086,1.71,2.38,.096,trim);
      f.panel(x,1.61,.147,1.53,2.21,0x445652,reflect);
      for(let j=-7;j<=7;j++) f.panel(x,1.61+j*.139,.188,1.531,.014,0xa6a59a,bronze);
      for(const s of lr)f.panel(x+s*.635,1.61,.19,.018,2.19,0x8c8d83,bronze);
    }
    for(const x of upstairs) glazing(f,x,4.102,2.511,2.465,trim);
    f.box(0,3.687,.137,span+.18,.223,.519,white,plaster);
    f.box(0,3.853,.284,span+.18,.158,.285,trim);
    for(const h of [3.927,5.041,6.852])f.box(0,h,.362,span+.232,.042,.082,black,bronze);
    const count=Math.ceil(span/.142);
    for(let i=0;i<count;i++) {
      const u=(i+.5)*span/count-span*.5;
      f.panel(u,5.306,.468,.029,3.23,black,bronze);
      f.quad([u-.015,3.691,.468],[u-.015,3.691,.298],[u-.015,6.921,.298],[u-.015,6.921,.468],0x383c3e,bronze);
    }
  }
  corner(f.face(34.966,21.868,20.316,20.578),[-2.139,1.426],[-5.7,-2.85,0,2.85,5.7]);
  f.box(-5.533,1.465,.106,2.013,2.716,.116,0x2d3934);
  f.panel(-5.533,1.421,.176,1.915,2.616,0x415656,reflect);
  f.panel(-5.533,1.421,.185,.049,2.616,black);
  rosarioCanvas(f);
  corner(f.face(20.316,20.578,17.84,23),[0],[0]);
  sign.add(f,1.235,3.012,.079,.689,.214,'PLAZA DE ESPAÑA','#eee8d7','#3e3a32',true);
  f.face(49.255, 23.389, 39.076, 22.418);
  for (let i = -1; i <= 1; i++) {
    glazing(f, i * 3.27, 0.271, 2.518, 2.476, white);
    glazing(f, i * 3.27, 4.163, 1.755, 2.318, shell);
  }
  sign.add(f, 0, 3.309, 0.149, 6.58, 0.613, 'El Dedal de Lusy', '#fbf3e1', '#803051', true);
  for (const [a, b, x, z, num, h] of [
    [-25.464, -17.641, -22.044, -33.111, 5, 7.84],
    [-27.664, -4.761, -25.464, -17.641, 4, 7.473],
    [-27.514, 0.069, -27.664, -4.761, 2, 4.55],
    [-30.524, 2.078, -57.853, 2.368, 8, 4.55],
    [25.786, -22.341, 42.875, -22.291, 6, 7.91],
  ]) {
    const width = f.face(a, b, x, z);
    for (let i = 0; i < num; i++) {
      const u = width * ((i + 0.5) / num - 0.5);
      glazing(f, u, 0.433, 1.67, 2.638, shell, i === Math.floor(num * 0.5), true);
      if (h > 6) {
        glazing(f, u, 4.367, 1.452, 2.286, shell);
        balcony(f, u, 4.211, 1.934, 0.415);
        if (i % 2) f.panel(u, 6.202, 0.184, 1.568, 0.899, 0xd4c2a8, blind);
      }
    }
    f.box(0, h - 0.667, 0.083, width, 0.134, 0.236, white);
  }
}
// The seed is a nozzle number, independent of geometry quality or view.
// Aim past the 56 cm distribution head and finish at the water surface.
export function fountainArc(i:number) {
  const a = i*tau/24;
  const height = (i%2 === 0 ? 1.77 : 1.04) + .105*sin(i*1.37) + .048*cos(i*.62);
  const landing = .788+.079*sin(i*2.35)+.051*cos(i*1.71);
  const flow = .017 + .0036*sin(i*1.87) + .0013*cos(i*2.39);
  const point = (t:number): Point => {
    const r=2.94+(landing-2.94)*t;
    return [cos(a)*r,.59-.027*t+height*4*t*(1-t),sin(a)*r];
  };
  return { height, landing, flow, point };
}
type Plume = {h:number, d:number, a:number};
function fountain(f: Yard, jets: Yard, mobile: boolean) {
  const plumes:Plume[]=[];
  jets.lift = f.lift;
  f.place();
  const n = fountainSides(mobile);
  const rim = (r: number, y: number, t: number, h: number, col: number, k = marble) => {
    const at = (i: number, d: number, a: number): Point => [
      d * cos((tau * i) / n),
      a,
      d * sin((tau * i) / n),
    ];
    for (let i = 0; i < n; i++) {
      f.quad(at(i, r, y), at(i, r, y + h), at(i + 1, r, y + h), at(i + 1, r, y), col, k);
      f.quad(at(i, r - t, y + h), at(i, r - t, y), at(i + 1, r - t, y), at(i + 1, r - t, y + h), col, k);
    }
    f.ring(0, y + h, 0, r, t, col, k, n);
  };
  rim(5.08, 0.065, 0.22, 0.084, 0xc9beab, 21);
  f.ring(0, 0.136, 0, 4.86, 0.4, 0x978573, 15, n);
  rim(4.46, 0.067, 0.26, 0.192, stone);
  rim(4.3, 0.259, 0.22, 0.33, granite);
  rim(4.38, 0.589, 0.43, 0.09, shell, 21);
  rim(4.33, 0.429, 0.026, 0.057, 0x776a57);
  fountainFence(f, mobile);
  flowerRing(f, mobile);
  f.ground(
    Array.from({ length: n }, (_, i) => [4.06 * cos((tau * i) / n), 4.06 * sin((tau * i) / n)]).flat(),
    0.563,
    0x50acb6,
    water,
  );
  f.rod([0, 0.549, 0], [0, 0.84, 0], 0.562, 0x8c9789, 22, 0.33, 18);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    const dx = cos(a), dz = sin(a);
    const { point:p, flow } = fountainArc(i);
    f.rod([dx * 2.94, 0.53, dz * 2.94], p(0), 0.052, zinc, bronze, 0.031);
    const steps = mobile ? 10 : 18;
    rail(jets, Array.from({ length: steps + 1 }, (_, j) => p(j / steps)), [-dz, 0, dx], flow*.87, 0xb9d8e2, mobile ? 3 : 5, spray);
  }
  for (let i = 0; i < 14; i++) {
    const h = i === 0 ? 4.7 : 1.9 + f.random() * 2.46;
    const d = i === 0 ? 0 : 0.18 + f.random() * 0.34,
      a = i * 2.4;
    plumes.push({h,d,a});
    const p = (t: number): Point => [
      cos(a) * d * (0.43 + 0.64 * t),
      0.72 + (h - 0.72) * t,
      sin(a) * d * (0.43 + 0.64 * t),
    ];
    jets.rod(p(0), p(0.85), 0.056, 0x91c5d6, spray, 0.031, 5);
    jets.rod(p(0.85), p(1), 0.032, 0xbee9f0, spray, 0.002, 5);
  }
  return plumes;
}

function garden(f: Yard, ax: number, az: number, bx: number, bz: number, mobile: boolean) {
  const half = f.face(ax, az, bx, bz) * 0.5;
  beds(f, half, mobile);
  gardenFence(f, half, mobile);
  for (const x of [-0.68, -0.26, 0.26, 0.68]) bench(f, x * half, 2.062, mobile);
  if (ax > 0) for (const x of extraSeats) bench(f, x * half, 2.062, mobile);
}
function lamp(f: Yard, x: number, z: number) {
  f.place(x, z);
  const coat = 0xabaea8;
  const line = (y: number, r: number, h: number, w: number, col = coat, k = bronze, steps = 8) =>
    f.rod([0, y, 0], [0, h, 0], r, col, k, w, steps);
  line(0.07, 0.178, 0.322, 0.155);
  line(0.322, 0.11, 0.953, 0.105);
  line(0.298, 0.167, 0.378, 0.125);
  line(0.866, 0.117, 0.953, 0.161);
  line(0.953, 0.161, 1.066, 0.089);
  line(1.066, 0.065, 3.98, 0.039);
  line(3.84, 0.041, 4.02, 0.16);
  line(3.974, 0.139, 4.038, 0.164, coat, bronze, 6);
  line(4.02, 0.136, 4.51, 0.223, 0xffefcf, bulb, 6);
  for (let i = 0; i < 6; i++)
    f.rod(
      [0.14 * cos((tau * i) / 6), 4.02, 0.14 * sin((tau * i) / 6)],
      [0.224 * cos((tau * i) / 6), 4.51, 0.224 * sin((tau * i) / 6)],
      0.012,
      coat,
      bronze,
    );
  line(4.482, 0.239, 4.51, 0.29, coat, bronze, 6);
  line(4.51, 0.29, 4.672, 0.069, coat, bronze, 6);
  line(4.672, 0.051, 4.798, 0.006);
}
// S-18 marker on the garden edge. Its exact position is an estimate.
// Keep the post inside the existing bed so the crossing remains open.
function taxi(f: Yard, sign: Labels) {
  f.place(15.23, 7.83, -1.45);
  f.rod([0, 0.061, 0], [0, 2.781, 0], 0.033, 0x868985, bronze, 0.031, 7);
  for (const y of [2.242, 2.658]) {
    f.box(0, y, -0.002, 0.274, 0.043, 0.086, zinc, bronze);
    f.box(0, y, -0.046, 0.084, 0.037, 0.021, granite, bronze);
  }
  f.box(0, 2.45, 0.052, 0.617, 0.617, 0.035, 0xadafa8, bronze);
  f.panel(0, 2.45, 0.071, 0.606, 0.606, 0x174884);
  f.panel(0, 2.45, 0.072, 0.571, 0.571, white);
  f.panel(0, 2.45, 0.073, 0.545, 0.545, 0x174884);
  sign.add(f, 0, 2.45, 0.076, 0.495, 0.163, 'TAXI', '#15487b', '#ffffff');
}

function square(f: Yard, jets: Yard, mobile: boolean, sign: Labels) {
  plazaPaving(f, mobile);
  parkingPuebla(f);
  rosarioSign(f,sign);
  f.lift = plazaLift;
  const plumes=fountain(f, jets, mobile);
  garden(f, -13.86, -18.54, 10.48, -15.73, mobile);
  garden(f, 16.75, -10.51, 14.02, 12.12, mobile);
  garden(f, 9.68, 16.96, -15.23, 14.02, mobile);
  garden(f, -18.04, 8.65, -15.72, -13.83, mobile);
  for (const [x, z] of lamps) lamp(f, x, z);
  taxi(f, sign);
  streetEdge(f, mobile);
  return plumes;
}

function plantings(
  f: Yard,
  root: T.Group,
  mobile: boolean,
  texture: T.Texture | undefined,
  clock: T.IUniform<T.Vector2>,
) {
  const mat = new T.MeshStandardMaterial({
    map: texture ?? null,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.736,
    alphaTest: 0.32,
  });
  mat.customProgramCacheKey = () => 'puebla-hojas-3';
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
   normal=normalize(normal*faceDirection+mat3(viewMatrix)*vec3(.02,.19,.02));
   #ifdef USE_MAP
    // Broad leaves in the upper half of the atlas are glossier on top,
    // with cinnamon-coloured undersides in the magnolia crowns.
    if(vMapUv.y>.5){
     roughnessFactor=.55;
     diffuseColor.rgb*=mix(vec3(1.13,.91,.76),vec3(.96,1.,1.),step(0.,faceDirection));
    }
   #endif
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.065,.083,.051);
  `,
    );
  };
  const depth = plazaBreeze(mat, clock);
  const trees: T.InstancedMesh[] = [];
  for (const kind of ['palm', 'orange'] as const) {
    const palm = kind === 'palm';
    const points = palm ? pueblaPalms : canopy;
    const geometry = crown(
      { x: 1, y: 0, z: 0, w: 1, d: 1, h: 1, foliage: kind, surface: 'plant', color: '#838543' },
      mobile,
    );
    const mesh = new T.InstancedMesh(geometry, mat, points.length+(palm?1:0));
    const matrix = new T.Matrix4(),
      v = new T.Vector3();
    for (const [i, [x, z]] of points.entries()) {
      const h = palm ? pueblaPalms[i][2] : 4.04 + 0.24 * sin(i * 2.61);
      if (palm) palmStem(f, x, z, mobile, h);
      else magnolia(f, x, z, h, mobile);
      const r = palm ? 7.63 + 0.39 * cos(i * 2.92) : 4.53 + 0.46 * cos(7.43 * i);
      matrix.makeRotationY(i * 2.39);
      matrix.scale(v.set(r, palm ? 6.22 + 0.34 * sin(i * 1.72) : 3.1 + 0.21 * cos(i * 2.57), palm ? r : r * 0.939));
      matrix.setPosition(palm ? x + 0.064 : x, (palm ? h + 0.409 : h) + plazaLift, palm ? z + 0.07 : z);
      mesh.setMatrixAt(i, matrix);
    }
    if(palm){
      matrix.makeRotationY(1.42);
      matrix.scale(v.set(1.74,1.39,1.74));
      matrix.setPosition(parishPalm[0],1.427,parishPalm[1]);
      mesh.setMatrixAt(points.length,matrix);
    }
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.customDepthMaterial = depth;
    mesh.name = palm ? 'Palmeras de la fuente' : 'Arboleda de la plaza';
    trees.push(mesh);
    if (!texture) {
      for (let j = 0; j < mesh.count; j++) mesh.setColorAt(j, new T.Color(j % 2 ? 0x5c732e : 0x647636));
    }
    if (texture && !palm) {
      // Dark, cool evergreen crowns with different exposures.
      const shades = [0xcee0dc, 0xc3e0d4, 0xe9f0e2, 0xb9d2cf];
      for (let j = 0; j < mesh.count; j++) mesh.setColorAt(j, new T.Color(shades[j % shades.length]));
    }
    root.add(mesh);
  }
  root.userData.dispose = () => {
    for (const t of trees) t.dispose();
  };
}
// The moving droplets share a clock with the wave fronts. Keep point sizes
// in world units so that the effect disappears naturally when leaving town.
function mist(f: Yard, root: T.Group, mobile: boolean, clock: T.IUniform<T.Vector2>, plumes:Plume[]) {
  const data: number[] = [];
  const streams: number[] = [];
  const count = mobile ? 232 : 872;
  for (let i = 0; i < count; i++) {
    const jitter=f.random();
    if (i % 3 === 0) {
      // The integer slot selects one of the nozzles, the fraction
      // seeds its droplet. Keep the same point budget for both jets.
      const nozzle = Math.floor(i / 3) % 24;
      const theta = nozzle * tau / 24;
      data.push(cos(theta), 1 + (nozzle % 2) + f.random(), sin(theta));
      const {height,landing,flow} = fountainArc(nozzle);
      streams.push(height,landing,flow/.017);
    } else {
      // Same nozzles, time of flight from the rise of each column.
      // Short lower splashes break up the ring where the arcs return.
      const plume=plumes[(i*5)%plumes.length];
      const splash=i%5===1;
      const a=splash?i*2.39:plume.a;
      const radius=splash?.768+.065*sin(i):plume.d;
      data.push(cos(a)*radius,f.random(),sin(a)*radius);
      const rise=splash?.024+jitter*jitter*.233:plume.h-.72;
      streams.push(rise,splash?-1:jitter,.44+jitter*.833);
    }
  }
  const mat = new T.ShaderMaterial({
    uniforms: { uPuebla: clock },
    transparent: true,
    depthWrite: false,
    vertexShader: `
    uniform vec2 uPuebla;
    attribute vec3 stream;
    varying float alpha;
    void main(){
     float t=fract(position.y+uPuebla.x*inversesqrt(.816*stream.x));
     vec3 p;
     vec2 spread=vec2(sin(position.y*89.),cos(position.y*61.));
     if(position.y>=1.){
       float scatter=.006+.066*t*t;
       p.xz=position.xz*mix(2.94,stream.y,t)+scatter*spread;
       p.y=.59-.027*t+4.*stream.x*t*(1.-t)-scatter;
     }else{
       bool splash=stream.y<0.;
       float at=splash?.563:.72;
       float scatter=splash?.173*t:.027+t*t*(.21+.438*stream.y);
       p.xz=position.xz*(splash?1.:.43+1.28*t)+spread*scatter;
       p.y=mix(at,.563,t)+4.*stream.x*t*(1.-t);
     }
     vec4 mv=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp((14.+12.*t)*stream.z/max(.1,-mv.z),.1,4.);
     alpha=(.62+.1*uPuebla.y)*(1.-smoothstep(20.,34.,-mv.z))*smoothstep(.555,.721,p.y);
    }`,
    fragmentShader: `
    varying float alpha;
    void main(){
     float d=distance(gl_PointCoord,vec2(.5));
     gl_FragColor=vec4(.82,.93,1.,alpha*(1.-smoothstep(.09,.5,d)));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(data, 3));
  geo.setAttribute('stream', new T.Float32BufferAttribute(streams, 3));
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 2.6, 0), 3.7);
  const ps = new T.Points(geo, mat);
  ps.position.y = plazaLift;
  ps.renderOrder = 2;
  ps.name = 'Rocío de la fuente';
  root.add(ps);
}
export function puebla(mobile: boolean, texture?: T.Texture, weather?:{wet:T.IUniform<number>}): T.Group {
  const root = new T.Group();
  root.name = 'Plaza de España · Puebla de la Calzada';
  const f = new Yard(),
    sign = letters();
  const profile = blocks(f, mobile);
  hall(f, sign);
  school(f, sign);
  church(f, sign);
  storefront(f, sign);
  f.place();
  const jets = new Yard();
  const plumes=square(f, jets, mobile, sign);
  const clock = { value: new T.Vector2() };
  root.add(streams(jets.finish(),clock));
  mist(f, root, mobile, clock, plumes);
  const lights=plazaLights(lamps,plazaLift+4.29);
  root.add(lights.mesh);
  plantings(f, root, mobile, texture, clock);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.833 });
  mat.userData.vegaPaving = true;
  mat.addEventListener('dispose', () => profile.dispose());
  mat.customProgramCacheKey = () => 'puebla-13-'+Number(mobile);

  mat.onBeforeCompile = (s) => {
    if(mobile) s.defines={...s.defines,MOBILE_POOLS:1};
    s.uniforms.uPuebla = clock;
    s.uniforms.plazaProfile = { value: profile };
    s.uniforms.pueblaRain = weather?.wet ?? {value:0};
    s.vertexShader =
      shader + panelVertex +
      '\nattribute float coat;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
   vSite=position;vFinish=coat;vPane=pane;
   if(coat==12.){
    float breeze=sin(uPuebla.x*1.72+position.z*.86-position.x*.48);
    transformed.x+=.016*breeze*smoothstep(.249,.485,position.y);
    transformed.z+=.008*breeze*smoothstep(.249,.485,position.y);
   }
  `,
      );
    s.fragmentShader =
      reflectedSky+'uniform float pueblaRain;\n'+
      basinLight + panelLight +
      shader +
      roadWear +
      grain +
      s.fragmentShader.replace('#include <opaque_fragment>',
        'if(k==8) outgoingLight-=.85*totalSpecular;\n#include <opaque_fragment>').replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n' + finish,
      );
  };
  const mesh = new T.Mesh(f.finish(), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  sign.append(root);
  root.userData.tick = (elapsed: number, dusk: number) => {
    clock.value.set(elapsed,dusk);
    lights.update(dusk,weather?.wet.value??0);
  };
  return root;
}
