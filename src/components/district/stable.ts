import { AdditiveBlending, MeshBasicMaterial, ShaderMaterial, type Group } from 'three';
import { Joinery, chrome, roseGold, stock, flat } from './interiors-shared';
import { plane, finish } from './surfaces';
import { randomSequence } from './street';
import type { Workshop } from './studio';
import type { XYZ } from './vehicles-kit';

const { PI, sin, cos } = Math;
const iron = '#272127',
  slate = '#474449',
  maple = '#8b5638',
  oak = '#774228',
  ash = '#bd8854';
const zAxis: XYZ = [PI / 2, 0, 0],
  xAxis: XYZ = [0, 0, PI / 2];

/** A forward cut saddle with cantle, flaps, stitched pad, stirrup leathers and irons. */
function saddle(s: Workshop, p: Group, n: number, x: number, z: number, yaw: number) {
  const seat = new Joinery(s, 'orea/saddle' + n);
  const suede = stock(s, 'suede', 'leather'),
    quilt = stock(s, 'cotton', 'linen');
  const hide = n === 0 ? '#87442c' : '#46312a',
    felt = n === 0 ? '#243952' : '#3e5a42';
  const base = n === 0 ? '#633022' : '#302222';
  const thread = '#eeceb0';
  // A folded saddle cloth arcs over the timber stand.
  const pad = (u: number, v: number): XYZ => {
    const a = PI * (v - 0.5),
      rib = 0.004 * sin(u * PI * 32) * sin(v * PI * 19);
    const x = (u - 0.5) * 1.116;
    return [x, 1.197 + 0.44 * cos(a) + 0.082 * x * x + rib, 0.332 * sin(a)];
  };
  seat.patch(quilt, 24, 24, pad, false, felt);
  const edge = (side: number): XYZ[] => Array.from({ length: 16 }, (_, i) => pad(i / 15, side));
  const across = (side: number): XYZ[] => Array.from({ length: 12 }, (_, i) => pad(side, i / 11));
  seat.line(
    quilt,
    [...edge(0), ...across(1).slice(1), ...edge(1).reverse().slice(1), ...across(0).reverse().slice(1, -1)],
    0.014,
    54,
    true,
    thread,
  );
  for (const d of [-1, 1]) {
    seat.block([0.019, 1.426, 0.278 * d], [0.842, 0.396, 0.161], base, suede, 0.079, [d * -0.49, 0, 0.074]);
    seat.bead([0.109, 1.38, d * 0.352], [0.23, 0.368, 0.087], hide, suede, [0, -d * 0.134, 0.389]);
    seat.line(
      suede,
      [
        [0.354, 1.618, d * 0.283],
        [0.281, 1.442, d * 0.399],
        [0.078, 1.153, d * 0.432],
        [-0.046, 1.043, d * 0.389],
      ],
      0.04,
      11,
      false,
      base,
    );
    seat.line(
      suede,
      [
        [-0.073, 1.669, 0.23 * d],
        [-0.15, 1.44, 0.381 * d],
        [-0.177, 1.183, 0.423 * d],
        [-0.234, 0.934, 0.425 * d],
      ],
      0.019,
      12,
      false,
      base,
    );
    const stirrup: XYZ[] = [
      [-0.234, 0.932, d * 0.429],
      [-0.326, 0.859, d * 0.432],
      [-0.354, 0.705, d * 0.434],
      [-0.137, 0.705, d * 0.434],
      [-0.14, 0.873, d * 0.432],
    ];
    seat.line(seat.brass, stirrup, 0.015, 13, true, chrome);
    seat.block([-0.238, 0.709, 0.434 * d], [0.241, 0.03, 0.095], slate);
    seat.trim([-0.139, 1.474, 0.374 * d], 0.031, 0.006, roseGold);
    seat.bead([-0.268, 1.583, 0.244 * d], [0.014, 0.016, 0.017], roseGold, seat.brass);
  }
  const bowl = (u: number, v: number): XYZ => {
    const a = (u - 0.5) * 2,
      b = (v - 0.5) * 2,
      span = 0.231 - 0.061 * a + 0.039 * sin(a * PI);
    return [0.473 * a, 1.669 + 0.132 * a * a - 0.027 * a - 0.143 * b * b + 0.068 * a * a * b * b, span * b];
  };
  seat.patch(suede, 23, 17, bowl, false, hide);
  for (const d of [0, 1]) {
    const trim: XYZ[] = Array.from({ length: 11 }, (_, i) => bowl(i * 0.1, d));
    seat.line(suede, trim, 0.021, 21, false, base);
    seat.line(
      suede,
      trim.map(([x, y, z]): XYZ => [x, y + 0.016, z]),
      0.004,
      21,
      false,
      thread,
    );
  }
  seat.bead([-0.438, 1.781, 0], [0.074, 0.095, 0.301], hide, suede);
  seat.bead([0.402, 1.755, 0], [0.086, 0.072, 0.211], hide, suede);
  seat.block([0.015, 1.431, 0], [0.836, 0.121, 0.226], maple);
  for (const d of [-1, 1]) {
    for (const v of [-1, 1])
      seat.block([0.312 * d, 0.73, 0.147 * v], [0.054, 1.44, 0.058], oak, seat.matte, 0.004, [v * -0.164, 0, 0]);
    seat.block([0, 0.409, d * 0.201], [0.749, 0.072, 0.057], ash);
    seat.block([d * 0.296, 0.194, 0], [0.081, 0.059, 0.443], oak);
  }
  const frame = seat.attach(p, true);
  frame.rotation.y = yaw;
  frame.position.set(x, 0, z);
  s.shadow(p, x, 0.013, z, 2.482, 1.726, 0.839);
}

