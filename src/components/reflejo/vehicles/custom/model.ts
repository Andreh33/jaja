import {unpackPanels} from '../panels';
import {numberPlates} from './owner';
import {trafficWrap} from './trafico';
import * as T from 'three';
import { models, decodeStyle, encodeStyle, rideHeight, type Tuning } from './catalog';
import { cockpit } from './cockpit';
import { bake, Casting, layout, ink, rubber, steel, bright } from './layout';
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

// The closed silhouette batches both mirror shells and the four centre caps
// as trim. Only the shells sit above the hubs. Keep the intact shared index.
function damagedSilhouette(source: T.BufferGeometry, missing: number, radius: number) {
  const index = source.getIndex()!;
  const position = source.getAttribute('position'), detail = source.getAttribute('detail');
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const vertex = index.getX(i);
    if (detail.getX(vertex) === 2 && position.getY(vertex) > 1.5 * radius &&
        (missing & (position.getX(vertex) > 0 ? 2 : 1))) continue;
    kept.push(vertex, index.getX(i + 1), index.getX(i + 2));
  }
  return source.clone().setIndex(kept);
}

// wheel.ts authors the tyre at r=.337, with the flat tread ending at x=±.077.
// Inverse-rotate the car's up axis into each rotating hub. This keeps the patch
// on the road even at full steer and avoids touching shared rims or calipers.
function tyreFootprint(surface: T.MeshStandardMaterial) {
  const compile = surface.onBeforeCompile, key = surface.customProgramCacheKey();
  const contact = { value: 1 };
  surface.customProgramCacheKey = () => key + '-tyre-contact';
  surface.onBeforeCompile = (shader, renderer) => {
    compile.call(surface, shader, renderer);
    shader.uniforms.tyreContact = contact;
    shader.vertexShader = 'uniform float tyreContact;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        if (detail == 14. && tyreContact > 0.) {
          vec3 up = vec3(instanceMatrix[0].y, instanceMatrix[1].y, instanceMatrix[2].y);
          up /= max(.0001, length(up));
          float bearing = .337 * length(up.yz) + .077 * abs(up.x);
          float gap = max(0., bearing + dot(up, position));
          float press = (1. - smoothstep(.005, .029, gap)) * smoothstep(.28, .317, length(position.yz));
          transformed.x += .003 * sign(position.x) * press;
          transformed -= up * min(.006 * press, bearing + dot(up, transformed));
        }
      #endif
      #include <project_vertex>`);
  };
  return contact;
}

