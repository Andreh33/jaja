import { tentudia } from './molino-bridge';
import { field, sector, type Valley } from './data';
import { rotondas } from './glorietas';
import { circularCalls, circularWay, dwell, type BusCall } from './circular';

const { abs, min, max, sqrt, cos, sin, atan2, hypot } = Math;
const wrap = (a: number) => atan2(sin(a), cos(a));
type Corner = { x: number; z: number; edges: Link[] };
type Link = {
  a: Corner;
  b: Corner;
  s: number;
  c: number;
  length: number;
  width: number;
  main: boolean;
  used: boolean;
};
type Knot = { x: number; z: number; yaw: number; arc: number; time: number; speed: number; steer: number };
export type Circuit = { line: Knot[]; period: number; length: number; main: boolean; bus: boolean; calls?: BusCall[] };
export type Trip = { id: number; track: Circuit; phase: number; bus: boolean };
export type Arrival = Pick<Knot, 'x' | 'z' | 'yaw' | 'arc' | 'speed' | 'steer'>;

// Use surveyed junctions, excluding walking paths, town squares and lanes
// too narrow for cars to pass. Prune dead ends before walking block faces.
function* junctions(data: Valley) {
  const nodes = new Map<number, Corner>();
  function at(x: number, z: number) {
    const key = x * 5000000 + z;
    let node = nodes.get(key);
    if (!node) nodes.set(key, (node = { x: x * 0.01, z: z * 0.01, edges: [] }));
    return node;
  }
  let batch = 0;
  for (const tile of Object.values(data.tiles)) {
    if (++batch % 160 === 0) yield;
    for (const [x, z, u, v, width, k, i, town, quiet] of tile[1]) {
      if (k > 1 || town === 2 || quiet || /^Plaza\b/.test(data.names[i] ?? '')) continue;
      if (width < 510) {
        // Santa Eulalia's inner walk closes one side of the block. The
        // existing 8.73 m connector at Fresno carries the single car around
        // San Pedro and Santuario instead, keeping all later vehicle IDs.
        if (x !== 437930 || z !== -34826 || u !== 438746 || v !== -35136 ||
            !tile[1].some(r=>r[0]===437328 && r[2]===440658 && r[5]===2)) continue;
      }
      // The mapped Calle Pereda corner overlaps a parcel at Camino del Carazo.
      if ((x === 309992 && z === -36930) || (u === 309992 && v === -36930)) continue;
      const length = hypot(u - x, v - z) * 0.01;
      if (length < 0.1) continue;
      const a = at(x, z),
        b = at(u, v);
      if (a.edges.some((e) => e.b === b)) continue;
      const s = (b.x - a.x) / length,
        c = (b.z - a.z) / length;
      const main =
        k === 1 || width >= 640 || /Avenida|Ronda|Paseo|Bulevar|Carretera/.test(data.names[i] ?? '');
      a.edges.push({ a, b, s, c, length, width, main, used: false });
      b.edges.push({ a: b, b: a, s: -s, c: -c, length, width, main, used: false });
    }
  }
  const dead = Array.from(nodes.values()).filter((node) => node.edges.length === 1);
  while (dead.length) {
    const node = dead.pop()!,
      link = node.edges.pop();
    if (!link) continue;
    const other = link.b;
    other.edges = other.edges.filter((e) => e.b !== node);
    if (other.edges.length === 1) dead.push(other);
  }
  // In east/south axes the predecessor of the incoming edge is the
  // rightmost continuation. Each directed link belongs to just one walk.
  for (const node of nodes.values()) node.edges.sort((a, b) => atan2(a.c, a.s) - atan2(b.c, b.s));
  return nodes;
}

function block(first: Link) {
  const links: Link[] = [];
  let turn = 0,
    width = Infinity,
    total = 0,
    main = 0,
    room = true;
  let edge = first;
  while (!edge.used) {
    links.push(edge);
    edge.used = true;
    width = min(width, edge.width);
    total += edge.length;
    if (edge.main) main += edge.length;
    const next = edge.b.edges;
    const out = next[(next.findIndex((e) => e.b === edge.a) + next.length - 1) % next.length];
    const angle = Math.acos(max(-1, min(1, edge.s * out.s + edge.c * out.c)));
    if (angle > 0.62 && min(edge.length, out.length) < 9) room = false;
    turn = max(turn, angle);
    edge = out;
  }
  if (turn > 2.12 || total < 132 || total > 2600) return;
  const busy = main > total * 0.23;
  const bus = busy && room && total >= 280 && width >= 570 && turn < 1.83;
  return circuit(links, busy, bus);
}

