import type { Part } from '../city';
import { trafficSize } from '../vehicles/traffic-physics';
// Coordinates follow the road slabs in city/paving and extensions/roads.
// Clockwise on the inner loop, anticlockwise on the outer loop. Positive Z
// points south, so both fleets keep right. The long buses take the wider bends.
const quarter = Math.PI / 2,
  halfSpan = 124.4,
  south = 6.4;
const mod = (n: number, d: number) => ((n % d) + d) % d;
const smooth = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

function circuit(bus: boolean) {
  const north = bus ? -70.4 : -25.4,
    radius = bus ? 7.22 : 4;
  const width = halfSpan * 2,
    depth = south - north,
    turn = radius * quarter;
  const half = width + depth + 2 * turn,
    length = 2 * half;
  // Starts on the shopping street and returns via the northern boulevard.
  function sample(distance: number) {
    const at = mod(bus ? distance : -distance, length);
    const far = at >= half;
    const d = far ? at - half : at;
    let x, z, angle;
    if (d < width) {
      x = d - halfSpan;
      z = south + radius;
      angle = quarter;
    } else if (d < width + turn) {
      const t = (d - width) / radius;
      x = halfSpan + Math.sin(t) * radius;
      z = south + Math.cos(t) * radius;
      angle = quarter + t;
    } else if (d < width + turn + depth) {
      x = halfSpan + radius;
      z = south - (d - width - turn);
      angle = Math.PI;
    } else {
      const t = (d - width - turn - depth) / radius;
      x = halfSpan + Math.cos(t) * radius;
      z = north - Math.sin(t) * radius;
      angle = Math.PI + t;
    }
    if (far) {
      x = -x;
      z = south + north - z;
      angle += Math.PI;
    }
    if (!bus) angle += Math.PI;
    return { x, z, yaw: Math.atan2(Math.sin(angle), Math.cos(angle)) };
  }
  const corners = [width, width + turn + depth, half + width, half + width + turn + depth];
  // A scheduled halt adds a constant position segment. Solve velocity at
  // each sample using a backward braking and a forward acceleration pass.
  const stops = bus
    ? [-94, -14, 46, 99]
        .map((x) => halfSpan + x)
        .concat([half + halfSpan - 72, half + halfSpan - 12, half + halfSpan + 73])
    : [];
  const points = [...stops];
  for (let i = 0; i < Math.ceil(length); i++) points.push(i);
  points.push(length);
  const arc = [...new Set(points)].sort((a, b) => a - b);
  const speed: number[] = arc.map((s) => {
    if (stops.includes(s)) return 0;
    const at = mod(bus ? s : -s, length);
    if (corners.some((c) => mod(at - c + 1, length) < turn + 2)) return bus ? 4.5 : 3.88;
    return bus ? 10 : 12.3;
  });
  function limit(i: number, j: number, a: number) {
    speed[i] = Math.min(speed[i], Math.sqrt(speed[j] ** 2 + 2 * a * Math.abs(arc[i] - arc[j])));
  }
  const last = arc.length - 1;
  for (let run = 0; run < 2; run++) {
    for (let i = last - 1; i >= 0; i--) limit(i, i + 1, bus ? 2.77 : 3.45);
    speed[last] = speed[0] = Math.min(speed[0], speed[last]);
    for (let i = 1; i <= last; i++) limit(i, i - 1, bus ? 1.92 : 2.86);
    speed[last] = speed[0] = Math.min(speed[0], speed[last]);
  }
  const plan: { at: number; distance: number; v: number; a: number; halt: boolean }[] = [];
  const dwell = 5.8;
  let total = 0;
  for (let i = 0; i < last; i++) {
    const distance = arc[i],
      v = speed[i];
    if (v === 0) {
      plan.push({ at: total, distance, v, a: 0, halt: true });
      total += dwell;
    }
    const time = (2 * (arc[i + 1] - distance)) / (v + speed[i + 1]);
    plan.push({ at: total, distance, v, a: (speed[i + 1] - v) / time, halt: false });
    total += time;
  }
  const period = Math.round(total * 1000);
  // A full loop is an integral number of wheel rotations, avoiding a seam
  // on the tyres as the clock wraps or a client joins mid-service.
  const spin = (Math.round(length / (2 * Math.PI * (bus ? 0.46 : 0.338))) * 2 * Math.PI) / length;
  function timetable(epochMs: number, index: number) {
    const t =
      (mod(
        epochMs + period * (bus ? index / 5 : [0, 0.095, 0.258, 0.356, 0.465, 0.658, 0.77, 0.882][index]),
        period,
      ) /
        period) *
      total;
    let lo = 0,
      hi = plan.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (plan[mid].at <= t) lo = mid;
      else hi = mid;
    }
    const p = plan[lo],
      u = t - p.at;
    const door = p.halt ? smooth((Math.min(u, dwell - u) - 0.34) / 0.86) : 0;
    return {
      s: p.distance + (p.v + 0.5 * p.a * u) * u,
      velocity: p.v + p.a * u,
      brake: p.a < -0.01 || p.halt,
      door,
    };
  }
  function steering(s: number) {
    const axle = bus ? 5.62 : 2.6;
    const angle = sample(s + axle * 0.61).yaw - sample(s - axle * 0.39).yaw;
    const yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
    return bus ? Math.atan(yaw) : Math.max(-1, Math.min(1, -yaw / 0.55));
  }
  return { sample, steering, timetable, period, length, spin, stops };
}

export const buses = circuit(true),
  cars = circuit(false);

/** Stable ordering is part of the room layout. Use a constant epoch here,
 * then advance to the room clock after it has supplied its parked cars. */
export function trafficParts(): Part[] {
  return Array.from({ length: 13 }, (_, traffic) => {
    const bus = traffic < 5,
      lane = bus ? buses : cars,
      i = bus ? traffic : traffic - 5;
    const { x, z, yaw } = lane.sample(lane.timetable(0, i).s);
    const { w, h, d, y } = trafficSize(traffic);
    return {
      x,
      z,
      ry: yaw,
      w,
      h,
      d,
      y: y + 0.046,
      color: '#42474b',
      surface: 'steel',
      fixed: true,
      traffic,
      automobile: 'occasion',
    };
  });
}