export function customCar(model: number, mobile: boolean, probe?: T.CubeTexture, patrol=false) {
  const id = Number.isInteger(model) && model >= 0 && model < models.length ? model : 0;
  const root = new T.Group(),
    body = new T.Group(),
    hinge = new T.Group(),
    door = new T.Group();
  root.name = models[id];
  const l = layout(id);
  const { R, track, wb, F, J, W, L } = l;
  const wrap=patrol?trafficWrap():undefined;
  if(wrap)root.userData.trafficMirror=wrap.mirror;
  const material = finish(probe, mobile, wrap);
  const tyreContact = tyreFootprint(material.surface);
  const prefix = id + '-' + Number(mobile) + '-';
  const shellPack = acquire(prefix + 'shell', () => {
    const { c, glass, door: panel, pane } = coach(l, mobile);
    if(id===10){
      // Low expedition basket, recessed work lamps, rock sliders and a tubular front guard.
      for(const side of [-1,1]){
        for(const z of [-1.47,-.74,-.08])c.block([side*.54,1.88,z],[.084,.16,.12],rubber,0);
        c.block([side*.54,1.966,-.77],[.065,.058,1.68],ink,0);
        c.block([side*.945,.278,0],[.147,.064,1.83],ink,0);
        if(!mobile)for(let i=-5;i<=5;i++)c.block([side*.986,.314,i*.148],[.063,.01,.056],steel,0);
        c.block([side*.416,.556,2.284],[.072,.53,.085],rubber,0,[-.14,0,0]);
        c.block([side*.32,1.995,.046],[.372,.093,.081],ink,0);
        for(let j=0;j<5;j++)c.block([side*(.189+j*.066),1.996,.088],[.049,.046,.008],bright,0);
      }
      for(let j=0;j<7;j++)c.block([0,1.946,-1.47+j*.229],[1.127,.035,.06],rubber,0);
      c.block([0,.792,2.257],[.89,.063,.071],ink,0);
      c.block([0,.393,2.264],[1.53,.084,.093],ink,0);
      c.block([0,.311,2.185],[.618,.17,.073],steel,0,[-.49,0,0]);
    }
    const basic = new Casting();
    const driver = saloon(c, l, mobile, basic);
    return [bake(c), glass.geometry(), bake(panel), pane.geometry(), driver, distant(l), brake(), bake(basic)];
  });
  const [hull, glass, inner, doorGlass, driver, lowBody, caliper, basic] = shellPack.parts;
  let cabin: ReturnType<typeof cockpit> | undefined;
  let wheelPack: ReturnType<typeof acquire> | undefined;
  let optionPack: ReturnType<typeof acquire> | undefined;
  let disposed = false;
  let registration='',labels:ReturnType<typeof numberPlates>|undefined;
  function personalize(plate:string,mud:number,rainClock=0){
    material.weatherYard.set(T.MathUtils.clamp(mud,0,1),rainClock);
    if(plate===registration||disposed)return;
    labels?.dispose();
    registration=plate;
    labels=plate?numberPlates(body,l,plate):undefined;
  }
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
  let driverMirror: T.Mesh;
  let missing = 0, distantMissing = 0;
  let distancePack: ReturnType<typeof acquire> | undefined;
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
    vec2 gap=max(abs(q)-footprint.xy*vec2(.91,.854),vec2(0.));
    float strip=exp(-dot(gap,gap)*11.8);
    float rim=strip*(1.-smoothstep(.877,1.,max(p.x,p.y)))*min(1.,length(tint));
    float obstruction=1.-.91*exp(-dot(edge,edge)*.52);
    gl_FragColor=vec4(vec3(.012,.009,.009)+tint*rim*2.17*obstruction,max(grey,rim*.845));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  });
  const shadow = new T.Mesh(new T.PlaneGeometry(W * 2.97, L * 2.536), halo);
  shadow.name = 'Sombra y neón';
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
    rearAngle = 0,
    low = false;
  const travel = [0, 0, 0, 0], differential = [0, 0, 0, 0];
  // Geometry is shared between cars. Only clone the back pair on rupture.
  let torn: T.InstancedMesh | undefined;
  function clearTyres() {
    if (!torn) return;
    torn.removeFromParent();
    torn.geometry.dispose();
    torn.dispose();
    torn = undefined;
  }
  function burstTyres() {
    const rubber = tyres.geometry.clone();
    const p = rubber.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = Math.hypot(y, z);
      if (r <= .268) continue;
      const a = Math.atan2(y, z);
      const shred = Math.pow(Math.abs(Math.cos(a*6 + Math.sin(a*9))), 9);
      const k = (.268 + (r-.268)*(.11 + .24*shred)) / r;
      p.setXYZ(i, x*(1.18 + .22*shred), y*k, z*k);
    }
    rubber.computeVertexNormals();
    rubber.computeBoundingSphere();
    torn = new T.InstancedMesh(rubber, material.surface, 2);
    torn.name = 'Neumáticos reventados';
    torn.layers.enable(5);
    torn.frustumCulled = false;
    torn.receiveShadow = true;
    root.add(torn);
  }
  function wheels(step = 0) {
    const steer = Math.tan(-T.MathUtils.clamp(steering, -1, 1) * 0.552);
    for (let n = 0; n < 4; n++) {
      const side = n % 2 ? 1 : -1,
        x = (track * 0.5 + offset) * side,
        front = n > 1;
      // Ackermann steering gives each hub a different turning radius. Use
      // the distance increment so returning to straight never snaps a rim.
      const ratio = 1 - x * steer / wb;
      const yaw = front ? Math.atan2(steer, ratio) : 0;
      const path = front ? Math.sqrt(ratio * ratio + steer * steer) : ratio;
      differential[n] = (differential[n] + step * (path - 1)) % (2 * Math.PI);
      const spin = (front ? angle : rearAngle) + differential[n];
      const lean = camber + travel[n] * 0.19;
      const shoulder = Math.abs(Math.sin(lean)) * 0.077 * scale.x - R * (1 - Math.cos(lean));
      for (const m of [tyres, pads]) {
        at.makeRotationFromEuler(
          rotation.set(m === tyres ? spin * side : 0, yaw, (side < 0 ? Math.PI : 0) + lean * side, 'YZX'),
        );
        at.scale(scale);
        at.setPosition(x, R + travel[n] + shoulder - (!front && torn ? .18*R : 0), front ? F : J);
        if (m === tyres && !front && torn) {
          torn.setMatrixAt(n, at);
          at.makeScale(0, 0, 0);
        }
        m.setMatrixAt(n, at);
      }
    }
    if (torn) torn.instanceMatrix.needsUpdate = true;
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
    const height = body.position.y * 1000;
    // Interpolate alignment between the five factory presets. The contact
    // patch remains at road height while the springs compress.
    const fit = (sport: number, track: number, low: number, rally: number) =>
      height >= 0 ? (rally * height) / 71 :
      height > -21 ? (-sport * height) / 21 :
      height > -39 ? sport + (track - sport) * (-height - 21) / 18 :
      track + (low - track) * (-height - 39) / 8;
    camber = fit(0.019, 0.043, 0.098, 0);
    offset = fit(0.005, 0.009, 0.01, 0.004) + [0, 0.009, 0.015, 0.022, 0.042][t.kit];
    if (t.wheels !== rims) {
      rims = t.wheels;
      if (wheelPack) wheelPack.release();
      else tyres.geometry.dispose();
      wheelPack = acquire('rims-' + Number(mobile) + '-' + rims, () => [wheel(rims, mobile)]);
      tyres.geometry = wheelPack.parts[0];
      if (torn) { clearTyres(); burstTyres(); }
    }
    fitAccessories(t);
    wheels();
  }
  function fitAccessories(t: Tuning) {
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
      missing & 1,
    ].join('');
    if (key !== mods) {
      mods = key;
      if (optionPack) optionPack.release();
      else options.geometry.dispose();
      optionPack = acquire(prefix + key, () => {
        const pieces = new Casting(),
          mirrors = new Casting();
        kit(pieces, mirrors, l, t, mobile, !(missing & 1));
        fascia(pieces, l, t, mobile);
        return [bake(pieces), bake(mirrors)];
      });
      options.geometry = optionPack.parts[0];
      if (driverMirror) driverMirror.geometry = optionPack.parts[1];
      else driverMirror = mesh(optionPack.parts[1], 'Retrovisor', door);
    }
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
    rearSpin = spin,
    suspension?: readonly number[],
    flat = false,
    panels = 0,
    airborne = false,
  ) {
    material.drive.set(lights & 1, lights & 10 ? 1 : 0, speed < -0.12 ? 1 : 0);
    material.damage.value = T.MathUtils.clamp(damage, 0, 1);
    tyreContact.value = airborne ? 0 : 1;
    if(panels!==material.zones.code){
      unpackPanels(panels,material.zones.ends,material.zones.doors);
      material.zones.code=panels;
      const {x, y} = material.zones.doors;
      const previous = missing;
      // +X (doors.y) follows the hinged driver door. The passenger mirror
      // is part of the kit to avoid another draw call on every street car.
      missing = Number(x >= .7) | (Number(y >= .7) << 1);
      driverMirror.visible = !(missing & 2);
      if ((previous ^ missing) & 1) fitAccessories(decodeStyle(old, id));
    }
    hinge.rotation.y = -1.047 * T.MathUtils.clamp(open, 0, 1);
    const level = distance > (mobile ? 26 : 43) + (low ? -3 : 3) && open < 0.03;
    if (level !== low) {
      low = level;
      far.visible = low;
      body.visible = tyres.visible = !low;
    }
    if (missing !== distantMissing && (low || !missing)) {
      distantMissing = missing;
      distancePack?.release();
      distancePack = missing
        ? acquire(prefix + 'distance-' + missing, () => [damagedSilhouette(lowBody, missing, R)])
        : undefined;
      far.geometry = distancePack?.parts[0] ?? lowBody;
    }
    far.position.y = body.position.y * 0.498;
    person.visible = occupied && !low && !inside;
    dashboard.visible = !inside;
    if (inside && !low) {
      if (!cabin) {
        cabin = cockpit(l, mobile);
        body.add(cabin.root);
      }
      cabin.update(steer, speed, rpm, lights, damage, suspension);
    }
    if (cabin) cabin.root.visible = inside && !low;
    pads.visible = !low && distance < 37;
    shadow.visible = distance < 79 && !airborne;
    person.rotation.z = occupied ? -steer * Math.min(.058, Math.abs(speed)*.004) : 0;
    shell.castShadow = distance < (mobile ? 37 : 61);
    let shifted = flat !== !!torn;
    if (shifted) {
      if (flat) burstTyres();
      else clearTyres();
    }
    if (torn) torn.visible = !low;
    for (let i = 0; i < 4; i++) {
      const y = suspension?.[i] ?? 0;
      if (travel[i] !== y) { travel[i] = y; shifted = true; }
    }
    if (shifted) {
      const pitch = (travel[0] + travel[1] - travel[2] - travel[3]) / (2 * wb);
      const roll = (travel[1] + travel[3] - travel[0] - travel[2]) / (2 * track);
      shadow.position.y=.035+(travel[0]+travel[1]+travel[2]+travel[3])*.25;
      shadow.rotation.set(pitch - Math.PI * 0.5, 0, roll, 'ZXY');
    }
    if ((!low || shifted) && (shifted || angle !== spin || rearAngle !== rearSpin || steering !== steer)) {
      const step = (spin - angle) % (2 * Math.PI);
      angle = spin;
      rearAngle = rearSpin;
      steering = steer;
      wheels(step > Math.PI ? step - 2 * Math.PI : step < -Math.PI ? step + 2 * Math.PI : step);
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
    distancePack?.release();
    shadow.geometry.dispose();
    clearTyres();
    tyres.dispose();
    pads.dispose();
    labels?.dispose();
    wrap?.texture.dispose();
    material.surface.dispose();
    material.glass.dispose();
    halo.dispose();
    root.clear();
  }
  return { root, tune, update, dispose, personalize };
}
