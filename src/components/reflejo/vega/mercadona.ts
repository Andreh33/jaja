import { gradeLot, roadInk, roadWear } from '../road-wear';
import * as T from 'three'
import type {Textures} from './geometry'
import { Yard, letters } from './puebla'
import { crown } from '../orchard'
import site from './mercado.json'
import { aprons } from './mercadona-suelo'

// West-facing elevation, across the car park from the Montijo–Puebla road.
// The road and plot are located in UTM 29N. This is a recreation of the new store.
const green = 0x008349,
  white = 0xf9f8f2,
  metal = 0x9ca49f,
  black = 0x292f31,
  slate = 0x494e4a
const glass = 1,
  clad = 2,
  luminaire = 3,
  steel = 4,
  asphalt = 5,
  panels = 6
const turn = Math.PI / 2,
  sides = [-1, 1]
type Text = ReturnType<typeof letters>
function skins(night: T.IUniform<number>,paving?:Textures['paving']) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.72, side: T.DoubleSide, vertexColors: true })
  mat.userData.vegaPaving = true
  mat.customProgramCacheKey = () => 'montijo-mercado-5-'+Number(!!paving)
  mat.onBeforeCompile = (s) => {
    const head = 'varying vec3 mPos; varying float mSkin; uniform float mNight;\n'
    s.uniforms.mNight = night
    if(paving) Object.assign(s.uniforms,{mScans:paving.amount,mTar:paving.asphalt,mSlab:paving.cement,mTarN:paving.asphaltN,mSlabN:paving.cementN})
    s.vertexShader =
      head +
      'attribute float coat;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmPos=position;mSkin=coat;')
    s.fragmentShader =
      (paving?'#define MARKET_PAVING\nuniform sampler2D mTar,mSlab,mTarN,mSlabN; uniform float mScans;\n':'')+
      head +
      roadWear +
      `
 float mSeam(vec2 uv, float k) {
   vec2 r=abs(fract(uv+.5)-.5);
   vec2 t=fwidth(uv)+.0001;
   vec2 line=(1.-smoothstep(vec2(k)-t,vec2(k)+t,r))*(1.-smoothstep(.15,.55,t));
   return max(line.x,line.y);
 }
 float mGrain(vec2 x){vec3 p=fract(x.xyx*vec3(.103,.109,.114));p+=dot(p,p.yzx+17.61);return fract((p.x+p.y)*p.z);}
 ` +
      s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
 #include <normal_fragment_begin>
 vec3 mNorm=inverseTransformDirection(normal,viewMatrix);
 vec2 mPlane=abs(mNorm.y)>.75?mPos.xz:vec2(mNorm.x*mPos.z-mNorm.z*mPos.x,mPos.y);
 int m=int(mSkin+.5);
 if(m==${roadInk})diffuseColor.rgb=trafficPaint(diffuseColor.rgb,mPos.xz);
 if(m==1){
 vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
 vec3 ray=reflect(-eye,mNorm);
 float tilt=smoothstep(.011,.38,ray.y);
 float fresnel=1.-abs(dot(mNorm,eye));
 // Parallax from the storefront into the fruit shop and the two entrance aisles.
 vec2 sight=-eye.zy/max(.155,-eye.x);
 vec2 counter=mPos.zy+sight*2.37;
 float aisle=1.-smoothstep(3.47,5.87,abs(counter.x));
 float frame=(1.-smoothstep(.24,.57,mPos.y))*.52;
 vec2 row=counter*vec2(1.09,2.573);
 float variation=mGrain(floor(row));
 vec2 fruit=counter*vec2(12.,11.1);
 fruit.x+=.52*mod(floor(fruit.y),2.);
 vec2 centred=fract(fruit)-.5;
 float tint=mGrain(floor(fruit));
 float gloss=(1.-smoothstep(.061,.464,length(centred+vec2(.153,-.18))));
 vec3 flesh=mix(vec3(.709,.036,.009),vec3(.984,.409,.006),variation);
 flesh=mix(vec3(.099,.276,.028),flesh,smoothstep(.29,.437,variation));
 flesh*=.21+.53*tint+.58*gloss+.29*(1.-smoothstep(.398,.512,length(centred)));
 float border=mSeam(row,.063);
 vec3 crate=mix(flesh,vec3(.023,.086,.041),border);
 float price=(1.-smoothstep(.093,.147,abs(fract(row.x)-.5)))*step(.805,fract(row.y));
 crate=mix(crate,vec3(.847,.773,.603),price);
 float zone=smoothstep(.335,.416,counter.y)*(1.-smoothstep(1.491,1.569,counter.y))*(1.-aisle);
 vec2 back=mPos.zy+sight*6.32;
 vec3 interior=mix(vec3(.042,.036,.029),vec3(.259,.212,.147),smoothstep(.327,3.719,counter.y));
 interior*=.39+.72*mGrain(floor(back*vec2(.891,1.074)));
 float lightbox=smoothstep(1.95,2.21,back.y)*(1.-smoothstep(2.73,2.82,back.y));
 interior=mix(interior,vec3(.763,.376,.156),lightbox*mGrain(floor(back*.713)));
 interior=mix(interior,crate,zone);
 float lamp=0.;
 for(int i=1;i<4;i++){
   vec2 soffit=mPos.zy+sight*(float(i)*1.537);
   lamp+=step(.133,fract(soffit.x*.406))*(1.-smoothstep(.027,.056,abs(soffit.y-3.579)));
 }
 // Reflection of the opposite awning, with the full-height blue sky above it.
 vec2 reflected=mPos.zy+ray.zy*min(96.,(mPos.x+2.42)/max(.01,-ray.x));
 vec3 outside=mix(vec3(.184,.193,.196),vec3(.259,.507,.734),tilt);
 float shade=smoothstep(2.27,2.61,abs(reflected.x))*(1.-smoothstep(36.,37.,abs(reflected.x)));
 outside=mix(outside,vec3(.029,.053,.041),shade*(1.-smoothstep(2.97,3.32,reflected.y)));
 float edge=1.-smoothstep(.071,.164,abs(reflected.y-3.11));
 outside=mix(outside,vec3(.012,.322,.127),shade*edge);
 float truck=fract(reflected.x/2.42)-.5;
 float carHeight=.717+.59*(1.-smoothstep(.147,.385,abs(truck)));
 outside=mix(outside,vec3(.135,.142,.162)*(.1+mGrain(floor(reflected*.438))),step(.02,reflected.y)*step(reflected.y,carHeight)*shade);
 diffuseColor.rgb*=.084;
 roughnessFactor=.252;
 totalEmissiveRadiance+=(1.-frame)*((interior+.61*lamp*vec3(1.,.876,.719))*(.506+.746*mNight)+outside*(.426+.37*fresnel)*(1.-.912*mNight));
 }else if(m==2){
 vec2 uv=mPlane*vec2(.42,.93);
 float drip=1.-smoothstep(.0,.347,fract(uv.y));
 float streak=drip*mGrain(floor(vec2(uv.x*34.,uv.y)));
 float floorFade=1.-smoothstep(.07,.551,mPos.y);
 diffuseColor.rgb*=(.917+.124*mGrain(floor(uv)))*(1.-.47*mSeam(uv,.008)-.186*floorFade-.111*streak);
 diffuseColor.rgb*=.917+.151*mGrain(floor(mPlane*136.));
 }else if(m==3){
 totalEmissiveRadiance+=diffuseColor.rgb*(mNight*2.85+.22);
 }else if(m==4){
 roughnessFactor=.38;metalnessFactor=.48;
 }else if(m==5){
 diffuseColor.rgb*=.887+.187*mGrain(floor(mPlane*78.))+.096*mGrain(floor(mPlane*9.));
 }else if(m==6){
 diffuseColor.rgb+=vec3(.128,.155,.184)*mSeam(mPlane*vec2(.847,.48),.013);
 diffuseColor.rgb+=vec3(.057)*mSeam(mPlane*vec2(5.082,5.76),.019);
 roughnessFactor=.27;
 }else if(m==8){
   vec2 lines=mPos.xz*vec2(4.62,.608);
   diffuseColor.rgb*=1.-.56*mSeam(lines,.017);
   diffuseColor.rgb*=.872+.17*mGrain(floor(lines));
   diffuseColor.rgb*=.89+.144*mGrain(floor(mPos.xz*161.));
 }
 // Four textures shared with the public roads, plus the same curb units.
 #ifdef MARKET_PAVING
 vec2 pave=mPos.xz/(m==2?1.8:2.1);
 vec2 du=dFdx(pave),dv=dFdy(pave);
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
 float closeRoad=1.-smoothstep(27.,92.,length(vViewPosition));
 if(mScans>.0&&closeRoad>.0&&mPos.y<.14&&mNorm.y>.7){
  bool slab=m==2;
  vec2 scanReady=mod(floor(mScans*(slab?vec2(.5,.0625):vec2(1.,.125))),2.);
  if(scanReady.y>.5){
   vec2 bump=slab?textureGrad(mSlabN,pave,du,dv).rg:textureGrad(mTarN,pave,du,dv).rg;
   vec3 q1=cross(dy,normal),q2=cross(normal,dx);
   vec3 tangent=q1*du.x+q2*dv.x,bitangent=q1*du.y+q2*dv.y;
   vec2 grad=(bump*2.-1.)*closeRoad*.71;
   normal=normalize(normal+(tangent*grad.x+bitangent*grad.y)*inversesqrt(max(1.e-20,max(dot(tangent,tangent),dot(bitangent,bitangent)))));
  }
  if(scanReady.x>.5){
   vec3 surface=slab?textureGrad(mSlab,pave,du,dv).rgb:textureGrad(mTar,pave,du,dv).rgb;
   if(slab||m==5||(m==7&&(mPos.x< -7.1||mPos.x> -2.29||abs(mPos.z)>9.31)))diffuseColor.rgb=mix(diffuseColor.rgb,surface,closeRoad*.877);
   else if(m==0){
    float wear=(1.-smoothstep(.038,.088,surface.r))*.74;
    diffuseColor.rgb=mix(diffuseColor.rgb,surface,closeRoad*(.092+.77*wear));
   }
  }
 }
 #endif
 if(m==7){
  float j=abs(mPos.z);
  float bay=abs(fract((j-2.07)/2.42)-.5)*2.42;
  float rowDistance=mPos.x< -49.?abs(mPos.x+53.91):abs(abs(mod(mPos.x+15.5,16.4)-8.2)-2.6);
  float falloff=max((bay-.643)*2.878,(rowDistance-1.621)*1.791);
  float occlusion=1.-smoothstep(-.19,.816,falloff);
  diffuseColor.rgb*=1.-occlusion*.859;
 }
 if(mPos.y<.172){
   float side=max(0.,abs(mPos.z)-1.12);
   float path=mPos.x-10.882;
   float welcome=exp(-.246*path*path-.023*side*side);
   float canopy=max(0.,abs(mod(mPos.x+15.5,16.4)-8.2)-3.864);
   float track=smoothstep(2.,6.,abs(mPos.z))*step(-47.,mPos.x)*step(mPos.x,-2.);
   float shadow=track*(1.-smoothstep(.0,2.354,canopy));
   diffuseColor.rgb*=1.-shadow*.213;
   totalEmissiveRadiance+=vec3(.966,.819,.617)*(.319*welcome+.032*shadow)*mNight;
 }
 `,
      )
  }
  return mat
}

// A projected sign on each elevation, and a free-standing pylon for both directions of travel.
function fascia(f: Yard, root: T.Group) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  function sign(x: number, y: number, z: number, width: number) {
    const h = width * 0.183
    const at = positions.length / 3
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      positions.push(...f.point(x + (a - 0.5) * width, y + (b - 0.5) * h, z))
      uv.push(a, b)
    }
    indices.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  f.place(14, 0, turn)
  sign(0, 6.377, 1.222, 15.486)
  for (const s of sides) {
    f.place(25.42, s * 39, s === 1 ? 0 : Math.PI)
    sign(0, 5.34, 0.174, 17.1)
  }
  for (const s of sides) {
    f.place(-60.5, 13, s === 1 ? 0.83 : -Math.PI + 0.83)
    f.box(0, 7.66, 0, 6.82, 1.415, 0.31, white)
    f.box(0, 6.81, 0, 6.85, 0.29, 0.315, green)
    sign(0, 7.66, 0.161, 6.71)
  }
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 376
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#fffcf5'
  ctx.fillRect(0, 0, 2048, 376)
  ctx.fillStyle = '#007e45'
  ctx.textBaseline = 'middle'
  ctx.font = '900 273px Arial Black, Arial, sans-serif'
  ctx.lineWidth = 7
  ctx.strokeStyle = '#007e45'
  ctx.fillText('MERCADONA', 407, 201, 1580)
  ctx.strokeText('MERCADONA', 407, 201, 1580)
  ctx.translate(207, 187)
  const disc = (x: number, y: number, r: number, c: string) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  disc(0, 0, 169, '#008547')
  disc(0, 0, 155, '#fffdf3')
  disc(0, 0, 146, '#e5a817')
  disc(0, 0, 138, '#fffdf3')
  ctx.lineWidth = 11
  ctx.strokeStyle = '#97591d'
  ctx.beginPath()
  ctx.arc(0, -10, 101, Math.PI, Math.PI * 2)
  ctx.stroke()
  for (const [x, y, r, c] of [
    [-65, -34, 33, '#f5ac14'],
    [-18, -57, 37, '#1c8b3e'],
    [56, -51, 38, '#f5ac14'],
    [3, -13, 36, '#d42d25'],
    [74, -6, 32, '#128044'],
  ] as const)
    disc(x, y, r, c)
  ctx.fillStyle = '#ab581b'
  ctx.beginPath()
  ctx.moveTo(-109, -4)
  ctx.lineTo(109, -4)
  ctx.lineTo(75, 86)
  ctx.lineTo(-75, 86)
  ctx.fill()
  ctx.fillStyle = '#ffa618'
  ctx.fillRect(-120, -11, 240, 20)
  for (let j = -3; j <= 3; j++) ctx.fillRect(j * 21 - 5, 18, 10, 57)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  root.add(new T.Mesh(g, new T.MeshBasicMaterial({ map, toneMapped: false })))
}

function supermarket(f: Yard, sign: Text, mobile: boolean) {
  f.place(14, 0, turn)
  f.box(0, 3.988, -21.5, 78, 7.96, 43, 0xe1e0d9, clad)
  f.box(0, 7.921, -21.5, 78.31, 0.27, 43.32, green)
  f.box(0, 7.72, -21.5, 78.25, 0.134, 43.29, black)
  f.box(0, 0.35, -21.5, 78.11, 0.61, 43.15, slate, clad)
  f.box(0, 6.131, 0.54, 17.46, 3.479, 1.22, white,clad)
  f.box(0, 6.377, 1.154, 15.787, 2.946, .114, white)
  f.box(0, 7.873, .746, 17.672, .054, 1.195, metal,steel)
  f.box(0, 4.798, 1.081, 15.948, .089, .336, slate,steel)
  f.box(0, 4.359, 2.38, 36, 0.37, 4.86, green)
  f.box(0, 4.123, 2.29, 35.81, 0.133, 4.75, 0xedece9,8)
  f.box(0,4.212,4.823,36.071,.048,.075,metal,steel)
  f.box(0,4.534,4.826,36.112,.073,.087,black,steel)
  f.box(0,4.087,4.654,35.88,.085,.134,0x29302f,steel)
  for(const s of sides){
    f.rod([s*17.796,.118,4.204],[s*17.796,4.082,4.204],.091,slate,steel,.091,10)
    f.box(s*17.796,.139,4.204,.282,.076,.287,metal,steel)
  }
  for(let i=-5;i<=5;i++)f.box(i*3.165,4.052,2.38,.066,.049,4.421,metal,steel)
  for (let j = -7; j <= 7; j++) f.box(j * 2.31, 4.033, 3.12, 1.064, 0.05, 0.22, white, luminaire)
  for (const s of sides) {
    f.box(11.5 * s, 2.22, 0.042, 12.95, 3.623, 0.145, 0x446368, glass)
    for (let i = 0; i < 9; i++) {
      const x = (5 + 1.62 * i) * s
      f.box(x, 2.16, 0.183, 0.095, 3.82, 0.14, black, steel)
      if (i < 8) {
        f.panel(x + 0.813 * s, 3.71, 0.13, 1.25, 0.042, white, luminaire)
        f.panel(x + 0.813 * s, 3.57, 0.132, 0.892, 0.034, white, luminaire)
      }
    }
    f.box(11.52 * s, 3.12, 0.154, 13, 0.092, 0.153, black)
    f.box(11.52 * s, 1.12, 0.154, 13, 0.182, 0.056, green)
    for (let i = 0; i < 4; i++) f.box((20 + i * 4.76) * s, 4, 0.162, 0.29, 7.54, 0.339, metal, steel)
    f.box(28.53 * s, 3.378, 0.125, 20.722, 0.52, 0.291, green)
    f.box(28.53 * s, 3.084, 0.13, 20.722, 0.073, 0.27, black)
    for (let j = 0; j < 16; j++) f.box((22.3 + j * 0.737) * s, 5.4, 0.155, 0.125, 2.81, 0.168, 0xa78962)
  }
  f.box(0, 1.98, 0.544, 10.05, 3.95, 1.13, slate)
  f.panel(0, 1.77, 1.132, 9.78, 3.33, 0x3f5157, glass)
  for (let i = -4; i <= 4; i++) f.box(i * 1.215, 1.816, 1.19, 0.075, 3.442, 0.101, metal, steel)
  f.box(0, 3.023, 1.18, 9.81, 0.116, 0.128, metal, steel)
  f.box(0, 1.26, 1.21, 9.81, 0.238, 0.079, green)
  for (const s of sides) {
    sign.add(f, 2.422 * s, 3.625, 1.204, 2.87, 0.55, s > 0 ? 'SALIDA' : 'ENTRADA', '#007943', '#ffffff')
    f.box(2.42 * s, 3.041, 1.283, 0.26, 0.12, 0.19, black)
  }
  sign.add(f, 0, 1.866, 1.265, 1.064, 0.264, '9:00 – 21:30', '#fffaf2', '#006938')
  f.box(0,1.866,1.247,1.107,.306,.026,black)
  f.box(0,.141,1.283,10.122,.048,.436,metal,steel)
  f.box(0,.144,1.664,9.81,.076,.613,0x252928,8)
  f.box(0,.187,1.175,9.872,.135,.124,metal,steel)
  for(const s of sides){
   for(const direction of sides) {
     const x=2.431*s+direction*.109
     f.box(x,1.589,1.274,.036,2.773,.027,black)
     f.rod([x,1.057,1.302],[x,1.616,1.302],.021,metal,steel)
   }
   for(let i=0;i<8;i++){
     const x=s*(5.816+1.62*i)
     f.box(x,.526,.161,1.59,.036,.158,metal,steel)
     f.box(x,2.021,.151,1.622,.043,.083,metal,steel)
     f.box(x,1.021,.165,1.622,.033,.081,white)
     if(!mobile){
      for(const y of [.5,2.016,3.151])f.box(x-.746*s,y,.259,.087,.067,.041,metal,steel)
     }
   }
   f.box(s*11.492,.264,.17,12.964,.323,.224,slate,clad)
   f.box(s*11.492,.457,.176,12.956,.056,.286,metal,steel)
   f.box(s*11.492,4.021,.124,12.961,.067,.189,black,steel)
   f.rod([s*4.766,.114,1.543],[s*4.766,2.984,1.543],.073,metal,steel,.073,10)
  }
  for (const s of sides) {
    f.place(25.42, s * 39, s === 1 ? 0 : Math.PI)
    f.box(0, 5.34, 0.054, 17.86, 3.36, 0.213, white)
    f.box(10.03 * s, 3.021, 0.096, 42.84, 0.481, 0.229, green)
  }
  f.place()
  for (let j = 0; j < 4; j++)
    for (const s of sides) {
      f.box(20 + j * 8, 8.205, s * 19.5, 7.712, 0.227, 33.3, 0x243b51, panels)
    }
  for (let j = 0; j < 8; j++) {
    const z = j * 8.46 - 29.99
    f.box(53.35, 8.731, z, 3.83, 1.48, 5.196, 0xb7bbba, clad)
    for (const x of [52.54, 54.24])
      for (const a of sides) {
        f.rod([x, 9.47, z + a * 1.21], [x, 9.57, z + a * 1.21], 0.723, slate, steel, 0.694, 12)
        if (!mobile)
          for (let k = -4; k <= 4; k++) f.box(x + k * 0.126, 9.583, z + a * 1.21, 0.027, 0.02, 1.18, metal)
      }
  }
  f.place(57, 0, -turn)
  for (const s of [-1, 0, 1]) {
    f.box(s * 8, 2.45, 0.132, 5.35, 4.71, 0.24, black)
    f.panel(s * 8, 2.53, 0.258, 4.911, 4.31, 0xb3b6b5, clad)
    for (let j = 0; j < 22; j++) f.box(s * 8, 0.707 + 0.175 * j, 0.278, 4.94, 0.014, 0.025, 0x78797a)
    for (const j of sides) f.box(s * 8 + 2.803 * j, 0.5, 0.317, 0.173, 0.946, 0.187, 0xf5c242)
  }
}

// Canopy columns follow the paired parking rows, with lighting on the central pedestrian route.
function carpark(f: Yard, sign: Text, mobile: boolean) {
  f.place()
  for (const [path, y, color] of aprons) f.ground(path, y, color, asphalt)
  f.box(10.98, 0.058, 0, 6.53, 0.1, 78.9, 0xcac8bb, clad)
  f.box(7.788, 0.064, 0, 0.117, 0.127, 78.932, 0xb1b1a9)
  f.box(-60.5, 3.414, 13, 0.866, 6.828, 2.117, green)
  f.place(-60.5, 13, turn)
  sign.add(f, 0, 4.811, 0.446, 1.752, 0.864, 'P  →', '#13548c', '#ffffff')
  f.place()
  for (const s of sides)
    for (const z of [3.7, 5.5, 19, 33]) {
      f.rod([8.76, 0.08, z * s], [8.76, 1.08, z * s], 0.119, black, steel, 0.117, 10)
      f.rod([8.76, 0.874, z * s], [8.76, 0.984, z * s], 0.123, 0xeccd42)
    }
  // Three bike stands.
  for (const z of [6.8, 8, 9.2]) {
    f.rod([9.84, 0.93, z], [11.28, 0.93, z], 0.036, metal, steel)
    for (const x of [9.84, 11.28]) f.rod([x, 0.111, z], [x, 0.93, z], 0.037, metal, steel)
  }
  for (let x = -59; x < 9; x += 1.17) {
    if ([-40.1, -23.7, -7.3].some((u) => Math.abs(u - x) < 0.59)) continue
    if (x > 7.72) continue
    f.ground([x - 0.31, -1.69, x + 0.31, -1.69, x + 0.31, 1.69, x - 0.31, 1.69], x < -53.6 ? .098 : .083, white, roadInk)
  }
  const rows = [-53.91, -42.7, -37.5, -26.3, -21.1, -9.9, -4.7]
  for (const [j, x] of rows.entries())
    for (const s of sides) {
      const n = s < 0 ? 14 : j === 6 ? 16 : 15
      for (let i = 0; i <= n; i++) {
        const z = s * (2.07 + i * 2.42)
        f.ground(
          [x - 2.45, z - 0.047, x + 2.45, z - 0.047, x + 2.45, z + 0.047, x - 2.45, z + 0.047],
          0.086,
          white, roadInk,
        )
        if (i === n) continue
        const mid = z + 1.21 * s
        if (j === 6 && i < 3) {
          f.ground(
            [x - 2.322, mid - 1.144, x + 2.322, mid - 1.144, x + 2.322, mid + 1.144, x - 2.322, mid + 1.144],
            0.078,
            green,
          )
          f.ground(
            [
              x - 0.856,
              mid - 0.134,
              x + 0.06,
              mid - 0.398,
              x - 0.071,
              mid - 0.119,
              x + 0.88,
              mid - 0.13,
              x - 0.261,
              mid + 0.456,
              x - 0.067,
              mid + 0.091,
              x - 0.856,
              mid + 0.233,
            ],
            0.091,
            white, roadInk,
          )
          const u = x - 2.257
          f.box(u, 0.856, mid, 0.336, 1.577, 0.573, white)
          f.box(u + 0.174, 1.163, mid, 0.073, 0.479, 0.445, black)
          f.box(u + 0.211, 1.291, mid, 0.027, 0.093, 0.306, green, luminaire)
          f.box(u,.161,mid,.493,.182,.711,metal,steel)
          f.box(u,1.624,mid,.347,.081,.588,green)
          f.box(u,1.684,mid,.329,.045,.583,slate,steel)
          f.box(u+.216,1.192,mid,.018,.037,.239,white)
          f.rod([u+.172,.948,mid],[u+.233,.948,mid],.084,black,0,.076,10)
          f.rod([u+.228,.948,mid],[u+.237,.948,mid],.047,slate,steel,.043,10)
          f.rod([u+.161,1.476,mid+.197],[u+.186,1.476,mid+.197],.028,0xdc2418,0,.027,8)
          f.place(u,mid,-turn)
          sign.add(f,0,1.47,.176,.282,.069,'P '+(i+1+(s>0?3:0))+' • VE','#026b4e','#f3f5ef')
          f.place()
          f.rod([u + 0.1, 1.188, mid + 0.31], [u + 0.221, 0.561, mid + 0.471], 0.032, black)
          f.rod([u + 0.221, 0.561, mid + 0.471], [u + 0.268, 0.969, mid + 0.166], 0.032, black)
        }
      }
    }
  for (const x of [-40.1, -23.7, -7.3])
    for (const s of sides) {
      f.rod([x, 0.067, s * 1.4], [x, 6.588, s * 1.4], 0.101, metal, steel, 0.056, 8)
      f.box(x, 6.532, s * 1.4, 1.711, 0.194, 0.345, black)
      for (const side of sides)
        f.box(x + side * 0.574, 6.428, s * 1.4, 0.514, 0.064, 0.273, white, luminaire)
      for (const z of [3, 11, 19, 27, 35]) {
        f.box(x, 1.511, z * s, 0.155, 2.96, 0.171, slate, steel)
        f.box(x, 2.942, z * s, 9.55, 0.195, 0.211, metal, steel)
        for (const side of sides)
          f.rod([x, 1.831, z * s], [x + 2.59 * side, 2.931, z * s], 0.073, metal, steel)
      }
      f.box(x, 3.118, 19.5 * s, 9.88, 0.17, 34.49, 0xd6d4c7,8)
      for(const side of sides){
        f.box(x+side*4.887,2.893,19.5*s,.13,.044,34.53,metal,steel)
        f.box(x+side*4.882,3.232,19.5*s,.177,.058,34.56,slate,steel)
        for(let i=0;i<4;i++){
          f.box(x+side*2.612,3.005,(7+i*8)*s,.228,.071,2.071,black)
          f.box(x+side*2.612,2.958,(7+i*8)*s,.167,.031,1.996,white,luminaire)
        }
      }
      for(let i=0;i<5;i++){
       const z=(3+i*8)*s
       f.rod([x,.082,z],[x,.361,z],.173,0xbfb9ad,clad,.162,8)
       f.box(x,.612,z,.178,.169,.185,0xf6c346)
       f.box(x,.801,z,.178,.114,.185,black)
      }
      f.box(x, 3.216, 19.5 * s, 9.67, 0.031, 34.26, 0x20344c, panels)
      for (const side of sides) f.box(x + side * 4.912, 3.06, 19.5 * s, 0.112, 0.314, 34.52, green)
    }
  for (const s of sides) {
    // Returns with nested wire shopping carts.
    f.place(10.73, 15 * s)
    f.box(0, 2.217, 0, 2.91, 0.145, 5.352, green)
    for (const side of sides) {
      for (const i of [-2.5, 0, 2.5]) f.box(side * 1.341, 1.183, i, 0.066, 2.154, 0.071, metal, steel)
      f.box(side * 1.341, 0.562, 0, 0.071, 0.061, 5.08, metal, steel)
    }
    for (const side of sides)
      for (let i = 0; i < 6; i++) {
        const x = side * 0.593,
          z = 1.285 - i * 0.61
        f.box(x, 1.027, z + 0.462, 0.696, 0.065, 0.066, green)
        f.box(x, 0.716, z, 0.588, 0.043, 0.921, metal, steel)
        for (const v of sides) {
          const xx = x + v * 0.283
          f.rod([xx, 0.21, z - 0.366], [xx, 1.032, z + 0.444], 0.021, metal, steel)
          f.box(xx, 0.244, z, 0.041, 0.067, 0.909, metal, steel)
          f.box(xx, 0.952, z, 0.034, 0.029, 0.955, metal, steel)
          if (i === 0 || !mobile)
            for (let k = -2; k < 3; k++) f.box(xx, 0.819, z + 0.184 * k, 0.017, 0.26, 0.016, metal, steel)
          if (!mobile || i === 0)
            f.rod([xx - 0.023, 0.171, z + 0.45], [xx + 0.022, 0.171, z + 0.45], 0.063, black)
        }
      }
  }
  f.place()
}

// Sheet-metal rings with a crown across the roof and the bonnet. The mould
// is shared by every space. Roof height, rake, paint, glazing and wheels
// vary per vehicle. Lighting is evaluated on the smooth stamped normals.
const axleHeight = .384, tyreRadius = .314
export const wheelBase = axleHeight - tyreRadius
export function hatch(mobile:boolean){
  const g=new Yard(), tyre=3, trim=4, blackwall=0x1b1d21
  type Pt=[number,number,number]
  const tau=Math.PI*2
  function vertex(p:Pt,normal:Pt,color:number,id:number){
    g.pos.push(...p)
    const v=1/(Math.hypot(...normal)||1)
    g.normal.push(normal[0]*v,normal[1]*v,normal[2]*v)
    g.material.push(id)
    g.ink.setHex(color)
    g.tone.push(g.ink.r,g.ink.g,g.ink.b)
  }
  function connect(n:number){
    const base=g.material.length-2*n
    for(let i=0;i<n;i++){
      const a=base+i,b=base+(i+1)%n
      g.ids.push(a,a+n,b,b,a+n,b+n)
    }
  }
  // [elevation, tail, nose, shoulder, corner radius, crown]
  const contour=[
    [.218,-1.964,1.936,.758,.31,0],
    [.265,-2.047,2.056,.851,.35,0],
    [.337,-2.108,2.117,.881,.346,0],
    [.453,-2.129,2.136,.891,.382,0],
    [.586,-2.074,2.12,.889,.417,0],
    [.736,-2.061,2.058,.923,.431,.031],
    [.815,-2.038,1.944,.905,.355,.053],
    [.874,-2.011,1.444,.867,.284,.03],
    [.944,-1.978,1.014,.834,.203,-.052],
    [1.035,-1.894,.864,.813,.206,-.042],
    [1.283,-1.651,.479,.744,.201,.008],
    [1.369,-1.52,.343,.691,.221,.042],
    [1.407,-1.438,.246,.623,.236,.05],
    [1.458,-1.214,.073,.484,.307,.021],
    [1.475,-.912,-.183,.147,.093,.009],
  ]
  const steps=mobile?2:4
  const bands=contour.map(([y,left,right,w,r,top])=>{
    const band:Pt[]=[]
    for(let corner=0;corner<4;corner++){
      const rear=corner===1||corner===2,s=corner<2?1:-1
      const x=rear?left+r:right-r
      for(let j=0;j<=steps;j++){
        const a=(corner+j/steps)*Math.PI*.5
        const z=s*(w-r)+r*Math.sin(a)
        band.push([x+r*Math.cos(a),y+top*(1-Math.abs(z/w)),z])
      }
      band.push(corner%2===0?[(left+right)*.5,y,s*w]:[rear?left:right,y+top,0])
    }
    return band
  })
  const n=bands[0].length
  for(const [j,band] of bands.entries()){
    for(const [i,p] of band.entries()){
      const a=band[(i+n-1)%n],b=band[(i+1)%n],u=bands[Math.max(j-1,0)][i],v=bands[Math.min(j+1,bands.length-1)][i]
      const dx=v[0]-u[0],dy=v[1]-u[1],dz=v[2]-u[2]
      const l=1/Math.hypot(p[0]-a[0],p[2]-a[2]),r=1/Math.hypot(p[0]-b[0],p[2]-b[2])
      const sx=(b[0]-p[0])*r+(p[0]-a[0])*l,sz=(b[2]-p[2])*r+(p[2]-a[2])*l
      vertex(p,[dy*sz,dz*sx-dx*sz,-dy*sx],white,1)
    }
    if(j)connect(n)
  }
  const cap=(bands.length-1)*n
  for(let i=1;i<n-1;i++)g.ids.push(0,i,i+1,cap,cap+i+1,cap+i)
  // Recessed rim and bevelled rubber shoulders. The face is a solid disc,
  // with the machined spokes, hub, rotor and brake caliper shaded in polar space.
  const sidesWheel=mobile?12:17
  for(const s of sides){
    for(const c of [-1.326,1.304]){
      const rings=[[.693,tyreRadius],[.899,tyreRadius],[.939,.29],[.942,.208],[.929,.197]]
      for(const [j,[z,r]] of rings.entries()){
        for(let i=0;i<sidesWheel;i++){
          const a=tau*i/sidesWheel-Math.PI/2,x=Math.cos(a),y=Math.sin(a)
          vertex([c+x*r,axleHeight+y*r,s*z],[x,y,s*[0,.23,1.37,5,20][j]],blackwall,tyre)
        }
        if(j)connect(sidesWheel)
      }
      const base=g.material.length-sidesWheel
      for(let i=1;i<sidesWheel-1;i++)g.ids.push(base,base+i,base+i+1)
    }
    g.rod([.727,1.01,.793*s],[.656,1.019,s*.968],.038,blackwall,0,.043,5)
    for(const [j,y] of [1.008,1.029,1.079,1.121].entries()){
      const r=[.52,1,.921,.25][j]
      for(let i=0;i<8;i++){
        const a=tau*i/8,x=Math.cos(a),z=Math.sin(a)
        vertex([.624+x*.091*r,y,s*.961+z*.125*r],[x,j-1.42,z],j<2?blackwall:white,trim)
      }
      if(j)connect(8)
    }
    g.box(.62,1.117,s*.962,.111,.019,.101,slate,trim)
  }
  return g.finish()
}

export function varnish(night:T.IUniform<number>,station=false){
  const m=new T.MeshStandardMaterial({roughness:.336,metalness:.18,vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=>station?'vega-estacion-parking':'vega-aparcamiento-3'
  m.onBeforeCompile=s=>{
    s.uniforms.mNight=night
    const both='varying vec3 car; varying vec3 localPark; varying float part; varying float family;\n'
    s.vertexShader=both+'attribute float coat;\n'+s.vertexShader
      .replace('#include <color_vertex>','#include <color_vertex>\nif(abs(coat-1.)>.1)vColor.rgb=color;')
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        car=position;
        part=coat;
        family=fract(instanceMatrix[3].z*.41435+instanceMatrix[3].x*.11962);
        float roof=smoothstep(.86,1.442,car.y);
        transformed.y+=roof*(family-.35)*.189;
        transformed.x+=roof*mix((family-.45)*.959,(family-.54)*.316,smoothstep(-1.51,-.161,car.x));
        localPark=(instanceMatrix*vec4(transformed,1.)).xyz;
      `)
    s.fragmentShader=both+`
    uniform float mNight;
    float stroke(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(d));}
    float softBox(vec2 p,vec2 size,float r,float aa){
      vec2 b=abs(p)-size+r;
      float d=min(max(b.x,b.y),0.)+length(max(b,0.))-r;
      return 1.-smoothstep(-aa,aa,d);
    }
    // Local reflection proxy for the three real parking canopies and the
    // storefront. It tracks the viewer without extra scene passes.
    vec3 deckReflection(vec3 ray){
      vec2 roof=localPark.xz+(3.067-localPark.y)*ray.xz/max(.015,ray.y);
      ${station?`
      float shade=step(.02,ray.y)*(1.-smoothstep(12.,14.,abs(roof.x)))*(1.-smoothstep(14.,16.,roof.y));
      vec3 sky=mix(vec3(.64,.756,.866),vec3(.212,.424,.694),smoothstep(.0,.89,ray.y));
      vec3 wall=mix(vec3(.46,.22,.07),vec3(.57,.53,.42),smoothstep(.05,.23,ray.y));
      float arch=1.-smoothstep(.72,.89,abs(mod(roof.x+1.85,3.7)-1.85));
      sky=mix(sky,mix(wall,vec3(.044,.067,.09),arch),shade);
      return mix(vec3(.085,.074,.061),sky,smoothstep(.00,.09,ray.y))*(1.-.86*mNight);
      `:`
      float span=min(abs(roof.x+7.3),min(abs(roof.x+23.7),abs(roof.x+40.1)));
      float canopy=step(.024,ray.y)*(1.-smoothstep(4.79,5.09,span))*
        smoothstep(2.,2.52,abs(roof.y))*(1.-smoothstep(36.42,37.14,abs(roof.y)));
      vec3 sky=mix(vec3(.64,.756,.866),vec3(.212,.424,.694),smoothstep(.0,.89,ray.y));
      float rib=abs(fract((roof.y+1.)*.125)-.5);
      sky=mix(sky,mix(vec3(.114,.129,.125),vec3(.025,.027,.028),1.-smoothstep(.011,.045,rib)),canopy);
      float stripe=step(.014,ray.y)*(1.-smoothstep(.12,.31,abs(span-4.93)))*step(abs(roof.y),37.);
      sky=mix(sky,vec3(.006,.191,.096),stripe);
      vec3 horizon=mix(vec3(.066,.065,.067),vec3(.025,.026,.031),smoothstep(-.29,.0,ray.y));
      float fence=sin(ray.x*35.+ray.z*18.+family)*.012;
      float storeDepth=(14.-localPark.x)/max(.001,ray.x);
      vec2 store=localPark.zy+storeDepth*ray.zy;
      float front=step(.02,ray.x)*(1.-smoothstep(37.,42.,abs(store.x)))*smoothstep(-.21,.26,store.y)*(1.-smoothstep(7.7,8.3,store.y));
      vec3 advert=mix(vec3(.171,.21,.206),vec3(.633,.603,.553),smoothstep(3.8,4.22,store.y));
      advert=mix(advert,vec3(.017,.218,.088),1.-smoothstep(.163,.412,abs(store.y-4.32)));
      sky=mix(sky,advert,front*(1.-canopy));
      vec3 environment=mix(horizon,sky,smoothstep(.025,.086,ray.y+fence));
      return environment*(1.-.86*mNight);
      `}
    }
    `+s.fragmentShader.replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     vec3 eye=normalize(vViewPosition);
     vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
     float fres=1.-clamp(dot(normal,eye),0.,1.);
     vec3 bounce=deckReflection(ray);
     float x=car.x,y=car.y,z=abs(car.z),u=abs(x);
     float aa=clamp(.65*length(fwidth(car)),.001,.031);
     float wheel=x>.0?1.304:-1.326;
     vec2 hub=vec2(x-wheel,y-.384);
     if(part<1.5){
       float arch=length(vec2(hub.x,max(hub.y,0.)));
       if(z>.669&&arch<.348)discard;
       float side=smoothstep(.714,.826,z);
       float tail=step(x,0.);
       float glassline=.932-.046*x;
       float cab=max(max(-1.723+(y-.94)*.796-x,x-(.964-(y-.91)*1.51)),max(glassline-y,y-1.349+.053*pow(min(1.,abs(x+.393)*.809),3.)));
       float end=mix(x-(.837-1.52*(y-1.01)),-x-(1.879-.971*(y-1.02)),tail);
       float front=max(max(z-(.728-.251*(y-.926)),-end-.016),max(.899+.061*tail-y,y-1.365));
       float outline=min(front,max(cab,.641-z));
       outline+=.036*smoothstep(.188,.246,abs(y-1.159))*smoothstep(.989,1.62,abs(x));
       float surround=1.-smoothstep(.012,.024+aa,outline);
       float post=stroke(x+.348+(y-1.15)*.126,.048,aa)*side;
       float glazing=(1.-smoothstep(-.017-aa,-.017+aa,outline))*(1.-post);
       vec3 shade=mix(vec3(.016,.023,.032),vec3(.078,.106,.128),smoothstep(.911,1.413,y));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.007,.009,.012),surround);
       diffuseColor.rgb=mix(diffuseColor.rgb,shade,glazing);
       diffuseColor.rgb*=1.-.34*(1.-smoothstep(.33,.63,y));
       float sill=(1.-smoothstep(.328,.353,y))*side;
       float lip=(1.-smoothstep(.361,.403,arch))*side;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.014,.017),max(sill,lip));
       float seam=min(abs(x+.358),min(abs(x-1.024-.183*(y-.917)),abs(x+1.184+.334*(.85-y))));
       float cut=stroke(seam,.004,aa)*side*step(.347,y)*step(y,glassline);
       float handle=softBox(vec2(min(abs(x+.992),abs(x+.176)),y-.788),vec2(.085,.014),.012,aa)*side;
       diffuseColor.rgb*=1.-.74*cut;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.367,.361,.362),handle);
       float shine=.054+.172*pow(fres,3.)+glazing*.147;
       vec3 through=-inverseTransformDirection(eye,viewMatrix);
       float seatX=abs(fract((x+through.x*.34)*1.023+.271)-.5);
       float headrest=softBox(vec2(seatX,y+through.y*.34-1.089),vec2(.127,.131),.068,aa+.038);
       diffuseColor.rgb*=1.-glazing*headrest*.647;
       float edgeLine=stroke(glassline-y-.039,.006,aa)*side*step(-1.736,x)*step(x,.937);
       diffuseColor.rgb+=edgeLine*.236;
       float shoulder=stroke(glassline-y-.154,.023,aa)*side;
       diffuseColor.rgb*=1.-.134*shoulder;
       totalEmissiveRadiance+=bounce*shine*(.4+.6*smoothstep(.318,.799,y));
       roughnessFactor=.231-.095*glazing;
       metalnessFactor=.334-.232*glazing;
       // Wrapped lamp clusters and diffuser, grille and front number plate.
       if(u>1.623){
         float band=y-(.684+.099*z+tail*.038);
         float along=clamp(z+1.56*max(0.,2.-u),0.,2.);
         float lamp=softBox(vec2(along-.651,band),vec2(.276,.083-.029*along),.039,aa);
         vec3 housing=mix(vec3(.041,.059,.079),vec3(.418,.005,.002),tail);
         float led=max(stroke(band+.018,.014,aa),stroke(along-.807,.022,aa));
         diffuseColor.rgb=mix(diffuseColor.rgb,housing,lamp);
         totalEmissiveRadiance+=lamp*(led*.62+.115)*mix(vec3(.82,.931,1.),vec3(.958,.012,.004),tail)*(.591+.3*mNight);
         float intake=softBox(vec2(z,y-.495),vec2(.598,.122),.085,aa)*(1.-tail);
         float grille=(1.-smoothstep(.003,.012+aa,abs(fract(y*47.)-.5)*.021));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008+.036*grille),intake);
         float plate=softBox(vec2(z,y-.516-tail*.042),vec2(.253,.054),.006,aa);
         vec3 enamel=mix(vec3(.785,.773,.741),vec3(.004,.045,.243),step(.212,car.z*mix(1.,-1.,tail)));
         // Fictional seven-segment registrations, stable per parked car.
         vec2 cell=vec2(car.z*mix(1.,-1.,tail)*19.+3.5,(y-.516-tail*.042)*13.);
         int digit=int(floor(mod(cell.x+floor(family*72.),10.)));
         int pattern=int[10](119,36,93,109,46,107,123,37,127,111)[digit];
         vec2 letter=vec2(fract(cell.x)-.5,cell.y);
         int strip=letter.y>.21?0:letter.y<-.21?6:abs(letter.y)<.047?3:(letter.y>0.?1:4)+(letter.x>0.?1:0);
         float ink=step(abs(letter.x),.318)*step(abs(letter.y),.315)*step(z,.185)*float((pattern>>strip)&1);
         ink*=strip==0||strip==3||strip==6?1.:step(.179,abs(letter.x));
         ink=mix(ink,.317*step(z,.181)*step(abs(cell.y),.293),smoothstep(.004,.015,aa));
         diffuseColor.rgb=mix(diffuseColor.rgb,enamel*(1.-ink*.871),plate);
         float skirt=softBox(vec2(z-.673,y-.403),vec2(.121,.052),.044,aa);
         diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.012),housing,.55),skirt);
         totalEmissiveRadiance+=skirt*led*housing*.176;
       }
     }else if(part>2.5&&part<3.5){
       float r=length(hub);
       float angle=atan(hub.y,hub.x+.00001)+family;
       float blades=floor(5.+family*3.);
       float spoke=abs(fract((angle+r*.963)*blades/6.2831853)-.5)*r;
       float aluminium=max(stroke(r-.199,.013,aa),max(1.-smoothstep(.046,.054,r),stroke(spoke-.010,.007,aa)));
       float rotor=.091+.037*sin(372.*r);
       float bolts=stroke(r-.034,.006,aa)*step(.312,cos(5.*angle));
       vec3 disc=mix(vec3(rotor),vec3(.033),step(.147,r));
       vec3 rimColor=mix(disc,vec3(.482,.512,.544),aluminium)*(1.-bolts*.837);
       float rim=1.-smoothstep(.204,.216+aa,r);
       float groove=stroke(r-.239,.002,aa)+stroke(r-.292,.003,aa);
       diffuseColor.rgb=mix(vec3(.019,.019,.021)*(1.-.32*groove),rimColor,rim);
       totalEmissiveRadiance+=(bounce*.133+vec3(.132,.149,.153)*(1.-.797*mNight))*aluminium*rim;
       metalnessFactor=.673*rim;
       roughnessFactor=.836-.568*rim;
     }else{
       roughnessFactor=.305;
       totalEmissiveRadiance+=bounce*.117;
     }
    `)
  }
  return m
}

function parked(f: Yard, root: T.Group, mobile: boolean,night:T.IUniform<number>) {
  // Reuse the collision entries for the placement, so there is no second layout to keep in sync.
  const positions = site.walls.filter((r) => r[2] === 4.18)
  const paint = [0xdad7d0, 0x75797c, 0x37373c, 0x93382a, 0x22505d, 0xc6c5bd, 0x77757b, 0x213449, 0xafa79b]
  const cars = new T.InstancedMesh(hatch(mobile), varnish(night), positions.length)
  const m = new T.Matrix4(),
    v = new T.Vector3(),
    c = new T.Color()
  for (const [i, [e, n]] of positions.entries()) {
    const x = e - site.center[0],
      z = site.center[1] - n
    m.makeRotationY((i % 3 === 0 ? Math.PI : 0) + f.random() * 0.045 - 0.023)
    m.scale(v.set(0.94 + f.random() * 0.087, 0.957 + f.random() * 0.091, 0.961 + f.random() * 0.055))
    const charging = Math.abs(x+4.7)<1 && Math.abs(z)<9.24
    const level = charging ? .083 : .071
    m.setPosition(x, level-wheelBase*v.y, z)
    cars.setMatrixAt(i, m)
    cars.setColorAt(i, c.setHex(paint[Math.floor(f.random() * paint.length)]))
    f.ground(
      [x-2.27,z-.741,x-1.71,z-1.04,x+1.71,z-1.04,x+2.27,z-.741,x+2.27,z+.741,x+1.71,z+1.04,x-1.71,z+1.04,x-2.27,z+.741],
      level, charging ? green : 0x595b5d, 7,
    )
  }
  cars.castShadow = cars.receiveShadow = true
  root.add(cars)
  return cars
}

export function mercadona(mobile: boolean, foliage: T.Texture,textures?:Textures): T.Group {
  const root = new T.Group(),
    f = new Yard(),
    sign = letters(),
    night = { value: 0 }
  root.name = 'Montijo · Mercadona · Carretera de la Puebla'
  supermarket(f, sign, mobile)
  fascia(f, root)
  carpark(f, sign, mobile)
  gradeLot(f, site.center[0] - 703200, 4308633 - site.center[1])
  const cars = parked(f, root, mobile,night)
  const trees = site.solids.filter((v) => v[2] === 0.16)
  const material = new T.MeshStandardMaterial({
    map: foliage,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.82,
    alphaTest: 0.32,
  })
  const geometry = crown(
    { x: -1, y: 0, z: 0, w: 1, d: 1, h: 1, foliage: 'orange', surface: 'plant', color: '#838543' },
    mobile,
  )
  const canopy = new T.InstancedMesh(geometry, material, trees.length)
  const m = new T.Matrix4(),
    v = new T.Vector3()
  for (const [i, [e, n]] of trees.entries()) {
    const x = e - site.center[0],
      z = site.center[1] - n,
      r = 2.61 + f.random() * 1.5
    f.box(x, 0.081, z, 1.783, 0.134, 1.797, 0xb5b39f)
    f.box(x, 0.141, z, 1.572, 0.036, 1.592, 0x604e3a)
    f.rod([x, 0.123, z], [x, 2.87, z], 0.157, 0x71503a, 0, 0.08, 7)
    m.makeRotationY(i * 2.45)
    m.scale(v.set(r, r * 0.935, r))
    m.setPosition(x, 3.19, z)
    canopy.setMatrixAt(i, m)
  }
  canopy.castShadow = canopy.receiveShadow = true
  root.add(canopy)
  sign.append(root)
  const shell = new T.Mesh(f.finish(), skins(night,textures?.paving))
  shell.castShadow = shell.receiveShadow = true
  root.add(shell)
  root.userData.tick = (_time: number, dusk: number) => {
    night.value = dusk
  }
  root.userData.dispose = () => {
    canopy.dispose()
    cars.dispose()
  }
  return root
}
