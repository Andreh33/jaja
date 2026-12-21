import { belowCity } from './geography';
import { subwayCar } from './metro-tags';
import type { Ground, Piece } from './ground';

function gap(a: Piece, b: Piece) {
  const s = a.box.min,
    t = a.box.max,
    u = b.box.min,
    v = b.box.max;
  return Math.max(0, Math.max(s.x - v.x, u.x - t.x, s.y - v.y, u.y - t.y, s.z - v.z, u.z - t.z));
}
const contact = 0.068;
type Bias = { x: number; z: number };
type Bearing = Bias & { id: number; area: number; rx: number; rz: number };
type Storey = {
  truss?: boolean;
  facade?: Bias;
  members: number[];
  supports: Bearing[];
  carried: number[];
  x: number;
  z: number;
  w: number;
  d: number;
  area: number;
  mass: number;
};
const { min, max, abs, hypot } = Math;
const inert = (o: Piece) =>
  o.part.fixed || o.part.automobile || o.part.carrier !== undefined || o.part.crane || o.part.motion;
const sheet = (o: Piece) =>
  o.part.surface === 'steel' && !!o.part.tread && o.part.h < 0.39 && max(o.part.w, o.part.d) > 7;
const rigid = (o: Piece) =>
  !inert(o) &&
  o.part.solid !== false &&
  !o.part.text &&
  !o.part.foliage &&
  (!o.part.tread || sheet(o)) &&
  !['plant', 'glass', 'light', 'rubber', 'cloth'].includes(o.part.surface);
function deck(o: Piece) {
  const { w, d, h } = o.part;
  return h >= 0.1 && h <= 1.05 && min(w, d) >= 1.25 && w * d >= 4 && o.box.min.y >= 1.8 && rigid(o);
}

// A façade is a line of bearings in its own right. Summing sections across
// the whole building would let the opposite wall carry an arbitrarily long
// cantilever. Split a failed edge at the first interior support line, or at
// the middle of the span. A slab cast in one piece cannot split there.
function perimeter(ground: Ground, result: Storey[], storey: Storey, floor: number, x: number, z: number) {
  const { w, d } = storey;
  if (min(w, d) < 6 || max(w, d) > 38 || floor > 8.2) return;
  for (const [nx, nz] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    const span = nx ? d : w,
      depth = nx ? w : d;
    const inset = (b: Bias) => depth * 0.5 - nx * (b.x - x) - nz * (b.z - z);
    const along = (b: Bias) => nz * (b.x - x) + nx * (b.z - z);
    const band = min(1.48, depth * 0.125);
    const supports = storey.supports.filter((b) => {
      const o = ground.pieces[b.id];
      // Count posts, piers and long walls parallel to the façade. Headers
      // suspended over an opening cannot take the place of the pier below.
      return (
        inset(b) <= band &&
        (nx ? b.rx : b.rz) < band &&
        o.box.min.y < max(0.32, floor - 3.85) &&
        o.box.max.y >= floor - 1.42
      );
    });
    if (supports.length < 2) continue;
    const width = max(...supports.map(along)) - min(...supports.map(along));
    if (width < span * 0.38) continue;
    let reach = depth * 0.53;
    for (const b of storey.supports) {
      const offset = inset(b);
      if (
        offset > band &&
        offset < reach &&
        abs(along(b)) < span * 0.34 &&
        ground.pieces[b.id].box.min.y < 0.3
      )
        reach = offset;
    }
    const members = storey.members.filter((id) => {
      const o = ground.pieces[id];
      return inset(o.part) < reach + (nx ? o.box.max.x - o.box.min.x : o.box.max.z - o.box.min.z) * 0.5 - 0.1;
    });
    if (!members.length) continue;
    // Include entire loaded panels, including their far ends on one-piece
    // shop shells. The attached objects above them cannot stay suspended.
    for (const id of members) {
      const o = ground.pieces[id];
      reach = max(reach, inset(o.part) + (nx ? o.box.max.x - o.box.min.x : o.box.max.z - o.box.min.z) * 0.5);
    }
    const carried: number[] = [];
    for (const o of ground.local(x, z, max(w, d) * 0.5 + 1.5)) {
      if (inert(o) || o.part.tread || o.box.min.y < floor - 1.08) continue;
      const a = o.part;
      if (abs(along(a)) > span * 0.5 + 0.15 || inset(a) < -1.38 || inset(a) > reach + 0.05) continue;
      carried.push(o.id);
    }
    result.push({
      ...storey,
      supports,
      members,
      carried,
      facade: { x: nx, z: nz },
      area: supports.reduce((sum, b) => sum + b.area, 0),
    });
  }
}

