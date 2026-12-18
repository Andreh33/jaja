import {
  Box3,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  SpotLight,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  PCFShadowMap,
  type Group,
} from 'three';
import { lens } from './camera-finish';
import { makePostcard } from './postcard';
import { driverCamera } from './driver-camera';
import { oppositeSquare } from './motoring';
import { studioLighting } from './environment';
import { block, storefront } from './buildings';
import { courier, daylight, traffic } from './landscape';
import { particles } from './weather';
import { kitten, placeKitten } from './scouts';
import { skyline } from './horizon';
import { wetRoad } from './asphalt';
import { Workshop } from './studio';
import { StreetSound, type SoundCue } from './sound';
import { sampleTour } from './tour';
import { delta, localTime, shops, wrap, type Time } from './street';

export type View = {
  index: number;
  phase: Time;
  rain: boolean;
  cats: { id: number; n: number }[];
  entered: boolean;
  near: boolean;
  seat: boolean;
  passenger: boolean;
  paused: boolean;
  tour: boolean;
  aerial: boolean;
  active: boolean;
};
export type DistrictView = {
  sync: (view: View) => void;
  destroy: () => void;
  snapshot: () => Promise<Blob>;
  sound: (enabled: boolean) => Promise<void>;
  cue: (name: SoundCue, index?: number) => void;
};
export type SceneOptions = {
  canvas: HTMLCanvasElement;
  cats: HTMLDivElement;
  message: HTMLButtonElement | null;
  compact: boolean;
  init: View;
  ready: () => void;
  lost: () => void;
  note: (text: string) => void;
  select: (index: number) => void;
  approach: (index: number) => void;
  visit: (index: number) => void;
  leave: (index: number, completed: boolean) => void;
  enter: () => void;
};

const clock = () => performance.now() / 1000;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const smooth = (from: number, to: number, dt: number, speed: number) => from + (to - from) * (1 - Math.exp(-dt * speed));

