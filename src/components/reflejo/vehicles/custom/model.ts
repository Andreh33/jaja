import * as T from 'three';
import { models, decodeStyle, encodeStyle, rideHeight, type Tuning } from './catalog';
import { cockpit } from './cockpit';
import { bake, Casting, layout } from './layout';
import { finish } from './finish';
import { coach } from './coach';
import { distant } from './distant';
import { kit } from './kits';
import { fascia } from './fascia';
import { saloon } from './saloon';
import { brake, wheel } from './wheel';

// Traffic and the live preview can show the same car. Share only immutable
// geometries and release each pack when the last visible owner is disposed.
// No chassis paint, light or accident state ever crosses between instances.
type Pack = { geometries: T.BufferGeometry[]; references: number };
const editions = new Map<string, Pack>();
function acquire(key: string, create: () => T.BufferGeometry[]) {
  let found = editions.get(key);
  if (!found) {
    found = { geometries: create(), references: 0 };
    editions.set(key, found);
  }
  found.references++;
  const item = found;
  return {
    parts: item.geometries,
    release() {
      if (--item.references > 0) return;
      editions.delete(key);
      for (const g of item.geometries) g.dispose();
    },
  };
}

export function customCar(model: number, mobile: boolean, probe?: T.CubeTexture) {
  const id = Number.isInteger(model) && model >= 0 && model < 5 ? model : 0;
  const root = new T.Group(),
    body = new T.Group(),
    hinge = new T.Group(),
    door = new T.Group();
  root.name = models[id];
  const l = layout(id);
  const { R, track, wb, F, J, W, L } = l;
  const material = finish(probe, mobile);
  const prefix = id + '-' + Number(mobile) + '-';
  const shellPack = acquire(prefix + 'shell', () => {
    const { c, glass, door: panel, pane } = coach(l, mobile);
    const basic = new Casting();
    const driver = saloon(c, l, mobile, basic);
    return [bake(c), bake(glass), bake(panel), bake(pane), driver, distant(l), brake(), bake(basic)];
  });
  const [hull, glass, inner, doorGlass, driver, lowBody, caliper, basic] = shellPack.parts;
  let cabin: ReturnType<typeof cockpit> | undefined;
  let wheelPack: ReturnType<typeof acquire> | undefined;
  let optionPack: ReturnType<typeof acquire> | undefined;
  let disposed = false;
  const pivot = l.wall(l.doorB, l.belt, 1);
  hinge.position.set(pivot[0], 0, pivot[2]);
  door.position.copy(hinge.position).negate();
  root.add(body);
  body.add(hinge);
  hinge.add(door);
  const mesh = (g: T.BufferGeometry, name: string, parent = body, drawGlass = false) => {
    const m = new T.Mesh(g, drawGlass ? material.glass : material.surface);
    m.name = name;
    m.castShadow = !drawGlass;
    m.receiveShadow = true;
    m.layers.enable(5);
    parent.add(m);
    return m;
  };
  const shell = mesh(hull, 'Carrocería');
  const far = mesh(lowBody, 'Carrocería a distancia', root);
  far.visible = far.castShadow = false;
  mesh(glass, 'Cristales', body, true);
  mesh(inner, 'Puerta', door);
  mesh(doorGlass, 'Luna', door, true);
  const person = mesh(driver, 'Conductor');
  const dashboard = mesh(basic, 'Salpicadero');
  const options = mesh(new T.BufferGeometry(), 'Accesorios');
  const tyres = new T.InstancedMesh(new T.BufferGeometry(), material.surface, 4);
  const pads = new T.InstancedMesh(caliper, material.surface, 4);
  for (const m of [tyres, pads]) {
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.layers.enable(5);
    m.receiveShadow = true;
    m.boundingSphere = new T.Sphere(new T.Vector3(0, R, 0), 2.29);
    root.add(m);
  }
  tyres.name = 'Ruedas';
  pads.name = 'Pinzas';
  const halo = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      tint: { value: material.under },
      footprint: { value: new T.Vector4(W, L, F, J) },
      axle: { value: track * 0.5 },
    },
    vertexShader:
      'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;uniform vec3 tint;uniform vec4 footprint;uniform float axle;
   void main(){
    vec2 p=abs(at);
    float shape=length(pow(p*vec2(1.47,1.26),vec2(3.)));
    float cover=exp(-1.6*shape*shape);
    vec2 q=at*footprint.xy*vec2(1.485,-1.268);
    float tire=min(abs(q.y-footprint.z),abs(q.y-footprint.w));
    vec2 edge=vec2(abs(q.x)-axle,tire)*vec2(7.5,6.1);
    float grey=1.-(1.-cover*.77)*(1.-exp(-dot(edge,edge))*.89);
    float rim=exp(-pow(abs(shape-.583)*2.65,2.))*min(1.,length(tint));
    gl_FragColor=vec4(vec3(.012,.009,.009)+tint*rim*2.7,max(grey,rim*.79));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  });
  const shadow = new T.Mesh(new T.PlaneGeometry(W * 2.97, L * 2.536), halo);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.035;
  shadow.renderOrder = -2;
  root.add(shadow);
  let old = '',
    rims = -1,
    mods = '',
    camber = 0,
    offset = 0;
  const at = new T.Matrix4(),
    rotation = new T.Euler(),
    scale = new T.Vector3(R / 0.337, R / 0.337, R / 0.337);
  let steering = 0,
    angle = 0,
    low = false;
  function wheels() {
    const steer = Math.tan(-T.MathUtils.clamp(steering, -1, 1) * 0.551);
    for (let n = 0; n < 4; n++) {
      const side = n % 2 ? 1 : -1,
        x = (track * 0.5 + offset) * side,
        front = n > 1;
      const yaw = front ? Math.atan2(steer * wb, wb - x * steer) : 0;
      for (const m of [tyres, pads]) {
        at.makeRotationFromEuler(
          rotation.set(m === tyres ? angle * side : 0, yaw, (side < 0 ? Math.PI : 0) + camber * side, 'YZX'),
        );
        at.scale(scale);
        at.setPosition(x, R, front ? F : J);
        m.setMatrixAt(n, at);
      }
    }
    tyres.instanceMatrix.needsUpdate = pads.instanceMatrix.needsUpdate = true;
  }
  function tune(style: Tuning) {
    if (disposed) return;
    const next = encodeStyle(style);
    if (next === old) return;
    const t = decodeStyle(next, id);
    old = next;
    material.tune(t);
    body.position.y = rideHeight(next);
    camber = [0, 0.019, 0.043, 0.098, 0][t.stance];
    offset = [0, 0.005, 0.009, 0.01, 0.004][t.stance] + [0, 0.009, 0.015, 0.022, 0.042][t.kit];
    if (t.wheels !== rims) {
      rims = t.wheels;
      if (wheelPack) wheelPack.release();
      else tyres.geometry.dispose();
      wheelPack = acquire('rims-' + Number(mobile) + '-' + rims, () => [wheel(rims, mobile)]);
      tyres.geometry = wheelPack.parts[0];
    }
    const key = [
      t.kit,
      t.spoiler,
      t.lights,
      t.grille,
      t.bonnet,
      t.skirt,
      t.exhaust,
      t.front,
      t.rear,
      t.diffuser,
      t.mirror,
    ].join('');
    if (key !== mods) {
      mods = key;
      if (optionPack) optionPack.release();
      else options.geometry.dispose();
      optionPack = acquire(prefix + key, () => {
        const pieces = new Casting(),
          mirrors = new Casting();
        kit(pieces, mirrors, l, t, mobile);
        fascia(pieces, l, t, mobile);
        return [bake(pieces), bake(mirrors)];
      });
      options.geometry = optionPack.parts[0];
      const prior = door.getObjectByName('Retrovisor') as T.Mesh | undefined;
      if (prior) prior.geometry = optionPack.parts[1];
      else mesh(optionPack.parts[1], 'Retrovisor', door);
    }
    wheels();
  }
  tune(decodeStyle(undefined, id));
  function update(
    spin: number,
    steer: number,
    lights: number,
    damage: number,
    occupied: boolean,
    open: number,
    distance = 0,
    speed = 0,
    inside = false,
    rpm = 0,
  ) {
    material.drive.set(lights & 1, lights & 10 ? 1 : 0);
    material.damage.value = T.MathUtils.clamp(damage, 0, 1);
    hinge.rotation.y = -1.047 * T.MathUtils.clamp(open, 0, 1);
    const level = distance > (mobile ? 26 : 43) + (low ? -3 : 3) && open < 0.03;
    if (level !== low) {
      low = level;
      far.visible = low;
      body.visible = tyres.visible = !low;
    }
    far.position.y = body.position.y * 0.498;
    person.visible = occupied && !low && !inside;
    dashboard.visible = !inside;
    if (inside && !low) {
      if (!cabin) {
        cabin = cockpit(l, mobile);
        body.add(cabin.root);
      }
      cabin.update(steer, speed, rpm, lights, damage);
    }
    if (cabin) cabin.root.visible = inside && !low;
    pads.visible = !low && distance < 37;
    shadow.visible = distance < 79;
    shell.castShadow = distance < (mobile ? 37 : 61);
    if (!low && (angle !== spin || steering !== steer)) {
      angle = spin;
      steering = steer;
      wheels();
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    shellPack.release();
    cabin?.dispose();
    wheelPack?.release();
    optionPack?.release();
    shadow.geometry.dispose();
    tyres.dispose();
    pads.dispose();
    material.surface.dispose();
    material.glass.dispose();
    halo.dispose();
    root.clear();
  }
  return { root, tune, update, dispose };
}
