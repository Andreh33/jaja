import * as T from 'three'
import { Yard, letters } from './puebla'

// The arrangement follows the municipal archive photograph, with a central
// aisle left between the visitors' chairs and a return path past each table.
const oak = 0xb68952,
  walnut = 0x663b22,
  gold = 0xc39c56,
  trim = 0xebe4ce,
  black = 0x252928
const red = 0x932344,
  green = 0x234f47,
  white = 0xf5ebd7
const { PI, sin, cos } = Math
const sides = [-1, 1]
type Obstacle = [number, number, number, number, number, number]

function finish() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.72 })
  mat.customProgramCacheKey = () => 'vega-montijo-pleno-1'
  mat.onBeforeCompile = (s) => {
    const bits = 'varying vec3 chamberPos; varying float surfaceId;\n'
    s.vertexShader =
      bits +
      'attribute float coat;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n chamberPos=position; surfaceId=coat;',
      )
    s.fragmentShader =
      bits +
      s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
   #include <normal_fragment_begin>
   vec3 p=chamberPos;
   float wall=min(6.39-abs(p.x),7.8-abs(p.z));
   vec3 tone=diffuseColor.rgb;
   float dust=fract(52.982*fract(dot(floor(p*249.),vec3(.06711,.00523,.04382))));
   if(surfaceId>.5&&surfaceId<1.5){
     float wood=p.y<.03?p.z+.012*sin(2.4*p.x+sin(7.*p.z)):p.x*.91+p.z+p.y*.08+.026*sin(3.*p.y+sin(11.*p.z));
     tone*=.935+.064*sin(188.*wood)*(1.-smoothstep(.007,.026,fwidth(wood)))+.048*sin(44.*wood)*(1.-smoothstep(.022,.073,fwidth(wood)))+.083*dust;
     roughnessFactor=.42;
   }
   if(surfaceId>1.5&&surfaceId<2.5)tone*=.96+.094*dust;
   float ao=.65+.35*smoothstep(.03,.52,wall+p.y);
   float pool=1.-smoothstep(.0,4.2,length(vec2(p.x,p.z+2.2)));
   float sideLight=1.-smoothstep(.2,3.8,abs(abs(p.x)-4.5));
   if(p.y<.037){
    float seat=1.-smoothstep(.15,.43,length(mod(vec2(abs(p.x),p.z)+vec2(.676,.538),vec2(.788,1.041)) - vec2(.394,.521)));
    ao*=1.-.33*seat*step(1.05,abs(p.x))*step(1.88,p.z)*step(p.z,5.49);
   }
   tone*=ao;
   diffuseColor.rgb=tone*.525;
   totalEmissiveRadiance+=tone*(.405+.192*pool+.112*sideLight)*vec3(1.,.959,.916);
   if(surfaceId>2.5)totalEmissiveRadiance+=tone*2.39;
  `,
      )
  }
  return mat
}

export function interiorMontijo(mobile: boolean): T.Group {
  const root = new T.Group()
  root.name = 'Montijo · Salón de Plenos'
  const f = new Yard(),
    sign = letters(),
    solids: Obstacle[] = []
  root.userData.solids = solids
  const solid = (x: number, z: number, w: number, d: number, h: number, yaw = 0) =>
    solids.push([x, z, w, d, h, yaw])
  const b = f.box.bind(f),
    p = f.panel.bind(f),
    r = f.rod.bind(f)
  b(0, -0.071, 0, 12.8, 0.136, 15.6, oak)
  for (let row = 0; row < 48; row++) {
    const z = -7.8 + (row + 0.5) * 0.325
    const n = mobile ? 5 : 8
    let a = -6.4
    for (let i = 0; i < n; i++) {
      const x = i === n - 1 ? 6.4 : -6.4 + ((i + 0.66 + f.random() * 0.55) * 12.8) / n
      b(
        (x + a) / 2,
        -0.014,
        z,
        x - a - 0.005,
        0.028,
        0.322,
        [0xd6b686, 0xe2c699, 0xdec197, 0xdac499][(f.random() * 4) | 0],
        1,
      )
      a = x
    }
  }
  b(0, 4.3, 0, 12.8, 0.1, 15.6, white)
  for (let i = 0; i < 4; i++) {
    const length = i % 2 ? 7.8 : 6.4
    const d = i % 2 ? 6.4 : 7.8
    f.place(0, 0, (i * PI) / 2)
    b(0, 2.117, -d - 0.046, 2 * length, 4.28, 0.092, 0xefe3c1, 2)
    b(0, 0.088, -d + 0.044, 2 * length, 0.175, 0.072, walnut, 1)
    b(0, 4.023, -d + 0.68, 2 * length, 0.39, 1.36, trim)
    b(0, 4.035, -d + 1.348, 2 * length, 0.277, 0.11, white)
    b(0, 4.127, -d + 1.42, 2 * length, 0.028, 0.11, 0xffd69a, 3)
    for (let j = -5; j <= 5; j++) {
      const x = (j * (length - 1.144)) / 5
      r([x, 3.821, -d + 0.713], [x, 3.792, -d + 0.713], 0.101, gold, 0, 0.099, 10)
      r([x, 3.787, -d + 0.713], [x, 3.8, -d + 0.713], 0.082, white, 3, 0.082, 10)
    }
    if (i % 2) {
      for (const z of [-5.37, -1.701, 1.968, 5.637]) {
        b(z, 2.1, -d + 0.066, 2.323, 3.221, 0.149, walnut, 1)
        p(z, 2.1, -d + 0.149, 2.171, 3.089, 0xd2dede, 3)
        for (let n = -5; n <= 5; n++)
          b(z + 0.186 * n, 2.077, -d + 0.167, 0.174, 3.064, 0.024, n % 2 ? 0xcbd6cb : 0xf0f0dc, 2)
        for (const dir of sides) {
          for (let j = 0; j < 5; j++)
            b(
              z + dir * (0.923 + j * 0.073),
              2.02,
              -d + 0.212 + 0.044 * sin(j * 2.669),
              0.132,
              3.603,
              0.087,
              j % 2 ? 0x224944 : 0x376454,
              2,
            )
          b(z + dir * 1.082, 1.313, -d + 0.29, 0.413, 0.106, 0.034, gold)
        }
        b(z, 3.677, -d + 0.289, 2.794, 0.208, 0.204, green, 2)
        b(z, 3.583, -d + 0.39, 2.807, 0.027, 0.039, gold)
      }
    }
  }
  f.place()
  for (let j = -15; j <= 15; j++) b(j * 0.411, 1.909, -7.737, 0.408, 3.81, 0.117, j % 3 ? oak : 0xbc905b, 1)
  b(0, 0.123, -7.66, 12.8, 0.236, 0.093, walnut, 1)
  // Crimson municipal standard, carried on a brass rod. Two trees and a well.
  f.place(2.612, -7.534)
  b(0, 3.342, 0, 1.657, 0.043, 0.051, gold)
  p(0, 2.455, 0, 1.231, 1.714, red, 2)
  for (let j = -1; j <= 1; j++) {
    const x = 0.41 * j
    f.quad([x - 0.205, 1.603, 0], [x, 1.261, 0], [x + 0.204, 1.603, 0], [x, 1.607, 0], red, 2)
    b(x, 3.318, 0, 0.183, 0.129, 0.072, red)
  }
  for (const a of sides) b(0.566 * a, 2.45, 0.013, 0.024, 1.698, 0.018, gold)
  f.rod([0, 2.518, 0.005], [0, 2.518, 0.025], 0.412, gold, 0, 0.412, 22)
  f.rod([0, 2.518, 0.031], [0, 2.518, 0.044], 0.371, 0x82c4ce, 0, 0.371, 22)
  b(0, 2.342, 0.052, 0.551, 0.151, 0.02, 0x427756)
  for (const a of sides) {
    b(a * 0.16, 2.521, 0.072, 0.036, 0.362, 0.024, walnut)
    for (let k = 0; k < 4; k++)
      r(
        [a * 0.167 + 0.091 * sin(k * 1.94), 2.699 + 0.054 * cos(k * 1.94), 0.077],
        [a * 0.167 + 0.091 * sin(k * 1.94), 2.699 + 0.054 * cos(k * 1.94), 0.081],
        0.067,
        0x35713e,
      )
  }
  b(0, 2.406, 0.083, 0.176, 0.124, 0.029, gold)
  sign.add(f, 0, 1.884, 0.034, 0.797, 0.16, 'MONTIJO', '#83203b', '#e2c99a', true)
  f.place(-2.611, -7.52)
  b(0, 2.391, 0, 0.911, 1.247, 0.099, walnut, 1)
  p(0, 2.391, 0.053, 0.843, 1.18, gold)
  p(0, 2.391, 0.059, 0.781, 1.109, white)
  p(0, 2.391, 0.068, 0.594, 0.952, 0x42545b)
  r([0, 2.609, 0.076], [0, 2.609, 0.08], 0.139, 0xa38e79, 0, 0.135, 14)
  p(0, 2.228, 0.083, 0.427, 0.482, 0x283540)
  for (const d of sides) r([d * 0.159, 2.467, 0.088], [0, 2.155, 0.088], 0.019, trim)
  f.place()

  const flags = [[0x308653, white, black], [0xb32033, 0xf6be2d, 0xf6be2d, 0xb32033], [0x9c1836], [0x25439a]]
  for (let j = 0; j < 4; j++) {
    const x = -5.676 + j * 0.538,
      z = -6.827 - 0.133 * j
    const bands = flags[j]
    r([x, 0, z], [x, 0.104, z], 0.234, gold, 0, 0.191, 12)
    r([x, 0.101, z], [x, 3.126, z], 0.021, gold)
    r([x, 3.127, z], [x, 3.297, z], 0.065, gold, 0, 0.001)
    solid(x, z, 0.381, 0.334, 0.148)
    for (let n = 0; n < 8; n++) {
      const flag = (k: number, t: number): [number, number, number] => [
        x + k * 0.059 + sin(t * 5 + k * 0.37) * 0.05,
        3.062 - t * 1.721 - 0.054 * k,
        z + 0.113 + sin(k * 1.713) * 0.081 + t * 0.083,
      ]
      for (let a = 0; a < bands.length; a++)
        f.quad(
          flag(n, a / bands.length),
          flag(n + 1, a / bands.length),
          flag(n + 1, (a + 1) / bands.length),
          flag(n, (a + 1) / bands.length),
          bands[a],
          2,
        )
    }
  }
  // U-shaped benches. The councillors' and public seats face different ways.
  const chair = (x: number, z: number, yaw: number, visitor = false) => {
    f.place(x, z, -yaw)
    solid(x, z, 0.572, 0.573, 1.123, yaw)
    const tone = visitor ? green : 0x253735
    for (const a of sides) {
      for (const c of sides) b(0.218 * a, 0.239, c * 0.212, 0.042, 0.464, 0.052, walnut, 1)
      b(0.258 * a, 0.517, -0.008, 0.032, 0.372, 0.042, walnut, 1)
      b(0.258 * a, 0.684, -0.011, 0.057, 0.048, 0.432, walnut, 1)
    }
    b(0, 0.433, 0, 0.521, 0.098, 0.5, walnut, 1)
    b(0, 0.498, 0, 0.491, 0.092, 0.464, tone, 2)
    b(0, 0.733, -0.233, 0.54, 0.523, 0.091, walnut, 1)
    b(0, 0.755, -0.233, 0.456, 0.504, 0.099, tone, 2)
    for (const [w, h, y, d, c] of [
      [0.27, 0.241, 0.979, 0.091, walnut],
      [0.227, 0.202, 0.985, 0.096, tone],
    ]) {
      const parts = mobile ? 6 : 10
      for (let i = 0; i < parts; i++) {
        const a = (PI * i) / parts,
          v = (PI * (i + 1)) / parts
        for (const dir of sides) {
          const u = -0.233 + d * 0.5 * dir
          f.quad(
            [w * cos(a), y, u],
            [w * cos(v), y, u],
            [w * cos(v), y + sin(v) * h, u],
            [w * cos(a), y + sin(a) * h, u],
            c,
            2,
          )
        }
        if (c === walnut)
          f.quad(
            [w * cos(a), y + sin(a) * h, -0.279],
            [w * cos(v), y + sin(v) * h, -0.279],
            [w * cos(v), y + sin(v) * h, -0.187],
            [w * cos(a), y + sin(a) * h, -0.187],
            walnut,
            1,
          )
      }
    }
  }
  const desk = (x: number, z: number, yaw: number, span: number, n: number) => {
    f.place(x, z, -yaw)
    solid(x, z, span, 0.876, 0.876, yaw)
    b(0, 0.781, 0, span, 0.122, 0.869, 0x263936, 1)
    b(0, 0.568, 0.363, span, 0.338, 0.086, black, 1)
    b(0, 0.791, 0.432, span, 0.012, 0.017, gold)
    for (let j = 0; j <= n; j += 2) {
      const u = (j / n - 0.5) * (span - 0.154)
      for (const a of sides) b(u, 0.378, a * 0.32, 0.085, 0.748, 0.091, black)
    }
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) / n - 0.5) * span
      b(u - 0.072, 0.846, -0.096, 0.431, 0.011, 0.327, red, 2)
      b(u - 0.059, 0.854, -0.119, 0.383, 0.008, 0.288, white)
      b(u + 0.127, 0.859, -0.113, 0.016, 0.018, 0.221, black)
      b(u, 0.89, 0.334, 0.352, 0.092, 0.056, gold)
      if (!mobile)
        for (let k = 0; k < 8; k++)
          b(u - 0.074, 0.859, -0.216 + k * 0.026, 0.297 * (k % 3 ? 0.889 : 0.665), 0.001, 0.004, 0x9b9792)
      b(u + 0.296, 0.874, 0.115, 0.152, 0.058, 0.107, black)
      b(u + 0.332, 0.907, 0.113, 0.031, 0.003, 0.02, red)
      r([u + 0.296, 0.886, 0.116], [u + 0.296, 1.211, 0.04], 0.012, black)
      r([u + 0.296, 1.211, 0.04], [u + 0.24, 1.285, -0.092], 0.011, black)
      r([u + 0.24, 1.285, -0.092], [u + 0.223, 1.307, -0.144], 0.026, black)
      r([u - 0.391, 0.843, 0.052], [u - 0.391, 1.021, 0.052], 0.043, 0xa0c0bf, 0, 0.043, 8)
      r([u - 0.391, 1.023, 0.052], [u - 0.391, 1.085, 0.052], 0.031, 0x75918b, 0, 0.015, 8)
    }
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) / n - 0.5) * span
      chair(x + cos(yaw) * u - sin(yaw) * 0.831, z - sin(yaw) * u - cos(yaw) * 0.831, yaw)
    }
  }
  desk(0, -5.509, 0, 7.976, 7)
  for (const d of sides) desk(d * 3.624, -2.323, (-d * PI) / 2, 5.403, 5)
  f.place()
  b(0, 0.012, -2.177, 3.788, 0.021, 2.673, red, 2)
  for (const d of sides) {
    b(0, 0.024, -2.177 + d * 1.209, 3.543, 0.005, 0.056, gold)
    b(d * 1.746, 0.024, -2.177, 0.054, 0.005, 2.422, gold)
  }
  for (const [radius, col] of [
    [1.112, gold],
    [0.827, white],
    [0.736, green],
    [0.518, gold],
  ])
    f.ring(0, 0.028, -2.177, radius, 0.062, col, 2, 12)
  for (let j = 0; j < 12; j++)
    f.ring(0.962 * cos((j * PI) / 6), 0.028, -2.177 + 0.962 * sin((j * PI) / 6), 0.088, 0.025, white, 2, 8)
  for (const d of sides)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 5; j++) chair(d * (1.299 + j * 0.788), 2.064 + i * 1.041, PI, true)
  f.place(0, 7.711, PI)
  b(0, 1.491, 0, 2.201, 2.942, 0.103, oak, 1)
  for (const d of sides) {
    const u = d * 0.497
    b(u, 1.426, 0.086, 0.972, 2.794, 0.127, walnut, 1)
    for (let i = 0; i < 3; i++) {
      b(u, 0.521 + 0.892 * i, 0.157, 0.844, 0.803, 0.049, oak, 1)
      b(u, 0.521 + 0.892 * i, 0.176, 0.727, 0.682, 0.047, i === 0 ? walnut : 0x324140, 1)
    }
    r([d * 0.138, 1.061, 0.234], [d * 0.138, 1.473, 0.234], 0.027, gold)
    for (const y of [1.084, 1.45]) r([d * 0.138, y, 0.141], [d * 0.138, y, 0.238], 0.023, gold)
  }
  b(0, 3.132, 0.159, 0.901, 0.247, 0.067, green)
  sign.add(f, 0, 3.128, 0.197, 0.827, 0.217, 'SALIDA', '#1f755f', '#ffffff', true)
  const mesh = new T.Mesh(f.finish(), finish())
  mesh.name = 'Montijo · Corporación y tribuna'
  root.add(mesh)
  sign.append(root)
  return root
}