export function createDistrict({
  canvas,
  cats,
  message,
  compact,
  init,
  ready,
  lost,
  note,
  select,
  approach,
  visit,
  leave,
  enter,
}: SceneOptions): DistrictView {
  const view = { ...init };
  const scene = new Scene();
  const daytime = localTime(new Date());
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!context) throw new Error('Distrito necesita WebGL 2');
  // A restored canvas can retain a previous texture upload's pixel-store state. Three
  // initializes empty volume textures first, whose unpack flags must both be false.
  context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, false);
  context.pixelStorei(context.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = SRGBColorSpace;
  const hasHalfFloat = !!context.getExtension('EXT_color_buffer_float');
  const mobile = canvas.clientWidth < 760 || matchMedia('(pointer:coarse)').matches;
  const lightweight = mobile || compact;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const camera = new PerspectiveCamera(38, 1, 0.161, 167);
  const seat = driverCamera(canvas, camera);
  const s = new Workshop(lightweight);
  scene.add(s.root);
  // One matrix pass is shared by the road reflection, cabin mirrors and main camera.
  // Three otherwise traverses all previously visited interiors on every render, including hidden ones.
  scene.matrixWorldAutoUpdate = false;
  function refreshWorld() {
    s.root.updateWorldMatrix(false, false);
    for (const child of s.root.children) if (child.visible) child.updateMatrixWorld(true);
    for (const child of scene.children) if (child !== s.root && child.visible) child.updateMatrixWorld(true);
  }
  const hemi = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.position.set(-6.5, 12, 8.19);
  sun.target.position.set(0, 3, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lightweight ? 768 : 1536);
  sun.shadow.autoUpdate = false;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -12, near: 0.1, far: 44 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.027;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target, hemi);
  const rim = new DirectionalLight('#83c6ff', 1.541);
  rim.position.set(5, 7, -6.8);
  scene.add(rim);
  const spot = (x: number, y: number, z: number, tx: number, tz: number, color: string, power: number) => {
    const light = new SpotLight(color, power, 8.35, Math.PI * 0.346, 0.761, 1.786);
    light.position.set(x, y, z);
    light.target.position.set(tx, 0.62, tz);
    scene.add(light, light.target);
    return light;
  };
  const keyLight = spot(-2.801, 3.584, 0.534, -0.57, -1.47, '#ffe5cf', 29.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(lightweight ? 512 : 1024);
  keyLight.shadow.autoUpdate = false;
  keyLight.shadow.camera.near = 0.174;
  keyLight.shadow.normalBias = 0.018;
  keyLight.shadow.bias = -0.00027;
  keyLight.shadow.radius = 3.82;
  const softbox = spot(2.444, 3.643, -0.777, 0.456, -1.781, '#d7efff', 28.1);
  const showroomFill = spot(-0.374, 3.468, -4.47, 0.5, -1.949, '#cadeff', 32.349);
  const beamFrom = new Vector3(),
    beamToward = new Vector3();
  function headlamps(car: Group | undefined) {
    const amount = car ? s.action('autos-rs-montijo') : 0;
    const wasOn = s.headlights.value.z > 0.001;
    if (car && amount > 0.001) {
      // Aim from the bonnet. Re-use the showroom's back light to avoid compiling an extra
      // lighting variant for the street, and pass the same beam direction to distant façades.
      car.updateWorldMatrix(true, false);
      beamFrom.set(2.518, 0.897, 0).applyMatrix4(car.matrixWorld);
      beamToward.set(24.371, 0.962, 0).applyMatrix4(car.matrixWorld);
      showroomFill.position.copy(beamFrom);
      showroomFill.target.position.copy(beamToward);
      showroomFill.intensity = 627.184 * amount;
      showroomFill.angle = 0.291;
      showroomFill.distance = 42;
      s.headlights.value.set(Math.cos(car.rotation.y), -Math.sin(car.rotation.y), amount);
    } else if (wasOn) {
      showroomFill.position.set(-0.374, 3.468, -4.47);
      showroomFill.target.position.set(0.5, 0.62, -1.949);
      showroomFill.intensity = 32.349;
      showroomFill.angle = Math.PI * 0.346;
      showroomFill.distance = 8.35;
      s.headlights.value.z = 0;
    }
  }

  const skyTexture = studioLighting();
  scene.environment = skyTexture;
  scene.environmentIntensity = 0.347;
  const road = wetRoad(s, lightweight, hasHalfFloat, daytime.season === 'otoño' || daytime.season === 'invierno');
  const cameraFinish = lens(renderer, scene, camera, lightweight, hasHalfFloat);
  const { shell, skyMat, towers, church } = skyline(s, daytime.season);
  let opposite: ReturnType<typeof oppositeSquare> | undefined;
  const air = (scene.fog = new FogExp2(0x182b4d, 0.0097));

  // Local +X is the direction of travel. Move buildings through a fixed pool of lights.
  const buildings = new Map<number, Group>();
  const shopMovement = new Map<number, Array<(time: number) => void>>();
  const visibleAt = new Map<number, number>();
  const load = (index: number) => {
    if (!buildings.has(index)) {
      // Keep motion tied to each shop rather than evaluating all eighteen after the first trip.
      const start = s.turns.length;
      const store = storefront(s, index, daytime.season, daytime.holidays);
      shopMovement.set(index, s.turns.splice(start));
      store.visible = false;
      buildings.set(index, store);
    }
  };
  const kittens: Group[] = [];
  const drone = compact ? null : courier(s);
  const motes = particles(s, daytime.season, lightweight);
  let trafficCar: ReturnType<typeof traffic> | undefined;
  let speaker: StreetSound | null = null;
  const paint = new Color();
  let lamps = daylight[view.phase].lamps;
  const sunTarget = new Vector3();
  function light(dt: number) {
    const tone = daylight[view.phase];
    const blend = 1 - Math.exp(-dt * 3.4);
    function tint(target: Color, value: string) {
      target.lerp(paint.set(value), blend);
    }
    tint(hemi.color, tone.sky);
    tint(hemi.groundColor, tone.ground);
    tint(sun.color, tone.key);
    tint(skyMat.uniforms.top.value, tone.zenith);
    tint(skyMat.uniforms.bottom.value, tone.edge);
    tint(road.color, tone.groundColor);
    const textiles = [1, 10, 11, 12].includes(view.index);
    const learner = shops[view.index].id === 'autoescuela-agora';
    // Let the side of the school car reflect the front strip light, as on the
    // white practice vehicle. Retain the cooler kick on the back of the roof.
    softbox.position.z = smooth(softbox.position.z, learner ? 0.473 : -0.777, dt, 4.27);
    softbox.intensity = smooth(softbox.intensity, learner ? 29.28 : 28.1, dt, 4.27);
    tint(softbox.color, learner ? '#edf7ff' : '#d7efff');
    tint(keyLight.color, learner ? '#fff5ed' : '#ffe5cf');
    keyLight.intensity = smooth(keyLight.intensity, textiles ? 13.5 : learner ? 32.46 : 30.3, dt, 4.27);
    tint(air.color, tone.fog);
    air.density = 0.0097 + s.rain.value * 0.00561;
    skyMat.uniforms.sun.value = smooth(skyMat.uniforms.sun.value, view.phase === 'Noche' ? 0 : 1, dt, 3.4);
    sun.intensity = smooth(sun.intensity, tone.intensity * (1 - s.rain.value * 0.544), dt, 3.4);
    if (view.phase === 'Amanecer') sunTarget.set(-12.2, 7.823, 7.12);
    else if (view.phase === 'Atardecer') sunTarget.set(13.661, 6.872, 6.423);
    else sunTarget.set(-6.5, 12, 8.19);
    sun.position.lerp(sunTarget, blend);
    tint(rim.color, view.phase === 'Atardecer' ? '#ffaf7c' : '#83c6ff');
    hemi.intensity = smooth(hemi.intensity, tone.ambient * (1 - s.rain.value * 0.129), dt, 3.4);
    lamps = smooth(lamps, tone.lamps + (1 - tone.lamps) * s.rain.value * 0.337, dt, 3.4);
    s.illuminate(lamps);
  }
  light(10);

  let width = 1,
    height = 1,
    density = 1,
    screenRatio = 1,
    scale = 1;
  let previous = clock(),
    elapsed = 0,
    flight = 0;
  let focus = view.index,
    position = focus,
    desired = focus,
    entry = 0;
  let followX = -0.36,
    followZ = 0,
    followYaw = 0;
  let overhead = 0,
    ride = 0,
    closeup = 0,
    routeAge = 0,
    origin = 0,
    lastStop = view.index;
  let completed = false;
  let gesture: {
    x: number;
    y: number;
    at: number;
    p: number;
    pitch: number;
    yaw: number;
    id: number;
    dragged: boolean;
  } | null = null;
  let visible = true,
    run = 0,
    pausedAt = 0,
    disposed = false,
    first = false,
    needsResize = true;
  let samples = 0,
    totalTime = 0;
  let shadowPosition = Infinity,
    shadowTime = -1,
    keyTime = -1;
  let groundMoving = false,
    lastGround = 0;
  const glowLevel = new Color();
  const pointer = new Vector2();
  const mouse = new Vector2();
  const projected = new Vector3();
  const ray = new Raycaster();
  const pickAt = new Vector2();
  const buildingVolume = new Box3();
  const wall = new Plane(new Vector3(0, 0, 1), -0.56);

  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    screenRatio = width / height;
    density = Math.min(
      window.devicePixelRatio || 1,
      screenRatio < 1 ? 1.8 : 1.55,
      Math.sqrt((compact ? 1_480_000 : 2_540_000) / (width * height)),
    );
    renderer.setPixelRatio(density * scale);
    renderer.setSize(width, height, false);
    cameraFinish?.resize(canvas.width, canvas.height);
    camera.aspect = screenRatio;
    needsResize = false;
  }
  function navigate(n: number) {
    select(wrap(n));
  }
  function pointerDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || view.entered) return;
    if (view.tour && !view.passenger) {
      leave(view.index, false);
      return;
    }
    wake();
    gesture = {
      x: e.clientX,
      y: e.clientY,
      at: clock(),
      p: position,
      pitch: pointer.y,
      yaw: pointer.x,
      id: e.pointerId,
      dragged: false,
    };
    canvas.setPointerCapture(e.pointerId);
  }
  function pointerMove(e: PointerEvent) {
    if (gesture?.id === e.pointerId) {
      const travel = gesture.x - e.clientX;
      if (Math.abs(travel) > 6 || ((view.near || view.passenger) && Math.abs(gesture.y - e.clientY) > 6))
        gesture.dragged = true;
      if (gesture.dragged) {
        canvas.dataset.panning = 'true';
        if (view.near || view.passenger)
          pointer.set(
            clamp(gesture.yaw + (travel / width) * 2.15, -0.88, 0.88),
            clamp(gesture.pitch + ((gesture.y - e.clientY) / height) * 1.35, -0.64, 0.64),
          );
        else desired = gesture.p + travel / (width * clamp((0.65 - overhead * 0.195) / screenRatio, 0.285, 0.78));
      }
    } else if (e.pointerType === 'mouse' && !view.seat && !view.passenger) {
      const bounds = canvas.getBoundingClientRect();
      if (view.paused && view.near) {
        pausedAt = clock();
        wake();
      }
      pointer.set((e.clientX - bounds.left) / bounds.width - 0.5, (e.clientY - bounds.top) / bounds.height - 0.5);
    }
  }
  function release(e: PointerEvent) {
    if (gesture?.id !== e.pointerId) return;
    const g = gesture;
    gesture = null;
    if (view.paused) {
      pausedAt = clock();
      wake();
    }
    delete canvas.dataset.panning;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (e.type === 'pointercancel') {
      desired = focus;
      return;
    }
    if (g.dragged) {
      if (view.near || view.passenger) return;
      const impulse = (g.x - e.clientX) / width;
      const speed = impulse / Math.max(0.09, clock() - g.at);
      const stop = Math.round(desired + clamp(speed * 0.248, -0.63, 0.63));
      const caught = Math.abs(impulse) > 0.112 && Math.round(g.p) === stop ? stop + Math.sign(impulse) : stop;
      if (wrap(caught) === view.index) desired = focus;
      else navigate(caught);
      return;
    }
    if (Math.abs(g.y - e.clientY) > 7) return;
    const bounds = canvas.getBoundingClientRect();
    pickAt.set((2 * (e.clientX - bounds.left)) / bounds.width - 1, 1 - (2 * (e.clientY - bounds.top)) / bounds.height);
    ray.setFromCamera(pickAt, camera);
    if (seat.active && (view.seat || view.passenger)) {
      const touch = seat.hit(ray);
      if (touch === 'horn') {
        if (!speaker) note('Activa el sonido para oír el claxon.');
        else if (view.paused) note('Reanuda la escena para oír el claxon.');
        else speaker.feedback('horn', view.index);
      } else if (touch === 'gps') speaker?.feedback('screen', view.index, 0.38);
      // A missed tap inside the cockpit should not unexpectedly open a project.
      if (touch) return;
      if (view.seat || pickAt.y < 0.03) {
        // A tap on an empty part of the dashboard centres a view moved by dragging.
        pointer.set(0, 0);
        return;
      }
    }
    if (view.near || view.passenger) {
      enter();
      return;
    }
    if (view.aerial) {
      let distance = Infinity,
        target = -1;
      buildings.forEach((g, id) => {
        if (!g.visible) return;
        const x = g.position.x;
        buildingVolume.min.set(x - 5.3, 0.15, -9.6);
        buildingVolume.max.set(x + 5.3, g.userData.height, 1.46);
        const point = ray.ray.intersectBox(buildingVolume, projected);
        if (point && point.distanceTo(camera.position) < distance) {
          distance = point.distanceTo(camera.position);
          target = id;
        }
      });
      if (target !== -1) approach(target);
      return;
    }
    const spot = ray.ray.intersectPlane(wall, projected);
    if (spot && spot.y > -0.6 && spot.y < 12.5) {
      const id = wrap(Math.round(position + spot.x / block));
      if (id === view.index) enter();
      else navigate(id);
    }
  }
  const away = (event: PointerEvent) => {
    if (!view.seat && !view.passenger && (!view.near || event.pointerType === 'mouse')) pointer.set(0, 0);
  };
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', away);
  const kittenPoint = new Vector3();
  function projectButton(button: HTMLButtonElement, group: Group, offsetY: number) {
    kittenPoint.copy(group.position);
    kittenPoint.y += offsetY;
    kittenPoint.project(camera);
    button.hidden = Math.abs(kittenPoint.x) > 0.95 || Math.abs(kittenPoint.y) > 0.83;
    if (!button.hidden) {
      const x = ((1 + kittenPoint.x) * width) / 2,
        y = ((1 - kittenPoint.y) * height) / 2;
      button.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%, -50%)';
    }
  }
  function placeCat() {
    if (compact) return;
    for (const cat of kittens) if (cat) cat.visible = false;
    for (let i = 0; i < view.cats.length; i++) {
      const { id, n } = view.cats[i];
      const button = cats.children[i] as HTMLButtonElement | undefined;
      if (Math.abs(delta(position, id)) >= (height < 470 ? 0.48 : 1.6) || view.entered) {
        if (button) button.hidden = true;
        continue;
      }
      const cat = kittens[n] ?? (kittens[n] = kitten(s, n));
      cat.visible = true;
      placeKitten(cat, id, block * delta(position, id));
      if (button) projectButton(button, cat, 0.467);
    }
  }
  function render(now: number) {
    if (disposed || !visible || document.hidden) return;
    if (needsResize) size();
    if (!width || !height) return;
    const raw = now - previous;
    const dt = clamp(raw, 0, 0.057);
    previous = now;
    // Resolution adapts to actual frame time independently of motion and interaction.
    if (first && raw < 0.4 && dt > 0 && scale > 0.68 && !view.paused) {
      totalTime += raw;
      samples++;
      if (samples === 48) {
        if (totalTime / samples > 0.036) {
          scale = Math.max(0.68, scale - 0.16);
          needsResize = true;
        }
        totalTime = 0;
        samples = 0;
      }
    }
    s.rain.value = smooth(s.rain.value, view.rain ? 1 : 0, dt, 3.346);
    if (!view.paused) {
      elapsed += dt;
      if (view.tour) routeAge += dt;
    }
    const route = view.tour ? sampleTour(routeAge, origin) : null;
    if (route && route.index !== lastStop) {
      lastStop = route.index;
      visit(route.index);
    }
    if (route?.done && !completed) {
      completed = true;
      leave(route.index, true);
    }
    const swing = route?.swing ?? 0;
    ride = smooth(ride, view.tour && !view.entered ? 1 : 0, dt, 3.257);
    overhead = smooth(overhead, view.aerial && !view.entered ? 1 : 0, dt, 3.98);
    flight += dt;
    const remaining = Math.max(0, 1 - flight / (compact ? 1.54 : 2.392));
    const opening = remaining * remaining * (3 - 2 * remaining);
    const orbit = Math.sin(opening * Math.PI);
    const next = smooth(position, desired, dt, gesture?.dragged ? 15.6 : 5.82);
    position = route?.position ?? (Math.abs(desired - next) < 0.00025 ? desired : next);
    const direction = route ? 0 : clamp(desired - position, -1, 1);
    entry = smooth(entry, view.entered ? 1 : 0, dt, 5.15);
    closeup = smooth(closeup, view.near && !view.entered ? 1 : 0, dt, 4.387);
    mouse.lerp(pointer, 1 - Math.exp(-dt * 4.8));
    const narrow = clamp((1.37 - screenRatio) * 1.32, 0, 1);
    const side = !compact && width > 840;
    const x =
      (6.89 -
        5.294 * narrow +
        mouse.x * 1.35 -
        direction * 2.88 -
        opening * (13.814 - 7.71 * narrow) +
        overhead * (10.3 - 7 * narrow)) *
        (1 - entry) +
      entry * 0.63;
    const y =
      (5.474 + mouse.y * 0.721 - 3.663 * opening - 0.448 * orbit + Math.abs(direction) * 1.61 + overhead * 19.72) *
        (1 - entry) +
      entry * 3.396;
    const z =
      (19.52 - 2.714 * opening + 2.308 * orbit + 1.79 * Math.abs(direction) + overhead * 4.211) * (1 - entry) +
      entry * (side ? 10.422 : 11.92);
    const trackingX = 3.79 - 2.887 * narrow - (8.343 - 4.152 * narrow) * swing + mouse.x * 0.68;
    camera.position.set(
      x + (trackingX - x) * ride,
      y + (4.318 + 1.336 * swing - y) * ride,
      z + (19.43 + 1.688 * swing - z) * ride,
    );
    // Track the centre and yaw of the practice car, including a partial manoeuvre in reverse.
    const activeId = shops[view.index].id;
    const vehicle = s.tracking.get(activeId);
    const subject = activeId === 'autoescuela-agora' ? vehicle : undefined;
    const motor = activeId === 'autos-rs-montijo' || !!subject;
    const subjectX = subject?.position.x ?? (activeId === 'precios-locos' ? -0.272 : -0.471);
    followX = smooth(followX, subjectX, dt, 9.276);
    followZ = smooth(followZ, subject?.position.z ?? 0, dt, 7.233);
    followYaw = smooth(followYaw, subject ? -subject.rotation.y : activeId === 'autos-rs-montijo' ? 0.239 : 0, dt, 7.422);
    const cameraX = mouse.x * 4.391 + followX + followYaw * (2.791 - 1.135 * narrow) + (subject ? 0.386 : 0);
    const cameraY = (motor ? 2.412 : 2.834) - mouse.y * 1.884;
    const approach = screenRatio < 1 ? (motor ? 7.833 : 8.838) : screenRatio < 1.346 ? 9.116 : motor ? 7.717 : 8.474;

    camera.position.lerp(projected.set(cameraX, cameraY, approach), closeup);
    const fov =
      (2 * Math.atan(Math.max(6.712, (6.458 + closeup * (motor ? 0.142 : 0.706)) / screenRatio) / 19.35) * 180) / Math.PI;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    const offset = side ? clamp(3.127 * screenRatio * (Math.min(496, width * 0.5) / width + 0.04), 1.826, 3.27) : 0;
    const centerX = -0.074 + mouse.x * 0.194 + entry * offset + ride * swing * 0.56;
    const centerY =
      (2.151 + narrow * 1.362 - opening * 0.534) * (1 - entry) +
      entry * (side ? 1.921 : 1.415) +
      mouse.y * 0.181 +
      overhead * 1.071 -
      ride * (1.167 - 0.028 * narrow);
    const closeY = motor ? 1.069 : activeId === 'precios-locos' || activeId === 'zonasport' ? 1.602 : 1.429;
    camera.lookAt(
      centerX + (followX - centerX) * closeup,
      centerY + (closeY + 0.399 * narrow - centerY) * closeup,
      -0.21 + (-1.112 + followZ) * closeup,
    );
    camera.updateMatrixWorld();
    s.distance.value = position * block;
    s.time.value = elapsed;
    const streetRadius = Math.min(4, Math.max(1, Math.ceil(screenRatio * (0.86 + overhead * 0.425))));
    const area = view.passenger ? 3 : view.near && closeup > 0.928 ? 1 : streetRadius;
    const centre = Math.round(position);
    load(wrap(centre));
    for (let i = 1; i <= area; i++) {
      if (lightweight && view.passenger && i === 3 && routeAge < 3.42) continue;
      load(wrap(centre - i));
      load(wrap(centre + i));
    }
    buildings.forEach((g, id) => {
      g.position.x = delta(position, id) * block;
      const range = Math.abs(g.position.x) / block;
      g.visible = range < area + 0.704;
      const inventory = s.showrooms.get(id);
      if (inventory) inventory.visible = !view.passenger || range < 1.18;
      // Let closing animations finish smoothly after leaving a window. Dormant shops
      // retain their local clocks and do not write matrices, text or textures off screen.
      if (g.visible && inventory?.visible !== false) visibleAt.set(id, elapsed);
      else if (elapsed - (visibleAt.get(id) ?? -10) > 4.8) return;
      s.updateDisplay(
        shops[id].id,
        view.index === id && (route ? route.action : view.active && (!view.near || closeup > 0.54)),
        view.paused ? 0 : dt,
      );
      for (const animate of shopMovement.get(id)!) animate(elapsed);
    });
    const visitor = shops[view.index].id;
    if (s.onVisit.has(visitor)) {
      s.onVisit.get(visitor)!();
      s.onVisit.delete(visitor);
    }
    placeCat();
    if (!trafficCar && (route || elapsed > 5.841)) trafficCar = traffic(s);
    trafficCar?.update(elapsed, view.paused ? 0 : dt, position * block, route?.car);
    motes.update(trafficCar?.driver.visible ? trafficCar.driver.position.x : 99);
    const driver = view.seat && !view.entered && Math.abs(delta(position, view.index)) < 0.035 ? vehicle : undefined;
    seat.advance(view.passenger ? trafficCar?.car : driver, dt);
    if (trafficCar && closeup > 0.08 && !seat.active) trafficCar.driver.visible = false;
    for (const animate of s.turns) animate(elapsed);
    if (drone && message) {
      drone.visible = overhead > 0.629;
      drone.scale.setScalar(clamp((overhead - 0.629) / 0.371, 0, 1));
      if (drone.visible && view.aerial) projectButton(message, drone, -0.311);
      else message.hidden = true;
    }
    light(dt);
    seat.pose(mouse.x, mouse.y, elapsed, route?.gaze, trafficCar?.car);
    headlamps(seat.active && view.seat && activeId === 'autos-rs-montijo' ? vehicle : undefined);
    shell.position.copy(camera.position);
    if (!opposite && (view.seat || view.passenger)) {
      opposite = oppositeSquare(s, daytime.season);
      // Share the moving block translations on both sides. A lower, more distant
      // row closes the sightline across the long boulevard without repeating its shops.
      const farSide = towers.clone();
      farSide.instanceMatrix = towers.instanceMatrix;
      farSide.position.z = -0.733;
      farSide.scale.z = -1;
      farSide.frustumCulled = false;
      const skyline = towers.clone();
      skyline.rotation.y = -Math.PI * 0.5;
      skyline.position.set(56.13, 0, 9.264);
      skyline.frustumCulled = false;
      const landmark = church.clone();
      landmark.position.set(69.71, 0, 8.936);
      landmark.rotation.y = -Math.PI * 0.5;
      landmark.scale.setScalar(0.627);
      opposite.side.add(farSide, skyline, landmark);
    }
    if (opposite) {
      opposite.side.visible = seat.active;
      if (seat.active) {
        opposite.update(activeId === 'autoescuela-agora', !!route);
      }
    }
    refreshWorld();
    if (seat.active) {
      road.mirror(true);
      shell.visible = false;
      // Mirrors are small and have a shorter far plane than the main camera.
      // A matched clear colour keeps the reflected distance atmospheric without a sky pass.
      scene.background = glowLevel.copy(skyMat.uniforms.bottom.value).multiplyScalar(0.476);
      try {
        seat.mirrors(renderer, scene, elapsed);
      } finally {
        road.mirror(false);
        shell.visible = true;
        scene.background = null;
      }
    }
    const travelling = Math.abs(shadowPosition - position) > 0.00028;
    const vehicleInShot = trafficCar?.driver.visible && Math.abs(trafficCar.driver.position.x) < 14.67;
    const animated = route || view.active || closeup > 0.02 || vehicleInShot || seat.active;
    // Keep shadows in lockstep with changing geometry. Between movements, update only
    // the soft flutter retained by the directional light rather than two depth maps per frame.
    const cabinThrottle = lightweight && seat.active;
    if ((travelling && !cabinThrottle) || now - shadowTime > (cabinThrottle ? 0.081 : animated ? 0.032 : 0.083)) {
      shadowPosition = position;
      shadowTime = now;
      sun.shadow.needsUpdate = true;
    }
    if ((travelling && !cabinThrottle) || now - keyTime > (cabinThrottle ? 0.062 : animated ? 0.023 : 0.069)) {
      keyTime = now;
      keyLight.shadow.needsUpdate = true;
    }
    groundMoving =
      !!animated ||
      travelling ||
      gesture !== null ||
      overhead > 0.01 ||
      entry > 0.01 ||
      opening > 0.001 ||
      mouse.distanceToSquared(pointer) > 0.000001;
    const refresh = groundMoving || now - lastGround > (lightweight ? 0.093 : 0.042);
    if (refresh) lastGround = now;
    road.refresh(refresh, seat.active && (lightweight || !view.passenger));
    speaker?.sample(elapsed, view.phase, overhead, trafficCar?.driver.visible ? trafficCar.driver.position.x : -48, {
      moving: !!route,
      seated: seat.active,
      speed: seat.vehicle?.userData.speed ?? (route ? trafficCar?.car.userData.speed : 0) ?? 0,
      signal: !!seat.vehicle?.userData.blinking,
      rain: s.rain.value,
    });
    if (cameraFinish) cameraFinish.render(lamps, seat.active);
    else renderer.render(scene, camera);
    if (!first) {
      first = true;
      ready();
    }
    scheduleNext();
  }
  function step() {
    run = 0;
    if (disposed || !visible || document.hidden) return;
    try {
      render(clock());
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.warn('Distrito Latech', error);
      lost();
      return;
    }
    if (!view.paused || clock() < pausedAt + 1.85 || gesture || needsResize) run = requestAnimationFrame(step);
  }
  function wake() {
    if (compiled && !run && !disposed && visible && !document.hidden) {
      previous = clock();
      run = requestAnimationFrame(step);
    }
  }
  // Delayed model and poster loads must also repaint a manually paused viewport.
  s.invalidate = () => {
    if (view.paused) wake();
  };
  let compiled = false;
  const resize = new ResizeObserver(() => {
    needsResize = true;
    wake();
  });
  resize.observe(canvas);
  function wakeFromVisibility() {
    void speaker?.resume(visible && !document.hidden && !view.paused).catch(() => {});
    wake();
  }
  const watch = new IntersectionObserver((rows) => {
    visible = rows[0].isIntersecting;
    wakeFromVisibility();
  });
  watch.observe(canvas);
  document.addEventListener('visibilitychange', wakeFromVisibility);
  canvas.addEventListener('webglcontextlost', lost);
  // Geometry generation and shader compilation overlap without monopolising the main thread.
  // Limit work off screen to the next couple of addresses, particularly on the homepage.
  function compile(group: Group | Scene) {
    if (cameraFinish) renderer.setRenderTarget(cameraFinish.source);
    const compiling = renderer.compileAsync(group, camera, scene);
    renderer.setRenderTarget(null);
    return compiling;
  }
  let idleTimer = 0,
    idleHandle = 0;
  let releaseWait: (() => void) | undefined;
  function resumeLater() {
    return new Promise<void>((resolve) => {
      releaseWait = resolve;
      idleTimer = window.setTimeout(() => {
        releaseWait = undefined;
        idleTimer = 0;
        resolve();
      }, 0);
    });
  }
  function scheduleNext() {
    if (idleTimer || idleHandle || gesture || view.paused || disposed || !visible || document.hidden) return;
    const radius = view.passenger ? 4 : compact || mobile ? 2 : 4;
    for (let d = 1; d <= radius; d++) {
      const left = wrap(Math.round(position) - d),
        right = wrap(Math.round(position) + d);
      const target = buildings.has(right) ? left : right;
      if (buildings.has(target)) continue;
      idleTimer = window.setTimeout(() => {
        idleTimer = 0;
        const prepare = () => {
          idleHandle = 0;
          if (disposed || gesture || view.paused || !visible || document.hidden || buildings.has(target)) return;
          load(target);
          void compile(buildings.get(target)!).catch(() => {});
        };
        if (typeof window.requestIdleCallback === 'function') {
          idleHandle = window.requestIdleCallback(prepare, { timeout: 738 });
        } else prepare();
      }, 227);
      break;
    }
  }
  async function prepare() {
    await resumeLater();
    if (disposed) return;
    const initial = view.index;
    load(initial);
    const programs = [compile(scene)];
    for (const k of [-1, 1, -2, 2]) {
      if (mobile && Math.abs(k) > 1) break;
      await resumeLater();
      if (disposed) return;
      const neighbor = wrap(initial + k);
      load(neighbor);
      programs.push(compile(buildings.get(neighbor)!));
    }
    await Promise.all(programs);
    if (disposed) return;
    compiled = true;
    wake();
  }
  void prepare().catch(() => {
    if (!disposed) lost();
  });

  return {
    sync(next: View) {
      if (next.index !== view.index) {
        const shift = delta(focus, next.index);
        speaker?.feedback('navigate', next.index, Math.sign(shift) * 0.547);
        focus += shift;
        desired = focus;
      }
      if (next.tour && !view.tour) {
        routeAge = 0;
        origin = focus;
        lastStop = next.index;
        completed = false;
      }
      if (next.paused !== view.paused) void speaker?.resume(visible && !document.hidden && !next.paused).catch(() => {});
      if ((!next.near && view.near) || next.seat !== view.seat || next.passenger !== view.passenger) pointer.set(0, 0);
      if (next.entered && !view.entered) speaker?.feedback('enter', next.index);
      if (next.active !== view.active && next.index === view.index) speaker?.feedback('action', next.index);
      if (next.aerial && !view.aerial) speaker?.feedback('map');
      Object.assign(view, next);
      if (view.paused) pausedAt = clock();
      wake();
    },
    async sound(enabled: boolean) {
      if (compact) return;
      if (!enabled) {
        speaker?.destroy();
        speaker = null;
        return;
      }
      speaker ??= new StreetSound();
      await speaker.resume(visible && !document.hidden && !view.paused);
      speaker?.feedback('enter', view.index);
    },
    cue(name, index = view.index) {
      speaker?.feedback(name, index, index % 2 === 0 ? -0.279 : 0.279);
    },
    snapshot() {
      speaker?.feedback('photo');
      if (cameraFinish) cameraFinish.render(lamps, seat.active);
      else renderer.render(scene, camera);
      return makePostcard(canvas, view.index, view.phase);
    },
    destroy() {
      disposed = true;
      if (idleTimer) clearTimeout(idleTimer);
      if (idleHandle) window.cancelIdleCallback(idleHandle);
      releaseWait?.();
      cancelAnimationFrame(run);
      watch.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', wakeFromVisibility);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', release);
      canvas.removeEventListener('pointercancel', release);
      canvas.removeEventListener('pointerleave', away);
      speaker?.destroy();
      seat.dispose();
      cameraFinish?.dispose();
      motes.dispose();
      sun.shadow.dispose();
      keyLight.shadow.dispose();
      road.dispose();
      skyTexture?.dispose();
      skyMat.dispose();
      shell.geometry.dispose();
      s.dispose();
      renderer.dispose();
    },
  };
}