/** Identify contiguous floor panels once. A storey is checked across a
 * section through the walls below it, so a loose beam touching the ceiling
 * or a glazing bar cannot stand in for a column. Values are game weights. */
function levels(ground: Ground, edges: number[][]) {
  const result: Storey[] = [];
  const parts = ground.pieces,
    seen = new Uint8Array(parts.length);
  for (const p of parts) {
    if (seen[p.id] || !deck(p)) continue;
    const members = [p.id];
    seen[p.id] = 1;
    const folded = sheet(p);
    let floor = p.box.min.y;
    let west = Infinity,
      east = -Infinity,
      north = Infinity,
      south = -Infinity;
    for (let i = 0; i < members.length; i++) {
      const o = parts[members[i]];
      floor = min(floor, o.box.min.y);
      west = min(west, o.box.min.x);
      east = max(east, o.box.max.x);
      north = min(north, o.box.min.z);
      south = max(south, o.box.max.z);
      for (const id of edges[o.id]) {
        const q = parts[id];
        if (seen[id] || abs(q.part.y - o.part.y) > (folded ? 0.23 : 0.055) || !deck(q)) continue;
        if (
          abs(q.part.h - p.part.h) > 0.05 ||
          abs(q.part.w - p.part.w) > 0.055 ||
          abs(q.part.d - p.part.d) > 0.055
        )
          continue;
        seen[id] = 1;
        members.push(id);
      }
    }
    const w = east - west,
      d = south - north;
    if (w * d < 12 || min(w, d) < 2.5) continue;
    const x = (east + west) * 0.5,
      z = (south + north) * 0.5;
    // A folded roof carries its transverse trusses and suspended luminaires.
    const soffit = folded ? floor - 2.31 : floor - 0.075;
    const cut = floor - min(2.42, floor * 0.52);
    const supports: Bearing[] = [],
      carried: number[] = [];
    let area = 0,
      mass = 0,
      mx = 0,
      mz = 0;
    for (const q of ground.local(x, z, max(w, d) * 0.5 + 0.15)) {
      if (inert(q)) continue;
      const a = q.part;
      const edge = folded && q.box.min.y >= soffit ? 0.93 : 0.155;
      if (a.x < west - edge || a.x > east + edge || a.z < north - edge || a.z > south + edge) continue;
      const box = q.box;
      if (box.min.y >= soffit) {
        carried.push(q.id);
        if (rigid(q)) {
          const load = a.w * a.d * min(0.75, a.h) * (a.surface === 'wood' ? 0.45 : 1);
          mass += load;
          mx += a.x * load;
          mz += a.z * load;
        }
        continue;
      }
      if (box.min.y > cut || box.max.y < cut || !rigid(q) || a.surface === 'gold') continue;
      if (box.max.y < floor - 0.92 && box.min.y > floor - 3.1) continue;
      const rx = (box.max.x - box.min.x) * 0.5,
        rz = (box.max.z - box.min.z) * 0.5;
      if (min(rx, rz) < 0.071 || box.max.y - box.min.y < 0.59) continue;
      const section = 4 * rx * rz * (a.surface === 'wood' ? 0.64 : a.surface === 'steel' ? 1.26 : 1);
      supports.push({ id: q.id, x: a.x, z: a.z, rx, rz, area: section });
      area += section;
    }
    // A high landing at the head of a stair is a load path of its own.
    // Its handrails must not prop it up when the last treads are gone.
    if (!mass) continue;
    if (!supports.length && members.length === 1) {
      for (const id of edges[p.id]) {
        const q = parts[id],
          a = q.part;
        if (!a.tread || a.h < 1 || q.box.min.y > 0.16 || q.box.max.y < floor - 0.51) continue;
        supports.push({ id, x: a.x, z: a.z, rx: 0.5 * a.w, rz: 0.5 * a.d, area: 1 });
        area++;
      }
      if (supports.length) {
        for (const id of edges[p.id]) {
          const q = parts[id],
            a = q.part;
          if (!inert(q) && ((a.tread && a.h < 0.29) || (a.rx && a.d > 3 && a.w < 0.18))) carried.push(id);
        }
        result.push({ members, supports, carried, x: mx / mass, z: mz / mass, w, d, area, mass });
        continue;
      }
    }
    if (supports.length < 3) continue;
    const section = { members, supports, carried, x: mx / mass, z: mz / mass, w, d, area, mass };
    result.push(section);
    if (!folded) perimeter(ground, result, section, floor, x, z);
  }
  // Multi-member trusses are not simple two-point lintels. Their lower
  // chord must stay seated at both ends or its long free end will rotate.
  for (const p of parts) {
    const a = p.part;
    if (a.surface !== 'steel' || a.w < 7 || a.h < 0.2 || a.d > 0.18 || a.y < 3 || !rigid(p)) continue;
    const supports: Bearing[] = [],
      carried = [p.id];
    let braces = 0;
    for (const id of edges[p.id]) {
      const q = parts[id],
        b = q.part;
      if (!rigid(q)) continue;
      if (q.box.min.y < 0.2 && q.box.max.y > a.y && b.h > 3) {
        supports.push({ id, x: b.x, z: b.z, rx: b.w * 0.5, rz: b.d * 0.5, area: 1 });
      } else if (b.rz && b.w < 0.22 && b.h > 1) {
        braces++;
        carried.push(id);
      }
    }
    if (braces >= 3 && supports.length === 2) {
      result.push({
        members: [p.id],
        supports,
        carried,
        x: a.x,
        z: a.z,
        w: a.w,
        d: a.d,
        area: 2,
        mass: 1,
        truss: true,
      });
    }
  }
  // Lower storeys load first. Losing a row below can remove upper supports
  // even when a roof mesh was authored before the floor underneath.
  return result.sort((a, b) => parts[a.members[0]].box.min.y - parts[b.members[0]].box.min.y);
}
// Project the remaining footprint on both axes and diagonals. The nearest
// supporting edge and remaining section provide independent ways to fail.
function failure(s: Storey, parts: Piece[], failed?: Uint8Array) {
  let area = 0,
    x = 0,
    z = 0,
    n = 0;
  const limits = [-Infinity, -Infinity, -Infinity, -Infinity, -Infinity, -Infinity, -Infinity, -Infinity];
  for (const o of s.supports) {
    if (failed?.[o.id] || parts[o.id].dead) continue;
    area += o.area;
    n++;
    x += o.area * o.x;
    z += o.area * o.z;
    const dx = (o.x - s.x) / s.w,
      dz = (o.z - s.z) / s.d;
    const a = dx + o.rx / s.w,
      b = -dx + o.rx / s.w,
      c = dz + o.rz / s.d,
      d = -dz + o.rz / s.d;
    limits[0] = max(limits[0], a);
    limits[1] = max(limits[1], b);
    limits[2] = max(limits[2], c);
    limits[3] = max(limits[3], d);
    limits[4] = max(limits[4], a + c);
    limits[5] = max(limits[5], a + d);
    limits[6] = max(limits[6], b + c);
    limits[7] = max(limits[7], b + d);
  }
  if (n === s.supports.length || (!s.truss && n && s.supports.length - n < 2)) return;
  if (s.facade) {
    // Unlike the entire section, an edge only has to lose its intermediate
    // piers. A corner or two peripheral posts cannot bridge an open shop.
    if (!n || (area < s.area * 0.35 && n <= 2)) return s.facade;
    return;
  }
  const balance = min(...limits);
  const reserve = area / s.area;
  const overload = reserve < 0.2 + min(0.14, (s.mass / (s.w * s.d)) * 0.103);
  const narrow = n <= 2 && area < s.w * s.d * 0.052;
  if (!s.truss && !overload && !narrow && !(reserve < 0.69 && balance < -0.068)) return;
  if (area) {
    const dx = s.x - x / area,
      dz = s.z - z / area,
      len = hypot(dx, dz);
    if (len > 0.075) return { x: dx / len, z: dz / len };
  }
  return { x: 0, z: 0 };
}