function circuit(links: Link[], busy: boolean, bus: boolean, circular=false) {
  const speed = busy ? 8.6 : 6.8;
  // The quadratic runs from one right-hand lane to the next. Keep the
  // tangent handles inside both approach links, including very short bends.
  const line: Knot[] = [];
  function add(x: number, z: number) {
    const prev = line.at(-1);
    const d = prev ? hypot(x - prev.x, z - prev.z) : 0;
    if (prev && d < 0.02) return;
    line.push({ x, z, arc: (prev?.arc ?? 0) + d, yaw: 0, time: 0, speed, steer: 0 });
  }
  for (let i = 0; i < links.length; i++) {
    const out = links[i],
      prev = links[(i + links.length - 1) % links.length];
    const { x, z } = out.a;
    const offset = min(1.425, min(out.width, prev.width) * 0.0024);
    const dx = out.s + prev.s,
      dz = out.c + prev.c;
    const angle = Math.abs(atan2(prev.s * out.c - prev.c * out.s, prev.s * out.s + prev.c * out.c));
    // A terminal turnaround joins the two lanes with a tangent semicircle.
    if (angle > Math.PI - 0.001) {
      for (let j = 0; j <= 16; j++) {
        const a = (j * Math.PI) / 16,
          h = offset * cos(a),
          d = offset * sin(a);
        add(x - prev.c * h + prev.s * d, z + prev.s * h + prev.c * d);
      }
      continue;
    }
    const bend = min((bus ? 5.7 : 4.2) * min(1, angle * 2), prev.length * 0.46, out.length * 0.46);
    const r = min(
      offset / max(0.4, 1 + prev.s * out.s + prev.c * out.c),
      max(offset * 0.5, (0.73 * bend) / max(0.01, sin(angle))),
    );
    const cx = x - dz * r,
      cz = z + dx * r;
    if (angle < 0.017 || bend < 0.16) {
      add(cx, cz);
      continue;
    }
    const x0 = x - prev.c * offset - prev.s * bend,
      z0 = z + prev.s * offset - prev.c * bend;
    const x1 = x - out.c * offset + out.s * bend,
      z1 = z + out.s * offset + out.c * bend;
    const steps = Math.ceil(2 + bend * angle * 0.9);
    for (let n = 0; n <= steps; n++) {
      const t = n / steps,
        w = 1 - t;
      add(w * w * x0 + 2 * w * t * cx + t * t * x1, w * w * z0 + 2 * w * t * cz + t * t * z1);
    }
  }
  const count = line.length;
  let length = line[count - 1].arc;
  const last = line[count - 1],
    start = line[0];
  length += hypot(start.x - last.x, start.z - last.z);
  const distance = (i: number) => (i === 0 ? length - last.arc : line[i].arc - line[i - 1].arc);
  for (let i = 0; i < count; i++) {
    const a = line[(i + count - 1) % count],
      b = line[i],
      c = line[(i + 1) % count];
    const enter = atan2(b.x - a.x, b.z - a.z);
    const diff = wrap(atan2(c.x - b.x, c.z - b.z) - enter);
    const curve = diff / max(0.05, min(distance(i), distance((i + 1) % count)));
    b.yaw = enter + diff * 0.5;
    b.steer = max(-1, min(1, -Math.atan(2.6 * curve) / 0.55));
    b.speed = min(speed, sqrt(3 / max(0.001, abs(curve))));
    for (const [x, z, r] of rotondas)
      if (abs(b.x - x) < r + 1.4 && (b.x - x) ** 2 + (b.z - z) ** 2 < (r + 1.4) ** 2) return;
  }
  const stops = new Map<Knot, BusCall['id']>();
  if(circular) for(const {id,x,z} of circularCalls) {
    const gap=(p:Knot)=>(p.x-x)**2+(p.z-z)**2;
    const stop=line.reduce((a,b)=>gap(a)<gap(b)?a:b);
    stop.speed=0;
    stops.set(stop,id);
  }
  // Acceleration and braking limits across the loop seam, in metres/s².
  for (let j = 0; j < count * 2; j++) {
    const i = j % count,
      prev = line[(i + count - 1) % count];
    line[i].speed = min(line[i].speed, sqrt(prev.speed ** 2 + 4.4 * distance(i)));
  }
  for (let j = count * 2 - 1; j >= 0; j--) {
    const i = j % count,
      next = (i + 1) % count;
    line[i].speed = min(line[i].speed, sqrt(line[next].speed ** 2 + 6.6 * distance(next)));
  }
  line.push({ ...start, arc: length });
  for (let i = 1; i <= count; i++) {
    const prev = line[i - 1],
      k = line[i];
    k.time = prev.time + (2 * (k.arc - prev.arc)) / (prev.speed + k.speed);
  }
  const track:Circuit={ line, length, period: line[count].time, main: busy, bus };
  if(circular) dwell(track,stops);
  return track;
}

