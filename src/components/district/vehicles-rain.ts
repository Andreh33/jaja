import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
} from 'three';
import { Coachwork, type XYZ, mix, clamp, PI, sine, cosine } from './vehicles-kit';
import { type Measures, SIDES, windowLimits } from './vehicles-body';

// The rubber and the water share a flat metric chart of the curved windscreen.
// The two sweep pivots sit just inside the cowl, at different heights.
const width = 1.392,
  height = 0.932;
const blades = [
  { x: -0.58, y: 0.023, inner: 0.063, outer: 0.742 },
  { x: 0.043, y: 0.052, inner: 0.038, outer: 0.626 },
];
const start = 0.041,
  arc = 1.58,
  cycle = 2.61,
  duration = 1.828;
export function wiperAngle(t: number) {
  const progress = clamp((t % cycle) / duration);
  return start + arc * (0.5 - 0.5 * cosine(2 * PI * progress));
}

function water(
  c: Coachwork,
  m: Measures,
  angle: { value: number },
  time: { value: number },
  speed: { value: number },
) {
  const s = c.studio;
  const mat = s.material(
    c.prefix + '/drops',
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        side: DoubleSide,
        toneMapped: false,
        uniforms: { uTime: time, uLevel: s.rain, uAngle: angle, uSpeed: speed },
        vertexShader: `
      varying vec3 pane;
      void main(){
        pane=vec3(uv,color.r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
        fragmentShader: `
      varying vec3 pane;
      uniform float uSpeed;
      uniform float uTime;
      uniform float uLevel;
      uniform float uAngle;
      vec3 randomCell(vec2 seed) {
        vec3 p=fract(vec3(seed.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.xxy+p.yzz)*p.zyx);
      }
      float swept(vec2 p,vec4 arm){
        vec2 delta=p-arm.xy;
        float radius=length(delta);
        float a=atan(delta.y,delta.x);
        float phase=acos(clamp(1.-2.*(a-${start})/${arc},-1.,1.))*.159155;
        float since=mod(uTime,${cycle});
        float last=phase*${duration};
        float second=${duration}-last;
        float age=since<last ? since+${cycle}-second : since<second ? since-last : since-second;
        float hit=smoothstep(arm.z-.008,arm.z+.004,radius)*(1.-smoothstep(arm.w-.004,arm.w+.008,radius));
        hit*=smoothstep(.015,.055,a)*(1.-smoothstep(1.603,1.638,a));
        float lip=1.-smoothstep(.001,.012,abs(a-uAngle));
        return mix(1.,smoothstep(.019,1.832,age)+.89*lip,hit);
      }
      vec2 droplets(vec2 p,float scale,float seed,float wet) {
        vec2 grid=p*scale+seed;
        grid.x+=.73*sin(grid.y*.39+seed);
        grid.y+=.14*sin(grid.x*1.14);
        vec3 random=randomCell(floor(grid));
        float life=fract(uTime*(.18+.21*random.z)+random.y);
        float fullness=.7+.3*sin(6.283*life);
        vec2 local=fract(grid)-.5-(random.xy-.5)*.49;
        float drops=life*life-.43;
        local.y+=.17*drops;
        // The slipstream drags the outside drops towards the rear of
        // the door, while water slides up a swept-back front screen.
        local.x+=(1.-pane.z)*uSpeed*.21*drops;
        local.y-=pane.z*uSpeed*.19*drops;
        local.y*=.71+.22*random.y;
        float bead=(.071+.14*random.x)*fullness;
        float aa=clamp(fwidth(local.x)+fwidth(local.y),.016,.26)*.51;
        vec2 q=local/bead;
        float radius=length(local);
        float edge=smoothstep(.57*bead,bead,radius+aa*.39);
        float coverage=(1.-smoothstep(bead-aa,bead+aa,radius))*smoothstep(.02,.16,life)*(1.-smoothstep(.883,.99,life));
        coverage*=smoothstep(random.z-.05,random.z+.09,wet*.91);
        float glint=1.-smoothstep(.018,.571,length(q-vec2(-.37,.46)));
        float glimmer=(1.-edge)*smoothstep(.03,.51,-q.y);
        return vec2(coverage*(.19+.44*edge),coverage*(.91*glint+.54*glimmer));
      }
      void main(){
        bool front=pane.z>.5;
        vec2 p=(pane.xy-vec2(.5,0.))*(front?vec2(${width},${height}):vec2(2.694,.517));
        float wet=.67*uLevel;
        if(front)wet=uLevel*min(
          swept(p,vec4(${Object.values(blades[0]).join(',')})),
          swept(p,vec4(${Object.values(blades[1]).join(',')}))
        );
        vec2 drops=droplets(p,28.,7.,wet)+droplets(p,54.,129.,wet*.72);
        float spill=dot(drops,vec2(1.));
        if(spill<.003)discard;
        vec3 rgb=mix(vec3(.006,.011,.021),vec3(.74,.87,1.),clamp(drops.y/max(spill,.01),0.,1.));
        gl_FragColor=vec4(rgb,clamp(spill,0.,.86)*uLevel*(front?1.:.53));
        #include <colorspace_fragment>
      }
    `,
      }),
  );
  const group = new Group();
  const surface = new Coachwork(s, c.prefix + '/film');
  surface.patch(mat, 26, 18, (u, v) => m.top(mix(1.201, 0.345, v), 0.922 * (2 * u - 1), 0.012));
  // Use one draw for all the droplets. The red channel identifies
  // the swept pane, while black marks the unswept quarter glass.
  const { x0, x1, glassLow, glassHigh } = windowLimits(false);
  for (const d of SIDES)
    surface.patch(
      mat,
      31,
      6,
      (u, v) => {
        const x = mix(x0, x1, u);
        return m.cell(x, mix(glassLow(x), glassHigh(x), v), d, 0.003);
      },
      d < 0,
      '#000000',
    );
  surface.finish(group);
  return group;
}

export function windscreen(c: Coachwork, m: Measures, inside: Group, car: Group) {
  const s = c.studio,
    angle = { value: start };
  const time = { value: 0 },
    speed = { value: 0 };
  const glass = water(c, m, angle, time, speed);
  inside.add(glass);
  const stripes = [
    { inner: 0.017, outer: 0.386, offset: 0.019, color: [0.035, 0.037, 0.044], half: 0.012 },
    { inner: 0.043, outer: 0.459, offset: 0.009, color: [0.021, 0.024, 0.032], half: 0.008 },
    { inner: 0, outer: 0, offset: 0, color: [0.012, 0.013, 0.017], half: 0.009 },
    { inner: 0, outer: 0, offset: -0.006, color: [0.103, 0.115, 0.132], half: 0.0016 },
  ];
  const steps = 12;
  const geometry = s.geometry(c.prefix + '/rubber', () => {
    const shape = new BufferGeometry();
    const indices: number[] = [],
      colors: number[] = [];
    for (let i = 0; i < blades.length; i++)
      for (const strip of stripes) {
        const offset = colors.length / 3;
        for (let j = 0; j <= steps; j++) {
          colors.push(...strip.color, ...strip.color);
          if (j === steps) continue;
          const a = offset + 2 * j;
          indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
      }
    const coords = new BufferAttribute(new Float32Array(colors.length), 3);
    coords.setUsage(DynamicDrawUsage);
    shape.setIndex(indices);
    shape.setAttribute('position', coords);
    shape.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
    return shape;
  });
  const mat = s.material(
    c.prefix + '/rubber',
    () => new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
  );
  const rubber = new Mesh(geometry, mat);
  rubber.name = 'Limpiaparabrisas';
  rubber.frustumCulled = false;
  inside.add(rubber);
  let previous = -1;
  const recurve = (theta: number) => {
    if (Math.abs(theta - previous) < 0.0006) return;
    previous = theta;
    angle.value = theta;
    const dx = cosine(theta),
      dy = sine(theta);
    const attr = geometry.getAttribute('position');
    let index = 0;
    for (const blade of blades)
      for (const [k, strip] of stripes.entries()) {
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const radius = mix(strip.inner || blade.inner, strip.outer || blade.outer, u);
          const offset = strip.offset * (k < 2 ? sine(u * PI) : 1);
          for (let edge = -1; edge <= 1; edge += 2) {
            const side = offset + strip.half * edge;
            const x = blade.x + radius * dx - side * dy;
            const y = blade.y + radius * dy + side * dx;
            const point: XYZ = m.top(mix(1.201, 0.345, y / height), (0.922 * x * 2) / width, 0.014 - k * 0.0018);
            attr.setXYZ(index++, point[0], point[1], point[2]);
          }
        }
      }
    attr.needsUpdate = true;
  };
  let previousTick = s.time.value;
  const update = () => {
    const now = s.time.value,
      dt = Math.max(0, now - previousTick);
    previousTick = now;
    if (!inside.visible) {
      time.value = 0;
      return;
    }
    glass.visible = s.rain.value > 0.003;
    speed.value = clamp((car.userData.speed ?? 0) / 33);
    // Keep the membrane and wipers in phase through weather transitions.
    // Once the rain stops, finish the active pass and park at the cowl.
    if (glass.visible) time.value += dt;
    else if ((time.value % cycle) + dt >= duration) time.value = 0;
    else if (time.value > 0) time.value += dt;
    recurve(wiperAngle(time.value));
  };
  update();
  s.turns.push(update);
}
