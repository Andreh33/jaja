import * as T from 'three';
import type { Part } from '../city';
import type { Front } from './facades';
import { oficinas, portales } from './oficinas';
import { Room, fittingsMaterial, ink, grain, paper, wood, glass, brushed, lamp, floor, weave } from './retail-room';
import { floorY } from './hogar-pisos';

const blue = 0x12375b, yellow = 0xffcd24, green = 0x174c3e;
const steel = 0x839399, brass = 0xc3a369, limestone = 0xe9e5d7;
const units = new Map<number, {
  key: keyof typeof oficinas; face: number; width: number; depth: number;
  trim: number; secondary: number; legend: string; desk: string; postal: boolean;
}>();
function unit(key: keyof typeof oficinas, width: number, depth: number,
  trim: number, secondary: number, legend: string, desk: string) {
  const { shell, face } = portales[key];
  if (shell !== undefined && face !== undefined)
    units.set(shell, { key, face, width, depth, trim, secondary, legend, desk, postal: key.startsWith('correos') });
}
// Public rooms are original interpretations. Sizes stay inside the narrowest
// part of each lot, including the shallow street wing on Virgen de Barbaño.
unit('correosMontijo', 12.6, 7.8, yellow, blue, 'CORREOS', 'Envíos y recogidas');
unit('correosPuebla', 9.4, 6.4, yellow, blue, 'CORREOS', 'Paquetería');
unit('policiaMontijo', 10, 7.4, blue, paper, 'POLICÍA LOCAL', 'Atención ciudadana');
unit('guardiaCivil', 9, 4.1, green, paper, 'GUARDIA CIVIL', 'Recepción');

export const oficinaDe = (shell?: number) => shell === undefined ? undefined : units.get(shell);
type Unit = NonNullable<ReturnType<typeof oficinaDe>>;

