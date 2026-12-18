import { DoubleSide, MeshStandardMaterial, type Material } from 'three';
import { type Coachwork, type XYZ, mix, PI, TAU, cosine, sine, smooth, profile, points } from './vehicles-kit';
import { type Measures, type Finishes, half, nickel, piano, SIDES, silver } from './vehicles-body';

type Mould = (u: number, v: number, raise?: number) => XYZ;

// A contour starts at the centre of the bumper and wraps round the wing.
// This gives the lenses, running lights and their gaskets the same curvature.
function wrap(m: Measures, end: number, d: number) {
  return (station: number, y: number, raise = 0): XYZ => {
    const band = 0.8;
    const x = end * (half - Math.max(0, station - band));
    const top = m.belt(x);
    const rim = m.side(x, Math.min(top, y), d);
    const p = station <= band ? m.face(end, rim[2] * (station / band), y) : rim;
    if (station > band && end === 1 && y > top) {
      const offset = m.face(1, p[2], y)[0] - m.face(1, p[2], top)[0];
      p[0] += offset * (1 - smooth((station - band) / 0.129));
    }
    const angle = Math.min(1, station / band) ** 3 * 0.69 + smooth((station - band) / 0.218) * (PI / 2 - 0.69);
    const rise = Math.max(0, y - top);
    p[0] += end * (cosine(angle) * raise - 0.44 * rise);
    p[1] = y;
    p[2] += d * (sine(angle) * raise - 0.18 * rise);
    return p;
  };
}

function rim(
  c: Coachwork,
  mat: Material,
  shape: Mould,
  depth: number,
  thickness: number,
  hex: string,
  steps = 22,
) {
  const outline = [
    ...points(steps, (u) => shape(u, 0, depth)),
    ...points(4, (v) => shape(1, v, depth)).slice(1),
    ...points(steps, (u) => shape(1 - u, 1, depth)).slice(1),
    ...points(4, (v) => shape(0, 1 - v, depth)).slice(1, -1),
  ];
  c.line(mat, outline, thickness, steps * 2 + 10, true, hex);
}

function circle(
  c: Coachwork,
  mat: Material,
  shape: Mould,
  x: number,
  y: number,
  rx: number,
  ry: number,
  inner: number,
  raise: number,
  hex: string,
) {
  c.patch(
    mat,
    20,
    1,
    (u, v) => {
      const r = mix(inner, 1, v);
      return shape(x + rx * cosine(u * TAU) * r, y + ry * sine(u * TAU) * r, raise);
    },
    true,
    hex,
  );
}

function clearCover(c: Coachwork, golf: boolean) {
  return c.studio.material('vehicle/outer-lens/' + golf, () => {
    const power = { value: 0 };
    if (!golf)
      c.studio.turns.push(() => {
        power.value = c.studio.action('autos-rs-montijo');
      });
    const lens = new MeshStandardMaterial({
      color: '#61737b',
      metalness: 0.472,
      roughness: 0.079,
      transparent: true,
      opacity: golf ? 0.137 : 0.151,
      envMapIntensity: 1.324,
      side: DoubleSide,
      depthWrite: false,
    });
    lens.userData.needsUV = true;
    lens.forceSinglePass = true;
    lens.onBeforeCompile = (shader) => {
      shader.uniforms.beamPower = power;
      shader.vertexShader =
        'varying vec2 vCover;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCover=uv;');
      shader.fragmentShader =
        `
        uniform float beamPower;
        varying vec2 vCover;
        float scatter(vec2 p){
          p*=vec2(4.5,2.1);
          float r=dot(p,p);
          return exp(-r*1.23)+.68*exp(-r*6.);
        }
      ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float fresnel=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        vec2 diff=(vCover-.5)*vec2(.96,1.);
        float edge=smoothstep(.376,.507,max(abs(diff.x),abs(diff.y)));
        float panel=1.-smoothstep(.007,.03,abs(R.y-.493));
        float first=scatter(vCover-vec2(.356,.529));
        float second=scatter(vCover-vec2(.652,.535));
        float bloom=(first+second)*beamPower;
        float glare=beamPower*(1.-smoothstep(.005,.047,abs(vCover.y-.516)))*.21;
        outgoingLight+=vec3(.439,.494,.575)*(panel+edge*.289+fresnel*.691);
        outgoingLight+=vec3(.67,.793,.931)*(bloom+glare);
        diffuseColor.a+=fresnel*.13+edge*.088+min(.397,bloom*.405);
        #include <opaque_fragment>
      `,
        );
    };
    lens.customProgramCacheKey = () => 'vehicle/projector-cover';
    return lens;
  });
}

