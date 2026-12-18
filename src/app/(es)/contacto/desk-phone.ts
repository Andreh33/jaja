import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DirectionalLight,
  Group,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { keys, type Digit } from '@/lib/studio-dial';
import { studioTime } from '@/lib/studio-time';

type Options = {
  canvas: HTMLCanvasElement;
  onReady: () => void;
  onDigit: (key: Digit) => void;
  onHandset: () => void;
  onError: () => void;
};
const rad = Math.PI;
const tau = rad * 2;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

function texture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement('canvas');
  sheet.width = width;
  sheet.height = height;
  const ctx = sheet.getContext('2d')!;
  draw(ctx);
  const t = new CanvasTexture(sheet);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return { image: t, ctx };
}

function stamp(
  ctx: CanvasRenderingContext2D,
  word: string,
  face: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'center',
) {
  ctx.fillStyle = color;
  ctx.font = face;
  ctx.textAlign = align;
  ctx.fillText(word, x, y);
}

function lightFalloff(ctx: CanvasRenderingContext2D) {
  const c = ctx.createRadialGradient(256, 256, 1, 256, 256, 256);
  for (const [a, s] of [
    [0, 1],
    [0.46, 0.92],
    [0.7, 0.45],
    [0.82, 0.17],
    [1, 0],
  ])
    c.addColorStop(a, 'rgba(0,0,0,' + s + ')');
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 512, 512);
}