// Each location uses a single vertex-coloured mesh plus a small sign atlas.
// Only the interior uses the existing local bounce lighting.
export function acabadoExterior() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'vega-servicios-1';
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float coat; varying float vOfficeFinish;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOfficeFinish=coat;');
    shader.fragmentShader = 'varying float vOfficeFinish;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      if(vOfficeFinish==3.) {
        roughnessFactor=.37;
        metalnessFactor=.34;
      } else if(vOfficeFinish==4.) {
        totalEmissiveRadiance+=diffuseColor.rgb*1.14;
      } else if(vOfficeFinish==5.) {
        float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
        roughnessFactor=.19;
        diffuseColor.rgb+=vec3(.11,.17,.22)*grazing*grazing;
      }
    `);
  };
  return mat;
}

function salon(f: Front, u: Unit, mobile: boolean) {
  return new Room(f, u.width, u.depth, mobile, {
    trim: u.trim, face: u.secondary, wall: limestone, tile: paper, words: [u.legend, u.desk],
  });
}
function montaje(r: Room, u: Unit, within: boolean) {
  const group = new T.Group();
  group.name = (within ? 'Atención · ' : 'Fachada · ') + oficinas[u.key].name;
  group.position.set(r.f.x, within ? floorY : 0, r.f.z);
  group.rotation.y = r.f.yaw;
  const mesh = new T.Mesh(r.finish(), within ? fittingsMaterial(r) : acabadoExterior());
  mesh.receiveShadow = !within;
  mesh.castShadow = !within;
  group.add(mesh);
  const print = r.printMesh();
  if (print) group.add(print);
  return group;
}

export function fachadaOficina(f: Front, u: Unit, mobile: boolean) {
  const r = salon(f, u, mobile);
  const { trim, secondary, postal, legend, key } = u;
  const span = f.w - .14, half = span * .5, opening = f.threshold ?? .71;
  const height = Math.min(f.h - .1, 3.32);
  const field = key === 'guardiaCivil' ? 0xf3ebd8 : key === 'policiaMontijo' ? 0xc0ad98 : limestone;
  const count = half > 8 ? 3 : 2;
  const bay = (half - 1.18) / count;
  for (const sign of [-1, 1]) {
    const side = sign * (half + opening) * .5;
    r.box(side, height * .5, .03, half - opening, height, .06, field);
    r.box(side, .275, .07, half - opening, .55, .034, 0x807d75);
    r.box(sign * (opening + .047), 1.17, .082, .094, 2.34, .18, trim, brushed);
    for (let i=0; i<count; i++) {
      const x = sign * (1.18 + (i + .5) * bay);
      const w = bay - .47;
      r.box(x, 1.51, .096, w, 1.83, .09, 0x485152, brushed);
      r.panel(x, 1.51, .144, w - .12, 1.71, 0x475e69, glass);
      r.box(x, .575, .153, w + .1, .075, .19, 0xa59c8f);
      r.box(x, 1.51, .155, .044, 1.73, .036, steel, brushed);
      r.box(x, 2.05, .155, w, .054, .036, steel, brushed);
      if (postal) {
        r.panel(x, 1.06, .177, w - .09, .36, 0xbfcbd0);
        r.panel(x, 1.295, .177, w - .09, .062, trim);
      } else if (!mobile) {
        for (let k=1; k<12; k++)
          r.box(x + (k / 12 - .5) * w, 1.51, .19, .023, 1.78, .032, ink, brushed);
      }
    }
  }
  // The cut in the original facade remains open across its full width.
  r.box(0, 2.395, .067, opening * 2, .21, .134, ink);
  r.box(0, 2.425, .151, 1.1, .041, .047, paper, lamp);
  r.box(0, 2.855, .121, span, .732, .18, trim);
  r.box(0, 3.25, .143, span, .068, .325, steel, brushed);
  r.sign(0, 2.855, .218, 4.34, .625, legend, trim, secondary);
  if (postal) {
    // Letter drop, collection time card and a raised brass envelope.
    const x = -1.54;
    r.box(x, 1.052, .262, .628, .923, .297, yellow);
    r.box(x, 1.354, .413, .46, .062, .028, ink);
    r.box(x, 1.412, .433, .52, .044, .079, blue);
    r.sign(x, .912, .414, .44, .157, 'CARTAS', blue);
    for (const s of [-1, 1]) r.rod([-2.77+s*.312, 3.02, .226], [-2.77, 2.79, .226], .025, blue);
    r.box(-2.77, 2.848, .205, .71, .408, .032, brass);
  } else {
    for (let i=0; i<2; i++) for (let k=0; k<12; k++) {
      const x = (k - 5.5) * .16;
      const col = key === 'guardiaCivil' ? (i ? 0xba352e : 0xf7ce4d) : ((k+i)%2 ? paper : blue);
      for (const s of [-1, 1]) r.panel(s * 3.47 + x, 2.782 + i * .145, .214, .161, .145, col);
    }
  }
  if (f.h > 4.6) {
    const y = (f.h + 3.33) * .5;
    for (let i=-2; i<=2; i++) {
      const x = i * span / 5;
      r.box(x, y, .064, 1.58, 1.964, .131, 0xbeb9ac);
      r.panel(x, y, .131, 1.415, 1.793, 0x415767, glass);
      r.box(x, y, .156, .062, 1.815, .05, paper);
      r.box(x, y - .96, .163, 1.662, .072, .244, limestone);
      const blind = i % 2 === 0 ? .31 : .67;
      r.box(x, y + .898 - blind / 2, .184, 1.432, blind, .044, 0xd4cdc0);
      if (!mobile) for (let j=.04;j<blind;j+=.059)
        r.box(x, y + .898 - j, .209, 1.41, .011, .017, 0xa79e94);
    }
  }
  r.box(0, f.h - .097, .082, span, .15, .235, paper);
  return montaje(r, u, false);
}

export function interiorOficina(f: Front, u: Unit, mobile: boolean) {
  const { trim, width: w, depth: d, postal } = u;
  const r = salon(f, u, mobile);
  const parts: Part[] = [];
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  function solid(x: number, z: number, width: number, h: number, depth: number) {
    parts.push({ x: f.x + c*x + s*z, z: f.z - s*x + c*z, y: floorY + h*.5,
      w: width, h, d: depth, ry: f.yaw, color: '#b5ada4', surface: 'wood', fixed: true });
  }
  const h = r.height, half = w * .5;
  r.box(0, -.007, -d*.5, w, .022, d, 0xddd8cd, floor);
  r.box(0, h, -d*.5, w, .075, d, 0xf1ead9);
  r.box(0, h*.5, -d, w, h, .09, 0xe9e5d9);
  solid(0, -d, w, h, .09);
  for (const sign of [-1, 1]) {
    const side = half*sign;
    r.box(side, h*.5, -d*.5, .108, h, d, paper);
    solid(side, -d*.5, .108, h, d);
    r.box(side-sign*.057, .482, -d*.5, .041, .96, d, 0xc8b296, grain);
    r.box(side-sign*.07, .973, -d*.5, .042, .075, d, trim);
    for (let j=0; j<3; j++) {
      const z=-(.5+j)*d/3;
      r.box(sign*.24*w, h-.06, z, 1.64, .076, .36, steel, brushed);
      r.box(sign*.24*w, h-.102, z, 1.55, .015, .308, 0xfff8ec, lamp);
    }
  }
  const counter = -d + 1.48;
  r.box(0, .492, counter, 4.8, .97, .68, 0x987458, grain);
  r.box(0, .532, counter+.355, 4.77, .77, .036, trim);
  r.box(0, .997, counter, 4.93, .067, .795, 0xf0eee4);
  solid(0, counter, 4.93, 1.031, .795);
  r.sign(0, 2.062, -d+.075, 2.95, .424, u.desk, trim, u.secondary);
  for (const sign of [-1,1]) {
    const x = sign*1.164;
    r.box(x, 1.169, counter, .068, .29, .094, steel, brushed);
    r.box(x, 1.384, counter, .556, .349, .061, ink);
    r.box(x, 1.374, counter + .041, .206, .065, .027, 0x565e63);
    r.box(x - .5, 1.054, counter + .1, .31, .044, .24, 0xeeeeec);
    r.sign(x, .535, counter+.376, .378, .29, sign < 0 ? '01' : '02', u.secondary, trim);
    const rack = sign * (half-.76);
    r.box(rack, 1.076, -d+.29, 1.31, 2.148, .48, 0x555f60);
    solid(rack, -d+.29, 1.31, 2.148, .48);
    for (let j=0; j<5; j++) {
      r.box(rack, .096+j*.417, -d+.416, 1.32, .045, .35, steel, brushed);
      const n = postal ? 3 : 7;
      for (let i=0; i<n; i++) {
        const x = rack + (i-(n-1)*.5)*1.21/n;
        const height = postal ? .19+.14*r.random() : .34;
        const tint = postal ? (i%2 ? wood : 0xe2be90) : (j%2 ? 0x84998e : 0x5b6d84);
        r.box(x, .12+j*.417+height*.5, -d+.48, 1.15/n, height, .26, tint);
        if (!mobile) r.box(x,.12+j*.417+height*.61,-d+.613,.11,.058,.009,paper);
      }
    }
  }
  // Postal cage on castors, canvas mail sacks and weighing station.
  const bay = -half + .85;
  if(postal){
    r.box(.11,1.083,counter,.69,.106,.47,steel,brushed);
    r.box(.11,1.15,counter,.58,.04,.45,ink);
    r.box(.11,1.26,counter,.43,.18,.305,0xb87b4b,grain);
    r.box(.11,1.355,counter,.071,.016,.316,paper);
    for(const side of [-1,1]){
      const z=counter+side*.61;
      for(const offset of [-.38,.38]){
        r.box(bay+offset,.12,z,.086,.2,.17,ink);
        r.box(bay+offset,.91,z,.045,1.42,.045,steel,brushed);
      }
      for(let j=1;j<=5;j++)r.box(bay,.22+j*.278,z,.789,.021,.023,steel,brushed);
    }
    r.box(bay,.229,counter,.857,.077,1.31,ink);
    solid(bay,counter,.85,1.6,1.31);
    for(let i=0;i<2;i++){
      const z=counter-.301+i*.583;
      r.box(bay,.642,z,.658,.757,.522,0xb3986c,weave);
      r.box(bay,1.07,z,.53,.129,.428,0xc3ac86,weave);
      r.box(bay,1.16,z,.3,.071,.24,blue);
      r.box(bay,1.236,z,.41,.122,.318,0xc2ac8a,weave);
    }
    r.sign(bay,.653,counter+.571,.491,.21,'PUEBLA',blue,yellow);
    r.sign(-1.16,2.38,counter,.89,.23,'ENVÍOS',blue,yellow);
    r.sign(1.16,2.38,counter,.92,.23,'RECOGIDA',blue,yellow);
  }else{
    // Behind the desk, a tagged key cabinet and a map of the assigned bays.
    r.box(bay,1.237,counter,.97,2.47,.537,ink,brushed);
    r.box(bay,1.37,counter+.282,.882,1.849,.034,0x597379);
    for(let row=0;row<5;row++)for(let col=0;col<4;col++){
      const p=bay-.291+col*.197,h=2.06-row*.308;
      r.box(p,h,counter+.315,.04,.037,.048,brass);
      if((row*3+col)%3!==0){
        r.box(p,h-.068,counter+.348,.026,.148,.021,steel,brushed);
        r.box(p+.021,h-.144,counter+.359,.078,.09,.019,col%2?yellow:paper);
      }
    }
    solid(bay,counter,.99,2.47,.57);
    r.sign(bay,2.34,counter+.273,.88,.17,'LLAVES',blue,paper);
    r.sign(0,1.494,-d+.082,3.519,.336,'DEPÓSITO  ·  CTRA. TORREMAYOR',blue,paper);
    r.sign(0,.542,counter+.38,1.309,.309,'VEHÍCULOS',u.secondary,trim);
  }
  // A low bench and a ticket dispenser leave a straight aisle to both desks.
  const z = -d*.34, x = half-.66;
  r.box(x, .436, z, .491, .105, 1.67, blue, weave);
  r.box(x+.212, .702, z, .082, .522, 1.67, blue, weave);
  for (const side of [-1,1]) r.box(x, .203, z+side*.647, .332, .399, .079, steel, brushed);
  solid(x, z, .506, .968, 1.67);
  r.box(-2.01, .657, -.715, .441, 1.312, .336, trim);
  r.box(-2.01, 1.309, -.715, .537, .463, .35, ink);
  r.sign(-2.01, 1.316, -.536, .43, .241, 'TURNO', 0x3c6171);
  solid(-2.01, -.715, .54, 1.55, .36);
  return { group: montaje(r, u, true), parts };
}
