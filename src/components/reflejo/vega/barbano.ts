import * as T from 'three';
import { roadWear } from '../road-wear';
import type { Plaza } from './data';
import type { Place } from '../city';
import { civic, parishFurniture } from './barbano-civic';
import { Yard } from './puebla';
import { crown } from '../orchard';
import { giroBarbano, monolito, plazaPaving } from './barbano-suelo';

// PNOA Máxima Actualidad, ETRS89 29N, E709372 N4305593. The light-paved
// island runs 19.65° south of east. The IGN approach road passes on the
// north side. Four shells are replaced by the civic models.
// Planting and street furniture interpreted from the Diputación de Badajoz
// programme for Barbaño (26 Nov 2026) and Cuadernos de viaje, p. 170.
const angle = giroBarbano,
  c = Math.cos(angle),
  s = Math.sin(angle);
const at: [number, number] = [6172, 3040];
export const barbanoPlaces: Place[] = [
  {
    id: 'vega-barbano-ayuntamiento',
    name: 'Ayuntamiento de Barbaño',
    zone: 'Barbaño',
    x: 6178.31,
    z: 3035.54,
    yaw: -0.45,
    hint: 'Plaza de España, 1 · Torre del reloj',
  },
  {
    id: 'vega-barbano-iglesia',
    name: 'Parroquia de Nuestra Señora de Barbaño',
    zone: 'Barbaño',
    x: 6168.63,
    z: 3130.36,
    yaw: 2.793,
    hint: 'Calle Vasco Núñez · Plaza de la iglesia',
  },
  {
    id: 'vega-barbano-ermita',
    name: 'Ermita de Nuestra Señora de Barbaño',
    zone: 'Barbaño',
    x: 6352.35,
    z: 2855.23,
    yaw: -1.606,
    hint: 'Carretera de Barbaño · Santuario',
  },
  {
    id: 'vega-barbano-monumento',
    name: 'Monolito a los primeros pobladores',
    zone: 'Barbaño',
    x: 6184.7,
    z: 3036.9,
    yaw: -0.821,
    hint: 'Plaza de España · Barbaño',
  },
];
const world = (x: number, z: number): [number, number] => [at[0] + x * c - z * s, at[1] + z * c + x * s];
type Pair = [number, number];
const palms: Pair[] = [
  [11.04, -2.36],
  [10.98, 2.38],
];
const trees: Pair[] = [
  [-11.26, 0.22],
  [15.4, 15.2],
  [19.71, 15.32],
  [27.58, 15.47],
  [30.94, 15.5],
  [30.56, -4.18],
  [30.76, -0.28],
  [30.67, 5.51],
];
const seats: Pair[] = [
  [-7.72, -2.89],
  [-7.72, 2.89],
  [7.09, 2.89],
  [7.09, -2.89],
];
const lights: Pair[] = [
  [-9.93, -2.6],
  [9.1, 2.86],
];
const gardens: Pair[] = [
  [-8.75, -12.43],
  [-0.26, -12.52],
];
const solids: Plaza['solids'] = [
  [...at, 2.2, 0.56],
  ...[...palms, ...trees, ...lights].map(([x, z]): Plaza['solids'][number] => [...world(x, z), 0.19, 3.54]),
];
const walls: Plaza['walls'] = seats.map(([x, z]) => [...world(x, z), 1.85, 0.56, 0.89, -angle]);
walls.push([at[0] + monolito.x, at[1] + monolito.z, 1.128, 1.128, 3.196, -0.332]);
for (const [x, z] of gardens) walls.push([...world(x, z), 6.6, 1.8, 0.59, -angle]);
export const plazaBarbano: Plaza = { at, arrival: [6179.52, 3033.6, 2.49], solids, walls };
parishFurniture(plazaBarbano);

const iron = 0x304042,
  wood = 0x955d3b,
  granite = 0xbeb9ad,
  limestone = 0xe6dbca;
