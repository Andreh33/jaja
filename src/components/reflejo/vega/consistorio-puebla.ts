import * as T from "three";
import { Yard, letters } from "./puebla";

const wood = 0x9e6038,
  oak = 0xb47c48,
  walnut = 0x553321,
  brass = 0xb58543,
  wine = 0x85352e;
const cream = 0xf6ecd9,
  ochre = 0xe6bf83,
  black = 0x252327;
const sides = [-1, 1];
type Solid = [number, number, number, number, number, number];

/** A single playable interpretation of the upper council chamber. The
 * perimeter belongs to the entry controller, furniture uses local metres. */
export function interiorPuebla(mobile: boolean): T.Group {
  const root = new T.Group();
  root.name = "Salón de Plenos · Puebla de la Calzada";
  const f = new Yard(),
    signage = letters();
  const solids: Solid[] = [];
  root.userData.solids = solids;
  const box = f.box.bind(f);
  const rod = f.rod.bind(f);
  const solid = (x: number, z: number, w: number, d: number, h: number) =>
    solids.push([x, z, w, d, h, 0]);
  const flag = (x: number, colours: number[]) => {
    const z = -6.93;
    solid(x, z, 0.44, 0.44, 2.85);
    rod([x, 0, z], [x, 0.094, z], 0.234, brass, 2, 0.19, 12);
    rod([x, 0.07, z], [x, 2.95, z], 0.024, brass, 2);
    rod([x, 2.92, z], [x, 3.101, z], 0.064, brass, 2, 0.004);
    for (let j = 0; j < colours.length; j++) {
      const point = (u: number, v: number): [number, number, number] => [
        x + u * 0.653 - 0.085 * v,
        2.875 - u * 0.42 - v * 1.472 + 0.084 * Math.sin(9 * u),
        z + 0.146 * Math.sin(14 * u + 1.52 * v),
      ];
      for (let i = 0; i < 13; i++) {
        const a = i / 13,
          b = (i + 1) / 13,
          v = j / colours.length,
          w = (j + 1) / colours.length;
        f.quad(point(a, w), point(b, w), point(b, v), point(a, v), colours[j]);
      }
    }
  };
  box(0, -0.041, 0, 12.8, 0.082, 15.6, cream, 1);
  box(0, 4.475, 0, 12.8, 0.15, 15.6, 0xe6e5dc);
  // Diamond black bands on mottled limestone. Use local metric coordinates
  // throughout, so neither the grain nor the marble shifts on teleport.
  function wall(x: number, z: number, a: number, w: number) {
    f.place(x, z, a);
    box(0, 2.2, 0.008, w, 4.4, 0.016, ochre);
    box(0, 0.61, 0.041, w, 1.22, 0.078, wood, 2);
    const n = Math.round(w / 0.833);
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5 - n / 2) * w) / n;
      box(u, 0.645, 0.084, w / n - 0.105, 0.906, 0.022, walnut, 2);
      box(u, 0.645, 0.099, w / n - 0.134, 0.867, 0.026, oak, 2);
      box(u, 0.646, 0.116, w / n - 0.213, 0.774, 0.016, wood, 2);
    }
    for (const [y, h, d] of [
      [0.084, 0.166, 0.167],
      [1.188, 0.044, 0.138],
      [1.23, 0.055, 0.18],
      [4.29, 0.061, 0.099],
      [4.352, 0.096, 0.157],
    ])
      box(0, y, d / 2, w, h, d, y > 4 ? cream : walnut, 2);
  }
  wall(0, -7.8, 0, 12.8);
  wall(0, 7.8, Math.PI, 12.8);
  box(0, 1.488, 0.14, 2.435, 2.978, 0.119, walnut, 2);
  for (const s of sides) {
    const u = s * 0.552;
    box(u, 1.424, 0.214, 1.019, 2.767, 0.087, wood, 2);
    for (const y of [0.68, 1.881, 2.563])
      box(u, y, 0.26, 0.839, y === 2.563 ? 0.29 : 1.034, 0.038, 0xacc5c3, 3);
    for (let j = 0; j < 4; j++)
      box(
        u + (j - 1.5) * 0.212,
        2.566,
        0.284,
        0.181,
        0.277,
        0.021,
        [0x579999, 0x426585, 0xd4bb64, 0x3f856b][j],
        3,
      );
    box(s * 0.117, 1.112, 0.34, 0.037, 0.348, 0.069, brass, 2);
  }
  signage.add(f, 0, 3.16, 0.132, 0.677, 0.174, "SALIDA", "#206251", "#ffffff");
  for (const s of sides) {
    wall(s * 6.4, 0, (s * Math.PI) / 2, 15.6);
    for (let n = -2; n <= 2; n++) {
      const u = n * 2.995;
      if (s === 1) {
        box(u, 2.209, 0.151, 1.912, 3.158, 0.089, walnut, 2);
        box(u, 2.251, 0.204, 1.71, 2.915, 0.034, 0xbecbce, 3);
        for (let i = -1; i <= 1; i++)
          box(u + i * 0.427, 2.251, 0.234, 0.04, 2.93, 0.061, 0x806248);
        box(u, 2.47, 0.245, 1.716, 0.051, 0.041, wood);
        rod([u - 1.209, 3.914, 0.286], [u + 1.209, 3.914, 0.286], 0.031, brass);
        const count = mobile ? 14 : 24;
        for (let i = 0; i < count; i++) {
          const px = u + 2.151 * ((i + 0.5) / count - 0.5),
            d = 0.314 + 0.052 * Math.sin(i * 2.598);
          box(
            px,
            2.062,
            d,
            2.187 / count,
            3.544,
            0.042,
            i % 2 ? 0xeedcd0 : 0xc2b1a3,
          );
          box(
            px,
            3.659,
            d + 0.032,
            2.187 / count,
            0.46,
            0.042,
            i % 2 ? 0xa64a3b : wine,
          );
        }
      } else {
        // Framed miniature landscapes of the irrigation canals and farm tracks.
        box(u, 2.442, 0.063, 1.889, 1.317, 0.076, walnut, 2);
        box(u, 2.442, 0.107, 1.772, 1.195, 0.029, cream);
        f.panel(u, 2.432, 0.131, 1.661, 1.065, 0x719fbe);
        f.panel(u, 2.179, 0.136, 1.66, 0.56, n % 2 ? 0x98884a : 0x75814e);
        for (let j = 0; j < 14; j++) {
          const h = 0.075 + 0.192 * f.random();
          f.panel(
            u - 0.769 + j * 0.118,
            2.401 + h * 0.368,
            0.144,
            0.119,
            h,
            0x41593f,
          );
        }
        f.quad(
          [u - 0.544, 1.906, 0.151],
          [u + 0.21, 1.906, 0.151],
          [u + 0.228, 2.424, 0.151],
          [u + 0.138, 2.424, 0.151],
          n % 2 ? 0xe0c795 : 0x6799b3,
        );
      }
    }
  }
  f.place();
  box(0, 2.548, -7.66, 4.819, 1.037, 0.157, walnut, 2);
  signage.add(
    f,
    0,
    2.54,
    -7.566,
    4.711,
    0.939,
    "PUEBLA DE LA CALZADA",
    "#603623",
    "#eacc90",
    true,
  );
  flag(-3.917, [0x16865e, cream, black]);
  flag(-3.078, [0xad2921, 0xf5c52e, 0xf5c52e, 0xad2921]);
  flag(3.21, [0x204593]);
  for (const z of [-4.47, 0.024, 4.488]) {
    rod([0, 4.34, z], [0, 4.397, z], 0.495, brass, 2, 0.554, 18);
    rod([0, 3.234, z], [0, 4.362, z], 0.022, walnut);
    rod([0, 3.183, z], [0, 3.373, z], 0.091, brass, 2, 0.172);
    for (let j = 0; j < 7; j++) {
      const a = (j * Math.PI * 2) / 7,
        x = 0.557 * Math.cos(a),
        v = z + 0.557 * Math.sin(a);
      rod([0, 3.21, z], [x, 3.267, v], 0.018, brass);
      rod([x, 3.252, v], [x, 3.327, v], 0.053, walnut);
      rod([x, 3.3, v], [x, 3.441, v], 0.094, 0xffe6bc, 4, 0.138, 9);
      rod([x, 3.441, v], [x, 3.507, v], 0.138, 0xffe6bc, 4, 0.087, 9);
    }
  }
  function seat(x: number, z: number, angle: number) {
    f.place(x, z, angle);
    box(0, 0.448, 0, 0.544, 0.077, 0.527, wood, 2);
    box(0, 0.504, 0, 0.487, 0.061, 0.469, wine);
    for (const s of sides) {
      for (const t of sides) {
        const u = s * 0.235,
          v = t * 0.222;
        rod([u, 0.012, v], [u, 0.452, v], 0.025, oak, 2, 0.047);
        if (!mobile) rod([u, 0.284, v], [u, 0.349, v], 0.052, walnut, 2, 0.046);
        box(
          u,
          t > 0 ? 0.783 : 0.556,
          v,
          0.048,
          t > 0 ? 0.715 : 0.251,
          0.049,
          wood,
          2,
        );
      }
      box(s * 0.25, 0.691, -0.022, 0.066, 0.049, 0.561, oak, 2);
    }
    box(0, 0.929, 0.239, 0.485, 0.38, 0.051, wood, 2);
    box(0, 0.94, 0.198, 0.398, 0.301, 0.044, wine);
    box(0, 1.128, 0.237, 0.556, 0.046, 0.071, walnut, 2);
  }
  function table(
    x: number,
    z: number,
    width: number,
    angle: number,
    n: number,
  ) {
    const turn = Math.abs(Math.sin(angle)) > 0.5;
    solid(x, z, turn ? 0.861 : width, turn ? width : 0.861, 0.799);
    f.place(x, z, angle);
    box(0, 0.742, 0, width, 0.114, 0.861, wood, 2);
    box(0, 0.787, 0, width + 0.046, 0.039, 0.885, oak, 2);
    box(0, 0.422, -0.319, width - 0.162, 0.55, 0.084, walnut, 2);
    for (const s of sides)
      for (const t of sides) {
        const u = s * (width * 0.5 - 0.183),
          v = t * 0.321;
        rod([u, 0.014, v], [u, 0.72, v], 0.046, wood, 2, 0.074);
        rod([u, 0.125, v], [u, 0.204, v], 0.076, walnut, 2, 0.059);
      }
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5 - 0.5 * n) * width) / n;
      box(u, 0.401, -0.37, width / n - 0.152, 0.445, 0.023, wood, 2);
      box(u, 0.821, 0.095, 0.493, 0.026, 0.356, 0x2c4537);
      box(u - 0.065, 0.839, 0.079, 0.208, 0.016, 0.281, cream);
      box(u + 0.102, 0.847, 0.088, 0.012, 0.013, 0.162, black);
      box(u, 0.848, -0.241, 0.31, 0.078, 0.073, brass);
      box(u + 0.353, 0.829, -0.154, 0.115, 0.049, 0.125, black);
      rod([u + 0.353, 0.845, -0.157], [u + 0.345, 1.033, 0.013], 0.009, black);
      rod([u + 0.345, 1.033, 0.013], [u + 0.341, 1.054, 0.083], 0.018, black);
      if (!mobile)
        for (let k = 0; k < 7; k++)
          box(
            u - 0.068,
            0.848,
            0.006 + 0.022 * k,
            k % 3 ? 0.153 : 0.116,
            0.003,
            0.003,
            0x787777,
          );
    }
  }
  table(0, -5.192, 5.487, Math.PI, 5);
  solid(0, -6.018, 5.119, 0.644, 1.152);
  for (let i = -2; i <= 2; i++) seat(i * 1.092, -6.018, Math.PI);
  f.place();
  signage.add(
    f,
    0,
    0.426,
    -4.795,
    1.64,
    0.286,
    "SALÓN DE PLENOS",
    "#684330",
    "#ffdd98",
    true,
  );
  for (const s of sides) {
    table(s * 3.1, -2.154, 4.173, (-s * Math.PI) / 2, 4);
    solid(s * 3.951, -2.154, 0.657, 3.966, 1.152);
    for (let n = 0; n < 4; n++)
      seat(s * 3.951, -2.154 + (n - 1.5) * 1.046, (-s * Math.PI) / 2);
    for (let i = 0; i < 3; i++) {
      const z = 1.86 + i * 1.283;
      solid(s * 3.079, z, 3.862, 0.584, 1.147);
      f.place(s * 3.079, z);
      for (let j = 0; j < 5; j++) seat(s * 3.079 + (j - 2) * 0.795, z, 0);
    }
  }
  // The sign faces the arrival point down the central aisle. Leave both
  // ends open so visitors can still walk all the way round the seats.
  f.place(3.92, 6.145, Math.PI / 2);
  solid(3.92, 6.145, 0.69, 1.42, 1.06);
  box(0, 0.5, 0, 1.36, 1, 0.63, oak, 2);
  box(0, 1.026, 0, 1.42, 0.068, 0.69, cream);
  box(0, 0.58, 0.324, 1.35, 0.638, 0.036, 0x153b60);
  box(0.39, 1.186, 0, 0.071, 0.252, 0.098, brass, 2);
  box(0.39, 1.389, 0, 0.563, 0.345, 0.069, black);
  box(-0.41, 1.077, 0.03, 0.355, 0.034, 0.24, 0xe9e8d9);
  signage.add(f, 0, 0.589, 0.352, 1.33, 0.297, "POLICÍA LOCAL", "#153b60", "#fff6db");
  f.place();
  // Flush baseboard rings around the public aisle's inlaid brass compass.
  for (const [r, w] of [
    [0.923, 0.028],
    [0.84, 0.014],
    [0.26, 0.033],
  ])
    f.ring(0, 0.003, 3.136, r, w, brass);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI * 0.25;
    f.place(0, 3.136, a);
    f.quad(
      [-0.121, 0.003, 0.073],
      [0, 0.003, i % 2 ? 0.594 : 0.801],
      [0.124, 0.003, 0.073],
      [0, 0.003, 0.011],
      i % 2 ? walnut : brass,
    );
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.71,
  });
  mat.customProgramCacheKey = () => "vega-puebla-salon-1";
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "attribute float coat; varying vec4 hall;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nhall=vec4(position,coat);",
      );
    s.fragmentShader =
      "varying vec4 hall;\n" +
      s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
   #include <emissivemap_fragment>
   vec3 p=hall.xyz;
   float tag=floor(hall.w+.5);
   float ao=clamp(min(6.4-abs(p.x),7.8-abs(p.z)),0.,1.);
   if(tag==1.){
    vec2 grid=abs(fract(vec2(p.x+p.z,p.z-p.x)*.711)-.5);
    float pixel=min(.104,.65*fwidth(grid.x)+.65*fwidth(grid.y));
    float band=1.-smoothstep(.046-pixel,.046+pixel+.001,min(grid.x,grid.y));
    float stone=sin(p.x*11.+sin(p.z*7.)+sin(p.z*15.3+p.x*4.));
    diffuseColor.rgb*=mix(.9+.072*stone,.053+.015*stone,band)*(.63+.37*ao);
    float d=abs(p.x)-3.08;
    float shadow=1.-smoothstep(.02,.376,max(abs(d)-1.833,abs(mod(p.z-1.86+.6415,1.283)-.6415)-.14));
    shadow*=smoothstep(1.13,1.55,p.z)*(1.-smoothstep(4.72,5.08,p.z));
    shadow=max(shadow,1.-smoothstep(.01,.38,max(abs(d)-.636,abs(p.z+2.151)-2.084)));
    shadow=max(shadow,1.-smoothstep(.01,.38,max(abs(p.x)-2.64,abs(p.z+5.454)-.721)));
    diffuseColor.rgb*=1.-.39*shadow;
    roughnessFactor=.296;
   }
   if(tag==2.){
    float line=p.x+p.z+sin(p.y*8.)*.013;
    diffuseColor.rgb*=.92+.059*sin(107.*line)+.045*sin(line*37.+p.y*6.);
    roughnessFactor=.42;
   }
   float b=fract((p.z+2.235)/4.47)-.5;
   float falloff=1./(1.+.11*p.x*p.x+2.4*b*b);
   totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.345,.311,.262)+vec3(.266,.217,.151)*falloff)*(.778+.222*min(1.,p.y));
   if(tag==3.)totalEmissiveRadiance+=vec3(.58,.727,.831);
   if(tag==4.)totalEmissiveRadiance+=vec3(3.41,2.447,1.4);
  `,
      );
  };
  const mesh = new T.Mesh(f.finish(), mat);
  mesh.name = "Marquetería, mármol y lámparas";
  root.add(mesh);
  signage.append(root);
  return root;
}