// The glass follows the sheet metal, while the projector barrels point
// almost straight ahead. Their optical axes do not follow the sweep of the wing.
function headlights(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { golf } = m;
  const low = profile(
    golf
      ? [
          [0, 0.729],
          [0.153, 0.722],
          [0.703, 0.733],
          [0.918, 0.751],
          [1, 0.783],
        ]
      : [
          [0, 0.747],
          [0.102, 0.743],
          [0.597, 0.786],
          [0.87, 0.827],
          [0.953, 0.863],
          [1, 0.911],
        ],
  );
  const high = profile(
    golf
      ? [
          [0, 0.857],
          [0.28, 0.892],
          [0.643, 0.923],
          [0.844, 0.941],
          [0.958, 0.938],
          [1, 0.914],
        ]
      : [
          [0, 0.784],
          [0.162, 0.891],
          [0.352, 0.97],
          [0.765, 1.048],
          [0.935, 1.066],
          [1, 1.026],
        ],
  );
  for (const d of SIDES) {
    const skin = wrap(m, 1, d);
    const lamp: Mould = (u, v, r = 0) => {
      const s = golf ? mix(0.355 + v * 0.071, 0.97 + 0.126 * v, u) : mix(0.469 + 0.033 * v, 1.013 + 0.059 * v, u);
      const y = mix(low(u), high(u), v);
      return skin(s, y, 0.008 + r);
    };
    c.patch(f.gloss, road ? 15 : 31, road ? 4 : 9, lamp, d > 0);
    if (!road) {
      rim(c, f.trim, lamp, 0.002, 0.009, '#0d1013', 24);
      rim(c, f.bright, lamp, 0.006, 0.0037, '#777e8a', 24);
      c.patch(
        f.bright,
        30,
        7,
        (u, v) => lamp(0.032 + u * 0.932, mix(0.166, 0.887, v), 0.006),
        d > 0,
        golf ? '#131a21' : '#282d34',
      );
      // Baffles behind each lamp pick up the sky differently from the piano black reflector.
      for (let i = 0; i < 16; i++) {
        const dx = 0.074 + 0.055 * i;
        c.patch(
          f.bright,
          1,
          2,
          (u, v) => lamp(dx + u * 0.011 + v * 0.024, 0.181 + v * 0.687, 0.008),
          d > 0,
          golf ? '#22272e' : '#414449',
        );
      }
    }
    const lowerGuide = (u: number) => (golf ? 0.183 + 0.034 * u : 0.119 + 0.163 * (1 - smooth(u / 0.179)));
    const guide = (u: number, v: number) =>
      lamp(0.027 + 0.91 * u, lowerGuide(u) + v * (road ? 0.094 : 0.055), 0.021);
    c.patch(f.lamp, road ? 14 : 32, 1, guide, d > 0);
    if (golf) {
      c.patch(
        d > 0 ? f.signal : f.bright,
        18,
        1,
        (u, v) => lamp(0.168 + u * 0.653, 0.038 + v * 0.067, 0.014),
        d > 0,
        '#767b86',
      );
      if (!road) {
        for (let i = 0; i < 10; i++) {
          c.patch(
            f.bright,
            1,
            1,
            (u, v) => lamp(0.192 + i * 0.067 + 0.029 * u, 0.071 + 0.041 * v, 0.015),
            d > 0,
            i % 3 === 0 ? '#896850' : '#7a818a',
          );
        }
      }
    } else {
      c.patch(
        f.lamp,
        6,
        1,
        (u, v) => lamp(0.023 + 0.042 * v + 0.119 * u * u, lowerGuide(0) + u * 0.54, 0.021),
        d > 0,
      );
    }
    for (const middle of golf ? [0.321, 0.652] : [0.337, 0.652]) {
      if (road) {
        circle(c, f.lamp, lamp, middle, 0.61, 0.039, 0.127, 0.002, 0.032, silver);
        continue;
      }
      const outside = middle > 0.5;
      const center = golf ? (outside ? 0.851 : 0.822) : outside ? 0.926 : 0.873;
      const halfHeight = golf ? (outside ? 0.049 : 0.044) : outside ? 0.066 : 0.057;
      const anchor = (s: number, y: number, r: number) => lamp(s, (y - low(s)) / (high(s) - low(s)), r);
      // The clear cover runs around the wing. The projector frames sit
      // level across it, each centred on its own mechanical mounting axis.
      // Keep rows horizontal and allow only a few mm of lateral slant.
      const reflector: Mould = (u, v, offset = 0) => {
        const lift = 0.12 * Math.pow(Math.abs(2 * u - 1), 3);
        const inset = (1 - smooth(v / 0.25) + smooth((v - 0.8) / 0.2)) * (golf ? 0.17 : 0.188);
        const y = center + halfHeight * (2 * v - 1 + lift);
        if (!golf) {
          const a = (u - 0.5) * (1 - inset);
          const depth =
            (outside ? 2.206 : 2.315) -
            (outside ? 0.123 : 0.059) * a -
            (outside ? 0.095 : 0.123) * (v - 0.5) -
            0.034 * a * a;
          const across = (outside ? 0.858 : 0.716) + (outside ? 0.105 : 0.129) * a + 0.009 * (0.5 - v);
          return [depth + offset, y, d * (across + offset * (outside ? 0.844 : 0.321))];
        }
        const span = outside ? 0.116 : 0.131;
        const tilt = 0.036;
        const x = middle + span * (2 * u - 1) * (1 - inset) + tilt * (v - 0.5);
        const p = anchor(x, y, 0.012 + offset);
        const z = anchor(x, center, 0.012 + offset)[2];
        p[2] = mix(p[2], z, 0.311);
        return p;
      };
      c.patch(f.bright, 7, 5, reflector, d > 0, golf ? '#65696d' : '#84888d');
      c.patch(f.trim, 7, 4, (u, v) => reflector(0.042 + u * 0.916, 0.071 + v * 0.858, 0.004), d > 0, piano);
      c.line(
        f.bright,
        [
          reflector(0.044, 0.749, 0.009),
          reflector(0.046, 0.252, 0.009),
          reflector(0.146, 0.119, 0.009),
          reflector(0.74, 0.096, 0.009),
          reflector(0.866, 0.178, 0.009),
          reflector(0.933, 0.839, 0.009),
        ],
        golf ? 0.0039 : 0.0043,
        13,
        false,
        '#d3d9db',
      );
      if (golf) {
        circle(c, f.bright, reflector, 0.414, 0.556, 0.267, 0.402, 0.02, 0.009, '#6d747f');
        circle(c, f.gloss, reflector, 0.414, 0.556, 0.232, 0.349, 0.01, 0.012, '#ffffff');
        circle(c, f.bright, reflector, 0.414, 0.556, 0.147, 0.209, 0.01, 0.014, '#223348');
        circle(c, f.gloss, reflector, 0.414, 0.556, 0.109, 0.137, 0.01, 0.016, piano);
        circle(c, f.bright, reflector, 0.342, 0.65, 0.051, 0.056, 0.01, 0.02, silver);
        circle(c, f.bright, reflector, 0.502, 0.49, 0.032, 0.035, 0.01, 0.019, '#455965');
        c.patch(
          f.bright,
          5,
          3,
          (u, v) => reflector(0.127 + 0.72 * u, 0.754 + v * 0.101 + 0.054 * u, 0.019 + 0.003 * sine(v * PI)),
          d > 0,
          '#a8b7c5',
        );
        c.patch(
          f.bright,
          5,
          1,
          (u, v) => reflector(0.136 + 0.683 * u, 0.786 + 0.027 * v + 0.05 * u, 0.023),
          d > 0,
          '#e1e3e7',
        );
        c.patch(
          f.bright,
          5,
          2,
          (u, v) => reflector(0.663 + 0.152 * u + 0.092 * v, 0.151 + v * 0.657, 0.019 + 0.005 * sine(u * PI)),
          d > 0,
          '#e7e9f1',
        );
        c.patch(
          f.lamp,
          1,
          1,
          (u, v) => reflector(0.719 + 0.069 * u + 0.079 * v, 0.237 + v * 0.517, 0.026),
          d > 0,
        );
      } else {
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            const projector: Mould = (u, v, z = 0) => {
              const dx = (u - 0.5) * (0.321 + 0.055 * sine(v * PI));
              const dy = (v - 0.5) * (0.223 + 0.115 * sine(u * PI));
              return reflector(
                0.305 + i * 0.388 + dx,
                0.316 + j * 0.357 + dy,
                0.012 + 0.003 * sine(v * PI) * sine(u * PI) + z,
              );
            };
            const outer = j === 1 ? '#989fa6' : '#7a8084';
            c.patch(f.bright, 4, 4, projector, d > 0, outer);
            c.patch(
              f.bright,
              4,
              3,
              (u, v) => projector(0.04 + 0.917 * u, 0.057 + 0.867 * v, 0.003),
              d > 0,
              '#374652',
            );
            c.patch(
              f.bright,
              4,
              3,
              (u, v) => projector(0.106 + 0.8 * u, 0.256 + 0.586 * v, 0.005 + 0.002 * sine(PI * u)),
              d > 0,
              '#8f9fa9',
            );
            c.patch(
              f.bright,
              5,
              1,
              (u, v) => projector(0.106 + 0.8 * u, 0.155 + 0.147 * v, 0.007),
              d > 0,
              '#d8dcde',
            );
            for (let index = 0; index < 4; index++) {
              const start = 0.141 + index * 0.192;
              c.patch(
                f.bright,
                1,
                1,
                (u, v) => projector(start + 0.036 * u, 0.082 + 0.292 * v, 0.008),
                d > 0,
                index % 2 ? '#7e7567' : '#535451',
              );
            }
            c.patch(
              f.led,
              3,
              1,
              (u, v) => projector(0.151 + u * 0.686, 0.473 + v * 0.211, 0.008 + 0.001 * sine(PI * u)),
              d > 0,
            );
          }
      }
    }
    if (!road) {
      // A restrained, optically clear outer lens catches the long overhead
      // strips without erasing the individual light cells underneath.
      const lens = clearCover(c, golf);
      c.patch(
        lens,
        28,
        8,
        (u, v) =>
          lamp(
            0.007 + u * 0.984,
            0.019 + v * 0.961,
            0.006 + (golf ? 0.045 : 0.077) * Math.pow(sine(PI * u) * sine(PI * v), 0.64),
          ),
        d > 0,
      );
    }
  }
}