type Species = 'palm' | 'orange' | 'bush';
type Plant = [number, number, number, number, number, number, number];
const tau = Math.PI * 2;
function finish() {
  const dark = { value: 0 };
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83, side: T.DoubleSide });
  mat.userData.vegaPaving = true;
  mat.customProgramCacheKey = () => 'barbano-3';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.squareDark = dark;
    const header = 'varying vec3 squareSite;varying float squareCoat;\n';
    shader.vertexShader =
      header +
      'attribute float coat;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n squareSite=position; squareCoat=coat;',
      );
    shader.fragmentShader =
      roadWear + header +
      'uniform float squareDark;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 float layer=floor(squareCoat+.5);
 if(layer==1.||layer>=4.){
   vec2 q=squareSite.xz;
   vec2 delta=fwidth(q);
   float aa=length(delta)*.5+.0008;
   float lane=length(vec2(max(0.,abs(q.x)-9.18),q.y));
   vec2 fleck=floor(q*118.);
   vec3 grains=fract(fleck.xyx*vec3(.113,.173,.153));
   grains+=dot(grains,grains.yxz+25.711);
   float chip=fract((grains.x+grains.y)*grains.z);
   float fade=1.-smoothstep(.004,.012,aa);
   float closeUp=1.-smoothstep(.048,.29,aa);
   if(layer==5.){
     // Paint follows the two crossings in the aerial survey, without
     // putting a second surface across the slopes of the lane.
     float north=max(abs(q.x-(1.12-.45*(q.y+4.)))-1.34,abs(q.y+7.61)-3.36);
     float south=max(abs(q.x)-1.39,abs(q.y-7.19)-3.02);
     float stripes=abs(fract((q.y+7.61)/.93+.5)-.5)*.93-.224;
     float paint=1.-smoothstep(-aa,aa,max(min(north,south),stripes));
     float weather=sin(q.x*.68+cos(q.y*1.14))+cos(q.y*.91+sin(q.x*2.39))+.26*sin(q.x*4.8+q.y*9.471);
     float apron=1.-smoothstep(.17-aa,.17+aa,abs(lane-4.05));
     float streak=abs(abs(lane-7.13)-.84);
     float ruts=(1.-smoothstep(.04,.65,streak))*(1.-smoothstep(10.,17.,q.x));
     float joist=abs(fract(q.x*.9+.5)-.5);
     float slot=1.-smoothstep(.012-aa,.012+aa,joist);
     diffuseColor.rgb*=.866+.045*weather-.078*ruts-.257*(1.-smoothstep(.06,.68,lane-3.88))
           +apron*(.78-.38*slot*closeUp);
     float joins=min(min(length(q-vec2(-16.27,12.51)),length(q-vec2(-15.24,-7.89))),
             min(length(q-vec2(7.05,12.89)),length(q-vec2(25.1,-9.22))));
     diffuseColor.rgb=mix(vec3(.091,.091,.100),diffuseColor.rgb,smoothstep(3.21,6.83,joins));
     vec3 stencil=trafficPaint(vec3(.77,.74,.663),q);
     diffuseColor.rgb=mix(diffuseColor.rgb,stencil,paint*(.94-.12*ruts+.022*weather+.074*(chip-.5)*fade));
     vec2 raster=fract(q*vec2(7.7,8.3));
     vec2 noise=floor(q*vec2(7.7,8.3));
     float sand=fract(sin(dot(noise,vec2(5.589,86.21)))*3917.1);
     diffuseColor.rgb*=1.+fade*(chip-.5)*.43+(.126*sand-.063)*closeUp*sin(3.14159*raster.x)*sin(3.14159*raster.y);
     vec2 gully=abs(vec2(abs(q.x)-6.12,abs(q.y)-4.32));
     float grate=1.-smoothstep(-aa,aa,max(gully.x-.356,gully.y-.216));
     float bars=1.-smoothstep(.14-aa*14.,.14+aa*14.,abs(fract(q.x*14.+.5)-.5));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.058,.054)*(.89-bars*.73*closeUp),grate);
   }else{
     float curb=1.-smoothstep(.237-aa,.237+aa,abs(lane-3.88));
     if(layer==4.){
       float rim=1.-smoothstep(.085-aa,.085+aa,abs(lane-3.01));
       float brick=1.-smoothstep(.595-aa,.595+aa,max(abs(q.y),abs(q.x)-10.36));
       float trim=1.-smoothstep(.038-aa,.038+aa,abs(abs(q.y)-.704));
       float side=1.-smoothstep(.104-aa,.104+aa,max(abs(abs(q.x)-7.62),abs(abs(q.y)-1.891)-1.03));
       float sweep=1.-smoothstep(.303-aa,.303+aa,abs(abs(q.y)-3.278));
       float cut=1.-smoothstep(1.39-aa,1.39+aa,abs(q.x-(q.y<0.?1.12:0.)));
       vec2 studs=fract(q*16.+.5)-.5;
       float raised=(1.-smoothstep(.162,.24,length(studs)))*(1.-smoothstep(.012,.036,aa));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.435,.139,.081),max(rim,brick));
       diffuseColor.rgb*=1.-.5*trim*(1.-smoothstep(9.43,10.32,abs(q.x)))-.27*side-.25*curb;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.506,.284,.111)*(1.+raised*.42),sweep*cut);
       vec2 under=abs(abs(q)-vec2(q.x<0.?7.72:7.09,2.89));
       float shade=length(max(under-vec2(.77,.15),vec2(0.)));
       diffuseColor.rgb*=1.-.33*(1.-smoothstep(.02,.68,shade))-.24*(1.-smoothstep(.01,.28,abs(length(q)-2.94)));
     }
     if(layer==1.&&squareSite.y>.153&&squareSite.y<.156)
       diffuseColor.rgb*=1.-.41*(1.-smoothstep(.099-aa,.099+aa,abs(length(q)-2.713)));
     if(layer==6.){
       float seam=abs(q.y+11.59);
       float inset=1.-smoothstep(.139-aa,.139+aa,seam);
       float slabs=abs(fract(q.x*.992+.5)-.5);
       diffuseColor.rgb*=1.-inset*(.174+.173*(1.-smoothstep(.01-aa,.01+aa,slabs))*closeUp);
       float podium=max(abs(q.x-12.166),abs(q.y+10.281));
       diffuseColor.rgb*=.74+.26*smoothstep(1.33,1.97,podium);
     }
     vec2 p=q*vec2(1.72,3.44);
     if(layer==6.)p=q*2.52;
     else if(layer==7.||curb>.5)p=vec2(q.x+.52*q.y,squareSite.y)*1.32;
     vec2 a=fwidth(p)*.61+.0007;
     p.x+=.5*mod(floor(p.y),2.);
     vec2 edge=(1.-smoothstep(.011-a,.011+a,abs(fract(p+.5)-.5)))*(1.-smoothstep(.17,.5,a));
     float dust=fract(sin(dot(floor(p),vec2(12.991,79.121)))*2712.36);
     diffuseColor.rgb*=1.+(.118*dust-.059)*closeUp-.33*max(edge.x,edge.y)+fade*(chip-.5)*.235;
   }
 }
 if(layer==2.) totalEmissiveRadiance+=vec3(1.,.71,.42)*(.21+squareDark*2.9);
 if(layer==3.)diffuseColor.rgb*=.87+.09*sin(squareSite.y*128.+sin(squareSite.x*5.))+.07*sin(squareSite.x*73.634+squareSite.z*312.25);
 `,
      );
  };
  return { mat, dark };
}

export function barbano(mobile: boolean, foliage: T.Texture) {
  const group = new T.Group();
  group.name = 'Plaza de España · Barbaño';
  const yard = new Yard();
  const green: Record<Species, Plant[]> = { orange: [], palm: [], bush: [] };
  const post = (x: number, z: number, y: number, top: number, r: number, tone: number, R = r, k = 0, n = 8) =>
    yard.rod([x, y, z], [x, top, z], r, tone, k, R, n);
  const surface = (x: number, z: number, w: number, d: number, y: number, color: number, k = 1) =>
    yard.ground(
      [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2],
      y,
      color,
      k,
    );
  const hedge = (x: number, z: number, w: number, d: number) => {
    yard.box(x, 0.325, z, w, 0.466, d, 0x57713b);
    const count = Math.ceil(Math.max(w, d) / 0.69);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count - 0.5;
      green.bush.push([
        x + (w > d ? u * w : 0),
        0.44,
        z + (w > d ? 0 : u * d),
        0.87,
        0.69,
        0.79,
        yard.random() * tau,
      ]);
    }
  };
  plazaPaving(yard);
  post(0, 0, 0.105, 0.155, 2.96, granite, 2.96, 1, 48);
  post(0, 0, 0.155, 0.31, 2.41, limestone, 2.35, 1, 44);
  post(0, 0, 0.31, 0.324, 2.18, 0x846347, 2.18, 0, 42);
  // Sectioned granite coping, with mortar visible in the radial joints.
  for (let i = 0; i < 32; i++) {
    const point = (k: number, r: number, y: number): [number, number, number] => [
      Math.cos((k * tau) / 32) * r,
      y,
      Math.sin((k * tau) / 32) * r,
    ];
    const a = i + 0.015,
      b = i + 0.985;
    const stone = i % 3 === 0 ? 0xc1bba8 : i % 2 ? 0xd4cdbf : 0xcec4af;
    yard.quad(
      point(a, 2.17, 0.348),
      point(b, 2.17, 0.348),
      point(b, 2.377, 0.348),
      point(a, 2.377, 0.348),
      stone,
    );
    yard.quad(
      point(a, 2.377, 0.348),
      point(b, 2.377, 0.348),
      point(b, 2.377, 0.259),
      point(a, 2.377, 0.259),
      stone,
    );
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32;
    green.bush.push([Math.cos(a) * 1.78, 0.5, Math.sin(a) * 1.78, 0.84, 0.83, 0.88, a]);
  }
  post(0, 0, 0.324, 0.43, 0.98, 0xd3c6b3, 0.98, 1, 32);
  post(0, 0, 0.43, 0.81, 0.82, limestone, 0.55, 1, 32);
  post(0, 0, 0.81, 0.91, 0.59, granite, 0.59, 1, 32);
  for (const [x, z] of gardens) {
    surface(x, z, 6.6, 1.86, 0.119, 0x728244, 0);
    for (const sign of [-1, 1]) {
      hedge(x, z + sign * 0.69, 6.52, 0.38);
      hedge(x + sign * 3.07, z, 0.38, 1.12);
    }
  }
  for (const [x, z] of [
    [17.5, 15.4],
    [29, 15.4],
    [30.68, -2],
    [30.7, 5.7],
  ]) {
    const across = z > 12;
    surface(x, z, across ? 8.12 : 3.28, across ? 2.4 : 6.62, 0.103, 0x5e733f, 0);
  }
  for (const [x, z] of palms) {
    const h = 5.1 + yard.random() * 0.87;
    post(x, z, 0.095, 0.16, 0.76, granite, 0.76, 1, 20);
    post(x, z, 0.16, 0.165, 0.67, 0x745a3e, 0.67, 0, 20);
    post(x, z, 0.16, h, 0.23, 0x987357, 0.157, 3, 10);
    for (let j = 0; j < 20; j++) {
      const y = 0.16 + ((h - 0.16) * j) / 20;
      const r = 0.229 - j * 0.003;
      post(x, z, y, y + 0.121, r, 0x74513c, r + 0.042, 3, 9);
    }
    green.palm.push([x, h + 0.33, z, 5.2, 3.93, 5.6, x + z]);
  }
  for (const [x, z] of trees) {
    const h = 2.21 + yard.random() * 0.73;
    post(x, z, 0.095, 0.17, 0.625, granite, 0.625, 1, 18);
    post(x, z, 0.17, 0.18, 0.51, 0x694e37, 0.51, 0, 18);
    post(x, z, 0.18, h, 0.14, 0x765741, 0.077, 3);
    for (let k = 0; k < 4; k++) {
      const a = k * 2.4 + x;
      yard.rod(
        [x, h * 0.65, z],
        [x + Math.cos(a) * 0.67, h + 0.22, z + Math.sin(a) * 0.67],
        0.069,
        0x71503f,
        3,
        0.028,
      );
    }
    const w = 2.73 + yard.random() * 1.14;
    green.orange.push([x, h + 0.69, z, w, w * 0.84, w * 0.94, x]);
  }
  for (const [x, z] of seats) {
    yard.place(x, z, z > 0 ? Math.PI : 0);
    for (let i = 0; i < 5; i++) yard.box(0, 0.572, i * 0.113 - 0.22, 1.92, 0.041, 0.105, wood, 3);
    for (let i = 0; i < 3; i++) yard.box(0, 0.74 + i * 0.133, -0.22 - i * 0.02, 1.92, 0.115, 0.045, wood, 3);
    for (const sign of [-1, 1]) {
      const u = sign * 0.76;
      for (const depth of [-0.25, 0.25]) yard.box(u, 0.122, depth, 0.112, 0.025, 0.12, iron);
      for (let j = 0; j < 3; j++)
        yard.rod(
          [u, 0.74 + j * 0.133, -0.22 - j * 0.02],
          [u, 0.74 + j * 0.133, -0.189 - j * 0.02],
          0.012,
          0x4c4940,
        );
      yard.rod([u, 0.12, -0.25], [u, 1.07, -0.29], 0.024, iron);
      yard.rod([u, 0.115, 0.25], [u, 0.815, 0.18], 0.023, iron);
      yard.rod([u, 0.803, 0.21], [u, 0.818, -0.289], 0.021, iron);
      yard.rod([u, 0.51, 0.28], [u, 0.51, -0.25], 0.031, iron);
    }
  }
  yard.place();
  for (const [pole, z] of lights) {
    const x = pole;
    post(x, z, 0.098, 0.18, 0.211, iron, 0.188, 0, 12);
    post(x, z, 0.71, 0.786, 0.125, 0x313331, 0.097, 0, 12);
    post(x, z, 3.37, 3.44, 0.073, iron, 0.085, 0, 12);
    post(x, z, 0.1, 0.76, 0.158, iron, 0.092);
    post(x, z, 0.76, 3.57, 0.087, iron, 0.05);
    post(x, z, 3.54, 3.82, 0.095, iron, 0.018);
    for (const side of [-1, 1]) {
      const x = pole + side * 0.54;
      yard.rod([pole, 3.44, z], [x, 3.57, z], 0.044, iron);
      yard.rod([pole, 3.13, z], [x, 3.57, z], 0.027, iron);
      post(x, z, 3.57, 3.73, 0.056, iron, 0.219);
      post(x, z, 3.73, 4.12, 0.19, 0xffe6c6, 0.231, 2, 6);
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6;
        yard.rod(
          [x + Math.cos(a) * 0.19, 3.73, z + Math.sin(a) * 0.19],
          [x + Math.cos(a) * 0.232, 4.12, z + Math.sin(a) * 0.232],
          0.013,
          iron,
          0,
          0.013,
          4,
        );
      }
      post(x, z, 4.12, 4.32, 0.27, iron, 0.051);
      post(x, z, 4.32, 4.43, 0.05, iron, 0.011);
    }
  }
  const { mat, dark } = finish();
  const stone = new T.Mesh(yard.finish(), mat);
  stone.rotation.y = -angle;
  stone.castShadow = stone.receiveShadow = true;
  stone.name = 'Paseo de granito y bancos';
  group.add(stone);
  const leaf = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.91,
    map: foliage,
    alphaTest: 0.47,
    side: T.DoubleSide,
  });
  const matrix = new T.Matrix4(),
    vector = new T.Vector3();
  const meshes: T.InstancedMesh[] = [];
  for (const kind of ['palm', 'orange', 'bush'] as const) {
    const plants = green[kind];
    const geo = crown(
      { x: 1, y: 0, z: 0, w: 1, d: 1, h: 1, foliage: kind, surface: 'plant', color: '#958a67' },
      mobile || kind === 'bush',
    );
    const mesh = new T.InstancedMesh(geo, leaf, plants.length);
    mesh.name = kind;
    plants.forEach(([x, y, z, w, h, d, a], i) => {
      mesh.setMatrixAt(
        i,
        matrix
          .makeRotationY(a)
          .scale(vector.set(w, h, d))
          .setPosition(x, y, z),
      );
    });
    mesh.rotation.y = -angle;
    mesh.castShadow = kind !== 'bush' || !mobile;
    mesh.receiveShadow = true;
    group.add(mesh);
    meshes.push(mesh);
  }
  const civicScene = civic(group, at, mobile, foliage);
  group.userData.tick = (time: number, dusk: number) => {
    civicScene.tick(time, dusk);
    dark.value = dusk;
  };
  group.userData.dispose = () => {
    civicScene.dispose();
    meshes.forEach((mesh) => mesh.dispose());
  };
  return group;
}
