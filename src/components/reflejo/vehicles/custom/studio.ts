import * as T from 'three';
import { customCar } from './model';
import {
  layout,
  bake,
  Casting,
  bright,
  dial,
  chrome,
  ink,
  steel,
  rubber,
  sides,
  Q,
  PI,
  tau,
  sin,
  cos,
} from './layout';
import { dimensions, glowColors, glowIndex, layers, type Tuning } from './catalog';
const { abs, exp, min, max } = Math;
const matte = '#24303a',
  slate = '#19222d',
  wall = '#3c4855',
  rust = '#a74737',
  warm = '#d09b53';

function workshop(mobile: boolean) {
  const c = new Casting();
  // Dark steel cassettes line the rear workshop wall. The glazed west bay
  // opens towards the avenue. All positions are in metres from the platform.
  c.block([0, 2.52, -5.921], [21.5, 5.04, 0.21], slate, 0);
  c.block([0, 4.916, 0], [21.4, 0.136, 21.2], slate, 0);
  for (let j = -13; j <= 13; j++) {
    const x = j * 0.779;
    c.block([x, 2.284, -5.79], [0.772, 4.559, 0.076], j % 4 ? matte : wall, 0);
    c.block([x, 1.022, -5.717], [0.761, 2.035, 0.051], j % 3 ? '#34414e' : matte, 0);
    c.block([x + 0.365, 2.263, -5.736], [0.017, 4.526, 0.032], ink, 0);
    if (!mobile)
      for (const y of [0.167, 1.94, 2.136, 4.339])
        c.pipe([x + 0.31, y, -5.682], 0.014, 0.016, steel, [Q, 0, 0], 7);
  }
  for (const s of sides) {
    c.block([s * 7.884, 2.46, 0], [0.312, 4.916, 19.5], matte, 0);
    for (let j = -4; j <= 4; j++) {
      const z = j * 1.29;
      c.block([s * 7.652, 2.29, z], [0.122, 4.58, 0.121], steel, 0);
      for (let k = 0; k < 3; k++)
        c.block([s * 7.641, 1.13 + k * 1.19, z - 0.633], [0.035, 1.07, 1.141], s < 0 ? dial : slate, 0);
      c.block([s * 3.23, 4.536, z], [5.87, 0.208, 0.126], matte, 0);
    }
    for (const z of [-4.785, -1.948, 0.413, 3.54]) {
      c.block([s * 2.35, 4.12, z], [3.77, 0.079, 0.494], rubber, 0.019);
      for (const k of sides) c.block([s * 2.35, 4.066, z + k * 0.151], [3.704, 0.039, 0.096], bright, 0);
    }
    for (const y of [0.158, 2.117, 4.218]) {
      c.block([s * 5.294, y, -5.593], [10.577, 0.093, 0.149], ink, 0);
      c.block([s * 5.294, y + 0.021, -5.509], [10.553, 0.021, 0.029], steel, 0);
    }
    for (const x of [2.474, 6.482]) {
      c.block([s * x, 2.346, -5.471], [0.173, 4.691, 0.397], rubber, 0);
      c.block([s * x, 2.367, -5.237], [0.224, 4.732, 0.064], steel, 0);
      c.block([s * x, 2.318, -5.194], [0.058, 4.456, 0.028], bright, 0);
    }
    // Pin-light rails suspended over the side sills trace the body line.
    for (const x of [1.731, 2.891]) {
      c.block([s * x, 3.933, 0.297], [0.094, 0.088, 7.877], matte, 0);
      c.block([s * x, 3.874, 0.297], [0.063, 0.036, 7.857], bright, 0);
      for (const z of [-2.49, 2.74]) c.pipe([s * x, 4.416, z], 0.007, 0.989, steel);
    }
  }
  c.block([0, 1.997, -5.251], [4.574, 0.052, 0.281], steel, 0);
  c.block([0, 1.948, -5.253], [4.512, 0.021, 0.113], dial, 0);
  c.block([0, 1.073, -5.289], [4.618, 1.647, 0.242], slate, 0.027);
  for (let j = -18; j <= 18; j++) c.block([j * 0.123, 1.071, -5.144], [0.086, 1.592, 0.063], matte, 0);
  // Glazed lettering lightbox and its top and bottom weather strips.
  c.block([0.906, 2.431, -5.627], [2.686, 0.681, 0.248], ink, 0.049);
  c.block([0.906, 2.431, -5.473], [2.582, 0.581, 0.114], bright, 0.034);
  for (const s of sides) c.block([0.906 + s * 1.265, 2.431, -5.403], [0.005, 0.507, 0.012], steel, 0);
  for (let j = 0; j < 3; j++) {
    c.block(
      [-1.816 + 0.274 * j, 2.421, -5.626],
      [0.166, 0.578, 0.105],
      j === 2 ? rust : '#526575',
      0.004,
      [0, 0, -0.478],
    );
  }
  // Drawer cabinet, pegboard, satin tools, sockets and a rolling jack.
  for (const x of [-4.841, -3.558, 3.308]) {
    c.block([x, 0.531, -4.973], [1.21, 0.854, 0.661], ink, 0.021);
    c.block([x, 0.449, -4.947], [1.175, 0.731, 0.679], rust, 0.017);
    for (let k = 0; k < 6; k++) {
      const y = 0.173 + 0.128 * k;
      c.block([x, y, -4.599], [1.122, 0.113, 0.036], k === 5 ? slate : rust, 0.006);
      c.block([x, y + 0.037, -4.568], [1.071, 0.018, 0.024], steel, 0.004);
    }
    c.block([x, 0.981, -4.923], [1.279, 0.071, 0.78], chrome, 0.008);
    for (const s of sides) c.pipe([x + s * 0.469, 0.083, -4.718], 0.079, 0.054, ink, [Q, 0, 0], 9);
  }
  for (let i = 0; i < 18; i++) {
    const x = -5.394 + i * 0.139,
      h = 0.169 + 0.014 * (i % 9);
    c.line(
      [
        [x, 1.812, -5.519],
        [x, 1.812 - h, -5.519],
      ],
      0.014,
      i % 3 ? chrome : warm,
      1,
    );
    c.ring([x, 1.828, -5.519], 0.029, 0.008, steel, [0, 0, 0], 8);
    c.line(
      [
        [x - 0.028, 1.767 - h, -5.519],
        [x - 0.025, 1.807 - h, -5.519],
        [x + 0.026, 1.806 - h, -5.519],
        [x + 0.027, 1.767 - h, -5.519],
      ],
      0.008,
      chrome,
      3,
    );
  }
  for (let i = 0; i < 8; i++) {
    const x = -5.26 + i * 0.227,
      h = 0.224 + (i % 3) * 0.033;
    c.pipe([x, 1.013 + h * 0.5, -4.957], 0.059, h, i % 2 ? steel : slate, [0, 0, 0], 9);
    c.pipe([x, 1.013 + h * 0.563, -4.957], 0.061, 0.096, i % 3 ? warm : rust, [0, 0, 0], 9);
    c.pipe([x, 1.035 + h, -4.957], 0.04, 0.042, ink, [0, 0, 0], 9);
  }
  // Two rows of rubber and polished wheel samples. Hollow barrels allow the
  // lit centres to be seen through the spokes.
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 3; j++) {
      const x = 4.266 + 0.787 * j,
        y = 0.517 + 0.886 * i,
        z = -4.884;
      c.ring([x, y, z], 0.298, 0.066, ink, [0, 0, 0], 22);
      c.ring([x, y, z + 0.046], 0.248, 0.021, chrome, [0, 0, 0], 21);
      const n = 5 + (j + i * 3);
      for (let k = 0; k < n; k++) {
        const a = (tau * k) / n;
        c.line(
          [
            [x, y, z + 0.038],
            [x + 0.163 * cos(a + 0.266), y + 0.163 * sin(a + 0.266), z + 0.069],
            [x + 0.248 * cos(a), y + 0.248 * sin(a), z + 0.047],
          ],
          0.018,
          j === 1 ? warm : steel,
          2,
        );
      }
      c.pipe([x, y, z + 0.047], 0.069, 0.107, chrome, [Q, 0, 0], 10);
    }
  for (const x of [3.839, 6.22]) c.block([x, 1.003, -4.831], [0.062, 2.006, 0.414], steel, 0);
  for (const y of [0.099, 0.981, 1.863]) c.block([5.036, y, -4.824], [2.448, 0.087, 0.545], matte, 0);
  // Finned inspection panels and workshop doors behind the camera are
  // present in the glossy paint and mirror housings.
  for (let j = -4; j <= 4; j++) {
    c.block([j * 1.792, 2.291, 8.361], [1.774, 4.582, 0.138], j % 3 ? wall : slate, 0);
    c.block([j * 1.792, 2.212, 8.273], [1.22, 2.681, 0.035], j % 3 ? dial : matte, 0);
    for (const s of sides) c.block([j * 1.792 + s * 0.716, 2.355, 8.226], [0.048, 4.26, 0.051], bright, 0);
  }
  return bake(c);
}