export function localCircular() {
  const nodes: Corner[]=circularWay.map(([x,z])=>({x,z,edges:[]}));
  return circuit(nodes.map((a,i)=>{
    const b=nodes[(i+1)%nodes.length], dx=b.x-a.x, dz=b.z-a.z, length=hypot(dx,dz);
    const width=a.z>79 || (a.z< -1261 && a.x>3330) ? 0 : 540;
    return {a,b,s:dx/length,c:dz/length,length,width,used:false,main:true};
  }),true,true,true);
}

// The road north of the tracks is a through route, pruned by the block
// finder. Follow its surveyed bends in each direction past both approaches.
function overpassRoute() {
  const way: Corner[] = tentudia.map(([x, z]) => ({ x, z, edges: [] }));
  const loop = way.concat(way.slice(1, -1).reverse());
  const links = loop.map((a, i) => {
    const b = loop[(i + 1) % loop.length],
      dx = b.x - a.x,
      dz = b.z - a.z,
      length = hypot(dx, dz);
    return { a, b, s: dx / length, c: dz / length, length, width: 570, used: false, main: true };
  });
  return circuit(links, true, false);
}

// Other traffic actors may follow an existing circuit once the streamed
// timetable is ready. Never rebuild all junctions in a render callback.
const published = new WeakMap<Valley,Map<number,Trip[]>>();
export const scheduledRoutes = (data: Valley) => published.get(data);
export function* scheduleBatches(data: Valley) {
  const map = new Map<number, Trip[]>();
  let id = 0;
  function register(track: Circuit) {
    const count = track.calls ? 3 : Math.ceil(track.length / (track.main ? 115 : 240));
    const trips: Trip[] = [];
    const seed = (id * 0.61803398875) % 1;
    for (let j = 0; j < count; j++) {
      const phase = (track.period * (j + seed)) / count;
      trips.push({ id: id++, track, phase, bus: track.bus && (j === 0 || !!track.calls) });
    }
    const touched = new Set<number>();
    for (const p of track.line) {
      const key = sector(field(p.x), field(p.z));
      if (touched.has(key)) continue;
      touched.add(key);
      const local = map.get(key);
      if (local) local.push(...trips);
      else map.set(key, trips.slice());
    }
  }
  const nodes = yield* junctions(data);
  yield;
  let batch = 0;
  for (const node of nodes.values())
    for (const edge of node.edges) {
      if (edge.used) continue;
      const track = block(edge);
      if (track) register(track);
      if (++batch % 8 === 0) yield;
    }
  // Append so existing multiplayer vehicle IDs do not change.
  const bridge = overpassRoute();
  if (bridge) register(bridge);
  const circular=localCircular();
  if(circular)register(circular);
  published.set(data,map);
  return map;
}

export function schedules(data: Valley) {
  const job = scheduleBatches(data);
  for (;;) {
    const step = job.next();
    if (step.done) return step.value;
  }
}

// Seconds on the common room clock; local braking only delays this clock.
// Distance is integrated with constant acceleration between surveyed knots.
export function sample(trip: Trip, seconds: number, out: Arrival) {
  const { line, period } = trip.track;
  const t = (((seconds + trip.phase) % period) + period) % period;
  let left = 0,
    right = line.length - 1;
  while (right - left > 1) {
    const mid = (left + right) >> 1;
    if (line[mid].time > t) right = mid;
    else left = mid;
  }
  const a = line[left],
    b = line[right],
    elapsed = t - a.time;
  const f = elapsed / (b.time - a.time);
  out.speed = a.speed + (b.speed - a.speed) * f;
  out.arc = a.arc + elapsed * (a.speed + out.speed) * 0.5;
  const u = b.arc===a.arc ? 0 : (out.arc - a.arc) / (b.arc - a.arc);
  out.x = a.x + (b.x - a.x) * u;
  out.z = a.z + (b.z - a.z) * u;
  out.yaw = a.yaw + wrap(b.yaw - a.yaw) * u;
  out.steer = a.steer + (b.steer - a.steer) * u;
  return out;
}