/** Map the original load paths once. Trim, aerials and shop signs may be
 * carried by a beam, but never hold up a heavier piece of masonry. */
export class Support {
  private readonly sections: Storey[];
  private readonly failed: Uint8Array;
  private readonly drift = new Map<number, Bias>();
  private readonly parts: Piece[];
  private readonly roots: number[] = [];
  private readonly edges: number[][];
  private readonly parent: Int32Array;
  private readonly strength: Uint8Array;
  private readonly queue: Int32Array;
  private readonly reached: Uint8Array;
  private readonly loose: Uint8Array;
  constructor(ground: Ground) {
    const parts = (this.parts = ground.pieces);
    const n = parts.length;
    this.parent = new Int32Array(n).fill(-1);
    this.queue = new Int32Array(n);
    this.reached = new Uint8Array(n);
    this.loose = new Uint8Array(n);
    this.edges = Array.from({ length: n }, () => []);
    this.strength = Uint8Array.from(parts, (p) => Number(p.part.solid !== false && !p.part.motion));
    const pivots = new Map(
      parts.filter((p) => p.part.crane && !p.part.motion).map((p) => [p.part.crane, p.id]),
    );
    for (const p of parts) {
      const { x, y, z, automobile, carrier, fixed } = p.part;
      // An underground shelf needs brackets just like one at street level.
      // Keep the car assembly out of the building graph, even while parked.
      const vehicle = automobile !== undefined || carrier !== undefined || subwayCar.has(p.part);
      const buried = y < -0.26 && belowCity(x, z);
      const soil = buried ? ground.floor(x, z, y) : x < -135.2 ? ground.floor(x, z, y) : 0;
      if (fixed || vehicle || p.box.min.y < soil + 0.153 || (buried && p.box.max.y > -0.58))
        this.roots.push(p.id);
      if (fixed || vehicle) continue;
      // Animated crane pieces only depend on the stationary turntable, never
      // on a neighbouring rooftop or a cargo container passing below them.
      if (p.part.crane && p.part.motion) {
        const fixed = pivots.get(p.part.crane);
        if (fixed !== undefined) {
          this.edges[fixed].push(p.id);
          continue;
        }
      }
      const box = p.box;
      const r = Math.max(
        p.part.x - box.min.x,
        p.part.z - box.min.z,
        box.max.x - p.part.x,
        box.max.z - p.part.z,
      );
      let nearest = 0.79,
        attachment = -1;
      let carrying = 0;
      for (const q of ground.local(p.part.x, p.part.z, r + 0.8)) {
        // Streamed fixtures (tunnel linings, local walls) have no persistent graph ID.
        if (q.id < 0 || q.id >= n) continue;
        if (q.id === p.id || q.part.carrier !== undefined || q.part.automobile || subwayCar.has(q.part))
          continue;
        const d = gap(p, q);
        if (q.part.fixed) {
          if (buried && d < contact && q.part.solid !== false) {
            this.edges[q.id].push(p.id);
            carrying++;
          }
          continue;
        }
        if (buried !== (q.part.y < -0.26 && belowCity(q.part.x, q.part.z))) continue;
        if (this.strength[q.id] && d < nearest) {
          nearest = d;
          attachment = q.id;
        }
        if (d > contact || !this.strength[q.id]) continue;
        // A solid wall can carry adjacent trim, braces and floors.
        this.edges[q.id].push(p.id);
        carrying++;
      }
      if (!carrying && attachment >= 0) this.edges[attachment].push(p.id);
    }
    for (const all of ground.groups.values()) {
      if (all.length < 2) continue;
      const host = all.find((p) => this.strength[p.id]) ?? all[0];
      for (const o of all) if (o !== host) this.edges[host.id].push(o.id);
    }
    this.sections = levels(ground, this.edges);
    this.failed = new Uint8Array(n);
    this.flood(true);
    for (let i = 0; i < n; i++) if (!this.reached[i]) this.loose[i] = 1;
  }
  private flood(first: boolean) {
    this.reached.fill(0);
    let length = 0;
    for (const id of this.roots) {
      if (this.parts[id].dead || this.failed[id]) continue;
      this.reached[id] = 1;
      this.queue[length++] = id;
    }
    for (let i = 0; i < length; i++) {
      const current = this.queue[i];
      for (const other of this.edges[current]) {
        if (this.reached[other] || this.parts[other].dead || this.failed[other]) continue;
        if (first) this.parent[other] = current;
        this.reached[other] = 1;
        this.queue[length++] = other;
      }
    }
  }
  /** Existing detached details and other players' old damage are left alone.
   * Only collect components disconnected by the current break. */
  unstable(after: number[]) {
    this.drift.clear();
    if (!after.length) return [];
    this.failed.fill(0);
    const changed = new Set(after);
    const added: number[] = [];
    // A floor gives way only as a result of a fresh hit in this section.
    // Never replay an unrelated guest's historical damage elsewhere in town.
    for (const section of this.sections) {
      if (
        !section.supports.some((o) => changed.has(o.id) || this.failed[o.id]) &&
        !section.members.some((id) => changed.has(id))
      )
        continue;
      const bias = failure(section, this.parts, this.failed);
      if (!bias) continue;
      for (const id of section.carried) {
        if (this.parts[id].dead || this.failed[id] || this.loose[id]) continue;
        this.failed[id] = 1;
        added.push(id);
        if (bias.x || bias.z) this.drift.set(id, bias);
      }
    }
    this.flood(false);
    const add = (id: number) => {
      if (this.loose[id] || this.reached[id] || this.parts[id].dead || this.failed[id]) return;
      this.failed[id] = 1;
      added.push(id);
    };
    for (const id of after) for (const child of this.edges[id]) add(child);
    for (let i = 0; i < added.length; i++) {
      const bias = this.drift.get(added[i]);
      for (const child of this.edges[added[i]]) {
        const n = added.length;
        add(child);
        if (bias && added.length > n) this.drift.set(child, bias);
      }
    }
    return added;
  }
  bias(id: number): Bias | undefined {
    return this.drift.get(id);
  }
  connected(ids: number[]) {
    const set = new Set(ids);
    // Rebuild the failed bearing course before restoring a slab. A single
    // path to a corner bracket would recreate the very overhang just lost.
    for (const section of this.sections) {
      if (!section.carried.some((id) => set.has(id)) || !failure(section, this.parts)) continue;
      for (const support of section.supports) if (this.parts[support.id].dead) set.add(support.id);
    }
    for (const id of set) {
      let current = this.parent[id];
      while (current >= 0) {
        if (this.parts[current].dead) set.add(current);
        current = this.parent[current];
      }
    }
    return [...set];
  }
}
