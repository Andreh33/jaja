import type { Body, Ground } from './ground';
import type { Place } from './city';
import { tunnelLevel } from './geography';
import { lines, timetable, dwell } from './metro-tags';
import { fenfeSeats } from './fenfe';
import { callAt, railNotice, railPlatform, service, trainPoint } from './vega/rail-service';
import { canBoard, centralDoors, clockText as clock } from './vega/boarding';
import { railDeck } from './vega/rail-stops';

type Motion = (epoch: number, index: number) => { x: number; stage: number; open: number };
const { abs, PI, cos, sin } = Math;
const names: Record<string, string> = {
  central: 'Estación Central',
  molino: 'Montijo-El Molino',
  montijo: 'Estación de Montijo',
};
const exits = [5.35, -5.35, 12.47, -12.47, 23.17];
function pose(epoch: number, index: number) {
  const status = service(epoch, index);
  if (!status.visible) return;
  const p = trainPoint(status);
  return { x: p.x, z: p.z, a: p.yaw - PI / 2, open: status.open };
}
function place(body: Body, p: { x: number; z: number; a: number }, u: number, v: number, y: number) {
  Object.assign(body, {
    x: p.x + u * cos(p.a) + v * sin(p.a),
    z: p.z - u * sin(p.a) + v * cos(p.a),
    y,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    swimming: false,
  });
}
// Both meshes and the passenger sample the room clock. Never integrate a
// train velocity in screen space, even across a tab suspension or a portal.
export function railJourney(departure: Motion, ground?: Pick<Ground, 'safe'>) {
  let index = -1,
    epoch = 0,
    local = 0,
    angle = 0,
    turn = 0,
    seat = 0,
    walked = false,
    entered = false;
  let lastPlatform: { x: number; y: number; z: number } | undefined;
  function frame(i: number) {
    const underground = departure(epoch, i);
    return pose(epoch, i) ?? { x: underground.x, z: lines[i].z, a: 0, open: underground.open };
  }
  function platform(body: Body) {
    if (body.y < tunnelLevel + 2.7 && body.y > tunnelLevel - 0.32 && abs(body.x) < 41) {
      return lines.findIndex((line, i) => abs(body.z - line.z) < 5.35 && canBoard(departure(epoch, i).open));
    }
    if (body.y < -0.02 || body.y > 1.8) return -1;
    const stop = railPlatform(body.x, body.z);
    if (!stop) return -1;
    const dx = body.x - stop.x,
      dz = body.z - stop.z;
    const offset = -dx * cos(stop.yaw) + dz * sin(stop.yaw);
    if (offset < -0.1 || offset > 6.05 || abs(dx * sin(stop.yaw) + dz * cos(stop.yaw)) > 43) return -1;
    return lines.findIndex((_, i) => {
      const s = service(epoch, i);
      return s.station === stop.id && canBoard(s.open);
    });
  }
  // Match the surface car's side even though the outdoor train is an
  // instanced visual, not a second set of destructible district parts.
  function guard(body: Body) {
    if (body.x < 1100 || body.z < -2160 || body.z > -550 || body.y < -0.1 || body.y > 3.32) return;
    for (const i of [0, 1]) {
      const p = pose(epoch, i);
      if (!p || abs(body.x - p.x) > 31 || abs(body.z - p.z) > 10) continue;
      const dx = body.x - p.x,
        dz = body.z - p.z;
      const u = dx * cos(p.a) - dz * sin(p.a),
        v = dx * sin(p.a) + dz * cos(p.a);
      if (abs(u) > 28.88 || abs(v) > 1.87) continue;
      const door = canBoard(p.open) && [5.35, 12.47, 23.17].some((x) => abs(abs(u) - x) < 0.84);
      if (door && v > 0) continue;
      const shift = (v >= 0 ? 1.87 : -1.87) - v;
      body.x += shift * sin(p.a);
      body.z += shift * cos(p.a);
      const drift = body.vx * sin(p.a) + body.vz * cos(p.a);
      if (v * drift < 0) {
        body.vx -= drift * sin(p.a);
        body.vz -= drift * cos(p.a);
      }
    }
  }
  function board(body: Body, i: number, onFoot: boolean, offset: number) {
    index = i;
    entered = true;
    walked = onFoot;
    local = onFoot ? offset : fenfeSeats[seat].x;
    angle = frame(i).a;
    turn = 0;
    const fallback = { ...body };
    const below = body.y < 0;
    place(fallback, frame(i), exits[seat], 2.83, below ? tunnelLevel + 0.256 : railDeck);
    lastPlatform = { x: fallback.x, y: fallback.y, z: fallback.z };
    carry(body);
  }
  function carry(body: Body) {
    const p = frame(index);
    turn = p.a - angle;
    angle = p.a;
    const underground = !service(epoch, index).visible;
    place(body, p, local, 0, (underground ? tunnelLevel : 0) + 0.586);
  }
  function reset() {
    index = -1;
    angle = turn = 0;
    walked = entered = false;
    lastPlatform = undefined;
  }
  function cue(body: Body) {
    if (index < 0) return platform(body) < 0 ? '' : 'Subir al tren';
    return canBoard(frame(index).open) ? 'Bajar del tren' : '';
  }
  function alight(body: Body) {
    const p = frame(index);
    if (!canBoard(p.open)) return false;
    // Validate before releasing the seat. A blocked door may still have a
    // clear neighbour on this platform. Never fall back to the track.
    const trial = { ...body };
    const y = service(epoch, index).visible ? railDeck : tunnelLevel + 0.256;
    for (let k=0; k<exits.length; k++) {
      place(trial, p, exits[(seat + k) % exits.length], 2.83, y);
      if (ground && !ground.safe(trial)) continue;
      Object.assign(body, trial);
      reset();
      return true;
    }
    return false;
  }
  return {
    reset,
    guard,
    cue,
    get active() {
      return index >= 0;
    },
    // Remote poses are interpolated in world space. Check the carriage
    // floor and centre aisle, leaving pedestrians on the platform alone.
    inCoach(p: Pick<Body, 'x' | 'y' | 'z'>) {
      const floor = (p.y < 0 ? tunnelLevel : 0) + 0.586;
      if (abs(p.y - floor) > 0.025) return false;
      for (let i = 0; i < lines.length; i++) {
        const f = frame(i);
        const dx = p.x - f.x, dz = p.z - f.z;
        if (abs(dx * sin(f.a) + dz * cos(f.a)) < 1.18 &&
            abs(dx * cos(f.a) - dz * sin(f.a)) < 29) return true;
      }
      return false;
    },
    // Sample in track space. The underground and surface maps have
    // different origins, so world deltas would spike at the portals.
    get cabin() {
      if (index < 0) return;
      const state = service(epoch, index);
      if (state.visible) {
        const speed = abs(service(epoch + 25, index).d - service(epoch - 25, index).d) * 20;
        return { speed, tunnel: state.d < 95, open: state.open };
      }
      const speed = abs(departure(epoch + 25, index).x - departure(epoch - 25, index).x) * 20;
      return { speed, tunnel: true, open: departure(epoch, index).open };
    },
    get turn() {
      return turn;
    },
    get angle() {
      return angle;
    },
    get checkpoint() {
      return lastPlatform;
    },
    get entered() {
      return entered;
    },
    use(body: Body, player: number) {
      if (index < 0) {
        const i = platform(body);
        if (i < 0) return false;
        seat = player % exits.length;
        board(body, i, false, 0);
      } else return alight(body);
      return true;
    },
    update(
      time: number,
      body: Body,
      allow: boolean,
      player: number,
      previous: readonly { x: number; stage: number }[],
    ) {
      epoch = time;
      entered = false;
      turn = 0;
      if (index >= 0) {
        carry(body);
        // Walk-in passengers regain free movement on the Central platform.
        if (walked && timetable(epoch, index).age < 17500 && canBoard(frame(index).open)) reset();
        return;
      }
      if (!allow) return;
      seat = player % exits.length;
      if (body.y > tunnelLevel + 0.4 && body.y < tunnelLevel + 2.9) {
        for (const [i, line] of lines.entries()) {
          const old = previous[i],
            t = timetable(epoch, i).age / 1000;
          if (old.stage < 0 || old.stage === 4 || old.stage === 5 || t < dwell - 1.6 || t >= dwell + 25)
            continue;
          const dx = body.x - old.x;
          if (abs(dx) < 26.69 && abs(body.z - line.z) < 1.46) {
            board(body, i, true, dx);
            return;
          }
        }
      } else if (body.x > 1100 && body.y >= 0 && body.y < 1.6) {
        const i = platform(body);
        if (i < 0) return;
        const p = frame(i),
          dx = body.x - p.x,
          dz = body.z - p.z;
        const u = dx * cos(p.a) - dz * sin(p.a),
          v = dx * sin(p.a) + dz * cos(p.a);
        if (v <= 1.55 && [5.35, 12.47, 23.17].some((x) => abs(abs(u) - x) < 0.92)) board(body, i, false, 0);
      }
    },
    label(body: Body): Place | undefined {
      let i = index;
      if (i < 0) {
        if (body.y > -7 || abs(body.x) > 138 || abs(body.z + 130) > 20) return;
        i = abs(body.z - lines[0].z) < abs(body.z - lines[1].z) ? 0 : 1;
        const t = timetable(epoch, i);
        return {
          id: 'intercambiador',
          name: names.central,
          zone: 'Subsuelo',
          hint: 'Montijo',
          yaw: 0,
          x: body.x,
          z: body.z,
          railTime: 'Vía ' + (i + 1) + ' · ' + (t.here
            ? centralDoors.notice(t.age/1000, dwell - t.age/1000) : 'Llega ' + clock(t.seconds)),
        };
      }
      const call = callAt(epoch, i);
      return {
        id: 'fenfe',
        name: names[call.stop],
        zone: 'Fenfe',
        hint: names[call.next],
        yaw: 0,
        x: body.x,
        z: body.z,
        railTime: call.here ? (call.stop === 'molino' || call.stop === 'montijo'
          ? railNotice(call.stop, epoch, i)
          : '→ El Molino · ' + centralDoors.notice(dwell - call.time, call.time))
          : 'Fenfe · Llega en ' + clock(call.time),
      };
    },
  };
}