export function createDeskPhone({ canvas, onReady, onDigit, onHandset, onError }: Options) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) throw Error('WebGL no disponible');
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene(),
    camera = new PerspectiveCamera(33, 1, 0.1, 65);
  const kit = new Group();
  const geo = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const maps = new Set<CanvasTexture>();
  const keys3D = new Map<Digit, Group>();
  const hitTargets: Object3D[] = [];
  const caster = new Raycaster(),
    cursor = new Vector2(9, 9);
  let selected: Digit | 'hook' | null = null;
  scene.add(kit);
  const pmrem = gl.getExtension('EXT_color_buffer_float') ? new PMREMGenerator(renderer) : null;
  const room = pmrem ? new RoomEnvironment() : null;
  const sky = room && pmrem ? pmrem.fromScene(room, 0.06, 0.1, 100, { size: 128 }) : null;
  scene.environment = sky?.texture ?? null;
  scene.environmentIntensity = 0.66;
  room?.dispose();
  pmrem?.dispose();

  const light = (color: string, k: number, x: number, y: number, z: number) => {
    const l = new DirectionalLight(color, k);
    l.position.set(x, y, z);
    scene.add(l);
  };
  scene.add(new AmbientLight(0xb7d8ee, 0.56));
  light('#fff5e3', 2.2, -4, 7, 5);
  light('#67dfff', 3.3, 4, 0, -2);
  light('#b7d6ea', 1.2, -3, -5, 2);
  light('#ffb588', 0.82, -8, 2, -3);

  const group = (parent: Group, x = 0, y = 0, z = 0) => {
    const g = new Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const cast = (
    parent: Group,
    shape: BufferGeometry,
    material: Material,
    x: number,
    y: number,
    z: number,
  ) => {
    geo.add(shape);
    materials.add(material);
    const item = new Mesh(shape, material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  };
  const plastic = (color: string, roughness = 0.38, metalness = 0.1) => {
    const m = new MeshStandardMaterial({ color, roughness, metalness });
    materials.add(m);
    return m;
  };
  const shell = new MeshPhysicalMaterial({
    color: '#20697c',
    clearcoat: 0.39,
    roughness: 0.36,
    metalness: 0.085,
    clearcoatRoughness: 0.35,
  });
  const bright = plastic('#40849a', 0.26, 0.24),
    petrol = plastic('#144455'),
    deep = plastic('#0b2632'),
    groove = plastic('#040d15', 0.52);
  const black = plastic('#101720', 0.38, 0),
    ivory = plastic('#e2e4d9', 0.33, 0.06),
    apricot = plastic('#fe8359', 0.39, 0);
  const steel = plastic('#b5bdbe', 0.25, 0.84);
  const block = (
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    m: Material,
  ) => cast(parent, r ? new RoundedBoxGeometry(w, h, d, 4, r) : new BoxGeometry(w, h, d), m, x, y, z);
  const button = (
    parent: Group,
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    m: Material,
    n = 32,
  ) => {
    const c = cast(parent, new CylinderGeometry(r, r, d, n), m, x, y, z);
    c.rotation.x = rad * 0.5;
    return c;
  };
  const cable = (parent: Group, points: Vector3[], radius: number, m: Material, n = 64, segments = 12) =>
    cast(parent, new TubeGeometry(new CatmullRomCurve3(points), n, radius, segments, false), m, 0, 0, 0);
  const sheet = (
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    img: CanvasTexture,
    lit = false,
    alpha = true,
  ) => {
    maps.add(img);
    const m = lit
      ? new MeshBasicMaterial({ map: img, transparent: alpha, toneMapped: false })
      : new MeshStandardMaterial({ map: img, transparent: alpha, roughness: 0.48, metalness: 0.08 });
    m.depthWrite = !alpha;
    return cast(parent, new PlaneGeometry(w, h), m, x, y, z);
  };
  const blur = texture(512, 512, lightFalloff).image;
  const shadow = (
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    opacity: number,
  ) => {
    const item = sheet(parent, x, y, z, w, h, blur, true);
    item.material.opacity = opacity;
    return item;
  };
  // Cast housing. The bottom and top halves meet at a thin continuous seam.
  const base = group(kit, 0.26, 0.07, 0);
  const table = shadow(base, -0.14, -0.38, -0.88, 7.36, 6.42, 0.84);
  table.rotation.z = 0.14;
  shadow(base, 0, -0.2, -0.77, 5.48, 5.5, 0.9);
  block(base, 0, 0, -0.48, 4.43, 4.18, 0.52, 0.25, deep);
  block(base, 0, 0, -0.205, 4.45, 4.22, 0.13, 0.062, black);
  block(base, 0, 0, 0.03, 4.47, 4.27, 0.46, 0.22, petrol);
  block(base, 0, 0.045, 0.268, 4.44, 4.2, 0.36, 0.176, shell);
  for (const x of [-1.87, 1.87])
    for (const y of [-1.72, 1.72]) {
      button(base, x, y, -0.762, 0.16, 0.09, black);
    }
  const face = group(base, 0.57, -0.024, 0.454);
  block(face, 0, 0, 0, 2.833, 3.911, 0.094, 0.046, deep);
  block(face, 0, 0, 0.042, 2.799, 3.87, 0.082, 0.041, bright);
  block(face, 0, 0, 0.071, 2.738, 3.8, 0.047, 0.022, petrol);
  const badge = texture(1000, 130, (ctx) => {
    stamp(ctx, 'LATECH', '900 92px Arial', 10, 99, '#edf6ec', 'left');
    stamp(ctx, 'ESTUDIO     /     01', 'bold 34px monospace', 992, 84, '#e1e9e9', 'right');
  });
  sheet(face, 0, 1.624, 0.101, 2.36, 0.307, badge.image);
  // Glass over a dot-matrix display, with a live local clock.
  block(face, 0, 0.998, 0.108, 2.44, 0.77, 0.111, 0.048, black);
  block(face, 0, 1.006, 0.155, 2.358, 0.652, 0.03, 0.015, deep);
  const lcd = texture(768, 200, () => {});
  lcd.image.minFilter = LinearFilter;
  lcd.image.generateMipmaps = false;
  sheet(face, 0, 1.006, 0.178, 2.263, 0.561, lcd.image, true, false);
  const glass = new MeshPhysicalMaterial({
    color: '#24555a',
    transparent: true,
    opacity: 0.11,
    roughness: 0.19,
    metalness: 0.2,
    clearcoat: 1,
    depthWrite: false,
  });
  block(face, 0, 1.006, 0.185, 2.291, 0.57, 0.018, 0.009, glass);
  const diode = new MeshBasicMaterial({ color: '#ffad73' });
  button(face, 1.165, 1.32, 0.161, 0.039, 0.028, diode);
  const screen = (digits: string) => {
    const { ctx } = lcd;
    const now = studioTime(new Date());
    const fill = ctx.createLinearGradient(0, 0, 0, 200);
    fill.addColorStop(0, '#1c373c');
    fill.addColorStop(0.21, '#2d5958');
    fill.addColorStop(1, '#426961');
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 768, 200);
    if (digits) {
      stamp(
        ctx,
        digits === '684739091' ? 'LÍNEA DIRECTA' : 'EXTENSIÓN',
        'bold 34px monospace',
        33,
        58,
        '#b7e9ca',
        'left',
      );
      stamp(ctx, digits, 'bold 104px monospace', 735, 164, '#d7ffec', 'right');
    } else {
      stamp(ctx, now.clock, 'bold 117px monospace', 27, 145, '#cfefdb', 'left');
      stamp(ctx, 'PUEBLA', 'bold 44px monospace', 728, 83, '#bde6cf', 'right');
      stamp(ctx, 'DE LA CALZADA', 'bold 36px monospace', 728, 138, '#bde6cf', 'right');
    }
    for (let y = 0; y < 200; y += 4) {
      ctx.fillStyle = '#061d2615';
      ctx.fillRect(0, y, 768, 1);
    }
    ctx.fillStyle = '#ecfff70d';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(701, 0);
    ctx.lineTo(470, 200);
    ctx.lineTo(0, 200);
    ctx.fill();
    lcd.image.needsUpdate = true;
  };
  screen('');
  const panel = group(face, 0, -0.619, 0.095);
  block(panel, 0, 0, 0.007, 2.45, 2.22, 0.05, 0.024, deep);
  const legends = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', 'BORRAR', '+', 'RESET'];
  for (const [i, n] of keys.entries()) {
    const x = ((i % 3) - 1) * 0.774,
      y = (1.5 - Math.floor(i / 3)) * 0.526;
    const key = group(panel, x, y, 0.01);
    const accent = n === '#';
    shadow(panel, x, y - 0.03, 0.037, 0.975, 0.682, 0.92);
    block(key, 0, 0, 0.059, 0.71, 0.455, 0.12, 0.052, groove);
    block(key, 0, 0, 0.145, 0.658, 0.399, 0.196, 0.073, accent ? apricot : ivory);
    const print = texture(294, 174, (ctx) => {
      stamp(ctx, n === '*' ? '✳' : n, 'bold 108px Arial', 142, 117, '#0c1820');
      stamp(ctx, legends[i], 'bold 28px monospace', 143, 152, '#28414a');
    });
    sheet(key, 0, 0, 0.245, 0.585, 0.346, print.image, true);
    const hit = block(key, 0, 0, 0.13, 0.766, 0.525, 0.28, 0, deep);
    hit.visible = false;
    hit.userData.key = n;
    hitTargets.push(hit);
    keys3D.set(n, key);
  }
  // The handset rests in two rubber pads. Its profile is swept along a bent spine.
  for (const j of [-1, 1]) {
    const y = 1.28 * j;
    block(base, -1.412, y, 0.495, 1.08, 1.077, 0.219, 0.109, petrol);
    block(base, -1.412, y, 0.603, 1, 1, 0.115, 0.057, deep);
    block(base, -1.412, y, 0.679, 0.92, 0.906, 0.104, 0.052, black);
    shadow(base, -1.42, y - 0.12, 0.457, 1.92, 1.61, 0.91);
    for (const x of [-1.76, -1.07]) button(base, x, y, 0.745, 0.075, 0.102, black);
  }
  const gripShadow = shadow(base, -1.51, -0.08, 0.46, 1.71, 5.28, 0.91);
  const receiver = group(base, -1.4, 0.02, 0.72);
  const knobs = group(receiver);
  const handlePoints = [
    v(0, -1.87, 0.234),
    v(0, -1.76, 0.474),
    v(0, -1.46, 0.65),
    v(0, -1.1, 0.617),
    v(0, -0.63, 0.454),
    v(0, 0, 0.384),
    v(0, 0.63, 0.454),
    v(0, 1.1, 0.617),
    v(0, 1.46, 0.65),
    v(0, 1.76, 0.474),
    v(0, 1.87, 0.234),
  ];
  const handleShape = new CatmullRomCurve3(handlePoints);
  const body = new TubeGeometry(handleShape, 92, 1, 36, false);
  // A flattened oval grip has broad ends and a narrow waist. Paired cross-sections
  // give both sides of the phone an uninterrupted highlight along its rim.
  const positions = body.getAttribute('position');
  for (let i = 0; i <= 92; i++) {
    const k = i / 92;
    const p = handleShape.getPointAt(k);
    const axis = handleShape.getTangentAt(k);
    const w = 0.306 + 0.2 * MathUtils.smoothstep(Math.abs(p.y), 0.56, 1.39);
    const d = 0.159 + 0.086 * MathUtils.smoothstep(Math.abs(p.y), 0.84, 1.33);
    const easeEnd = Math.max(0.015, Math.sqrt(Math.min(1, Math.min(k, 1 - k) * 16)));
    const power = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), 0.77);
    for (let j = 0; j <= 36; j++) {
      const a = (j / 36) * tau;
      const side = power(Math.cos(a)) * w * easeEnd,
        height = power(Math.sin(a)) * d * easeEnd;
      positions.setXYZ(i * 37 + j, side, p.y - axis.z * height, p.z + axis.y * height);
    }
  }
  body.computeVertexNormals();
  body.computeBoundingSphere();
  const gripMaterial = new MeshPhysicalMaterial({
    color: '#25667e',
    roughness: 0.27,
    clearcoat: 0.4,
    clearcoatRoughness: 0.23,
  });
  const shellBody = cast(knobs, body, gripMaterial, 0, 0, 0);
  shellBody.userData.key = 'hook';
  hitTargets.push(shellBody);
  for (const j of [-1, 1]) {
    const y = 1.442 * j;
    block(knobs, 0, y, 0.327, 1.008, 1.023, 0.631, 0.308, gripMaterial);
    block(knobs, 0, y, 0.178, 1.025, 1.03, 0.187, 0.091, deep);
    const cap = block(knobs, 0, y, 0.113, 1.068, 1.07, 0.226, 0.11, petrol);
    cap.userData.key = 'hook';
    hitTargets.push(cap);
    button(knobs, 0, y, 0.015, 0.418, 0.067, bright);
    for (let a = 0; a < 15; a++)
      button(
        knobs,
        Math.cos((a * tau) / 15) * 0.324,
        y + Math.sin((a * tau) / 15) * 0.324,
        -0.022,
        0.026,
        0.008,
        deep,
        8,
      );
  }
  const crest = texture(440, 160, (ctx) => {
    stamp(ctx, 'L A T E C H', 'bold 52px monospace', 220, 105, '#86b6c5');
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6694a3';
    ctx.strokeRect(44, 34, 351, 103);
  });
  const tag = sheet(knobs, 0, 0, 0.558, 0.644, 0.228, crest.image);
  tag.rotation.z = rad * 0.5;
  // Small hardware, vented earpiece detail, mounting screws and ridged cable relief.
  for (let k = 0; k < 6; k++) {
    const ch = block(
      knobs,
      0,
      1.437 + 0.057 * (k - 2.5),
      0.895,
      0.38 - Math.abs(2.5 - k) * 0.039,
      0.018,
      0.012,
      0.005,
      deep,
    );
    ch.position.z -= Math.pow(k - 2.5, 2) * 0.002;
  }
  for (const x of [-1.899, -0.951])
    for (const y of [-0.42, 0.42]) {
      button(base, x, y, 0.456, 0.034, 0.02, steel);
      const screw = block(base, x, y, 0.472, 0.054, 0.009, 0.007, 0.002, black);
      screw.rotation.z = x + y;
    }
  for (let i = 0; i < 5; i++) {
    const pin = button(
      knobs,
      -0.26,
      -1.887 - 0.052 * i,
      0.278,
      0.112 - i * 0.007,
      0.052,
      i === 0 ? steel : black,
    );
    pin.rotation.x = 0;
  }
  for (const x of [-0.35, 1.47])
    for (let i = 0; i < 4; i++) {
      const vent = block(base, x + (i - 1.5) * 0.136, -2.131, 0.064, 0.072, 0.052, 0.145, 0.02, groove);
      vent.rotation.x = -0.14;
    }
  const wire = plastic('#101b24', 0.32, 0.08);
  const spiral: Vector3[] = [];
  const path = new CatmullRomCurve3([
    v(-2.39, -2.44, 0.05),
    v(-2.89, -2.11, -0.19),
    v(-3.02, -1.35, -0.3),
    v(-2.826, -0.52, -0.588),
    v(-2.72, 0.21, -0.775),
    v(-2.39, 0.94, -0.64),
  ]);
  for (let i = 0; i <= 440; i++) {
    const t = i / 440;
    const p = path.getPointAt(t),
      axis = path.getTangentAt(t);
    const a = t * tau * 22.2;
    const r = 0.123 * (0.19 + 0.81 * Math.sin(rad * Math.min(1, Math.min(t, 1 - t) * 12) * 0.5));
    const u = axis
        .clone()
        .cross(v(0, 0, 1))
        .normalize(),
      w = axis.clone().cross(u).normalize();
    spiral.push(p.addScaledVector(u, r * Math.sin(a)).addScaledVector(w, r * Math.cos(a)));
  }
  cable(base, spiral, 0.049, wire, 554, 10);
  const input = cable(
    base,
    [v(-1.658, -2.05, 0.99), v(-1.742, -2.346, 0.8), v(-2.19, -2.532, 0.392), spiral[0]],
    0.056,
    wire,
  );
  cable(base, [spiral.at(-1)!, v(-2.29, 1.089, -0.48), v(-2.1, 1.08, -0.32)], 0.054, wire);
  const handleCable = (position: Vector3) => {
    const curve = new CatmullRomCurve3([
      position.clone(),
      position.clone().add(v(-0.052, -0.32, -0.185)),
      v(-2.19, -2.532, 0.392),
      spiral[0],
    ]);
    const positions = input.geometry.getAttribute('position');
    const { normals, binormals } = curve.computeFrenetFrames(64, false);
    for (let i = 0; i <= 64; i++) {
      const point = curve.getPointAt(i / 64);
      for (let j = 0; j <= 12; j++) {
        const a = (tau * j) / 12;
        const p = point
          .clone()
          .addScaledVector(normals[i], -0.056 * Math.cos(a))
          .addScaledVector(binormals[i], 0.056 * Math.sin(a));
        positions.setXYZ(13 * i + j, p.x, p.y, p.z);
      }
    }
    positions.needsUpdate = true;
    input.geometry.computeVertexNormals();
    input.geometry.computeBoundingSphere();
  };
  const jitter = { x: 0, y: 0 };
  let targetX = 0,
    targetY = 0,
    held = false;
  let digits = '',
    lift = 0,
    previousLift = 0,
    liftTarget = 0,
    press: Digit | null = null,
    lastTap = 0;
  let raf = 0,
    last = 0,
    started = -1,
    ready = false,
    playing = false,
    disposed = false;
  let lastMinute = -1;
  const service = () => {
    if (!disposed && playing && !raf) raf = requestAnimationFrame(draw);
  };
  const size = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.85, 1600 / Math.max(r.width, r.height)));
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.position.set(0, 0, Math.max(11.6, 12.4 / camera.aspect));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    service();
  };
  const lost = () => {
    playing = false;
    onError();
  };
  canvas.addEventListener('webglcontextlost', lost);
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  size();
  function hit(x: number, y: number) {
    const b = canvas.getBoundingClientRect();
    cursor.set(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1);
    caster.setFromCamera(cursor, camera);
    const closest = caster.intersectObjects(hitTargets, false)[0];
    return (closest?.object.userData.key || null) as Digit | 'hook' | null;
  }
  function draw(time: number) {
    raf = 0;
    if (!playing || disposed) return;
    if (started < 0) started = time;
    const step = Math.min((time - last) / 1000, 0.06);
    const age = (time - started) / 1000;
    last = time;
    const minute = Math.floor(Date.now() / 60000);
    if (lastMinute !== minute) {
      lastMinute = minute;
      screen(digits);
    }
    const a = 1 - Math.pow(1 - Math.min(age / 1.26, 1), 4);
    jitter.x = MathUtils.damp(jitter.x, targetX, 6, step);
    jitter.y = MathUtils.damp(jitter.y, targetY, 6, step);
    kit.rotation.set(
      -0.37 + 0.133 * jitter.y + 0.33 * (1 - a),
      0.205 + 0.196 * jitter.x + 0.77 * (1 - a),
      0.158 - 0.053 * jitter.x - 0.21 * (1 - a),
      'YXZ',
    );
    kit.position.set(0.085, 0.15 - 0.9 * (1 - a), 0);
    lift = MathUtils.damp(lift, liftTarget, 8, step);
    if (Math.abs(lift - previousLift) > 0.0005) {
      receiver.position.set(-1.4 - 0.355 * lift, 0.02 + 0.11 * lift, 0.72 + 0.585 * lift);
      receiver.rotation.set(-0.05 * lift, -0.21 * lift, 0.086 * lift);
      gripShadow.material.opacity = 0.91 - 0.7 * lift;
      handleCable(
        receiver.localToWorld(v(-0.26, -2.08, 0.274)).applyMatrix4(base.matrixWorld.clone().invert()),
      );
      previousLift = lift;
    }
    for (const [key, g] of keys3D) {
      const on = key === press && time - lastTap < 135;
      const z = on ? -0.071 : key === selected ? 0.032 : 0.01;
      g.position.z = MathUtils.damp(g.position.z, z, 47, step);
    }
    diode.color.set(liftTarget ? '#90fedc' : digits ? '#ff8b67' : '#ffb876');
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
    if (
      age < 1.38 ||
      Math.abs(targetX - jitter.x) + Math.abs(targetY - jitter.y) > 0.001 ||
      Math.abs(lift - liftTarget) > 0.001 ||
      time - lastTap < 380
    )
      service();
  }
  return {
    active(value: boolean) {
      playing = value;
      if (value) service();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    refresh: service,
    digits(value: string) {
      if (digits !== value) {
        digits = value;
        screen(value);
        service();
      }
    },
    press(key: Digit) {
      press = key;
      lastTap = performance.now();
      service();
    },
    lift(value: boolean) {
      held = value;
      liftTarget = value ? 1 : 0;
      service();
    },
    pointer(x: number, y: number) {
      selected = hit(x, y);
      canvas.style.cursor = selected ? 'pointer' : 'default';
      targetX = MathUtils.clamp(cursor.x, -1, 1);
      targetY = MathUtils.clamp(cursor.y, -1, 1);
      liftTarget = held || selected === 'hook' ? 1 : 0;
      service();
    },
    reset() {
      selected = null;
      targetX = targetY = 0;
      liftTarget = held ? 1 : 0;
      service();
    },
    click(x: number, y: number) {
      const key = hit(x, y);
      if (key === 'hook') onHandset();
      else if (key) onDigit(key);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      for (const value of [...materials, ...geo, ...maps]) value.dispose();
      sky?.dispose();
      scene.clear();
      renderer.dispose();
    },
  };
}
