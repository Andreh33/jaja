import { paintBar, roadInk, roadWear } from '../road-wear';
import * as T from 'three';
import { crown } from '../orchard';
import { Yard, letters } from './puebla';

// Montijo, Campo de la Iglesia, ETRS89 / UTM 29N 706590 E 4309480 N.
// The axes of the temple are rotated relative to the cadastral grid.
const { cos, sin, PI, hypot } = Math;
const tau = 2 * PI,
  axis = -0.551,
  iron = 0x323336,
  bronze = 0x564f42,
  red = 0x9a583a,
  slate = 0x514342;
const wash = 0xd9c4a4,
  ash = 0xb6a48c,
  ivory = 0xeedbc0,
  sand = 0xc59d76;
const shade = 0x251d1c,
  oak = 0x744431,
  white = 0xf5ebd7;
const rubble = 1,
  clad = 2,
  tile = 3,
  brick = 4,
  lampglass = 5,
  slab = 6,
  bronzeCoat = 7;
const sides = [-1, 1];
type Point = [number, number, number];
type Labels = ReturnType<typeof letters>;

function temple(f: Yard, x = 0, z = 0, a = 0) {
  f.place(x * cos(axis) - z * sin(axis), x * sin(axis) + z * cos(axis), axis + a);
}

// Cob, mortar and regular granite courses follow the stonework in metres.
// Sampling in this coordinate frame keeps the courses continuous at corners.
function stonework(clock: T.IUniform<T.Vector2>) {
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.83 });
  mat.userData.vegaPaving = true;
  mat.customProgramCacheKey = () => 'vega-piedra-pedro-2';
  mat.onBeforeCompile = (s) => {
    const header = 'varying vec3 site; varying float coating; uniform vec2 pedroClock;\n';
    s.uniforms.pedroClock = clock;
    s.vertexShader =
      header +
      'attribute float coat;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n site=position;coating=coat;\n',
      );
    s.fragmentShader =
      header + roadWear +
      `
   float seed(vec2 x){
    vec3 b=fract(x.xyx*vec3(.1188,.1294,.1132));
    b+=dot(b,b.yzx+35.362);
    return fract((b.x+b.y)*b.z);
   }
   float chips(vec2 p){
    vec2 g=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(seed(g),seed(g+vec2(1.,0.)),u.x),mix(seed(g+vec2(0.,1.)),seed(g+vec2(1.)),u.x),u.y);
   }
   float lineInStone(vec2 q,float thick){
    vec2 w=.001+.72*fwidth(q);
    vec2 d=abs(fract(q+.5)-.5);
    vec2 field=(1.-smoothstep(vec2(thick)-w,vec2(thick)+w,d))*(1.-smoothstep(.096,.39,w));
    return max(field.x,field.y);
   }
  ` +
      s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
   #include <normal_fragment_begin>
   vec3 norm=inverseTransformDirection(normal,viewMatrix);
   bool upper=abs(norm.y)>.82;
   vec2 wall=upper?site.xz:vec2(dot(site.xz,normalize(vec2(norm.z,-norm.x)+.0001)),site.y);
   int stone=int(coating+.5);
   if(stone==${roadInk})diffuseColor.rgb=trafficPaint(diffuseColor.rgb,site.xz);
   float erosion=chips(wall*1.65);
   float grain=chips(wall*34.);
   float pit=chips(wall*9.61);
   if(stone==1){
    vec2 uv=wall*vec2(3.69,4.01)+.27*vec2(grain,pit)+.38*vec2(erosion,chips(wall*2.7));
    vec2 id=floor(uv);
    float d=1.41;
    float material=.38;
    for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
     vec2 cell=id+vec2(float(i),float(j));
     vec2 center=cell+.19+.62*vec2(seed(cell),seed(cell+.28));
     vec2 del=abs(uv-center); float h=mix(length(del),max(del.x,del.y),.72*seed(cell+.183))*(.82+.64*seed(cell+.63));
     if(h<d){d=h;material=seed(cell-.72);}
    }
    float amount=1.-smoothstep(.163,.341,d-.072*pit-.043*grain);
    float old=smoothstep(.22,.79,erosion*.43+chips(wall*.319)*.411+chips(wall*3.67)*.27);
    float feature=amount*old*(1.-smoothstep(.24,1.08,fwidth(uv.x)));
    diffuseColor.rgb*=.79+.237*grain+.172*pit+.095*erosion;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.071,.056)+material*vec3(.36,.265,.194),feature*.69);
    diffuseColor.rgb*=1.-.149*chips(vec2(wall.x*6.12,wall.y*.26))-.19*feature*grain;
   }
   if(stone==2||stone==4||stone==6){
    vec2 q=wall;
    if(stone==6)q=vec2(dot(site.xz,vec2(.852,-.524)),dot(site.xz,vec2(.524,.852)))/.854;
    else{
     q/=stone==2?vec2(.738,.359):vec2(.247,.066);
     q.x+=.5*mod(floor(q.y),2.);
    }
    float bead=lineInStone(q,stone==4?.075:.013);
    float tone=seed(floor(q));
    diffuseColor.rgb*=.764+.16*grain+.101*pit+.153*tone;
    if(stone==4)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.367,.279),bead*.59);
    else diffuseColor.rgb*=1.-.197*bead;
    if(stone==6){
     float band=lineInStone(q*.25,.015);
     diffuseColor.rgb*=1.-.148*band;
    }
   }
   if(stone==3){
    vec2 q=site.xz*vec2(4.1,3.54);
    float ridges=cos(q.y*6.283)*(1.-smoothstep(.18,.67,fwidth(q.y)));
    diffuseColor.rgb*=.86+.25*seed(floor(q))+.17*ridges-.21*lineInStone(q,.072);
   }
   if(stone==5)totalEmissiveRadiance+=vec3(1.,.632,.321)*(.175+2.35*pedroClock.y);
   if(stone==7){metalnessFactor=.473;roughnessFactor=.44;}
   if(stone==1||stone==2||stone==4){
    diffuseColor.rgb*=1.-.228*(1.-smoothstep(.012,.35+.53*erosion,site.y));
    totalEmissiveRadiance+=vec3(1.,.732,.424)*.082*pedroClock.y*smoothstep(.8,8.,site.y)*(1.-smoothstep(22.,36.,site.y))*diffuseColor.rgb;
   }
  `,
      );
  };
  return mat;
}

function sphere(f: Yard, x: number, y: number, z: number, r: number, col: number, l = bronzeCoat) {
  let prev = 0.001;
  for (let j = 0; j < 5; j++) {
    const a = (PI * j) / 5,
      b = (PI * (j + 1)) / 5;
    const w = Math.max(0.001, r * sin(b));
    f.rod([x, y - r * cos(a), z], [x, y - r * cos(b), z], prev, col, l, w, 7);
    prev = w;
  }
}

function relief(f: Yard, x: number, y: number, z: number, r: number) {
  // Two small rampant lions and a quartered roundel over the west door.
  const link = (u: number, v: number, p: number, q: number, w: number) =>
    f.rod([x + r * u, y + r * v, z], [x + r * p, y + r * q, z], w * r, white, clad, w * r * 0.75, 6);
  f.rod([x, y, z - 0.067], [x, y, z + 0.013], 0.38 * r, white, clad, 0.359 * r, 17);
  f.rod([x, y, z + 0.012], [x, y, z + 0.059], 0.321 * r, ash, clad, 0.311 * r, 17);
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    sphere(f, x + 0.37 * r * cos(a), y + 0.37 * r * sin(a), z + 0.025, 0.07 * r, ivory);
  }
  f.box(x, y, z + 0.081, 0.629 * r, 0.039, 0.037, white);
  f.box(x, y, z + 0.081, 0.038, 0.612 * r, 0.037, white);
  for (const d of sides) {
    link(0.83 * d, -0.429, 0.68 * d, -0.123, 0.118);
    link(0.73 * d, -0.202, 0.419 * d, 0.014, 0.058);
    link(0.76 * d, -0.269, 0.39 * d, -0.396, 0.065);
    link(0.784 * d, -0.351, 1.041 * d, -0.376, 0.093);
    link(1.04 * d, -0.376, 1.121 * d, -0.59, 0.055);
    link(0.88 * d, -0.346, 1.11 * d, -0.179, 0.036);
    link(1.11 * d, -0.179, 0.987 * d, -0.024, 0.027);
    sphere(f, x + 0.634 * r * d, y - 0.091 * r, z + 0.04, r * 0.116, white, clad);
  }
}

// Carved voussoirs, individual planks and the iron studs are geometry rather
// than photographs. Local +Z points into the forecourt.
function entrance(f: Yard, mobile: boolean, west: boolean) {
  const rad = west ? 0.987 : 1.209,
    lintel = west ? 2.81 : 3.191;
  f.panel(0, lintel * 0.51, 0.091, rad * 2.08, lintel, shade);
  f.arch(0, lintel, 0.09, rad * 2.08, rad * 1.04, -rad * 1.04, shade);
  const n = west ? 12 : 14;
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5 - n * 0.5) * rad * 1.984) / n;
    const h = lintel + Math.sqrt(rad * rad - x * x);
    const board = west ? (j % 2 ? 0x845032 : 0x78442a) : j % 2 ? 0x632f21 : 0x6a3828;
    f.panel(x, 0.063 + h * 0.5, 0.108, (rad * 1.938) / n, h, board);
    for (let y = 0.46; y < h - 0.078; y += 0.447) {
      f.quad(
        [x - 0.056, y, 0.119],
        [x, y - 0.054, 0.119],
        [x + 0.056, y, 0.119],
        [x, y + 0.054, 0.119],
        0x3f3028,
        bronzeCoat,
      );
      if (!mobile) f.rod([x, y, 0.121], [x, y, 0.151], 0.024, 0x776351, bronzeCoat, 0.011, 4);
    }
  }
  f.box(0, lintel * 0.5, 0.13, 0.033, lintel, 0.064, oak);
  f.panel(0.251, 1.103, 0.151, 0.117, 0.218, bronze);
  f.rod([0.241, 1.11, 0.135], [0.241, 1.11, 0.256], 0.044, iron, bronzeCoat);
  f.rod([0.241, 1.162, 0.24], [0.241, 1.042, 0.24], 0.021, iron, bronzeCoat);
  const stone = west ? ash : 0xd9b28a;
  const at = (a: number, r: number, d: number): Point => [r * cos(a), lintel + r * sin(a), d];
  for (const d of sides) {
    const u = (rad + 0.334) * d;
    f.box(u, lintel * 0.5, 0.167, 0.671, lintel, 0.379, stone, clad);
  }
  for (let j = 0; j < 21; j++) {
    const a = (j * PI) / 21,
      b = ((j + 0.987) * PI) / 21;
    const r = rad + 0.62;
    f.quad(
      at(a, rad, 0.354),
      at(a, r, 0.354),
      at(b, r, 0.354),
      at(b, rad, 0.354),
      j % 3 === 0 ? 0xc7aa8a : stone,
    );
    if (west)
      f.quad(
        at(a, r, 0.148),
        at(a, r + 0.301, 0.148),
        at(b, r + 0.301, 0.148),
        at(b, r, 0.148),
        j % 2 ? ash : 0xa48d73,
      );
  }
  for (const [delta, w, d] of [
    [0.021, 0.067, 0.381],
    [0.132, 0.073, 0.412],
    [0.258, 0.049, 0.401],
    [0.411, 0.089, 0.415],
    [0.562, 0.067, 0.387],
  ]) {
    f.arch(0, lintel, d, (rad + delta) * 2, rad + delta, w, stone, clad);
    for (const s of sides)
      f.box((rad + delta + w * 0.5) * s, lintel * 0.5, d - 0.046, w, lintel, 0.107, stone, clad);
  }
  if (west) {
    for (const d of sides) {
      for (const [u, v] of [
        [2.425, 0.165],
        [2.537, 0.193],
        [2.615, 0.101],
      ]) {
        const l = 2.442;
        const h = lintel + 2.037 + (2.615 - u);
        f.box(d * u, (l + h) * 0.5, v, 0.098, h - l, 0.088, ash);
        f.box(d * (u - 0.697), h, v, 1.482, 0.108, 0.096, ash);
        f.box(d * (u - 1.383), h + 0.481, v, 0.109, 0.985, 0.096, ash);
        f.rod([d * (u - 1.383), h + 0.96, v], [0, h + 1.994, v], 0.071, ash, clad);
      }
      f.rod([d * 2.524, 2.214, 0.127], [d * 2.524, 2.614, 0.127], 0.101, ash, clad, 0.279, 8);
      f.rod([d * 1.735, 4.161, 0.116], [d * 1.735, 4.161, 0.208], 0.171, ivory, clad, 0.152, 12);
      sphere(f, d * 1.735, 4.161, 0.217, 0.078, ash, clad);
    }
    relief(f, 0, 5.574, 0.244, 1.007);
  } else {
    for (const d of sides) {
      for (const t of [1.907, 2.737]) {
        const x = t * d;
        f.box(x, 0.83, 0.278, 0.542, 1.66, 0.645, stone, clad);
        for (const h of [0.147, 0.244, 1.327, 1.498, 1.622, 4.972, 5.571, 5.694]) {
          f.box(x, h, 0.293, h > 5 ? 0.674 : 0.627, 0.097, 0.695, stone);
        }
        f.rod([x, 1.64, 0.426], [x, 4.961, 0.426], 0.181, stone, clad, 0.148, 11);
        f.rod([x, 4.948, 0.426], [x, 5.581, 0.426], 0.157, stone, clad, 0.293, 9);
      }
      sphere(f, d * 2.321, 6.617, 0.263, 0.193, stone, clad);
      f.box(d * 2.315, 6.162, 0.238, 1.069, 0.183, 0.514, stone);
      f.rod([d * 2.317, 6.243, 0.25], [d * 2.317, 6.561, 0.25], 0.429, stone, clad, 0.122, 8);
      f.rod([d * 3.264, 7.143, 0.286], [0, 8.094, 0.286], 0.119, ash, clad);
    }
    f.box(0, 5.462, 0.225, 5.613, 0.14, 0.399, stone);
    f.box(0, 5.646, 0.234, 5.967, 0.081, 0.459, stone);
    f.arch(0, 5.62, 0.31, 2.952, 1.18, 0.212, stone, clad);
    f.arch(0, 5.62, 0.338, 3.319, 1.357, 0.066, ivory);
    f.panel(0, 6.164, 0.289, 0.566, 0.571, 0x9c6b4d);
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 11;
      f.rod([0, 6.152, 0.328], [cos(a) * 0.265, 6.152 + 0.391 * sin(a), 0.324], 0.024, stone);
    }
    sphere(f, 0, 7.323, 0.318, 0.191, stone, clad);
    f.box(0, 0.162, 0.589, 4.021, 0.189, 1.306, ash, clad);
    f.box(0, 0.287, 0.375, 3.227, 0.136, 0.753, ash, clad);
  }
}

function timepiece(f: Yard, root: T.Group) {
  temple(f, -21.18, 4.168);
  const centre = f.point(0, 24.312, 0.368);
  f.rod([0, 24.312, -0.157], [0, 24.312, 0.205], 1.265, ash, clad, 1.214, 48);
  f.rod([0, 24.312, 0.203], [0, 24.312, 0.312], 1.177, iron, bronzeCoat, 1.164, 48);
  f.rod([0, 24.312, 0.312], [0, 24.312, 0.352], 1.091, white, 0, 1.093, 48);
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.071,
  });
  const face = new T.Mesh(new T.CircleGeometry(1.09, 56), mat);
  face.position.set(...centre);
  face.rotation.y = -axis;
  face.name = 'Reloj de la torre de San Pedro';
  root.add(face);
  const time = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  });
  let last = -1,
    check = -1;
  function tick(elapsed: number, dusk: number) {
    mat.emissiveIntensity = 0.093 + dusk * 0.614;
    if (check >= 0 && elapsed >= check && elapsed - check < 0.76) return;
    check = elapsed;
    const now = Date.now();
    const minute = Math.floor(now / 60000);
    if (minute === last || !ctx) return;
    last = minute;
    const [h, m] = time.format(now).split(':').map(Number);
    ctx.setTransform(1, 0, 0, 1, 256, 256);
    ctx.fillStyle = '#fffbec';
    ctx.fillRect(-256, -256, 512, 512);
    ctx.strokeStyle = ctx.fillStyle = '#1f2c39';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px Georgia, serif';
    for (let i = 0; i < 60; i++) {
      ctx.save();
      ctx.rotate((tau * i) / 60);
      if (i % 5 === 0)
        ctx.fillText(
          ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i / 5],
          0,
          -185,
          88,
        );
      ctx.fillRect(-1.6, -248, 3.2, i % 5 === 0 ? 24 : 12);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 224, 0, tau);
    ctx.lineWidth = 4;
    ctx.stroke();
    // Thin tail on the minute hand, broad, shorter hour hand.
    for (const [theta, l, w] of [
      [(m * tau) / 60, 211, 4],
      [(((h + m / 60) % 12) * tau) / 12, 132, 9],
    ]) {
      ctx.save();
      ctx.rotate(theta);
      ctx.beginPath();
      ctx.moveTo(-w * 0.8, 44);
      ctx.lineTo(-w, -l * 0.66);
      ctx.lineTo(-w * 1.47, -l * 0.79);
      ctx.lineTo(0, -l);
      ctx.lineTo(w * 1.47, -l * 0.79);
      ctx.lineTo(w, -l * 0.66);
      ctx.lineTo(w * 0.8, 44);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, tau);
    ctx.fill();
    map.needsUpdate = true;
  }
  tick(0, 0);
  return tick;
}

// Recessed paired arches, open underneath. The lintel consists of two
// curved cheeks so that a view from below has a real intrados.
function belfry(f: Yard, side: number, mobile: boolean) {
  temple(f, -21.18, 0.49, side * PI * 0.5);
  const d = 3.401,
    base = 25.382,
    spring = 28.225;
  for (const x of [-2.471, 0, 2.471]) {
    const width = x === 0 ? 0.752 : 1.886;
    f.box(x, 27.292, 3.019, width, 4.231, 0.811, wash, brick);
    for (const s of sides) {
      const u = x + s * (width * 0.5 - 0.124);
      f.box(u, 27.246, d + 0.073, 0.184, 4.147, 0.119, ash, clad);
      f.box(u, 29.241, d + 0.092, 0.311, 0.176, 0.198, wash, clad);
      f.box(u, 25.322, d + 0.08, 0.281, 0.199, 0.229, ivory);
    }
    f.box(x, 29.483, 3.125, width + 0.14, 0.119, 0.91, ivory, clad);
  }
  for (const s of sides) {
    const x = s * 1.019;
    const r = 0.661;
    for (let i = 0; i < 14; i++) {
      const a = (PI * i) / 14,
        b = (PI * (i + 1)) / 14;
      const arc = (a: number, z: number): Point => [x + cos(a) * r, spring + sin(a) * r, z];
      for (const z of [2.632, d]) {
        const p = arc(a, z),
          q = arc(b, z);
        f.quad(p, q, [q[0], 29.42, z], [p[0], 29.42, z], 0xc7ab8a, brick);
      }
      f.quad(arc(a, d), arc(a, 2.632), arc(b, 2.632), arc(b, d), 0x926f54, brick);
      const p = arc(a, d + 0.131),
        q = arc(b, d + 0.131);
      f.quad(
        p,
        q,
        [q[0] + cos(b) * 0.264, q[1] + sin(b) * 0.264, d + 0.14],
        [p[0] + cos(a) * 0.264, p[1] + sin(a) * 0.264, d + 0.14],
        i % 3 ? 0xab714c : 0x906045,
      );
    }
    f.box(x, base - 0.077, 3.013, 1.563, 0.137, 0.966, ash);
    if (side === 0 || (side === 1 && s === 1) || (side === 3 && s === -1)) {
      // Foundry profile, cast shoulder, sound bow, clapper and wooden yoke.
      f.box(x, 27.07, 3.111, 1.387, 0.12, 0.17, iron, bronzeCoat);
      f.box(x, 27.136, 3.11, 0.768, 0.312, 0.264, 0x44332a);
      for (const u of sides) {
        f.box(x + u * 0.247, 27.098, 3.102, 0.058, 0.607, 0.301, iron, bronzeCoat);
        f.box(x + u * 0.367, 27.297, 3.112, 0.144, 0.139, 0.362, 0x69543a, bronzeCoat);
      }
      const radius = side === 0 ? (s > 0 ? 1.08 : 0.994) : 0.93;
      let y = 25.85,
        w = 0.542;
      for (const [h, r] of [
        [0.06, 0.542],
        [0.077, 0.462],
        [0.13, 0.369],
        [0.277, 0.311],
        [0.231, 0.291],
        [0.078, 0.244],
        [0.047, 0.063],
        [0.136, 0.064],
      ]) {
        f.rod(
          [x, y, 3.121],
          [x, y + h * radius, 3.121],
          w * radius,
          0x5c6358,
          bronzeCoat,
          r * radius,
          mobile ? 9 : 16,
        );
        y += h * radius;
        w = r;
      }
      f.rod([x, 25.625, 3.121], [x, 25.853, 3.121], 0.056, iron, bronzeCoat);
      sphere(f, x, 25.654, 3.121, 0.089, bronze);
      for (const h of [0.121, 0.576, 0.637]) {
        const rad = h > 0.2 ? 0.337 : 0.498;
        f.rod(
          [x, 25.848 + h * radius, 3.121],
          [x, 25.863 + h * radius, 3.121],
          rad * radius,
          0x857347,
          bronzeCoat,
          rad * radius,
          13,
        );
      }
    }
  }
  for (const [i, w] of [6.8, 7.02, 7.35, 7.58].entries())
    f.box(0, 29.589 + i * 0.108, 3.185, w, 0.113, w - 6.137, ash, clad);
  for (let j = 0; j < 20; j++) {
    const l = -3.48 + 6.96 * (j / 20),
      r = l + 0.348;
    f.rod([l, 30.07, 3.464], [r, 30.474, 3.464], 0.041, red, brick, 0.047, 4);
    f.rod([l, 30.47, 3.464], [r, 30.071, 3.464], 0.041, red, brick, 0.047, 4);
  }
  f.box(0, 30.519, 3.459, 6.937, 0.106, 0.161, red, tile);
  for (const u of [-2.076, 1.93]) {
    f.box(u, 30.379, 3.415, 0.314, 0.738, 0.364, wash, clad);
    f.rod([u, 30.755, 3.415], [u, 31.222, 3.415], 0.235, ash, clad, 0.009, 4);
  }
}

function nest(f: Yard, z: number, mobile: boolean) {
  f.rod([3.185, 29.919, z], [3.166, 30.291, z], 0.711, 0x665136, 0, 0.888, 12);
  const count = mobile ? 32 : 84;
  for (let j = 0; j < count; j++) {
    const a = f.random() * tau,
      b = a + 0.811 + f.random();
    const r = 0.78 + 0.319 * f.random();
    const y = 30.31 - 0.446 * f.random();
    f.rod(
      [3.184 + r * cos(a), y, z + r * sin(a)],
      [3.18 + r * cos(b), y + 0.235 * (f.random() - 0.5), z + r * sin(b)],
      0.032,
      j % 2 ? 0x49332b : 0x886843,
      0,
      0.012,
      3,
    );
  }
}
function tower(f: Yard, mobile: boolean) {
  temple(f, -21.18, 0.49);
  f.box(0, 0.728, 0, 7.411, 1.38, 7.482, ash, clad);
  f.box(0, 4.925, 0, 7.311, 7.073, 7.327, 0xd7b794, rubble);
  f.box(0, 12.502, 0, 7.286, 8.107, 7.29, 0xcdb095, rubble);
  f.box(0, 19.829, 0, 7.277, 6.608, 7.283, 0xd5c0a3, brick);
  f.box(0, 24.211, 0, 6.833, 2.234, 6.833, 0xcab395, brick);
  f.box(0, 29.701, 0, 7.24, 0.473, 7.24, wash, clad);
  f.box(0, 30.004, 0, 7.53, 0.152, 7.53, red, tile);
  for (const y of [8.463, 16.528, 23.111]) {
    f.box(0, y - 0.111, 0, 7.398, 0.112, 7.415, 0x9b8068, clad);
    f.box(0, y, 0, 7.599, 0.125, 7.629, 0x716455, clad);
  }
  for (let side = 0; side < 4; side++) {
    temple(f, -21.18, 0.49, side * PI * 0.5);
    for (let j = 0; j < 39; j++) {
      const y = 1.599 + j * 0.379;
      for (const s of sides) {
        const len = 0.614 + f.random() * 0.953;
        const d = 3.672 - (j > 17 ? 0.018 : 0);
        f.panel(s * (3.653 - len / 2), y, d, len, 0.379, j % 3 ? 0xbfae92 : 0xc9b5a1, clad);
        if (!mobile && j % 3 === 0) f.panel(s * (1.55 + f.random()), y, d + 0.012, 0.071, 0.072, 0x746352);
      }
    }
    if (side === 0 || side === 2) {
      for (const y of [5.671, 10.06, 15.423, 21.224]) {
        f.box(0.517, y, 3.657, 0.719, 1.176, 0.126, ash, clad);
        f.panel(0.517, y, 3.732, 0.191, 0.812, shade);
        f.box(0.517, y - 0.483, 3.731, 0.762, 0.137, 0.268, ivory);
      }
      for (const x of [-1.22, 1.22]) f.panel(x, 19.748, 3.648, 0.245, 6.183, 0xc3ac8e, brick);
    }
    belfry(f, side, mobile);
  }
  temple(f, -21.18, 0.49);
  for (const s of sides) {
    f.box(s * 0.767, 30.861, 2.72, 0.498, 1.956, 0.457, wash, clad);
    f.box(s * 0.768, 31.618, 2.724, 0.711, 0.189, 0.618, ash, clad);
    f.rod([s * 0.767, 31.81, 2.723], [s * 0.767, 32.108, 2.723], 0.135, ash, clad, 0.018);
    nest(f, s * 3.026, mobile);
  }
  for (const z of [2.478, 2.703, 2.941]) f.arch(0, 31.414, z, 1.168, 0.531, 0.259, ash, clad);
  f.arch(0, 31.414, 2.961, 1.536, 0.724, 0.089, wash, clad);
  f.rod([0, 31.959, 2.658], [0, 32.899, 2.658], 0.029, iron);
  f.rod([-0.181, 32.58, 2.658], [0.181, 32.58, 2.658], 0.023, iron);
  temple(f, -24.873, 0.49, PI * 0.5);
  f.panel(0, 3.243, 0.023, 7.231, 6.12, 0xc3ab8d, clad);
  entrance(f, mobile, true);
}

function opening(f: Yard, x: number, y: number, d: number, w: number, h: number) {
  f.box(x, y, d, w + 0.28, h + 0.23, 0.112, ash, clad);
  f.panel(x, y, d + 0.067, w, h, shade);
  for (let i = 0; i < 7; i++) f.panel(x + w * (i * 0.15 - 0.45), y, d + 0.073, 0.023, h, iron, bronzeCoat);
  for (const v of [-0.37, -0.27, 0.26, 0.38]) f.panel(x, y + v * h, d + 0.077, w, 0.027, iron, bronzeCoat);
  f.box(x, y - h * 0.5 - 0.066, d + 0.096, w + 0.317, 0.132, 0.231, ash, clad);
}
function adjacent(f: Yard, sign: Labels) {
  temple(f);
  const sacristy = [
    -12.814, -12.458, -12.925, -7.656, -17.439, -7.53, -18.761, -8.319, -19.769, -7.214, -18.992, -6.454,
    -17.823, -3.447, -24.734, -3.128, -24.893, -11.653,
  ];
  f.prism(sacristy, 0, 6.17, wash, clad);
  temple(f, -24.811, -7.541, PI * 0.5);
  f.box(0, 0.487, 0, 8.643, 0.877, 0.282, ash, clad);
  f.box(0, 5.163, -0.009, 8.668, 0.159, 0.372, ivory);
  f.box(0, 6.143, -0.016, 8.652, 0.131, 0.34, ash);
  for (const s of sides) {
    opening(f, s * 2.661, 2.991, 0.233, 1.193, 1.971);
    f.rod([s * 4.162, 6.138, 0.061], [s * 4.162, 6.898, 0.061], 0.169, ash, clad, 0.021, 4);
    f.box(s * 1.106, 1.831, 0.168, 0.143, 3.523, 0.383, ivory, clad);
    f.rod([s * 1.287, 3.643, 0.133], [0, 4.871, 0.133], 0.139, ivory, clad);
  }
  f.panel(0, 1.516, 0.183, 1.788, 2.909, 0x513627);
  for (const s of sides)
    for (let y = 0; y < 4; y++) f.panel(0.426 * s, 0.487 + y * 0.68, 0.203, 0.794, 0.614, oak);
  f.box(0, 3.015, 0.207, 2.648, 0.192, 0.421, ash);
  f.arch(0, 3.104, 0.198, 1.789, 0.697, 0.147, ivory);
  f.rod([0, 6.166, -0.05], [0, 7.317, -0.05], 0.055, iron);
  f.box(0, 6.949, -0.046, 0.727, 0.099, 0.085, iron);
  sign.add(f, 1.614, 1.68, 0.275, 0.606, 0.374, 'PARROQUIA', '#ece4ca', '#594839', true);
  for (let j = 0; j < 16; j++) f.panel(-4.014 + j * 0.526, 5.436, 0.103, 0.232, 0.093, shade);
  temple(f);
  f.ground(sacristy, 6.182, slate, tile);
  f.quad(
    [-12.943, 6.496, -13.383],
    [6.649, 6.496, -13.543],
    [6.649, 9.886, -7.311],
    [-12.943, 9.886, -7.311],
    slate,
    tile,
  );
  for (const x of [-12.763, 6.562])
    f.quad([x, 6.361, -13.295], [x, 6.361, -7.257], [x, 9.884, -7.257], [x, 9.884, -7.271], sand, rubble);
  temple(f, -18.845, -12.033, PI - 0.067);
  f.box(0, 3.059, 0.024, 12.12, 6.124, 0.169, wash, clad);
  for (const x of [-3.772, 0, 3.772]) opening(f, x, 3.082, 0.126, 1.115, 1.842);
  f.box(0, 6.073, 0.087, 12.198, 0.209, 0.338, slate, tile);
  temple(f, -3.15, -13.279, PI - 0.005);
  f.box(0, 3.216, 0, 19.259, 6.423, 0.159, wash, clad);
  for (let i = -2; i <= 2; i++) opening(f, i * 3.573, 3.082, 0.112, 1.115, 1.842);
  f.box(0, 6.434, 0.096, 19.351, 0.18, 0.38, slate, tile);
}

function coping(f: Yard, width: number, height: number, mobile: boolean) {
  f.box(0, height - 0.41, 0.04, width + 0.091, 0.118, 0.282, 0x92745f, clad);
  f.box(0, height - 0.192, 0.088, width + 0.162, 0.284, 0.39, wash, clad);
  f.box(0, height + 0.027, 0.121, width + 0.237, 0.131, 0.561, ash, clad);
  f.box(0, height + 0.102, 0.147, width + 0.28, 0.068, 0.521, slate, tile);
  const n = Math.floor(width / 0.441);
  for (let i = 0; i < n; i++) {
    const x = width * ((i + 0.5) / n - 0.5);
    f.panel(x, height - 0.197, 0.29, 0.269, 0.116, 0x423432);
    if (!mobile)
      for (const d of sides) f.panel(x + d * 0.061, height - 0.197, 0.296, 0.016, 0.115, 0x886858);
  }
}
function rose(f: Yard, x: number, d: number) {
  f.rod([x, 8.925, d], [x, 8.925, d + 0.061], 0.906, wash, clad, 0.886, 28);
  f.rod([x, 8.925, d + 0.061], [x, 8.925, d + 0.093], 0.803, ivory, 0, 0.808, 28);
  f.rod([x, 8.925, d + 0.094], [x, 8.925, d + 0.119], 0.767, 0xa78362, rubble, 0.745, 28);
  f.rod([x, 8.735, d + 0.121], [x, 8.735, d + 0.145], 0.486, shade, 0, 0.476, 19);
  for (let i = -2; i <= 2; i++) {
    const h = Math.sqrt(0.45 ** 2 - (i * 0.15) ** 2);
    f.panel(x + i * 0.15, 8.735, d + 0.158, 0.032, 2 * h, bronze);
    f.panel(x, 8.735 + i * 0.15, d + 0.154, 2 * h, 0.032, bronze);
  }
}
function pier(f: Yard, x: number, z: number) {
  f.box(x, 6.751, z, 1.343, 13.418, 1.453, 0xb7a58d, clad);
  f.box(x, 0.881, z, 1.474, 1.687, 1.557, 0xaa957f, clad);
  f.box(x, 14.691, z - 0.159, 1.197, 2.733, 1.252, wash, clad);
  for (const [y, w, d] of [
    [1.638, 1.495, 1.616],
    [1.798, 1.442, 1.544],
    [13.415, 1.46, 1.54],
    [13.501, 1.354, 1.433],
    [15.758, 1.377, 1.488],
    [16.118, 1.49, 1.566],
  ]) {
    f.box(x, y, z - 0.063, w, 0.124, d, ash, clad);
  }
}
function nave(f: Yard, mobile: boolean) {
  temple(f);
  // Split at the two transept returns and at the chancel to preserve the
  // irregular footprint, rather than flattening the entire church to a box.
  const core = [
    27.852, -13.867, 28.899, 0.873, 35.202, 0.72, 35.993, 13.682, 33.724, 13.803, 33.606, 12.638, 7.357,
    12.19, 6.431, 7.278, -17.08, 6.974, -18.112, 7.794, -19.441, 6.672, -18.667, 5.717, -18.993, 3.803,
    -17.626, 3.68, -17.823, -3.447, -18.992, -6.454, -19.769, -7.214, -18.761, -8.319, -17.439, -7.53,
    -12.925, -7.656, -12.708, -13.262, 6.527, -13.355, 6.639, -14.015,
  ];
  f.prism(core, 0.024, 6.442, 0xc79974, rubble);
  const middle = [-17.683, -7.279, 7.003, -7.521, 6.779, 7.282, -17.189, 6.995];
  f.prism(middle, 6.421, 16.14, 0xcfaa82, rubble);
  f.box(-5.537, 15.95, -0.344, 24.392, 0.263, 14.375, sand, rubble);
  f.box(-5.531, 16.079, -0.34, 24.643, 0.188, 14.768, 0xb49577, clad);
  for (const s of sides) {
    const u = s * 7.616 - 0.327;
    f.quad(
      [-18.194, 16.159, u],
      [7.066, 16.159, u],
      [7.186, 19.127, -0.339],
      [-18.194, 19.127, -0.339],
      slate,
      tile,
    );
  }
  f.rod([-18.181, 19.115, -0.338], [7.382, 19.115, -0.338], 0.153, 0x6a4831, tile);
  // Gable fill inside the roof above the nave.
  for (const x of [-18.12, 6.98])
    f.quad([x, 16.079, -7.92], [x, 16.079, 7.251], [x, 19.15, -0.351], [x, 19.15, -0.361], sand, rubble);
  // The long south aisle is the public approach.
  temple(f, -5.336, 7.166, 0.013);
  f.box(0, 8.122, -0.169, 23.961, 16.012, 0.362, 0xcfaa82, rubble);
  f.box(0, 0.881, 0.053, 23.977, 1.606, 0.098, 0xead8b8, clad);
  coping(f, 23.961, 16.109, mobile);
  for (const x of [-9.129, 2.621]) pier(f, x, 0.507);
  rose(f, -3.38, 0.074);
  rose(f, 7.611, 0.074);
  f.panel(-3.38, 12.672, 0.041, 0.737, 2.318, shade);
  f.arch(-3.38, 13.796, 0.047, 0.737, 0.583, -0.366, shade);
  f.arch(-3.38, 13.796, 0.12, 0.781, 0.611, 0.218, ash);
  for (const s of sides) f.box(-3.38 + s * 0.452, 12.642, 0.094, 0.144, 2.396, 0.221, ash, clad);
  for (const i of [-1, 0, 1]) f.panel(-3.38 + i * 0.175, 12.719, 0.136, 0.024, 2.443, bronze);
  f.box(-3.38, 4.104, 0.134, 0.931, 4.947, 0.319, ash, clad);
  f.box(-3.38, 6.649, 0.158, 1.102, 0.317, 0.484, 0x968476, clad);
  // Worn marks and gnomon of the surviving vertical sundial.
  const sun = -6.813;
  f.panel(sun, 7.033, 0.058, 1.62, 1.121, 0xd4b68f, rubble);
  for (let j = -5; j <= 5; j++) {
    const a = j * 0.229;
    f.rod(
      [sun, 7.433, 0.072],
      [sun + sin(a) * 0.815, 7.431 - cos(a) * 0.863, 0.074],
      0.007,
      0x947b63,
      0,
      0.008,
      3,
    );
  }
  f.rod([sun, 7.428, 0.067], [sun, 6.982, 0.449], 0.015, bronze, bronzeCoat);
  temple(f, 2.28, 7.317, 0.013);
  f.box(0, 3.61, -0.006, 6.49, 7.094, 0.139, 0xdbb894, clad);
  f.quad(
    [-3.232, 7.14, 0.074],
    [3.226, 7.14, 0.074],
    [0.006, 8.145, 0.074],
    [-0.006, 8.145, 0.074],
    0xdbb894,
    clad,
  );
  entrance(f, mobile, false);
  temple(f);
  // Transverse roofs and lantern on the crossing.
  const east = [
    6.639, -14.015, 27.852, -13.867, 28.899, 0.873, 35.202, 0.72, 35.993, 13.682, 33.724, 13.803, 33.606,
    12.638, 7.357, 12.19, 6.431, 7.278,
  ];
  f.prism(east, 6.38, 14.56, 0xc5a17e, rubble);
  f.ground(east, 14.579, slate, tile);
  for (const [i, j] of [
    [0, 2],
    [2, 4],
    [4, 6],
    [6, 8],
    [10, 12],
    [12, 14],
    [14, 16],
  ]) {
    const a = east[i],
      b = east[i + 1],
      x = east[j],
      z = east[j + 1];
    const dist = hypot(a - x, b - z);
    temple(f, (a + x) / 2, (b + z) / 2, Math.atan2(b - z, a - x));
    f.box(0, 0.846, 0.022, dist, 1.577, 0.099, 0xe3cead, clad);
    coping(f, dist, 14.496, mobile);
    for (const s of sides) f.panel(s * (dist * 0.5 - 0.589), 7.844, 0.056, 1.149, 12.348, ash, clad);
    if (dist > 12) {
      opening(f, 0, 11.46, 0.083, 0.814, 1.927);
      opening(f, -3.121, 5.809, 0.083, 0.521, 1.034);
    }
  }
  temple(f, 16.455, -0.738);
  f.box(0, 16.102, 0, 14.699, 3.117, 14.502, 0xc6a37f, rubble);
  for (const [y, r] of [
    [17.107, 14.827],
    [17.372, 14.908],
    [17.547, 15.166],
    [17.718, 15.428],
  ]) {
    f.box(0, y, 0, r, 0.183, r, ash, clad);
  }
  for (let i = 0; i < 4; i++) {
    temple(f, 16.455, -0.738, i * PI * 0.5);
    f.quad([-7.826, 17.812, 7.826], [7.826, 17.812, 7.826], [0.011, 20.696, 0], [0, 20.696, 0], slate, tile);
    f.rod([7.838, 17.808, 7.838], [0, 20.729, 0], 0.118, 0x71583e, tile);
  }
  f.rod([0, 20.109, 0], [0, 20.519, 0], 1.406, ash, clad, 1.406, 8);
  f.rod([0, 20.521, 0], [0, 23.406, 0], 1.231, 0x302a27, clad, 1.231, 8);
  for (let i = 0; i < 8; i++) {
    temple(f, 16.455, -0.738, i * PI * 0.25);
    f.box(0, 21.916, 1.108, 0.353, 2.811, 0.548, ivory, clad);
    f.box(0, 22.949, 1.086, 0.461, 0.226, 0.642, white);
    f.arch(0.446, 22.525, 1.193, 0.486, 0.394, 0.174, ivory);
  }
  for (const [h, r, w] of [
    [23.34, 1.429, 1.429],
    [23.52, 1.432, 1.146],
    [23.929, 1.146, 0.669],
    [24.254, 0.679, 0.069],
  ]) {
    f.rod([0, h, 0], [0, h + 0.387, 0], r, ivory, clad, w, 8);
  }
  f.rod([0, 24.528, 0], [0, 25.461, 0], 0.034, iron);
  f.box(0, 25.155, 0, 0.48, 0.068, 0.071, iron);
  temple(f, -5.31, -7.595, PI);
  f.box(0, 11.247, -0.223, 23.658, 9.693, 0.614, sand, rubble);
  coping(f, 23.66, 16.12, mobile);
  for (const x of [-8.514, 2.904]) pier(f, x, 0.514);
  for (const x of [-3.261, 6.761]) opening(f, x, 12.68, 0.112, 0.914, 2.077);
}

const [grove, lights] = [
  [
    [-39, 17.4],
    [-34.8, 22.4],
    [-29.8, 27.9],
    [-26.3, 31.68],
    [-22.44, 36.1],
    [-15.53, 42.84],
    [-3.8, 39.86],
    [2.43, 35.27],
    [7.54, 31.57],
    [17.74, 24.69],
    [25.5, 19.04],
    [38.14, 1.8],
    [34.2, -19.05],
    [31.81, -25.23],
    [-40.2, -1.85],
    [-35.31, -5.95],
    [-30.94, -10.51],
    [-24.55, -17.29],
    [-18.4, -23.72],
    [-6.3, -36.52],
    [-2.2, -40.17],
    [2.4, -45.37],
    [6.5, -50.5],
    [11.3, -55.14],
    [17.02, -61.03],
  ],
  [
    [3.48, 17.51],
    [-25.51, 25.39],
    [20.7, 9.78],
    [-0.96, 34.34],
    [17.1, -58.72],
  ],
];
function lantern(f: Yard, x: number, z: number) {
  f.place(x, z);
  const stem = (y: number, h: number, r: number, end = r) =>
    f.rod([0, y, 0], [0, h, 0], r, iron, bronzeCoat, end, 8);
  stem(0.071, 0.353, 0.197, 0.16);
  stem(0.355, 1, 0.135, 0.09);
  stem(1, 1.127, 0.159, 0.094);
  stem(1.121, 3.825, 0.077, 0.054);
  stem(3.822, 3.926, 0.097, 0.083);
  for (const d of [0, 1, -1]) {
    const u = d * 0.556,
      y = d === 0 ? 4.238 : 3.88;
    if (d) {
      f.rod([0, 3.083, 0], [u, 3.352, 0], 0.038, iron, bronzeCoat);
      f.rod([0, 3.517, 0], [u, 3.411, 0], 0.033, iron, bronzeCoat);
      f.arch(u * 0.517, 3.382, 0, 0.346, 0.31, 0.043, iron, bronzeCoat);
    }
    f.rod([u, y - 0.542, 0], [u, y - 0.367, 0], 0.043, iron, bronzeCoat, 0.134);
    f.rod([u, y - 0.391, 0], [u, y + 0.119, 0], 0.137, 0xffedcb, lampglass, 0.219, 6);
    f.rod([u, y + 0.117, 0], [u, y + 0.328, 0], 0.267, iron, bronzeCoat, 0.037, 6);
    sphere(f, u, y + 0.345, 0, 0.046, iron);
    for (let j = 0; j < 6; j++) {
      const c = cos((j * tau) / 6),
        s = sin((j * tau) / 6);
      f.rod(
        [u + 0.138 * c, y - 0.391, 0.138 * s],
        [u + 0.221 * c, y + 0.126, 0.221 * s],
        0.011,
        iron,
        bronzeCoat,
        0.012,
        4,
      );
    }
  }
}
function terrace(f: Yard, ax: number, az: number, bx: number, bz: number, mobile: boolean) {
  const w = f.face(ax, az, bx, bz);
  f.box(0, 0.122, 0, w, 0.226, 0.312, 0x92755a, rubble);
  f.box(0, 0.249, 0, w + 0.022, 0.051, 0.343, red, tile);
  for (const y of [0.312, 0.739]) f.box(0, y, 0, w, 0.028, 0.028, iron, bronzeCoat);
  const n = Math.floor(w / (mobile ? 0.318 : 0.166));
  for (let j = 0; j <= n; j++) {
    const u = w * (j / n - 0.5);
    f.panel(u, 0.528, 0.007, 0.019, 0.437, iron, bronzeCoat);
    if (j % 8 === 0) f.box(u, 0.521, 0, 0.041, 0.528, 0.053, iron, bronzeCoat);
  }
  for (const s of sides) {
    const u = s * (w * 0.5 - 0.133);
    f.box(u, 0.449, 0, 0.423, 0.872, 0.443, ash, clad);
    f.rod([u, 0.895, 0], [u, 1.012, 0], 0.318, ash, clad, 0.162, 4);
  }
}
function park(f: Yard) {
  f.place();
  const asphalt = [
    -45.5, 8.52, -39.12, -4.37, 19.5, -63.96, 24.51, -61.61, 32.536, -31.37, 38.69, -22.94, 40.93, -10.07,
    30.59, -4.45, 17.704, -26.35, -14, -2.05, -28.82, 5.51,
  ];
  f.prism(asphalt, 0.009, 0.034, 0x756f69);
  const bays = (x: number, z: number, bx: number, bz: number, number: number) => {
    const w = f.face(x, z, bx, bz);
    for (let i = 0; i <= number; i++) {
      const u = w * (i / number - 0.5);
      f.box(u, 0.036, 0, 0.066, 0.005, 4.7, 0xd4cab3);
      if (i < number) f.box(u + (w / number) * 0.5, 0.037, -2.321, w / number, 0.005, 0.073, 0xe0d4c3);
    }
  };
  bays(-37.82, 0.21, -21.24, -16.71, 9);
  bays(-18.88, -19.67, -4.176, -35.011, 8);
  bays(-0.77, -37.34, 15.731, -54.835, 9);
  bays(27.063, -30.861, 30.682, -20.71, 4);
  bays(21.871, -59.843, 29.042, -35.641, 9);
}
function plaza(f: Yard, sign: Labels, mobile: boolean) {
  f.place();
  const path = [
    -43.9, 10.18, -41.142, 6.953, -25.23, 1.675, -20.985, -3.682, 16.546, -28.482, 21.746, -28.124, 27.772,
    -19.121, 34.644, -19.711, 40.338, -7.893, 40.894, 7.99, 36.371, 12.531, -10.033, 47.828, -13.503, 47.933,
    -42.834, 15.77,
  ];
  f.prism(path, 0.017, 0.07, 0xd2c3ad, slab);
  for (let i = 0; i < path.length; i += 2) {
    const j = (i + 2) % path.length;
    const w = f.face(path[i], path[i + 1], path[j], path[j + 1]);
    f.box(0, 0.068, 0.011, w, 0.024, 0.288, ash, clad);
  }
  for (const [x, z] of [
    [-13.029, 47.712],
    [-7.717, 45.61],
  ]) {
    f.place(x, z);
    f.rod([0, 0.041, 0], [0, 0.917, 0], 0.228, ash, clad, 0.193, 6);
  }
  terrace(f, -42.58, 15.46, -13.02, 47.73, mobile);
  terrace(f, -7.74, 45.61, 35.41, 12.58, mobile);
  f.place(-10.44, 46.94, -0.379);
  for (let i = 0; i < 4; i++)
    f.box(0, 0.063 - 0.009 * i, 0.1 + 0.36 * i, 4.54, 0.136 - 0.022 * i, 0.407, 0xbdb1a1, clad);
  f.place();
  // Broad pavement outside the theatre, ending at the two surveyed facades.
  f.prism(
    [
      -18.3, 52.92, -16.07, 53.01, -7.79, 58.625, 0.064, 65.407, -2.521, 72.803, -19.188, 63.121, -21.231,
      57.22,
    ],
    0.012,
    0.052,
    0xcebead,
    slab,
  );
  f.prism(
    [
      -30.161, 49.015, -26.258, 45.844, -21.233, 51.66, -19.31, 50.482, -16.473, 47.854, -23.741, 40.646,
      -30.783, 45.79,
    ],
    0.012,
    0.048,
    0xcac0ad,
    slab,
  );
  for (const [x, z, a, w] of [
    [-15.06,50.71,.55,4.522],
    [-50.19, 11.42, .12, 5.248],
    [43.58, 14.99, .907, 5.372],
    [12.16, 39.34, .908, 5.243],
  ]) {
    f.place(x, z, a);
    for (let i = -w * 0.5 + 0.29; i < w * 0.5; i += 0.836) paintBar(f, i, 0.035, 0, 0.416, 3.409, 0xeee7db);
  }
  f.place();
  park(f);
  for (const [x, z] of lights) lantern(f, x, z);
  temple(f, -21.18, 4.242);
  sign.add(f, 2.033, 1.913, 0.093, 1.659, 0.385, 'CAMPO DE LA IGLESIA', '#e7dece', '#365062', true);
}

function trees(f: Yard, root: T.Group, mobile: boolean, foliage: T.Texture) {
  const material = new T.MeshStandardMaterial({
    map: foliage,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.805,
    alphaTest: 0.32,
  });
  const geometry = crown(
    { x: -1, y: 0, z: 0, w: 1, d: 1, h: 1, foliage: 'orange', surface: 'plant', color: '#838543' },
    mobile,
  );
  const mesh = new T.InstancedMesh(geometry, material, grove.length);
  const matrix = new T.Matrix4(),
    v = new T.Vector3(),
    c = new T.Color();
  for (const [i, [x, z]] of grove.entries()) {
    const h = 3.294 + f.random() * 0.372;
    const r = i > 13 ? 3.47 + f.random() * 1.269 : 2.717 + f.random() * 0.587;
    matrix.makeRotationY(i * 2.39);
    matrix.scale(v.set(r, r * 0.776, r));
    matrix.setPosition(x, h, z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, c.setHex(i % 3 === 0 ? 0xcad3aa : 0x98b192));
    f.place(x, z);
    f.box(0, 0.073, 0, 0.929, 0.04, 0.931, 0x6a6149, rubble);
    f.rod([0, 0.058, 0], [0.045, 2.327, 0.037], 0.149, 0x6b513c, rubble, 0.081, 8);
    for (let j = 0; j < 5; j++) {
      const a = 2.39 * j + 1.764 * i;
      f.rod(
        [0.047, 2.095, 0.055],
        [cos(a) * 0.659, h - 0.026, sin(a) * 0.697],
        0.083,
        0x785338,
        rubble,
        0.026,
        5,
      );
    }
  }
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = 'Arbolado de Campo de la Iglesia';
  root.add(mesh);
  root.userData.dispose = () => mesh.dispose();
}

export function sanPedro(mobile: boolean, foliage: T.Texture): T.Group {
  const root = new T.Group();
  root.name = 'Montijo · Campo de la Iglesia';
  const f = new Yard(),
    sign = letters(),
    clock = { value: new T.Vector2() };
  plaza(f, sign, mobile);
  nave(f, mobile);
  adjacent(f, sign);
  tower(f, mobile);
  const tick = timepiece(f, root);
  trees(f, root, mobile, foliage);
  const solid = new T.Mesh(f.finish(), stonework(clock));
  solid.castShadow = solid.receiveShadow = true;
  root.add(solid);
  sign.append(root);
  root.userData.tick = (elapsed: number, dusk: number) => {
    clock.value.set(elapsed, dusk);
    tick?.(elapsed, dusk);
  };
  return root;
}