// Pitch is fixed in metres. The surrounding frame curves inwards at the
// bottom of the grille, clipping its outer cells instead of stretching them.
function honeycomb(c: Coachwork, f: Finishes, mid: Mould, span: (v: number) => number, road: boolean) {
  const horizontal = 0.069,
    vertical = 0.0858;
  const corners = [
    [1, 0],
    [0.5, 1],
    [-0.5, 1],
    [-1, 0],
    [-0.5, -1],
    [0.5, -1],
    [1, 0],
  ];
  for (let row = 0; row < 11; row++) {
    const y = 0.067 + row * vertical;
    const k = (row % 2) * 1.5;
    for (let i = -3; i <= 3; i++) {
      const z = horizontal * (i * 3 + k);
      if (Math.abs(z) > span(y) - 0.063) continue;
      const polygon = (u: number, v: number, raise: number) => {
        const id = Math.round(u * 6);
        const a = corners[id][0],
          b = corners[id][1];
        const py = Math.max(0.014, Math.min(0.986, y + vertical * v * b));
        const px = Math.max(0.02, Math.min(0.98, 0.5 + (z + a * horizontal * v) / (2 * span(py))));
        return mid(px, py, raise);
      };
      c.patch(
        f.bright,
        6,
        1,
        (u, v) => polygon(u, 0.828 + v * 0.176, 0.012 + 0.003 * v),
        false,
        road ? '#686f76' : '#626466',
      );
      if (!road) {
        c.patch(f.trim, 6, 1, (u, v) => polygon(u, 0.828, 0.001 + v * 0.012), false, '#17191b');
        c.patch(f.bright, 6, 1, (u, v) => polygon(u, 0.965 + v * 0.037, 0.015 - 0.002 * v), false, '#a8a6a4');
      }
    }
  }
  for (const d of SIDES)
    for (let i = 0; i < 5; i++) {
      const y = 0.067 + vertical * (2 * i + 1);
      const x0 = horizontal * (Math.floor((span(y) - 0.064) / horizontal / 3) * 3 + 0.478);
      c.patch(
        f.trim,
        6,
        2,
        (u, v) => {
          const py = y + (v - 0.5) * 0.034;
          const z = mix(x0, span(py) - 0.012, u);
          return mid(0.5 + (d * 0.5 * z) / span(py), py, 0.011 + 0.006 * sine(PI * v));
        },
        d > 0,
        '#454749',
      );
      if (!road) {
        c.patch(
          f.bright,
          5,
          1,
          (u, v) => {
            const py = y + 0.008 + 0.009 * v;
            return mid(0.5 + (d * 0.5 * mix(x0, span(py) - 0.014, u)) / span(py), py, 0.019);
          },
          d > 0,
          '#818583',
        );
      }
    }
  if (!road) {
    const lens: Mould = (u, v, r = 0) => mid(0.5 + 0.054 * u, 0.873 + 0.114 * v, 0.024 + r);
    circle(c, f.gloss, lens, 0, 0, 0.625, 0.628, 0.001, 0.004, piano);
    circle(c, f.bright, lens, 0, 0, 0.253, 0.251, 0.003, 0.008, '#939ba4');
    circle(c, f.gloss, lens, 0, 0, 0.211, 0.207, 0.003, 0.011, piano);
    circle(c, f.bright, lens, -0.084, 0.061, 0.061, 0.052, 0.001, 0.015, silver);
  }
}