const hallVS = `
 varying vec2 ground;
 varying vec4 echo;
 uniform mat4 mirrorMatrix;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  ground=world.xz;
  echo=mirrorMatrix*world;
  gl_Position=projectionMatrix*viewMatrix*world;
 }
`;
const hallFS = `
 uniform sampler2D image;
 uniform vec3 neonTone;
 uniform vec4 chassis;
 uniform vec2 axles;
 uniform float angle;
 varying vec2 ground;
 varying vec4 echo;
 float speck(vec2 q){
  vec3 v=fract(q.xyx*vec3(.11331,.13456,.12154));
  v+=dot(v,v.zxy+31.214);
  return fract((v.x+v.z)*v.y);
 }
 float grain(vec2 q){
  vec2 a=floor(q),p=fract(q);p*=p*(3.-2.*p);
  return mix(mix(speck(a),speck(a+vec2(1.,0.)),p.x),
    mix(speck(a+vec2(0.,1.)),speck(a+1.),p.x),p.y);
 }
 float band(float r,float s,float w,float aa){return 1.-smoothstep(w,w+aa,abs(r-s));}
 void main(){
  vec2 p=ground;
  float r=length(p);
  float aa=clamp(fwidth(r),.001,.075);
  float metal=band(r,3.015,.035,aa);
  float split=band(r,2.944,.011,aa)+band(r,3.069,.006,aa);
  float glide=1.-smoothstep(3.,3.082,r);
  vec2 grit=vec2(grain(18.9*p),grain(14.1*p+74.))-.5;
  float stain=grain(p*2.7)*.018+grit.x*.018+.009*grain(p*74.);
  vec2 line=abs(fract(p*.737+.5)-.5);
  vec2 tile=1.-smoothstep(vec2(.0013),vec2(.0013)+fwidth(p)*.95,line);
  float mortar=max(tile.x,tile.y)*(1.-glide);
  vec3 base=mix(vec3(.037,.049,.062),vec3(.073,.092,.103),glide);
  base+=stain;
  base*=1.-.43*mortar;
  base=mix(base,vec3(.38,.424,.45),metal);
  base*=1.-.79*split;
  float phi=atan(p.y,p.x)+angle;
  float dotted=abs(fract(phi*22.9183118)-.5);
  float index=1.-smoothstep(.044,.045+aa*4.,dotted);
  base+=vec3(.136,.194,.247)*index*band(r,2.896,.036,aa);
  float guide=band(r,2.815,.011,aa);
  base+=guide*vec3(.386,.526,.611);
  float border=band(abs(p.x),3.798,.031,aa);
  base+=border*vec3(.697,.341,.036);
  float orange=band(r,3.141,.017,aa)*step(.865,cos(phi*4.));
  base+=vec3(1.,.51,.191)*orange;
  vec2 uv=echo.xy/echo.w*.5+.5;
  vec2 side=min(uv,1.-uv);
  float clip=smoothstep(.0,.046,min(side.x,side.y))*step(.0,echo.w);
  vec3 reflection=texture2D(image,clamp(uv+grit*.0019,0.,1.)).rgb;
  vec3 eye=normalize(cameraPosition-vec3(p.x,0.,p.y));
  float fresnel=pow(1.-clamp(eye.y,0.,1.),4.);
  vec2 q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
  vec2 box=abs(q)/chassis.xy;
  float body=exp(-dot(box*box,box*box)*.81);
  float dist=min(abs(q.y-axles.x),abs(q.y-axles.y));
  vec2 contact=vec2(abs(q.x)-chassis.z,dist)*vec2(7.7,6.43);
  float rubberPrint=exp(-dot(contact,contact)*.803);
  float occlusion=(1.-.84*body)*(1.-.847*rubberPrint);

  vec2 trail=max(abs(q)-chassis.xy*vec2(.96,.877),vec2(.0));
  float spill=exp(-dot(trail,trail)*3.15)*(1.-.86*body);
  vec3 colour=(base+neonTone*.428*spill)*occlusion+reflection*clip*(.038+.152*fresnel+.102*glide)*(.29+.71*occlusion);
  float daylight=smoothstep(-5.41,-1.7,p.y);
  float corners=1.-smoothstep(3.21,6.8,abs(p.x))*.685;
  colour*=corners*(.533+.467*daylight);
  gl_FragColor=vec4(colour,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;
function bay(mobile: boolean) {
  const hall = new T.Group();
  const mat = new T.MeshStandardMaterial({ roughness: 0.722, vertexColors: true, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'autos-rs-studio-1';
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float detail;varying float fixture;varying vec3 bayPoint;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n fixture=detail;bayPoint=position;',
      );
    s.fragmentShader =
      'varying float fixture;varying vec3 bayPoint;\n' +
      s.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
   #include <metalnessmap_fragment>
   if(floor(fixture+.5)==4.){
    diffuseColor.rgb=vec3(.913,.971,.999);
    totalEmissiveRadiance+=vec3(.659,.883,1.)*(bayPoint.y>3.67?3.7:1.04);
   }
   if(floor(fixture+.5)==9.){
    diffuseColor.rgb=vec3(.221,.376,.477);
    totalEmissiveRadiance+=vec3(.37,.591,.776)*(.713+.38*bayPoint.y);
   }
   if(floor(fixture+.5)==8.){diffuseColor.rgb=vec3(.393,.433,.461);metalnessFactor=.631;roughnessFactor=.29;}
   if(fixture<.5){
    float k=(1.-smoothstep(-5.88,-4.58,bayPoint.z))*(1.-smoothstep(.8,2.7,bayPoint.y));
    diffuseColor.rgb*=1.-.56*k;
    float strip=abs(abs(bayPoint.x)-2.474);
    float bounce=(1.-smoothstep(-5.71,-4.59,bayPoint.z))*(1.-smoothstep(.0,1.33,strip));
    totalEmissiveRadiance+=vec3(.034,.079,.114)*bounce*bounce;
   }
  `,
      );
  };
  const room = new T.Mesh(workshop(mobile), mat);
  hall.add(room);
  const logo = new T.TextureLoader().load('/district/brands/autos-rs-montijo.webp');
  logo.colorSpace = T.SRGBColorSpace;
  logo.anisotropy = 4;
  const face = new T.MeshBasicMaterial({
    map: logo,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const crest = new T.Mesh(new T.PlaneGeometry(2.323, 0.415), face);
  crest.position.set(0.906, 2.431, -5.411);
  hall.add(crest);
  const floor = new T.Mesh(
    new T.PlaneGeometry(32, 32),
    new T.MeshStandardMaterial({ color: 0x454d55, roughness: 0.71 }),
  );
  floor.rotation.x = -Q;
  hall.add(floor);
  function dispose() {
    for (const thing of [room, crest, floor]) {
      thing.geometry.dispose();
      thing.material.dispose();
    }
    logo.dispose();
    hall.removeFromParent();
  }
  return { hall, floor, dispose };
}

function showroom(mobile: boolean, probe: T.CubeTexture) {
  const room = bay(mobile),
    scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33, 1, 0.05, 60),
    beneath = camera.clone();
  const fill = new T.HemisphereLight(0xcce2ff, 0xa5847e, 0.933);
  const key = new T.DirectionalLight(0xffedda, 2.64),
    rim = new T.DirectionalLight(0x97cfff, 2.6);
  const bounce = new T.DirectionalLight(0xe4f6ff, 0.683);
  key.position.set(3.43, 5.29, 3.319);
  rim.position.set(-4.83, 3.016, -3.767);
  bounce.position.set(-2.51, 1.799, 3.811);
  scene.background = new T.Color(0x394550);
  scene.add(room.hall, fill, key, rim, bounce);
  const capture = new T.WebGLCubeRenderTarget(mobile ? 128 : 256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const lens = new T.CubeCamera(0.11, 32, capture);
  lens.position.set(0, 1.12, 0);
  const echo = new T.WebGLRenderTarget(mobile ? 512 : 992, mobile ? 342 : 658, { depthBuffer: true });
  const mirror = new T.Matrix4(),
    axis = new T.Vector2(),
    span = new T.Vector4();
  const tint = new T.Color(),
    rotation = { value: 0 };
  const floor = new T.Mesh(
    new T.PlaneGeometry(33, 33),
    new T.ShaderMaterial({
      uniforms: {
        image: { value: echo.texture },
        mirrorMatrix: { value: mirror },
        angle: rotation,
        neonTone: { value: tint },
        chassis: { value: span },
        axles: { value: axis },
      },
      vertexShader: hallVS,
      fragmentShader: hallFS,
    }),
  );
  floor.rotation.x = -Q;
  scene.add(floor);
  const size = new T.Vector2(),
    target = new T.Vector3(),
    viewport = new T.Vector4(),
    scissor = new T.Vector4();
  let car: ReturnType<typeof customCar> | undefined;
  let id = 0,
    turnTo = -0.884,
    zoomTo = 1,
    angle = 0,
    zoom = 1,
    clock = 0,
    first = true,
    settle = 0;
  let style: Tuning | undefined;
  let look = 0,
    lookTo = 0,
    focused = false;
  let dirty = true,
    reflected = false;
  function close() {
    car?.dispose();
    car = undefined;
    style = undefined;
  }
  function show(model: number, t: Tuning) {
    close();
    id = Number.isInteger(model) && model >= 0 && model < dimensions.length ? model : 0;
    const l = layout(id);
    span.set(l.W, l.L, l.track * 0.5, l.R);
    axis.set(l.F, l.J);
    car = customCar(id, mobile, capture.texture);
    car.root.name = 'En exposición';
    car.update(0.323, -0.076, 1, 0, false, 0);
    scene.add(car.root);
    turnTo = -0.871;
    angle = -0.541;
    zoomTo = 1;
    zoom = 1.139;
    look = lookTo = 0;
    clock = 0;
    settle = 0;
    focused = false;
    dirty = true;
    reflected = false;
    tune(t);
  }
  function tune(t: Tuning) {
    if (!car) return;
    const previous = style;
    style = { ...t };
    car.tune(t);
    tint.setHex(glowColors[glowIndex(t)]);
    dirty = true;
    if (!previous) return;
    const changes = (Object.keys({ ...t, ...previous }) as (keyof Tuning)[]).filter((k) => t[k] !== previous[k]);
    const next = layers(t), last = layers(previous);
    const pattern = next.find((layer, i) => layer.pattern !== last[i]?.pattern)?.pattern;
    // Reframe a new motif once. Colour and size changes respect the
    // angle the player chose for evaluating overlaps between layers.
    if (pattern) {
      const desired = (sin(turnTo) < 0 ? -1 : 1) * (pattern >= 7 ? 1.476 : 0.492);
      turnTo += Math.atan2(sin(desired - turnTo), cos(desired - turnTo));
      lookTo = pattern >= 7 ? -0.052 : 0.36;
      focused = true;
      return;
    }
    if (changes.length !== 1) return;
    const zone = changes[0];
    if (
      zone === 'paint' ||
      zone === 'trim' ||
      zone === 'vinyl' ||
      zone === 'stripe' ||
      zone === 'glass'
    )
      return;
    const rear = ['rear', 'spoiler', 'diffuser', 'exhaust'].includes(zone);
    const nose = ['front', 'bonnet', 'lights', 'grille'].includes(zone);
    const roof = zone === 'roof';
    const wheel = ['wheels', 'calipers', 'rim', 'stance', 'heightMm', 'neon', 'glow'].includes(zone);
    const desired = rear ? 2.611 : nose ? 0.538 : roof ? 0.912 : wheel ? 1.304 : 1.393;
    const side = sin(turnTo) < 0 ? -1 : 1;
    const delta = desired * side - turnTo;
    turnTo += Math.atan2(sin(delta), cos(delta));
    lookTo = roof || zone === 'bonnet' ? 0.218 : wheel ? -0.048 : 0;
    focused = true;
  }
  function turn(dx: number, z: number) {
    if (!car || !Number.isFinite(dx + z)) return;
    turnTo += dx * (mobile ? 0.0107 : 0.0087);
    zoomTo = T.MathUtils.clamp(zoomTo * exp(z * 0.00129), 0.627, 1.303);
    if (dx !== 0 && focused) {
      focused = false;
      lookTo = 0;
    }
    dirty = true;
  }
  function draw(renderer: T.WebGLRenderer, dt: number) {
    if (!car) return;
    renderer.getSize(size);
    const portrait = size.x <= 530;
    const width = max(1, portrait ? size.x : min(size.x * 0.65, size.x - 254));
    const height = max(1, portrait ? max(size.y * 0.4, size.y - 430) : size.y);
    const tick = T.MathUtils.clamp(dt, 0.001, 0.1);
    clock += tick;
    const follow = 1 - exp(-tick * (clock < 0.61 ? 5.7 : 14.5)),
      ease = 1 - exp(-tick * 8.6);
    angle += (turnTo - angle) * follow;
    zoom += (zoomTo - zoom) * ease;
    look += (lookTo - look) * ease;
    if (abs(turnTo - angle) + abs(zoomTo - zoom) + abs(lookTo - look) > 0.00025) dirty = true;
    if (settle !== width * 10000 + height) {
      dirty = true;
      settle = width * 10000 + height;
    }
    car.root.rotation.y = angle;
    rotation.value = angle;
    const [length, w, h] = dimensions[id];
    const slope = 0.168 + look,
      aspect = width / height;
    const distance = 7.49;
    const y = h * 0.499 + 0.067;
    // Perspective shifts the nearer corner away from the centre of the
    // turntable. Frame the projected footprint, not its world-space centre.
    let left = Infinity,
      right = -Infinity;
    const co = cos(angle),
      si = sin(angle);
    for (const a of sides)
      for (const b of sides) {
        for (const [x, z] of [
          [w * 0.493, length * 0.448],
          [w * 0.382, length * 0.512],
        ]) {
          const across = a * x * co + b * z * si;
          const front = b * z * co - a * x * si;
          const projected = (across * distance) / (distance - front * cos(slope));
          left = min(left, projected);
          right = max(right, projected);
        }
      }
    const spanX = right - left;
    const zHalf = 0.5 * (length * abs(co) + w * abs(si));
    const fitting = max(
      max(spanX * 1.211, length * 1.147) / aspect,
      (h + zHalf * 1.468 * sin(slope)) * (height < 440 ? 1.894 : 1.757),
      3.657,
    );
    target.set(0, y, 0);
    camera.position.set(0, y + distance * sin(slope), distance * cos(slope));
    camera.lookAt(target);
    camera.fov = (2 * Math.atan((fitting * zoom) / (distance * 2)) * 180) / PI;
    const opening = clock < 0.49;
    const fullW = opening ? size.x : width,
      fullH = opening ? size.y : height;
    camera.setViewOffset(
      width,
      height,
      (width * (left + right) * 0.471) / (fitting * aspect * zoom),
      height * (height < 450 ? 0.042 : 0.036),
      fullW,
      fullH,
    );
    camera.updateMatrixWorld();
    const old = renderer.getRenderTarget(),
      before = renderer.getScissorTest(),
      auto = renderer.autoClear;
    renderer.getViewport(viewport);
    renderer.getScissor(scissor);
    try {
      renderer.setScissorTest(false);
      renderer.autoClear = true;
      if (first) {
        // Capture only the room, once. No vehicle, reflected floor or sky pass
        // recurses into itself. The stock avenue probe fills the open exit.
        scene.background = probe;
        car.root.visible = floor.visible = false;
        room.floor.visible = true;
        lens.update(renderer, scene);
        scene.environment = capture.texture;
        scene.environmentIntensity = 0.719;
        first = false;
      }
      room.floor.visible = false;
      car.root.visible = true;
      if (dirty || !reflected) {
        floor.visible = false;
        beneath.position.copy(camera.position);
        beneath.position.y *= -1;
        beneath.up.set(0, -1, 0);
        beneath.lookAt(0, -y, 0);
        beneath.fov = camera.fov;
        beneath.aspect = aspect;
        beneath.updateProjectionMatrix();
        beneath.updateMatrixWorld();
        mirror.multiplyMatrices(beneath.projectionMatrix, beneath.matrixWorldInverse);
        renderer.setRenderTarget(echo);
        renderer.render(scene, beneath);
        reflected = true;
        dirty = false;
      }
      floor.visible = true;
      renderer.setRenderTarget(old);
      renderer.setViewport(0, size.y - fullH, fullW, fullH);
      renderer.setScissor(0, size.y - fullH, fullW, fullH);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(old);
      renderer.setViewport(viewport);
      renderer.setScissor(scissor);
      renderer.setScissorTest(before);
      renderer.autoClear = auto;
      car.root.visible = floor.visible = true;
      room.floor.visible = false;
    }
  }
  function dispose() {
    close();
    room.dispose();
    floor.material.dispose();
    floor.geometry.dispose();
    capture.dispose();
    echo.dispose();
    scene.clear();
  }
  return { show, tune, turn, draw, close, dispose };
}

export function studio(mobile: boolean, probe: T.CubeTexture) {
  let view: ReturnType<typeof showroom> | undefined;
  return {
    show(model: number, t: Tuning) {
      view ??= showroom(mobile, probe);
      view.show(model, t);
    },
    tune(t: Tuning) {
      view?.tune(t);
    },
    turn(dx: number, zoom: number) {
      view?.turn(dx, zoom);
    },
    draw(renderer: T.WebGLRenderer, dt: number) {
      view?.draw(renderer, dt);
    },
    close() {
      view?.close();
    },
    dispose() {
      view?.dispose();
      view = undefined;
    },
  };
}
