import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  bake,
  Casting,
  bright,
  chrome,
  ink,
  layout,
  paint,
  pearl,
  steel,
  trim,
  window,
  points,
  sides,
  mix,
  sin,
  cos,
  PI,
  Q,
  type Vec,
} from '../vehicles/custom/layout';
import type { Front } from './facades';
import type { Masking } from './masking';

// Display stock is static. Bake the visible surfaces (no drivetrain,
// chassis or rear trim) using the same body stations as the drivable fleet.
function stock(id: number, colour: number, offset: number, yaw: number, mobile: boolean) {
  const c = new Casting();
  const l = layout(id);
  const { F, J, L, bottom, arch, R, wall, top, head, beltline, baseWidth, windowW, canopy, B, C, D, ends } =
    l;
  const count = mobile ? 10 : 16,
    nose = beltline(L);
  const hood = (u: number, v: number) => {
    const z = mix(B, L, v);
    return top(z, (2 * u - 1) * baseWidth(z));
  };
  c.panel(count, 9, hood, paint, true);
  c.panel(
    count,
    6,
    (u, v) => {
      const x = (u * 2 - 1) * baseWidth(L);
      return ends(1, x * (1 + 0.075 * (1 - v)), mix(bottom, top(L, x)[1], v), sin(v * PI) * 0.024);
    },
    paint,
  );
  c.line(
    points(count, (u) => hood(u, 1)),
    0.013,
    paint,
    count,
  );
  const windshield = (u: number, v: number): Vec => {
    const x = u * 2 - 1;
    const a = top(B, x * baseWidth(B)),
      b = head(D, x * windowW(D));
    const swell = sin(v * PI);
    return [
      mix(a[0], b[0], v) + x * 0.031 * swell,
      mix(a[1], b[1], v) + 0.007 * swell + 0.032 * (1 - x * x) * swell,
      mix(B, D, v) + (1 - x * x) * 0.063 * swell,
    ];
  };
  c.panel(count, 6, windshield, window);
  c.panel(
    10,
    6,
    (u, v) => {
      const z = mix(C, D, v);
      return head(z, windowW(z) * (u * 2 - 1));
    },
    paint,
    true,
  );
  for (const v of [0, 1])
    c.line(
      points(count, (u) => windshield(u, v)),
      0.018,
      ink,
      count,
    );
  for (const s of sides) {
    c.line(
      points(8, (u) => windshield(s < 0 ? 0 : 1, u)),
      0.038,
      paint,
      8,
    );
    c.line(
      points(8, (u) => windshield(0.5 + s * 0.476, u)),
      0.019,
      ink,
      8,
    );
    c.line(
      points(8, (v) => hood(0.5 + s * 0.346, v)),
      0.006,
      ink,
      8,
    );
    c.line(
      points(8, (v) => hood(0.5 + s * 0.492, v)),
      0.018,
      paint,
      8,
    );
    c.panel(
      6,
      3,
      (u, v) => {
        const Z = mix(B, L, u);
        const a = top(Z, s * baseWidth(Z)),
          b = wall(Z, beltline(Z), s);
        return [mix(a[0], b[0], v), mix(a[1], b[1], v) + 0.011 * sin(v * PI), mix(a[2], b[2], v)];
      },
      paint,
    );
    c.panel(
      3,
      5,
      (u, v) => {
        const x = s * baseWidth(L);
        const a = ends(1, x * (1 + 0.075 * (1 - v)), mix(bottom, top(L, x)[1], v), sin(v * PI) * 0.024);
        const b = wall(L, mix(bottom, beltline(L), v), s);
        return [
          mix(a[0], b[0], u) + s * 0.014 * sin(PI * u),
          mix(a[1], b[1], u),
          mix(a[2], b[2], u) + 0.021 * sin(PI * u),
        ];
      },
      paint,
    );
    const spans = [-L, J - arch, J + arch, F - arch, F + arch, L];
    for (let i = 0; i < 5; i++) {
      const well = i === 1 || i === 3;
      c.panel(
        well ? count : 5,
        5,
        (u, v) => {
          const z = mix(spans[i], spans[i + 1], well ? (1 - cos(u * PI)) * 0.5 : u);
          return wall(z, mix(well ? R + arch * sin(PI * u) : bottom, beltline(z), 1 - v * v), s);
        },
        paint,
        s < 0,
      );
    }
    for (const z of [J, F]) {
      c.line(
        points(count, (t) => wall(z - arch * cos(t * PI), R + arch * sin(t * PI), s, 0.007)),
        0.015,
        ink,
        count,
      );
      const x = s * l.track * 0.5;
      c.pipe([x, R, z], R, 0.219, '#212329', [0, 0, Q], 14);
      c.pipe([x + s * 0.111, R, z], R * 0.672, 0.014, steel, [0, 0, Q], 13);
      c.pipe([x + s * 0.121, R, z], R * 0.581, 0.009, ink, [0, 0, Q], 13);
      for (let j = 0; j < 6; j++) {
        const a = (PI * j) / 3;
        c.line(
          [
            [x + s * 0.134, R, z],
            [x + s * 0.127, R + R * 0.649 * cos(a), z + R * 0.649 * sin(a)],
          ],
          0.018,
          chrome,
          1,
        );
      }
    }
    for (const z of [l.doorA, l.doorB])
      c.line(
        points(6, (t) => wall(z, mix(bottom, beltline(z), t), s, 0.004)),
        0.006,
        ink,
        6,
      );
    c.panel(8, 3, (u, v) => canopy(s, u, v), window);
    for (const k of [0, l.post, 0.979])
      c.line(
        points(4, (v) => canopy(s, k, v)),
        k === l.post ? 0.04 : 0.051,
        k === l.post ? ink : paint,
        4,
      );
    for (const v of [0, 1])
      c.line(
        points(10, (u) => canopy(s, u, v)),
        0.023,
        paint,
        10,
      );
    c.line([canopy(s, 0.881, 0.037), [s * (l.W + 0.043), l.belt + 0.092, l.doorB - 0.032]], 0.024, ink, 1);
    c.ball(
      [s * (l.W + 0.067), l.belt + 0.107, l.doorB - 0.021],
      [0.129, 0.071, 0.091],
      paint,
      [0, 0.184 * s, 0],
      7,
    );
  }
  // Each fascia has its own intake, projector count and running lights.
  const pad = (x: number, y: number, d = 0) => ends(1, x, y, 0.041 + d);
  const y = nose - 0.119;
  const width = id === 3 ? 0.386 : id === 1 ? 0.311 : 0.359;
  const low = bottom + 0.087;
  const opening = (u: number, v: number) =>
    pad((u * 2 - 1) * width * (0.954 + 0.102 * (1 - v)), mix(low, y, v));
  c.panel(10, 3, opening, ink);
  for (const v of [0, 1])
    c.line(
      points(10, (u) => opening(u, v)),
      0.011,
      chrome,
      10,
    );
  for (const u of [0, 1])
    c.line(
      points(3, (v) => opening(u, v)),
      0.009,
      trim,
      3,
    );
  for (let i = 0; i < (id === 3 ? 5 : 3); i++)
    c.line(
      points(8, (u) => pad((u * 2 - 1) * width * 0.961, y - 0.041 - i * 0.048, 0.008)),
      0.009,
      id === 3 ? chrome : steel,
      8,
    );
  for (const s of sides) {
    const edge = l.W - 0.162;
    const lamp = (u: number, v: number) =>
      pad(s * mix(width + 0.008, edge, u), y + (v - 0.57) * (id === 3 ? 0.158 : 0.106) + u * 0.034, 0.012);
    c.panel(8, 3, lamp, '#202939');
    for (let j = 0; j < (id === 0 ? 3 : 2); j++) {
      const p = lamp(0.237 + j * 0.256, 0.392);
      p[2] += 0.01;
      c.ball(p, [0.033, 0.031, 0.018], chrome, [0, s * 0.377, 0], 7);
      p[2] += 0.008;
      c.ball(p, [0.023, 0.022, 0.018], bright, [0, s * 0.377, 0], 6);
    }
    c.line(
      points(8, (u) => {
        const p = lamp(u, 0.863 - 0.488 * (1 - u) ** 5);
        p[2] += 0.014;
        return p;
      }),
      id === 3 ? 0.016 : 0.011,
      bright,
      8,
    );
    const vent = (u: number, v: number) =>
      pad(s * mix(width + 0.048, edge - 0.019, u), mix(low, y - 0.104, v) + u * 0.019, 0.009);
    c.panel(5, 2, vent, ink);
    for (let j = 0; j < 3; j++)
      c.line(
        points(5, (u) => vent(u, (j + 0.51) / 3)),
        0.008,
        steel,
        5,
      );
  }
  c.line(
    points(12, (u) => pad((2 * u - 1) * (l.W - 0.144), bottom + 0.045, 0.014)),
    0.033,
    ink,
    12,
  );
  const plate = pad(0, bottom + 0.154, 0.043);
  c.block(plate, [0.514, 0.116, 0.018], pearl, 0);
  c.block([-0.229, plate[1], plate[2] + 0.012], [0.051, 0.109, 0.009], '#204d90', 0);
  const digits = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x6d];
  const strokes = [
    [0, 1, 1],
    [1, 0.5, 0],
    [1, -0.5, 0],
    [0, -1, 1],
    [-1, -0.5, 0],
    [-1, 0.5, 0],
    [0, 0, 1],
  ];
  const plateCode = [2, id + 1, 7 - id, (6 * id + 3) % 10, 10, 11];
  for (let j = 0; j < 6; j++) {
    const x = -0.151 + j * 0.061 + (j > 3 ? 0.036 : 0);
    for (let k = 0; k < 7; k++)
      if (digits[plateCode[j]] & (1 << k)) {
        const [dx, dy, horizontal] = strokes[k];
        c.block(
          [x + dx * 0.016, plate[1] + dy * 0.031, plate[2] + 0.017],
          [horizontal ? 0.036 : 0.008, horizontal ? 0.008 : 0.032, 0.004],
          ink,
          0,
        );
      }
    if (j === 4)
      c.block([x + 0.005, plate[1] - 0.015, plate[2] + 0.019], [0.008, 0.037, 0.005], ink, 0, [0, 0, 0.512]);
  }
  c.block(pad(0, y + 0.082, 0.013), [0.062, 0.062, 0.015], chrome, 0, [0, 0, PI * 0.25]);
  c.pipe([0, 0.01, 0], 1, 0.018, '#151616', [0, 0, 0], 21);
  const g = bake(c),
    key = g.getAttribute('detail'),
    tint = g.getAttribute('color');
  const enamel = new T.Color(colour);
  const xyz = g.getAttribute('position');
  const profile = new Float32Array(tint.count * 2);
  for (let i = 0; i < tint.count; i++) {
    const part = key.getX(i);
    profile[i * 2] = xyz.getX(i);
    profile[i * 2 + 1] = xyz.getY(i) - l.eye;
    if (xyz.getY(i) < 0.022 && Math.abs(xyz.getZ(i)) < 1.014) xyz.setZ(i, xyz.getZ(i) * L);
    if (part === 1) tint.setXYZ(i, enamel.r, enamel.g, enamel.b);
    if (part === 2 || part === 8) tint.setXYZ(i, 0.434, 0.48, 0.523);
    if (part === 12) tint.setXYZ(i, 0.028, 0.052, 0.079);
    if (part === 4) tint.setXYZ(i, 0.799, 0.912, 1);
  }
  g.setAttribute('cabin', new T.BufferAttribute(profile, 2));
  g.scale(0.916, 1, 0.928);
  g.rotateY(yaw);
  g.translate(offset, 0.385, -L * 0.928 - 0.186);
  return g;
}