function grille(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { face, golf } = m;
  const zSpan = profile(
    golf
      ? [
          [0, 0.37],
          [1, 0.437],
        ]
      : [
          [0, 0.401],
          [0.076, 0.483],
          [0.625, 0.627],
          [0.753, 0.643],
          [0.924, 0.557],
          [1, 0.482],
        ],
  );
  const mid: Mould = (u, v, r = 0) => {
    const a = 2 * u - 1;
    const z = zSpan(v) * a;
    const y = golf ? mix(0.733, 0.858, v) : mix(0.398, 0.781, v) - Math.pow(a, 4) * (0.037 * v - 0.009);
    return face(1, z, y, 0.012 + r);
  };
  c.patch(f.dark, road ? 14 : 30, road ? 7 : 16, mid, true, '#07090e');
  if (!golf) honeycomb(c, f, mid, zSpan, road);
  rim(c, f.gloss, mid, 0.003, golf ? 0.008 : 0.018, piano, road ? 10 : 21);
  if (golf) {
    for (const v of [0.196, 0.643]) {
      c.patch(f.bright, 18, 1, (u, w) => mid(u, v + 0.076 * w, 0.017), true, v < 0.3 ? silver : '#606a73');
    }
    if (!road)
      for (let i = 0; i <= 12; i++) {
        c.patch(f.trim, 1, 3, (u, v) => mid(i * 0.077 + 0.025 + 0.009 * u, v, 0.006), true, '#171c22');
      }
  } else {
    rim(c, f.bright, mid, 0.018, 0.009, '#acadb3', road ? 10 : 25);
    if (!road) rim(c, f.gloss, mid, 0.024, 0.004, '#585d63', 21);
  }

  const chin: Mould = (u, v, r = 0) => {
    const span = golf ? 0.613 - 0.148 * v + 0.008 * sine(PI * v) : 0.722 - 0.176 * v;
    return face(1, span * (u * 2 - 1), mix(golf ? 0.282 : 0.247, golf ? 0.521 : 0.383, v), 0.018 + r);
  };
  c.patch(f.trim, 24, 7, chin, true, '#030507');
  if (!road) {
    rim(c, f.trim, chin, 0.002, 0.013, piano);
    for (let i = 1; i < 12; i++) {
      c.patch(f.dark, 1, 5, (u, v) => chin(i / 12 + 0.004 * (u - 0.5), v, 0.006), true, '#191a1c');
    }
    for (let i = 0; i < (golf ? 4 : 3); i++) {
      c.patch(
        f.trim,
        22,
        2,
        (u, v) => chin(u, 0.104 + i * (golf ? 0.23 : 0.332) + v * 0.039, 0.013 + sine(PI * v) * 0.007),
        true,
        '#27292b',
      );
    }
  }
  for (const d of SIDES) {
    const skin = wrap(m, 1, d);
    const vent: Mould = (u, v, r = 0) => {
      const inner = golf ? 0.682 - v * 0.124 - 0.012 * sine(PI * v) : 0.552 + 0.054 * v + 0.016 * sine(PI * v);
      const outer = golf ? 0.866 + 0.021 * sine(PI * v) : 0.882 + 0.024 * sine(PI * v);
      const z = mix(inner, outer, u);
      const y = golf ? mix(0.35, 0.506, v) + u * 0.012 : mix(0.259, 0.471, v) + 0.091 * u * v;
      return skin(z, y, 0.007 + r);
    };
    c.patch(f.dark, road ? 5 : 12, road ? 3 : 7, vent, d > 0, '#06070a');
    if (!golf && !road) {
      c.patch(f.gloss, 15, 4, (u, v) => vent(u, 0.401 * v, 0.006), d > 0);
      c.patch(f.bright, 13, 1, (u, v) => vent(u, 0.411 + 0.029 * v, 0.029), d > 0, '#636a6f');
      c.patch(
        f.gloss,
        16,
        2,
        (u, v) => skin(0.471 + 0.412 * u, 0.382 + 0.036 * v + 0.041 * u, 0.034 + 0.011 * sine(PI * v)),
        d > 0,
      );
      c.patch(
        f.bright,
        16,
        1,
        (u, v) => skin(0.472 + 0.413 * u, 0.413 + 0.007 * v + 0.041 * u, 0.039),
        d > 0,
        '#6a7175',
      );
      const flap = points(22, (t) => skin(0.576 + 0.042 * cosine(TAU * t), 0.517 + 0.045 * sine(TAU * t), 0.007));
      c.line(f.trim, flap.slice(0, -1), 0.0025, 22, true, '#141921');
    }
    if (!road) {
      rim(c, f.trim, vent, 0.002, golf ? 0.011 : 0.015, piano, 11);
      for (const row of golf ? [0.22, 0.601] : [0.259, 0.553]) {
        c.patch(
          f.bright,
          14,
          2,
          (u, v) => vent(u, row + 0.058 * v, 0.013 + sine(PI * v) * 0.004),
          d > 0,
          row > 0.6 && golf ? silver : '#343841',
        );
      }
      if (golf) {
        c.patch(
          f.bright,
          7,
          3,
          (u, v) => vent(0.583 + 0.249 * u, 0.662 + 0.246 * v, 0.018 + 0.003 * sine(v * PI)),
          d > 0,
          '#595957',
        );
        for (let i = 0; i < 5; i++)
          c.patch(
            f.bright,
            1,
            1,
            (u, v) => vent(0.591 + i * 0.046 + 0.029 * u, 0.681 + 0.194 * v, 0.022),
            d > 0,
            i % 2 === 0 ? '#b8b8b8' : '#848593',
          );
        circle(c, f.bright, vent, 0.699, 0.82, 0.057, 0.061, 0.001, 0.025, '#d7c6ba');
      } else {
        // Projector under a clear round cover, surrounded by a tapered
        // satin-black bezel with a horizontal brace through the intake.
        const lower: Mould = (u, v, r = 0) => vent(0.641 + 0.146 * u, 0.784 + 0.158 * v, 0.027 + r);
        circle(c, f.gloss, lower, 0, 0, 1.14, 1.135, 0.002, 0.001, piano);
        circle(c, f.bright, lower, 0, 0, 0.957, 0.956, 0.047, 0.003, '#b3b0a7');
        circle(c, f.gloss, lower, 0, 0, 0.855, 0.897, 0.001, 0.005, piano);
        for (let i = 0; i < 18; i++) {
          c.patch(
            f.bright,
            1,
            1,
            (u, v) => {
              const a = ((i + 0.661 * u) * TAU) / 18;
              return lower((0.346 + 0.419 * v) * cosine(a), (0.346 + 0.436 * v) * sine(a), 0.007 + 0.005 * v);
            },
            d > 0,
            i % 3 === 0 ? '#ada9a0' : '#736e64',
          );
        }
        circle(c, f.bright, lower, 0, 0, 0.517, 0.479, 0.001, 0.009, '#bdbdbc');
        circle(c, f.lamp, lower, -0.021, 0.067, 0.175, 0.183, 0.001, 0.012, '#dedede');
        circle(c, f.bright, lower, -0.281, -0.249, 0.116, 0.084, 0.001, 0.014, '#ededec');
      }
      for (const z of [0.365, 0.69]) {
        const outline = points(16, (t) =>
          skin(z + 0.014 * cosine(TAU * t), 0.613 + 0.014 * sine(TAU * t), 0.002),
        );
        c.line(f.trim, outline.slice(0, -1), 0.0025, 16, true, '#5a5f64');
      }
    }
    c.patch(f.gloss, 20, 2, (u, v) => skin(u * 0.902, 0.257 + u * u * 0.028 + 0.022 * v, 0.022), d > 0);
    if (!road) {
      c.patch(
        f.bright,
        20,
        1,
        (u, v) => skin(u * 0.893, 0.256 + u * u * 0.028 + 0.009 * v, 0.025),
        d > 0,
        golf ? nickel : '#474d59',
      );
      if (golf) {
        const cap = (u: number, v: number) =>
          skin(0.562 + 0.091 * u + 0.018 * v, 0.657 + 0.037 * v + 0.005 * u, 0.002);
        rim(c, f.trim, cap, 0.001, 0.0016, '#666870', 9);
      }
    }
  }
}

