import * as T from 'three';
import {
  Casting,
  bake,
  type Vec,
  type Layout,
  PI,
  Q,
  tau,
  mix,
  points,
  sides,
  sin,
  cos,
  chrome,
  trim,
  dial,
  ink,
  dark,
  rubber,
  carbon,
} from './layout';
import { accents, cluster, type Display } from './cluster';

const leather = '#33383d',
  velour = '#3b3e40',
  satin = '#727780',
  black = '#14171c';

function lining(l: Layout) {
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.63, vertexColors: true });
  mat.customProgramCacheKey = () => 'vega-cabin-1';
  mat.onBeforeCompile = (s) => {
    s.uniforms.stitch = { value: new T.Color(accents[l.id]) };
    s.vertexShader =
      'attribute float detail;varying vec4 vTrim;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvTrim=vec4(position,detail);',
      );
    s.fragmentShader =
      'varying vec4 vTrim;uniform vec3 stitch;\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
   #include <normal_fragment_begin>
   float code=floor(vTrim.w+.5);
   vec3 eyeRay=normalize(vViewPosition);
   float edge=pow(1.-clamp(dot(eyeRay,normal),0.,1.),3.);
   vec3 reflectRay=reflect(-eyeRay,normal);
   float sunband=smoothstep(.03,.095,reflectRay.y)*(1.-smoothstep(.102,.41,reflectRay.y));
   float sky=smoothstep(-.04,.94,reflectRay.y);
   if(code==2.||code==9.){
     diffuseColor.rgb=stitch*(code==2.?.47:.19);
     totalEmissiveRadiance+=stitch*(code==2.?.098:.89);
     metalnessFactor=.22;roughnessFactor=.346;
   }else if(code==8.){
     diffuseColor.rgb=vec3(.39,.425,.453);
     roughnessFactor=.247;metalnessFactor=.72;
     totalEmissiveRadiance+=vec3(.86,.95,1.)*(.041+.36*edge+.412*sky+.82*sunband);
   }else if(code==7.){
     vec2 local=vec2(vTrim.x,vTrim.y+vTrim.z*.618);
     vec2 q=vec2(local.x+local.y,local.x-local.y)*431.;
     float weave=sin(q.x)*sin(q.y)*(1.-smoothstep(1.7,3.8,fwidth(q.x)));
     diffuseColor.rgb=vec3(.022,.026,.031)*(1.+weave*.57);
     metalnessFactor=.36;roughnessFactor=.291;
     totalEmissiveRadiance+=diffuseColor.rgb*(.25+.94*sky+sunband*.67+edge);
   }else{
     // Model-space grain stays attached to the hide at full steering lock.
     vec3 tex=fract(vTrim.xyz*vec3(73.91,141.62,125.85));
     tex+=dot(tex,tex.yxz+11.12);
     float grain=fract((tex.x+tex.y)*tex.z)-.5;
     diffuseColor.rgb*=1.+grain*.168;
     roughnessFactor+=grain*.095;
     totalEmissiveRadiance+=diffuseColor.rgb*(.26+.54*edge+.48*sky);
   }
   `,
      );
  };
  return mat;
}

function steering(l: Layout, mobile: boolean) {
  const c = new Casting(),
    flat = l.coupe ? 0.136 : l.hatch ? 0.154 : 0.168;
  const ring = (a: number, b: number, extra = 0): Vec => {
    const nx = sin(a),
      ny = cos(a);
    const grip = Math.exp(-((Math.abs(nx) - 0.942) ** 2) * 89);
    const r = 0.172 + (0.017 + grip * 0.004 + extra) * cos(b);
    const y = 0.172 * ny;
    const lower = y < -flat + 0.018 ? -flat + 0.018 * Math.exp((y + flat - 0.018) / 0.018) : y;
    return [nx * r, lower + ny * (r - 0.172), (0.019 + extra + grip * 0.004) * sin(b) + 0.0065 * grip];
  };
  const n = mobile ? 52 : 92;
  c.panel(n, mobile ? 9 : 14, (u, v) => ring(u * tau, tau * v), leather);
  for (const side of sides) {
    c.panel(14, 9, (u, v) => ring(side * (1.025 + u * 1.12), tau * v, 0.0009), black);
    c.line(
      points(24, (u) => ring(side * (0.075 + u * 3.018), -2.396, 0.0016)),
      0.00088,
      trim,
      27,
    );
    c.panel(3, 10, (u, v) => ring(side * (0.058 + u * 0.026), v * tau, 0.001), chrome);
    const x = side * 0.095;
    c.loft(
      [
        [side * 0.047, -0.034, -0.006, 0.032, 0.018],
        [x, -0.013, 0.002, 0.025, 0.018],
        [side * 0.127, 0.002, 0.001, 0.025, 0.019],
        [side * 0.164, 0.016, 0.005, 0.018, 0.014],
      ],
      carbon,
      10,
    );
    c.line(
      [
        [side * 0.049, -0.067, -0.007],
        [side * 0.073, -0.049, -0.008],
        [side * 0.139, -0.016, -0.009],
        [side * 0.151, -0.015, -0.008],
      ],
      0.0048,
      chrome,
      9,
    );
    c.block([side * 0.107, 0.002, -0.018], [0.076, 0.042, 0.016], dark, 0.007, [0, 0, 0.24 * side]);
    c.pipe([side * 0.097, -0.001, -0.031], 0.011, 0.008, chrome, [Q, 0, 0], 16);
    c.pipe([side * 0.097, -0.001, -0.037], 0.009, 0.006, ink, [Q, 0, 0], 16);
    for (const d of sides) {
      const b = 0.006 + 0.009 * d;
      c.block([side * 0.124, b, -0.027], [0.013, 0.01, 0.004], leather, 0.001, [0, 0, 0.24 * side]);
      c.block([side * 0.124, b, -0.03], [0.005, 0.0013, 0.001], dial, 0);
      if (d > 0) c.block([side * 0.124, b, -0.03], [0.0013, 0.005, 0.001], dial, 0);
    }
    c.line(
      [
        [side * 0.061, -0.032, -0.004],
        [side * 0.037, -0.085, 0.024],
        [side * 0.022, -flat, 0.001],
      ],
      0.0125,
      carbon,
      8,
    );
    c.line(
      [
        [side * 0.056, -0.056, -0.019],
        [side * 0.031, -0.084, 0.008],
        [side * 0.015, -flat, -0.007],
      ],
      0.0033,
      chrome,
      8,
    );
  }
  c.panel(3, 12, (u, v) => ring((u - 0.5) * 0.11, v * tau, 0.0011), trim);
  c.pipe([0, -0.013, 0.045], 0.051, 0.095, black, [Q, 0, 0], 24, 0.76);
  c.pipe([0, -0.008, -0.01], 0.071, 0.041, velour, [Q, 0, 0], 32, 1.016);
  c.ring([0, -0.008, -0.029], 0.066, 0.0034, chrome, [0, 0, 0], 32);
  c.ball([0, -0.008, -0.031], [0.067, 0.064, 0.023], rubber, undefined, 24);
  c.ring([0, -0.005, -0.054], 0.025, 0.0018, chrome, [0, 0, 0], 24);
  c.pipe([0, -0.005, -0.055], 0.022, 0.003, carbon, [Q, 0, 0], 24);
  // Embossed, three-part RS workshop mark.
  for (let j = 0; j < 3; j++)
    c.block(
      [0.009 - j * 0.009, -0.005, -0.057],
      [0.005, 0.019, 0.0017],
      j === 2 ? trim : chrome,
      0,
      [0, 0, 0.39],
    );
  return bake(c);
}

function pedestal(c: Casting, l: Layout, displays: Display[], mobile: boolean) {
  const { id, dx, dz, eye, W, B } = l;
  const z = dz + 0.541,
    y = eye - 0.283;
  const flank = W - 0.126;
  const depth = (x: number) => z + 0.039 - 0.101 * Math.pow(x / flank, 4);
  const crown = (x: number) =>
    y + 0.046 + 0.022 * Math.cos((x - 0.14) * 4.15) + 0.018 * Math.exp(-((x - dx) ** 2) * 18);
  // Compound upper crash pad and scuttle return, tied to the exact screen.
  c.panel(
    36,
    8,
    (u, v) => {
      const x = mix(l.baseWidth(B), flank, v) * (u * 2 - 1);
      return [x, mix(l.top(B, x)[1] - 0.017, crown(x), v) + 0.031 * sin(v * PI), mix(B + 0.005, depth(x), v)];
    },
    leather,
  );
  c.panel(
    36,
    12,
    (u, v) => {
      const x = (u * 2 - 1) * flank;
      return [x, crown(x) - 0.475 * v, depth(x) - 0.038 * sin(Math.min(1, v * 3) * Q) + 0.026 * v];
    },
    rubber,
  );
  for (const side of sides) {
    const rail = (v: number, offset: number): Vec => {
      const p = l.screen(1, side, v);
      return [p[0] - side * offset, p[1] - 0.012, p[2] - 0.023];
    };
    c.line(
      points(16, (v) => rail(v, 0.016)),
      0.035,
      leather,
      20,
    );
    c.line(
      points(16, (v) => rail(v, 0.048)),
      0.005,
      black,
      20,
    );
    c.line(
      points(16, (v) => rail(v, 0.046)),
      0.0016,
      satin,
      20,
    );
    const start = side > 0 ? dx + 0.196 : -0.191,
      end = side * (flank - 0.02);
    for (const [j, col] of [chrome, dial, black].entries()) {
      c.line(
        points(16, (v) => {
          const x = mix(start, end, v);
          return [x, crown(x) - 0.113 - 0.0065 * j, depth(x) - 0.038];
        }),
        j === 0 ? 0.0032 : 0.002,
        col,
        19,
      );
    }
    const sill = (v: number): Vec => {
      const zz = dz - 0.289 + v * 0.598;
      return [side * (l.baseWidth(zz) - 0.037), l.beltline(zz) - 0.047, zz];
    };
    c.line(points(11, sill), 0.044, rubber, 12);
    for (const [j, col] of [chrome, dial].entries())
      c.line(
        points(11, (v) => {
          const [x, h, d] = sill(v);
          return [x - side * 0.043, h - 0.012 - 0.008 * j, d];
        }),
        j ? 0.0019 : 0.0034,
        col,
        12,
      );
    // Turbine vents have a brushed rim and recessed, directional fins.
    const x = side * (flank - 0.076),
      height = crown(x) - 0.059,
      zz = depth(x) - 0.057;
    c.pipe([x, height, zz], 0.054, 0.031, black, [Q, 0, 0], 24);
    c.ring([x, height, zz - 0.016], 0.053, 0.004, chrome, [0, 0, 0], 26);
    c.ring([x, height, zz - 0.017], 0.045, 0.0019, trim, [0, 0, 0], 24);
    for (let i = 0; i < 10; i++) {
      const a = PI * i * 0.2;
      c.block([x + 0.025 * sin(a), height + 0.025 * cos(a), zz - 0.019], [0.005, 0.039, 0.008], satin, 0, [
        0,
        0,
        -a + 0.31,
      ]);
    }
    c.pipe([x, height, zz - 0.021], 0.013, 0.011, chrome, [Q, 0, 0], 15);
    c.pipe([x, height, zz - 0.028], 0.009, 0.004, dark, [Q, 0, 0], 15);
    const px = dx + 0.134 * side;
    c.block([px, eye - 0.328, dz + 0.448], [0.029, 0.089, 0.009], chrome, 0.004, [0.213, 0, 0.18 * side]);
    c.block([px, eye - 0.304, dz + 0.437], [0.016, 0.0024, 0.003], dark, 0);
    if (side < 0) c.block([px, eye - 0.304, dz + 0.437], [0.0024, 0.016, 0.003], dark, 0);
    c.pipe([dx + side * 0.117, eye - 0.349, dz + 0.499], 0.011, 0.176, ink, [0, 0, Q], 13);
    c.pipe([dx + side * 0.197, eye - 0.349, dz + 0.499], 0.017, 0.086, rubber, [0, 0, Q], 16);
    for (const offset of [0.185, 0.201, 0.228])
      c.pipe([dx + side * offset, eye - 0.349, dz + 0.499], 0.0177, 0.0025, satin, [0, 0, Q], 16);
  }
  // The central screen angles toward the driver. Build its bevel with
  // exactly the same yaw and rake as the LCD projection below.
  for (const [n, d] of displays.entries()) {
    const { w, h, x, y, z: zz, tilt, yaw } = d;
    for (const [j, col] of [leather, chrome, black].entries()) {
      const t = [0.052, 0.014, 0.007][j],
        border = [0.046, 0.029, 0.022][j];
      const p: Vec = [x + t * sin(yaw), y - t * sin(tilt) * cos(yaw), zz + t * cos(yaw) * cos(tilt)];
      c.block(p, [w + border, h + border, t * 1.747], col, [0.016, 0.009, 0.006][j], [tilt, yaw, 0]);
    }
    if (n === 0) {
      const eyebrow = (u: number, v: number): Vec => {
        const xx = (u - 0.5) * (w + 0.081 - v * 0.029);
        return [
          x + xx,
          y + h * 0.5 + 0.034 - 0.087 * Math.pow((u - 0.5) * 2, 6) - 0.045 * v * v,
          zz - 0.041 + 0.267 * v + 0.034 * Math.pow(u * 2 - 1, 4),
        ];
      };
      c.panel(24, 7, eyebrow, id === 4 ? carbon : velour);
      c.line(
        points(25, (u) => eyebrow(u, 0)),
        0.007,
        leather,
        25,
      );
      c.line(
        points(25, (u) => eyebrow(u, 0.035)),
        0.0017,
        trim,
        25,
      );
    }
  }
  c.block([0, y - 0.232, z - 0.063], [0.354, 0.25, 0.177], rubber, 0.036, [0.27, 0, 0]);
  for (const s of sides) {
    const x = s * 0.133;
    c.pipe([x, y - 0.194, z - 0.23], 0.026, 0.041, chrome, [Q + 0.24, 0, 0], 24);
    c.pipe([x, y - 0.188, z - 0.254], 0.021, 0.009, black, [Q + 0.24, 0, 0], 24);
    c.ring([x, y - 0.188, z - 0.26], 0.018, 0.0014, dial, [0.24, 0, 0], 24);
    c.line(
      [
        [s * 0.171, y - 0.079, z - 0.193],
        [s * 0.167, y - 0.185, z - 0.249],
        [s * 0.134, y - 0.284, dz + 0.146],
        [s * 0.104, y - 0.301, dz - 0.023],
      ],
      0.005,
      chrome,
      11,
    );
  }
  for (let i = -3; i <= 3; i++) {
    c.block([i * 0.026, y - 0.198, z - 0.212], [0.023, 0.029, 0.008], black, 0.003, [0.24, 0, 0]);
    c.block([i * 0.026, y - 0.195, z - 0.218], [0.011, 0.002, 0.002], i ? chrome : '#f16651', 0);
  }
  c.block([0, y - 0.263, z - 0.263], [0.24, 0.083, 0.061], carbon, 0.021, [0.347, 0, 0]);
  c.pipe([0, y - 0.263, z - 0.294], 0.037, 0.048, chrome, [Q + 0.347, 0, 0], 24);
  c.pipe([0, y - 0.258, z - 0.321], 0.033, 0.013, ink, [Q + 0.347, 0, 0], 24);
  if (!mobile) {
    for (const side of sides)
      for (let i = 0; i < 18; i++) {
        const x = side * (0.248 + 0.021 * i);
        c.block([x, l.top(B, x)[1] - 0.005, B - 0.083], [0.012, 0.011, 0.078], black, 0, [
          0.01,
          side * 0.241,
          0,
        ]);
      }
  }
}

export function cockpit(l: Layout, mobile: boolean) {
  const root = new T.Group();
  root.name = 'Puesto de conducción';
  const body = new Casting(),
    mat = lining(l);
  const displays: Display[] = [
    { x: l.dx, y: l.eye - 0.304, z: l.dz + 0.492, w: 0.303, h: 0.113, tilt: 0.312, yaw: 0 },
    {
      x: 0,
      y: l.eye - 0.284,
      z: l.dz + 0.448,
      w: l.coupe ? 0.286 : 0.31,
      h: l.coupe ? 0.159 : 0.174,
      tilt: 0.226,
      yaw: -0.258,
    },
  ];
  pedestal(body, l, displays, mobile);
  const screens = cluster(l, displays);
  const fixed = new T.Mesh(bake(body), mat),
    wheel = new T.Mesh(steering(l, mobile), mat);
  fixed.name = 'Consola';
  wheel.name = 'Volante';
  const column = new T.Group();
  column.position.set(l.dx, l.eye - 0.355, l.dz + 0.394);
  column.rotation.x = 0.307;
  column.add(wheel);
  root.add(fixed, column, screens.root);
  return {
    root,
    update(steer: number, speed: number, rpm: number, light: number, damage: number, suspension?:readonly number[]) {
      wheel.rotation.z = T.MathUtils.clamp(steer, -1, 1) * 1.72;
      screens.update(speed, rpm, light, damage, suspension);
    },
    dispose() {
      fixed.geometry.dispose();
      wheel.geometry.dispose();
      screens.dispose();
      mat.dispose();
      root.removeFromParent();
    },
  };
}