function flame(s: Workshop, p: Group, z: number) {
  const strength = { value: 0 };
  const mat = s.material(
    'orea/hearth',
    () =>
      new ShaderMaterial({
        uniforms: { age: s.time, amount: strength },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
        fragmentShader: `
      varying vec2 coord;
      uniform float age;
      uniform float amount;
      float hash(vec2 p){return fract(sin(dot(p,vec2(71.37,36.91)))*347.479);}
      float curl(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec2 p=coord*vec2(6.7,3.8)-vec2(age*.39,age*3.23);
        float whorl=curl(p)*.485+curl(p*2.35)*.266+curl(p*5.25)*.153+curl(p*9.39)*.096;
        float core=(coord.x-.5)*2.+.17*sin(age*4.-coord.y*6.)*coord.y;
        float focus=1.-core*core;
        float falloff=smoothstep(.0,.109,coord.y)*smoothstep(.0,.29,focus);
        float height=max(.029,.877+sin(coord.x*37.+age*2.87)*.144)*focus*amount;
        float d=height*whorl*1.35-coord.y;
        float hot=smoothstep(.0,.325,d);
        vec3 hue=mix(vec3(1.,.049,.011),vec3(1.,.458,.058),hot);
        hue=mix(hue,vec3(1.,.958,.639),smoothstep(.211,.618,d));
        gl_FragColor=vec4(hue,falloff*smoothstep(-.062,.085,d)*amount);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
      }),
  );
  const fire = plane(s, p, -0.583, 1.084, z, 1.492, 1.083, mat);
  fire.renderOrder = 1.1;
  const light = s.group(p, -0.583, 0.954, z + 0.063);
  s.light(light, 0, 0, 0, 3.781, 2.98, '#ff8735', 0.569);
  s.light(light, 0, -0.934, 0.518, 4.427, 2.573, '#ff752e', 0.481, 'floor');
  s.light(light, 0, -0.481, 0.196, 3.21, 1.061, '#ffb541', 0.523, 'floor');
  const cinders = new Joinery(s, 'orea/embers');
  for (let i = 0; i < 8; i++) {
    const x = -0.592 + 0.52 * sin(i * 1.89);
    cinders.bead([x, 0.66 + cos(i * 3) * 0.035, z - 0.133], [0.095, 0.023, 0.052], '#ff5a14', cinders.lit);
  }
  const coals = cinders.attach(p);
  s.turns.push((t) => {
    const a = s.action('granja-orea');
    strength.value = a * (0.965 + 0.066 * sin(t * 4.183) + 0.069 * sin(t * 9.843));
    light.scale.setScalar(Math.max(0.01, a * (0.959 + 0.069 * sin(t * 7.289) + 0.036 * sin(t * 17.073))));
    fire.visible = light.visible = coals.visible = a > 0.017;
  });
}

function hearth(s: Workshop, p: Group) {
  const stove = new Joinery(s, 'orea/fireplace');
  const oven = stove.finishPaint('cast iron', 0.664, 0.391);
  const x = -0.583,
    z = -0.211;
  stove.block([x, 0.267, z - 0.211], [2.334, 0.524, 1.002], slate, oven, 0.023);
  stove.block([x, 0.49, z - 0.161], [2.414, 0.066, 1.194], '#998f7d', stove.matte, 0.012);
  stove.block([x, 1.053, z - 0.029], [1.726, 1.126, 0.809], iron, oven, 0.049);
  stove.block([x, 1.059, z + 0.373], [1.712, 1.094, 0.071], slate, oven, 0.027);
  stove.block([x, 1.048, z + 0.411], [1.559, 1.002, 0.058], '#1b1110', oven, 0.016);
  stove.block([x, 0.574, z + 0.434], [1.614, 0.11, 0.056], iron, oven, 0.017);
  for (let i = -6; i <= 6; i++) stove.block([x + i * 0.105, 0.573, z + 0.474], [0.066, 0.051, 0.041], slate);
  stove.pipe([x, 2.364, z - 0.047], 0.194, 1.647, iron, oven, flat, 1, 24);
  for (const y of [1.667, 2.729, 3.169]) stove.pipe([x, y, z - 0.047], 0.223, 0.071, slate, oven, flat, 1, 24);
  for (const d of [-1, 1]) {
    stove.block([x + 0.885 * d, 1.061, z + 0.353], [0.064, 0.108, 0.166], iron, oven, 0.021);
    stove.pipe([x + 0.885 * d, 1.069, z + 0.449], 0.023, 0.387, ash, stove.matte);
    for (const y of [0.804, 1.314]) stove.pipe([x + 0.814 * d, y, z + 0.426], 0.024, 0.152, slate, oven);
  }
  stove.block([x, 1.635, z - 0.032], [1.932, 0.067, 0.971], iron, oven, 0.014);
  stove.block([x, 1.603, z + 0.448], [1.634, 0.031, 0.071], slate, oven, 0.011);
  for (let i = -3; i <= 3; i++) {
    const angle = i % 2 === 0 ? 0.518 + i * 0.114 : -0.381 + i * 0.036;
    const t = 0.761 + 0.024 * cos(i * 7.45),
      w = 0.401 + 0.04 * sin(i * 1.336);
    stove.pipe([x + i * 0.182, t, z + w], 0.087, 0.341, i % 2 ? maple : oak, stove.matte, [0.286, 0, angle], 0.953, 9);
    stove.pipe(
      [x + i * 0.182 - 0.172 * sin(angle), t + 0.169 * cos(angle) * cos(0.286), z + w + 0.169 * cos(angle) * sin(0.286)],
      0.076,
      0.007,
      ash,
      stove.matte,
      [0.286, 0, angle],
      0.968,
      10,
    );
  }
  // Kindling beneath the hearth.
  stove.block([x, 0.254, z + 0.291], [1.994, 0.394, 0.021], '#221616');
  const rand = randomSequence(974);
  for (let j = 0; j < 2; j++)
    for (let i = -5; i <= 5; i++) {
      const r = 0.073 + rand() * 0.015;
      const px = x + i * 0.172 + (j - 0.5) * 0.069;
      const y = 0.161 + 0.172 * j;
      stove.pipe([px, y, z + 0.337], r, 0.062, oak, stove.matte, zAxis, 0.939, 10);
      stove.pipe([px, y, z + 0.373], r * 0.833, 0.029, ash, stove.matte, zAxis, 0.987, 10);
      stove.trim([px, y, z + 0.389], r * 0.543, 0.003, maple, stove.matte);
    }
  stove.attach(p, true);
  s.shadow(p, x, 0.015, z, 4.224, 3.126, 0.928);
  flame(s, p, z + 0.527);
}

export function ridingSchool(s: Workshop, p: Group) {
  const tack = new Joinery(s, 'orea/equipment');
  const wood = finish(s, 'timber', '#78432b');
  const beams = finish(s, 'plank', '#975d39');
  s.box(p, -0.529, 1.696, -2.841, 3.074, 3.348, 0.128, wood);
  for (const x of [-4.179, -2.072, 0.958, 2.827, 4.191]) {
    s.box(p, x, 1.586, -2.349, 0.214, 3.211, 0.367, wood);
    s.box(p, x, 3.097, -0.527, 0.202, 0.191, 5.749, beams);
    s.box(p, x, 2.789, -2.153, 0.219, 0.857, 0.225, beams).rotation.x = 0.769;
    s.box(p, x, 0.315, -2.249, 0.243, 0.597, 0.231, iron);
  }
  s.box(p, 0, 3.145, -2.29, 8.751, 0.22, 0.266, beams);
  // Timber stable gate, wrought iron latch and leather halters.
  for (const d of [-1, 1]) {
    const x = -0.568 + d * 2.531;
    for (let i = -4; i <= 4; i++) s.box(p, x + i * 0.207, 0.681, -2.074, 0.197, 1.35, 0.124, wood);
    for (const y of [0.132, 1.28]) s.box(p, x, y, -1.993, 1.982, 0.168, 0.143, beams);
    s.box(p, x, 0.717, -1.991, 1.778, 0.144, 0.158, beams).rotation.z = 0.591 * d;
    for (let j = -5; j <= 5; j++) tack.pipe([x + j * 0.16, 1.793, -2.07], 0.016, 0.873, iron);
    tack.block([x, 2.198, -2.063], [1.891, 0.065, 0.114], iron);
    tack.block([x - d * 0.75, 1.232, -1.89], [0.419, 0.08, 0.063], slate);
    tack.pipe([x - d * 0.751, 1.232, -1.858], 0.026, 0.317, chrome, tack.brass, xAxis);
    for (const y of [1.013, 1.277]) tack.pipe([x - d * 0.785, y, -1.835], 0.015, 0.026, chrome, tack.brass, zAxis);
    const belt = stock(s, 'halter', 'leather');
    const rope: XYZ[] = [
      [x, 2.582, -1.929],
      [x - 0.211, 2.108, -1.88],
      [x - 0.077, 1.779, -1.784],
      [x + 0.112, 1.708, -1.85],
      [x + 0.184, 2.038, -1.911],
    ];
    tack.line(belt, rope, 0.031, 27, true, d > 0 ? '#962922' : '#b37b44');
    tack.line(
      belt,
      [
        [x - 0.201, 2.099, -1.883],
        [x, 1.898, -1.856],
        [x + 0.181, 2.064, -1.89],
      ],
      0.022,
      8,
      false,
      oak,
    );
    tack.pipe([x, 2.54, -2.129], 0.024, 0.631, iron, tack.brass, zAxis);
    tack.block([x, 2.537, -2.439], [1.956, 0.083, 0.086], oak);
    tack.trim([x + 0.056, 1.683, -1.831], 0.069, 0.012, roseGold);
    const bootX = x - 0.069;
    for (const side of [-1, 1]) {
      tack.pipe([bootX + side * 0.116, 0.363, 1.297], 0.09, 0.552, '#37261e', belt, flat, 1.319, 14);
      tack.bead([bootX + side * 0.116, 0.108, 1.39], [0.103, 0.1, 0.195], '#453027', belt);
      tack.bead([bootX + side * 0.116, 0.063, 1.415], [0.109, 0.054, 0.203], iron);
      tack.pipe([bootX + side * 0.116, 0.612, 1.297], 0.119, 0.043, '#694633', belt, flat, 1.019, 14);
      tack.pipe([bootX + side * 0.116, 0.631, 1.297], 0.104, 0.013, iron, tack.matte);
      tack.trim([bootX + side * 0.153, 0.202, 1.373], 0.034, 0.009, roseGold);
    }
    s.shadow(p, bootX, 0.013, 1.381, 1.19, 0.887, 0.826);
  }
  const x = -0.536;
  for (const m of [-1, 1]) {
    const y = 2.375;
    const holder = x + 1.114 * m;
    tack.pipe([holder, 2.431, -2.64], 0.024, 0.467, iron, tack.matte, zAxis);
    tack.pipe([holder, y, -2.38], 0.093, 0.138, iron, tack.matte, flat, 0.41);
    tack.pipe([holder, y - 0.194, -2.38], 0.066, 0.252, '#ffd392', tack.lit);
    tack.pipe([holder, y - 0.336, -2.38], 0.092, 0.077, iron, tack.matte);
    s.light(p, holder, y - 0.194, -2.208, 1.676, 1.748, '#ffae46', 0.492);
  }
  tack.attach(p, true);
  s.text(p, -1.152, 2.699, -2.747, 0.725, 0.272, 'Orea', '#eed1ab', 'bold 117px Georgia');
  s.text(p, 0.132, 2.699, -2.747, 0.862, 0.272, 'Camp', '#eed1ab', 'bold 117px Georgia');
  const rug = s.material('orea/rug', () => new MeshBasicMaterial({ color: '#663722' }));
  plane(s, p, x, 0.007, 0.94, 2.159, 1.131, rug).rotation.x = -PI / 2;
  for (let i = -6; i <= 6; i++) s.box(p, x + i * 0.152, 0.011, 0.957, 0.027, 0.008, 1.08, i % 2 ? ash : oak);
  hearth(s, p);
  saddle(s, p, 0, -2.926, 0.062, 0.357);
  saddle(s, p, 1, 1.734, 0.011, -0.416);
}