function taillights(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { face, golf } = m;
  const bottom = profile(
    golf
      ? [
          [0, 0.883],
          [0.12, 0.845],
          [0.43, 0.843],
          [0.821, 0.86],
          [1, 0.894],
        ]
      : [
          [0, 0.973],
          [0.162, 0.916],
          [0.551, 0.898],
          [0.823, 0.926],
          [1, 0.964],
        ],
  );
  const upper = profile(
    golf
      ? [
          [0, 0.991],
          [0.116, 1.027],
          [0.694, 1.055],
          [1, 1.027],
        ]
      : [
          [0, 1.02],
          [0.176, 1.039],
          [0.682, 1.097],
          [0.936, 1.082],
          [1, 1.06],
        ],
  );
  const redCrystal = c.paint('ruby', '#ffffff', 0.22, 0.195);
  const led = c.studio.material(
    'vehicle/taillight',
    () =>
      new MeshStandardMaterial({
        color: '#fff1d2',
        emissive: '#ff3b0d',
        emissiveIntensity: 1.438,
        side: DoubleSide,
      }),
  );
  for (const d of SIDES) {
    const skin = wrap(m, -1, d);
    const glass: Mould = (u, v, r = 0) => {
      const lo = golf ? 0.329 + 0.023 * v : 0.24 + 0.06 * v;
      const hi = golf ? 1.188 - 0.04 * v : 1.285 - 0.142 * v;
      return skin(mix(lo, hi, u), mix(bottom(u), upper(u), v), 0.017 + r);
    };
    c.patch(redCrystal, road ? 14 : 33, road ? 3 : 6, glass, d < 0, '#750520');
    rim(c, f.trim, glass, 0.001, 0.012, '#22171a', road ? 10 : 21);
    c.patch(
      redCrystal,
      road ? 12 : 28,
      road ? 2 : 6,
      (u, v) => glass(0.023 + 0.956 * u, 0.05 + 0.881 * v, 0.006),
      d < 0,
      '#a3071b',
    );
    if (!road) {
      c.patch(redCrystal, 26, 2, (u, v) => glass(0.021 + 0.958 * u, 0.906 + 0.042 * v, 0.009), d < 0, '#7c090e');
      c.patch(redCrystal, 26, 2, (u, v) => glass(0.035 + 0.932 * u, 0.868 + 0.028 * v, 0.009), d < 0, '#de3040');
    }
    const strip = (u: number, v: number, t = 0) =>
      glass(0.096 + u * (golf ? 0.769 : 0.631), 0.547 + v * 0.252 + 0.063 * sine(PI * u), 0.011 + t);
    c.patch(f.red, road ? 14 : 28, 2, strip, d < 0);
    if (!road) {
      c.patch(led, 28, 1, (u, v) => strip(u, 0.192 + 0.311 * v, 0.004), d < 0);
      if (golf) {
        c.patch(f.stop, 11, 2, (u, v) => glass(0.036 + 0.129 * v + 0.694 * u, 0.251 + v * 0.122, 0.01), d < 0);
        c.patch(f.stop, 10, 2, (u, v) => glass(0.774 + v * 0.107 + 0.081 * u, 0.202 + 0.479 * v, 0.009), d < 0);
        c.patch(f.reverse, 7, 2, (u, v) => glass(0.047 + 0.233 * u, 0.104 + 0.136 * v, 0.013), d < 0);
        c.patch(
          d > 0 ? f.signal : f.bright,
          10,
          1,
          (u, v) => glass(0.354 + 0.357 * u, 0.103 + 0.12 * v, 0.013),
          d < 0,
          nickel,
        );
      } else {
        c.patch(
          f.red,
          13,
          2,
          (u, v) => glass(0.614 + 0.117 * u - 0.093 * v * v, 0.134 + 0.541 * v, 0.012),
          d < 0,
        );
        c.patch(led, 4, 6, (u, v) => glass(0.653 + 0.039 * u - 0.102 * v * v, 0.166 + 0.469 * v, 0.014), d < 0);
        c.patch(f.reverse, 7, 1, (u, v) => glass(0.191 + 0.328 * u, 0.19 + 0.143 * v, 0.013), d < 0);
      }
      const seam = golf ? 0.327 : 0.375;
      c.line(
        f.trim,
        points(6, (u) => glass(seam - 0.018 * u, u, 0.019)),
        0.006,
        6,
        false,
        '#240812',
      );
      for (let i = 0; i < 28; i++) {
        const x = 0.033 + 0.0328 * i;
        c.patch(redCrystal, 1, 1, (u, v) => glass(x + 0.007 * u, 0.439 + v * 0.07, 0.012), d < 0, '#ff5537');
      }
      for (let i = 0; i < (golf ? 8 : 11); i++) {
        const x = (golf ? 0.05 : 0.191) + 0.0294 * i;
        c.patch(
          redCrystal,
          1,
          1,
          (u, v) => glass(x + u * 0.012, (golf ? 0.104 : 0.187) + v * 0.117, 0.016),
          d < 0,
          '#bec2c3',
        );
      }
    }
    const reflector: Mould = (u, v, r = 0) =>
      skin(
        golf ? 0.524 + 0.304 * u + 0.044 * v : 0.754 + 0.069 * u + 0.01 * v,
        golf ? 0.469 + 0.037 * v + 0.043 * u : 0.513 + 0.157 * v,
        0.011 + r,
      );
    c.patch(redCrystal, 11, 2, reflector, d < 0, '#8e041c');
    if (!road) {
      rim(c, f.trim, reflector, 0, 0.005, piano, 10);
      c.patch(f.red, 9, 1, (u, v) => reflector(0.021 + 0.948 * u, 0.37 + v * 0.202, 0.003), d < 0);
    }
    // Rear valance, diffuser and twin-walled exhaust housings.
    const apron: Mould = (u, v, r = 0) =>
      skin(0.937 * u, mix(m.floor + 0.015, golf ? 0.369 : 0.459, v) + 0.034 * v * u * u, 0.012 + r);
    c.patch(f.trim, 20, 4, apron, d < 0, golf ? '#262933' : '#15191f');
    if (!road) {
      c.line(
        f.gloss,
        points(20, (u) => apron(u, 1, 0.005)),
        0.012,
        19,
      );
      c.patch(f.bright, 16, 2, (u, v) => apron(0.97 * u, 0.812 + 0.067 * v, 0.008), d < 0, '#545d68');
      for (let i = 0; i < 3; i++) {
        const s = (golf ? 0.105 : 0.153) * (i + 0.76);
        c.patch(f.gloss, 1, 3, (u, v) => apron(s, 0.067 + 0.587 * v, 0.009 + u * 0.037), d > 0);
      }
      const z = d * (golf ? 0.598 : 0.676),
        y = golf ? 0.269 : 0.307;
      const port: Mould = (u, v, r = 0) => {
        const rx = golf ? 0.087 : 0.103,
          ry = golf ? 0.043 : 0.052;
        const sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.642;
        const a = u * TAU;
        const zz = z + sq(cosine(a)) * rx * v;
        return [face(-1, zz, y, 0.024 + r)[0], y + sq(sine(a)) * ry * v, zz];
      };
      c.patch(f.gloss, 26, 1, (u, v) => port(u, 1.249 * v, 0.002), false);
      c.patch(f.dark, 26, 1, (u, v) => port(u, 0.835 * v, 0.007), false, '#030304');
      c.patch(f.bright, 26, 1, (u, v) => port(u, 0.638 + 0.147 * v, 0.008 + 0.005 * v), false, '#34302b');
      c.patch(f.bright, 26, 1, (u, v) => port(u, 0.774 + 0.027 * v, 0.011 + 0.006 * v), false, '#858076');
      c.patch(f.bright, 26, 3, (u, v) => port(u, 0.793 + 0.21 * v, 0.018 + 0.005 * sine(PI * v)), false, silver);
      c.patch(f.bright, 26, 1, (u, v) => port(u, 1, mix(0.017, -0.09, v)), false, '#3f4248');
      for (const z of [0.286, 0.699])
        c.line(
          f.trim,
          points(16, (t) => skin(z + 0.012 * cosine(TAU * t), 0.505 + 0.012 * sine(TAU * t), 0.003)),
          0.0024,
          18,
          false,
          '#666870',
        );
    }
  }
  if (!road) {
    const latch = points(12, (u) => face(-1, (u - 0.5) * 0.51, 0.814 + 0.019 * sine(PI * u), 0.006));
    c.line(f.trim, latch, 0.012, 16, false, piano);
    c.line(
      f.bright,
      points(14, (u) => face(-1, (u - 0.5) * 0.555, 0.826 + 0.026 * sine(PI * u), 0.018)),
      0.007,
      15,
      false,
      silver,
    );
  }
  c.patch(
    f.gloss,
    20,
    2,
    (u, v) => face(-1, (u - 0.5) * 1.208, 0.578 + 0.014 * v + 0.025 * (2 * u - 1) ** 2, 0.007),
    false,
  );
}

export function lights(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  headlights(c, m, f, road);
  grille(c, m, f, road);
  taillights(c, m, f, road);
}
