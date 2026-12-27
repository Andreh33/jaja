import * as T from 'three';
import type { Ground, Body, Piece } from '../ground';
import type { VehiclePose, Player } from '../network/types';
import type {TrafficSound} from '../road-audio';
import type { instrument } from '../sound';
import { trafficSize } from '../vehicles/traffic-physics';
import { fleet } from '../transit';
import { customCar } from '../vehicles/custom/model';
import { modelIndex } from '../vehicles/traffic-physics';
import { decodeStyle } from '../vehicles/custom/catalog';
import { townService } from './avenues';
import { recoil } from './recoil';
import { complaints } from './complaints';
import { buses, cars } from './route';
import { reflectionLayer } from '../shopglass';

const { cos, sin, abs, min, max } = Math;
const empty = () => ({ lag: 0, ratio: 1, heard: false, open: false, claimed: false });
type Position = Pick<Body, 'x' | 'y' | 'z'>;

export function roadTraffic(
  scene: T.Scene,
  ground: Ground,
  mobile: boolean,
  sound: Pick<ReturnType<typeof instrument>, 'emit'> & TrafficSound,
  probe?: T.CubeTexture,
) {
  const busView = fleet(mobile);
  const drivers = complaints(scene, ground, mobile);
  const root = new T.Group();
  root.name = 'Transporte urbano';
  scene.add(root);
  const vehicles = ground.pieces.filter((piece) => piece.part.automobile);
  const units = vehicles
    .filter((piece) => piece.part.traffic !== undefined)
    .map((piece) => {
      const slot = piece.part.traffic!, bus = slot < 5;
      const { lane, index } = slot >= 13 ? townService(slot)
        : bus ? { lane: buses, index: slot } : { lane: cars, index: slot - 5 };
      const group = bus ? busView.buses[index] : new T.Group();
      if (bus && !mobile) group.traverse((child) => child.layers.enable(reflectionLayer));
      root.add(group);
      const pos: VehiclePose = {
        id: piece.id,
        x: piece.part.x,
        z: piece.part.z,
        y: 0.046,
        yaw: piece.part.ry!,
        speed: 0,
        lights: 0,
        steer: 0,
      };
      const size = trafficSize(slot);
      const bind = new T.Matrix4().makeScale(size.w, size.h, size.d).setPosition(0, size.y, 0);
      return {
        model: modelIndex(slot),
        rig: undefined as ReturnType<typeof customCar> | undefined,
        finish: '?',
        piece,
        recoil: recoil(bus,size.w,size.d,size.y+size.h*.5,piece.id),
        pos,
        index,
        bus,
        lane,
        group,
        bind,
        spin: 0,
        rearSpin: 0, flat: false, panels: 0, airborne:false,
        suspension: undefined as readonly number[] | undefined,
        door: 0,
        ...empty(),
      };
    });
  type Unit = (typeof units)[number];
  const byId = new Map(units.map((item) => [item.piece.id, item]));
  const matrix = new T.Matrix4();
  function sync(unit: Unit, pitch: number, roll: number) {
    const { group, piece, pos: p, bind } = unit;
    group.position.set(p.x, p.y+(unit.claimed?0:unit.recoil.flip.lift), p.z);
    group.rotation.set(pitch, p.yaw, roll+(unit.claimed?0:unit.recoil.flip.angle), 'YXZ');
    group.updateMatrix();
    ground.moveVehicle(piece, matrix.multiplyMatrices(group.matrix, bind));
  }
  function pilot(u: Unit, show: boolean) {
    if (u.bus) busView.pilot(u.index, show);
  }
  // Parking never resumes autonomous motion. Only an explicit confiscation
  // or resetting the world returns a service to its timetable.
  function pose(p: VehiclePose, pitch: number, roll: number, spin: number, driven: boolean, door: number, rearSpin = spin, suspension?: readonly number[], flat = false, panels=0, airborne=false) {
    const u = byId.get(p.id);
    if (!u) return;
    if (!u.claimed) {
      u.claimed = true;
      u.recoil.reset();
      drivers.remove(u.group);
      pilot(u, false);
    }
    Object.assign(u.pos, p);
    u.pos.plate=p.plate;
    u.spin = spin;
    u.rearSpin = rearSpin;
    u.suspension = suspension;
    u.flat = flat;
    u.panels = panels;u.airborne = airborne;
    u.door = driven ? door : 0;
    sync(u, pitch, roll);
  }
  function motion(id: number) {
    const u = byId.get(id);
    return u && !u.claimed ? u.pos : undefined;
  }
  function impact(id:number,vx:number,vz:number,yawRate:number) {
    const u=byId.get(id);
    if(u&&!u.claimed&&!u.piece.dead)u.recoil.onImpact(vx,vz,yawRate);
  }
  let last = -Infinity;
  let driver: number | undefined,
    rpm = 0;
  function cockpit(id?: number, revs = 0) {
    driver = id;
    rpm = revs;
  }
  function returnToRoute(id: number) {
    const u = byId.get(id);
    if (!u || !u.claimed) return;
    Object.assign(u, empty());
    const now = Number.isFinite(last) ? last : 0;
    // Keep a returning NPC clear of the arrest, including at a bus stop.
    for (let delay = 0; delay <= 30000; delay += 5000) {
      const state = u.lane.timetable(now - delay, u.index);
      const { x, z, yaw } = u.lane.sample(state.s);
      if (delay < 30000 && Math.hypot(u.pos.x - x, u.pos.z - z) < 15) continue;
      u.lag = delay;
      Object.assign(u.pos, { x, z, yaw, y: ground.surfaceHeight(x, z, 0), speed: state.velocity, steer: 0, lights: 0, damage: 0 });
      delete u.pos.tuning;delete u.pos.plate;
      u.spin = state.s * u.lane.spin;
      u.door = state.door;
      pilot(u, true);
      sync(u, 0, 0);
      break;
    }
  }
  function reset() {
    cockpit();
    drivers.clear();
    last = -Infinity;
    for (const u of units) {
      Object.assign(u, empty());
      u.pos.damage = 0;
      delete u.pos.tuning;delete u.pos.plate;
      pilot(u, true);
    }
    advance(0, { x: 0, y: -11, z: 0 }, [], false);
    last = -Infinity;
  }
  // Anticipate crossings and cars left on the road. Slow the timetable
  // itself rather than translating a bus backwards or opening doors early.
  function margin(u: Unit, person: Position, width: number, length: number, yaw: number) {
    const { piece, pos: p } = u;
    if (abs(person.y - p.y) > piece.part.h + 0.2 || person.y < -0.4) return Infinity;
    const dx = person.x - p.x,
      dz = person.z - p.z;
    if (dx * dx + dz * dz > 36 * 36) return Infinity;
    const s = sin(p.yaw),
      c = cos(p.yaw),
      side = abs(dx * c - dz * s),
      along = dx * s + dz * c;
    if (along < 0) return Infinity;
    const dot = abs(cos(p.yaw - yaw)),
      cross = abs(sin(p.yaw - yaw));
    if (side > (piece.part.w + width * dot + length * cross) * 0.5 + 0.11) return Infinity;
    return along - (piece.part.d + length * dot + width * cross) * 0.5 - 0.59;
  }
  function obstruction(u: Unit, piece: Piece) {
    const e = piece.matrix.elements;
    const other = byId.get(piece.id);
    if (piece === u.piece || piece.dead || (other && !other.claimed && u.bus !== other.bus)) return Infinity;
    const p = other?.pos ?? {
      x: e[12],
      z: e[14],
      y: e[13] - piece.part.h * 0.5,
      yaw: Math.atan2(e[8], e[10]),
    };
    return margin(u, p, piece.part.w, piece.part.d, p.yaw);
  }
  function advance(epochMs: number, body: Position, peers: readonly Player[], playing: boolean) {
    if (!Number.isFinite(epochMs)) return;
    const delta = epochMs - last,
      jump = delta < 0 || delta > 750;
    last = epochMs;
    for (const u of units) {
      const { pos: p, lane, index, piece, bus, recoil:r } = u;
      if (u.claimed || piece.dead) {
        if (drivers.out(u.group)) drivers.remove(u.group);
        if(r.active)r.reset();
        continue;
      }
      const previousLag=u.lag;
      if (jump) {
        u.lag = 0;
        u.ratio = 1;
        r.reset();
      } else if (delta > 0) {
        let gap = margin(u, body, 0.68, 0.68, p.yaw);
        for (const peer of peers) if (peer.online) gap = min(gap, margin(u, peer.pose, 0.68, 0.68, p.yaw));
        for (const car of vehicles) gap = min(gap, obstruction(u, car));
        const nominal = lane.timetable(epochMs - u.lag, index).velocity;
        const goal = min(1 + min(0.19, u.lag / 3300), Math.sqrt(9 * max(0, gap)) / max(0.9, nominal));
        u.ratio = r.pace(min(goal, u.ratio + delta * 0.00057),u.ratio,delta*.001);
        u.lag = max(0, u.lag + delta * (1 - u.ratio));
      }
      let state = lane.timetable(epochMs - u.lag, index);
      let next=lane.sample(state.s);
      if (!r.advance(ground,p,p.yaw,next,delta*.001,p.speed)) {
        u.lag=previousLag+delta;
        u.ratio=0;
        state=lane.timetable(epochMs-u.lag,index);
        next=lane.sample(state.s);
      }
      p.x = next.x+r.x;
      p.z = next.z+r.z;
      p.yaw = next.yaw+r.yaw;
      const {x,z,yaw}=p;
      p.speed = r.speed(state.velocity * u.ratio,yaw);
      p.y = ground.surfaceHeight(x, z, 0);
      p.steer = bus ? max(-1, min(1, -lane.steering(state.s) / 0.725)) : lane.steering(state.s);
      if(r.active)p.steer=max(-1,min(1,p.steer-.15*r.rate));
      p.lights = r.hold > 0 || state.brake || u.ratio < 0.92 || r.brake>.09 ? 2 : 0;
      u.spin = (state.s + (r.active?r.x*sin(yaw)+r.z*cos(yaw):0)) * lane.spin;
      u.door = state.door;
      sync(u, 0, 0);
      if (r.hold || drivers.out(u.group)) {
        u.door = drivers.update(u.group, r.flip.active ? 0 : r.hold, piece.part.w, u.model, body, piece.part.traffic) ?? 0;
      }
      const dx = body.x - x,
        dz = body.z - z;
      if(playing&&dx*dx+dz*dz<44**2)sound.road?.(piece.id,p,p.speed,bus);
      const near = dx * dx + dz * dz < 19 ** 2 && abs(body.y - p.y) < 6;
      const passing =
        near && p.speed > 3 && dx * sin(yaw) + dz * cos(yaw) < 8 && dx * sin(yaw) + dz * cos(yaw) > -8;
      if (near && playing && !jump) {
        if (bus && u.open !== state.door > 0) {
          if (!sound.road && state.door > 0) sound.emit('brake',p,.51,.98);
          sound.emit('door', p, 0.26, state.door > 0 ? 0.76 : 0.95);
        }
        if (!u.heard && passing) sound.emit(bus ? 'passBus' : 'passCar', p, bus ? .084 : .15, bus ? 0.96 : 1.04);
      }
      if (!near) u.heard = false;
      else if (passing) u.heard = true;
      u.open = state.door > 0;
    }
  }
  let mud:(id:number)=>number=()=>0,rain=()=>false;
  function dressing(get:(id:number)=>number,wet:()=>boolean){mud=get;rain=wet}
  function draw(camera: T.Camera, night: number) {
    const eye = camera.position;
    root.visible = eye.y > -0.6;
    if (!root.visible) return;
    for (const u of units) {
      const { group, piece, pos: p, spin, door, index, bus } = u;
      const d = eye.distanceTo(group.position);
      group.visible = !piece.dead && d < (mobile ? 98 : 158);
      if (!group.visible) continue;
      const brake = !!(p.lights & 10),
        headlamps = p.lights & 1 ? 1 : night;
      const damage = Math.max(p.damage ?? 0, piece.handDamage ?? 0);
      if (bus) busView.motion(index, spin, door, -p.steer * 0.725, brake, headlamps, p.speed, damage);
      else {
        if (!u.rig) {
          u.rig = customCar(u.model, mobile, probe);
          group.add(u.rig.root);
        }
        if (u.finish !== (p.tuning ?? '')) {
          u.rig.tune(decodeStyle(p.tuning, u.model));
          u.finish = p.tuning ?? '';
        }
        u.rig.personalize(p.plate??'',u.claimed?mud(p.id):0,rain()&&d<26&&(u.claimed?p.id===driver||Math.abs(p.speed)>.1:true)?performance.now()*.001:0);
        u.rig.update(
          spin,
          p.steer,
          p.lights | (night > 0.55 ? 1 : 0),
          damage,
          !u.claimed && !drivers.out(group),
          door,
          d,
          p.speed,
          p.id === driver,
          rpm,
          u.claimed ? u.rearSpin : spin,
          u.claimed ? u.suspension : undefined,
          u.claimed && u.flat,
          u.claimed ? u.panels : 0,
          u.claimed && u.airborne,
        );
      }
    }
  }
  reset();
  return {
    dressing,
    cockpit,
    returnToRoute,
    motion,
    impact,
    pose,
    advance,
    draw,
    reset,
    dispose() {
      drivers.dispose();
      busView.dispose();
      for (const unit of units) unit.rig?.dispose();
      root.removeFromParent();
    },
  };
}