/** Keep the actual metres and ray directions inside each car. Mapping
 * geometry forward along the sightline fits the stock in the 3 cm gap
 * between a solid cadastral wall and its glass, without cutting the block.
 * Perspective clipping uses the real glass rectangle in shop coordinates. */
function displayMaterial() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.421, vertexColors: true, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'vega-dealer-1';
  mat.onBeforeCompile = (s) => {
    const head = 'varying vec2 vSeat;varying vec3 vBay;varying vec4 vProduct;\n';
    s.vertexShader =
      'attribute float detail;attribute vec2 cabin;\n' +
      head +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vec3 eyeDisplay=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
   float lift=clamp((position.z+5.)/5.15,.0,1.);
   float depth=.147+.029*pow(lift,1.793);
   float gap=max(.00001,eyeDisplay.z-position.z);
   vec2 glassPoint=mix(eyeDisplay.xy,position.xy,(eyeDisplay.z-.181)/gap);
   vBay=vec3(glassPoint,eyeDisplay.z);
   vProduct=vec4(position,detail);
   vSeat=cabin;
   transformed=vec3(mix(eyeDisplay.xy,position.xy,(eyeDisplay.z-depth)/gap),depth);
  `,
      );
    s.fragmentShader =
      head +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   if(vBay.z<.185||abs(vBay.x)>1.808||abs(vBay.y-1.479)>.836)discard;
   #include <color_fragment>
  `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
   #include <normal_fragment_begin>
   vec3 aim=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-aim,normal),viewMatrix);
   float glancing=1.-clamp(dot(aim,normal),.0,1.);
   float part=floor(vProduct.w+.5);
   float y=ray.y+.093*ray.x;
   float skyline=smoothstep(.024,.141,y);
   float ceiling=1.-smoothstep(.004,.033+fwidth(y),abs(y-.471));
   float door=1.-smoothstep(.023,.078+fwidth(y),abs(ray.x*.57+.3*ray.z-.294));
   float acrylic=step(.5,part);
   float specular=.031+.276*pow(glancing,3.54);
   float occlusion=.43+.57*smoothstep(.512,1.39,vProduct.y);
   if(part==1.){metalnessFactor=.31;roughnessFactor=.234;}
   if(part==12.){
    float horizon=smoothstep(.48,.53,ray.y);
    vec2 side=vec2(abs(vSeat.x),vSeat.y);
    float headrest=1.-smoothstep(.096,.126,length((side-vec2(.356,-.008))*vec2(.829,1.213)));
    float shoulders=1.-smoothstep(.149,.194,length((side-vec2(.351,-.274))*vec2(.632,1.)));
    float mirror=1.-smoothstep(.0,.017,length(max(abs(vSeat-vec2(.0,.116))-vec2(.131,.029),vec2(.0))));
    float pad=max(max(headrest,shoulders),mirror);
    diffuseColor.rgb*=.947-.867*pad;
    acrylic*=1.-.716*pad;
    totalEmissiveRadiance+=vec3(.034,.047,.061)*(1.-pad);
    float guide=abs(fract(ray.x*1.72)-.5);
    float glare=smoothstep(.478,.499,guide);
    totalEmissiveRadiance+=vec3(.062,.084,.093)*(glare+.26)*horizon;
    roughnessFactor=.139;
   }
   if(part==4.)totalEmissiveRadiance+=vec3(1.,.992,.921)*.793;
   if(part==8.||part==2.){metalnessFactor=.641;roughnessFactor=.196;}
   totalEmissiveRadiance+=(vec3(.666,.811,.963)*((.076*skyline+.411*ceiling+.088*door)+specular)*acrylic+diffuseColor.rgb*.14)*occlusion;
   diffuseColor.rgb*=occlusion;
  `,
        );
  };
  return mat;
}

export function showWindows(fronts: Front[], mobile: boolean, masks?: Masking, keep?:(f:Front,x:number,y:number,w:number,h:number)=>boolean) {
  const root = new T.Group();
  root.name = 'Autos RS · Ronda del Valle';
  const mat = displayMaterial();
  for (const f of fronts) {
    if (f.project !== 'autos-rs-montijo') continue;
    for (const s of sides) {
      if(keep&&!keep(f,f.w*.324*s,1.42,3.98,2.7))continue;
      const parts =
        s < 0
          ? [stock(0, 0xaf2631, -0.972, 0.027, mobile), stock(1, 0xdddcd5, 0.968, -0.041, mobile)]
          : [stock(3, 0x3b6483, 0.596, -0.192, mobile)];
      const geo = mergeGeometries(parts);
      for (const g of parts) g.dispose();
      const models = new T.Mesh(geo, mat);
      models.name = s < 0 ? 'Alquiler' : 'Ocasión';
      const x = f.w * 0.324 * s;
      models.position.set(f.x + x * cos(f.yaw), 0, f.z - x * sin(f.yaw));
      models.rotation.y = f.yaw;
      models.layers.enable(5);
      masks?.object(models, f.shellId);
      geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1.479, 0.15), 2.531);
      root.add(models);
    }
  }
  return root;
}
