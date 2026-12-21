import { hogar } from './hogar';
import { reveal, soffit } from './reveal';
import * as T from 'three';
import { Batch, building, wallPaint, frontage, type Textures } from './geometry';
import { facades } from './facades';
import type { Plan, Failure, Bay } from './fracture';
import type { Valley } from './data';
import type { streetscape } from './after-rain';
import { windowPrints } from './window-prints';
import { showWindows } from './dealership';

const { min, max, sin, cos, sqrt, abs, hypot } = Math;
export type Scar = { plan: Plan; state: Failure; hits: Set<number> };
export type Dust = (at: T.Vector3, strength: number, roof: boolean, parts: Bay[]) => void;
type Drop = { start: number; end: number; tick: (time: number) => void; free: () => void };
const stone = [0xa86a4b, 0xb9987e, 0x765040, 0xb7a58d, 0xc1bba8, 0xbaa994, 0xa35239];
const roof = [0x9d4731, 0x874631, 0xc46b49, 0x894637, 0xb4644b, 0x8c4a34];
const position = new T.Vector3(),
  scale = new T.Vector3();
const q = new T.Quaternion(),
  m = new T.Matrix4(),
  angles = new T.Euler();
function chip() {
  const p = [
    -1, -0.38, -0.46, -0.72, -0.44, 0.82, 0.86, -0.26, 0.59, 1, -0.33, -0.77, 0.37, 0.57, -0.31, -0.42,
    0.83, 0.3,
  ];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex([0, 2, 1, 0, 3, 2, 0, 1, 5, 0, 5, 4, 0, 4, 3, 3, 4, 2, 2, 4, 5, 2, 5, 1]);
  const pieces = g.toNonIndexed();
  pieces.computeVertexNormals();
  g.dispose();
  return pieces;
}
function remaining(plan: Plan, state: Failure, batch: Batch) {
  const { row, cells } = plan;
  const { col, brick } = wallPaint(row);
  const h = row[0] * 0.01;
  if (!state.roof) {
    building(batch, row, true);
    soffit(batch, plan);
  }
  const floor = batch.pts.length / 3;
  for (let j = 0; j < row[6].length; j += 2) {
    const x = row[6][j] * 0.01,
      z = row[6][j + 1] * 0.01;
    batch.point(
      x,
      0.022,
      z,
      [0xb59171, 0xababa1, 0xbeb9ac, 0x998e84][row[1]],
      x / 1.76,
      z / 1.76,
      [4, 6, 9, 14][row[1]],
      state.roof ? 0.78 : 0.51,
    );
  }
  for (let i = 0; i < row[7].length; i += 3)
    batch.ids.push(floor + row[7][i], floor + row[7][i + 2], floor + row[7][i + 1]);
  for (const c of cells) {
    if (state.gone.has(c.key)) continue;
    reveal(batch, c, plan, state, col);
    const dx = cos(c.ry) * c.w * 0.5,
      dz = -sin(c.ry) * c.w * 0.5;
    const nx = sin(c.ry) * c.d,
      nz = cos(c.ry) * c.d;
    const x = c.x + dx,
      z = c.z + dz,
      u = c.x - dx,
      v = c.z - dz,
      y = c.y - 0.5 * c.h,
      t = y + c.h;
    const a = 0.5 + (0.58 * y) / h,
      b = 0.5 + (0.58 * t) / h;
    batch.wall(x, z, u, v, y, t, col, brick ? 2 : 0, a, b);
    batch.wall(u - nx, v - nz, x - nx, z - nz, y, t, 0xb6a48b, 0, a * 0.6, b * 0.66);
    batch.wall(x - nx, z - nz, x, z, y, t, 0x9e593e, 2, 0.56, 0.81);
    batch.wall(u, v, u - nx, v - nz, y, t, 0xb26b4d, 2, 0.68, 0.84);
    batch.strip(x, z, u, v, t, c.d, 0x977662, 2, 0, 0, c.d * 0.5);
    if (y > 0.1) batch.strip(x, z, u, v, y, c.d, 0x89503c, 2, 0, 0, c.d * 0.5);
  }
}
export function ruins(
  root: T.Group,
  main: T.Material,
  data: Valley,
  textures: Textures,
  mobile: boolean,
  skyline: ReturnType<typeof streetscape> | undefined,
  release: (g: T.Group) => void,
) {
  const raw = chip(),
    crushed = new T.MeshStandardMaterial({ roughness: 0.96, side: T.DoubleSide });
  const open = new Map<number, { remove: () => void; falls: Drop[] }>();
  let clock = 0;
  function remove(id: number) {
    open.get(id)?.remove();
    open.delete(id);
  }
  function render(scar: Scar, prior?: Failure, at?: T.Vector3, emit?: Dust) {
    const { plan, state } = scar,
      { row, first, cx, cz } = plan;
    remove(row[4]);
    const group = new T.Group();
    group.name = 'Mampostería · ' + row[4];
    root.add(group);
    const falls: Drop[] = [];
    const b = new Batch();
    remaining(plan, state, b);
    hogar(plan, state, mobile, data, b);
    const standing = b.build(main);
    group.add(standing);
    const holes = plan.cells.filter((c) => state.gone.has(c.key));
    const fronts = frontage([row], data);
    const missing = new Set(holes.map((c) => c.face));
    const supported = new Set(plan.cells.filter((c) => !state.gone.has(c.key)).map((c) => c.face));
    const decoration = facades(fronts, mobile, textures, skyline, undefined, (f, x, y, w, h, onRoof) => {
      if (onRoof) return !state.roof;
      if (!supported.has(f.edgeId!) || (state.roof && y >= f.h)) return false;
      if (!missing.has(f.edgeId!)) return true;
      const dx = cos(f.yaw),
        dz = -sin(f.yaw);
      for (const c of holes) {
        if (c.face !== f.edgeId || abs(y - c.y) >= (h + c.h) * 0.5 - 0.003) continue;
        if (abs((c.x - f.x) * dx + (c.z - f.z) * dz - x) < (w + c.w) * 0.5 - 0.003) return false;
      }
      return true;
    });
    const intact = fronts.filter((f) => f.project && !missing.has(f.edgeId!));
    if (intact.some((f) => f.project === 'autos-rs-montijo')) decoration.add(showWindows(intact, mobile));
    if (intact.length) {
      const showcase = windowPrints(intact, mobile, textures.sunset);
      if (showcase) decoration.add(showcase);
    }
    group.add(decoration);
    const height = row[0] * 0.01;
    const drop = sqrt((2 * height) / 9.81);
    const landing = new T.Vector3(cx, 0.1, cz);
    const freshRoof = state.roof && !!at && !prior?.roof;
    const start = clock;
    if (freshRoof) {
      const batch = new Batch();
      building(batch, row, true);
      soffit(batch, plan);
      const slab = batch.build(main);
      slab.geometry.translate(-cx, -height, -cz);
      slab.position.set(cx, height, cz);
      // The same pivot drives the entire roof, including details authored in
      // facade coordinates. Never rebuild these in the stationary ruin.
      const fittings = facades(
        fronts,
        mobile,
        textures,
        skyline,
        undefined,
        (_f, _x, y, _w, _h, onRoof) => onRoof || y >= _f.h,
      );
      fittings.name = 'Cubierta · remates en caída';
      fittings.position.set(-cx, -height, -cz);
      slab.add(fittings);
      group.add(slab);
      let dx = state.tiltX,
        dz = state.tiltZ;
      if (hypot(dx, dz) < 0.1) {
        dx = at.x - cx;
        dz = at.z - cz;
      }
      const axis = new T.Vector3(dz, 0, -dx).normalize();
      const extent = plan.base.reduce((r, c) => max(r, abs((c.x - cx) * axis.z - (c.z - cz) * axis.x)), 1);
      const roll = min(0.29, (height * 0.29) / extent);
      const time = drop * sqrt(1 - (extent * roll) / height);
      landing.set(cx - axis.z * extent * 0.55, 0.14, cz + axis.x * extent * 0.55);
      let arrived = false;
      falls.push({
        start,
        end: start + 0.14 + time + 0.31,
        tick: (t) => {
          const phase = max(0, (t - start - 0.14) / time);
          const f = min(1, phase) ** 2;
          slab.quaternion.setFromAxisAngle(axis, roll * f);
          slab.position.set(
            cx - axis.z * 0.25 * f,
            height - 4.905 * max(0, t - start - 0.14) ** 2,
            cz + axis.x * 0.25 * f,
          );
          if (!arrived && phase >= 1) {
            emit?.(landing, 2.38, true, []);
            arrived = true;
          }
        },
        free() {
          release(fittings);
          slab.removeFromParent();
          slab.geometry.dispose();
        },
      });
    }
    const fresh = holes.filter((c) => at && !prior?.gone.has(c.key));
    if (fresh.length && at)
      emit?.(at, min(2.4, 0.74 + sqrt(fresh.length) * 0.32), false, fresh.slice(0, mobile ? 4 : 8));
    // Stable fragments are generated from the cell keys. A restored save and
    // a late visitor see identical piles with no continuing rigid body cost.
    const limit = mobile ? 930 : 1900;
    const per = min(mobile ? 19 : 31, max(3, Math.floor(limit / max(1, holes.length))));
    const caps = state.roof ? min(mobile ? 350 : 800, Math.ceil(plan.area * 2.7)) : 0;
    const total = min(holes.length * per, limit) + caps;
    const debris = new T.InstancedMesh(raw, crushed, max(1, total));
    debris.count = total;
    debris.receiveShadow = true;
    debris.name = 'Escombros de la casa';
    group.add(debris);
    const pieces: {
      slot: number;
      x: number;
      y: number;
      z: number;
      dx: number;
      dy: number;
      dz: number;
      t: number;
      duration: number;
      size: number;
      spin: number;
      angle: number;
      thick: number;
    }[] = [];
    const tint = new T.Color();
    let seed = first;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const pose = (
      i: number,
      x: number,
      y: number,
      z: number,
      size: number,
      thick: number,
      yaw: number,
      spin: number,
    ) => {
      position.set(x, y, z);
      scale.set(size, thick, size * 0.72);
      q.setFromEuler(angles.set(spin + 0.16 * sin(i), yaw + spin * 0.7, spin * 0.48 + 0.22 * cos(i * 27)));
      debris.setMatrixAt(i, m.compose(position, q, scale));
    };
    let face = 0,
      area = 0;
    const tri = row[7],
      xy = row[6];
    const triangles: number[] = [];
    if (caps)
      for (let f = 0; f < tri.length; f += 3) {
        const a = tri[f] * 2,
          b = tri[f + 1] * 2,
          c = tri[f + 2] * 2;
        area += abs((xy[b] - xy[a]) * (xy[c + 1] - xy[a + 1]) - (xy[c] - xy[a]) * (xy[b + 1] - xy[a + 1]));
        triangles.push(area);
      }
    for (let i = 0; i < total; i++) {
      let x: number, y: number, z: number, fall: boolean;
      const tile = i < caps;
      if (tile) {
        while (face < triangles.length - 1 && triangles[face] < ((i + 0.5) * area) / caps) face++;
        const a = tri[face * 3] * 2,
          b = tri[face * 3 + 1] * 2,
          c = tri[face * 3 + 2] * 2;
        const u = sqrt(rand()),
          v = rand();
        x = (xy[a] * (1 - u) + u * (xy[b] * (1 - v) + xy[c] * v)) * 0.01;
        z = (xy[a + 1] * (1 - u) + u * (xy[b + 1] * (1 - v) + xy[c + 1] * v)) * 0.01;
        y = 0.17;
        fall = freshRoof;
      } else {
        const panel = holes[Math.floor(((i - caps) * holes.length) / (total - caps))];
        if ((i - caps) % per === 0) seed = panel.key;
        const a = (rand() - 0.5) * panel.w;
        x = panel.x + a * cos(panel.ry);
        z = panel.z - a * sin(panel.ry);
        y = panel.y + (rand() - 0.5) * panel.h;
        fall = !!at && !prior?.gone.has(panel.key);
      }
      const size = tile ? 0.17 + rand() ** 2 * 0.45 : 0.046 + rand() ** 2 * 0.259;
      const thick = size * (tile ? 0.17 : 0.34 + 0.37 * rand());
      const angle = rand() * 6.28,
        spread = 0.14 + rand() ** 2 * (tile ? 0.85 : 1.55);
      const dx = x + cos(angle) * spread,
        dz = z + sin(angle) * spread;
      const dy = 0.044 + thick * 0.41 + max(0, 0.82 - spread) * rand() * 0.28;
      const palette = tile ? roof : stone;
      tint.set(palette[Math.floor(rand() * palette.length)]).multiplyScalar(0.55 + rand() * 0.74);
      debris.setColorAt(i, tint);
      const spin = rand() * 6.1;
      const duration = 0.24 + sqrt(max(0.02, (2 * y) / 9.81)) + 0.15 * rand();
      const t = start + (tile ? drop * 0.96 : 0.05 + rand() * 0.21);
      if (fall) {
        pieces.push({ slot: i, x, y, z, dx, dy, dz, t, duration, size, spin, angle, thick });
        pose(i, x, tile ? -4 : y, z, size, thick, angle, spin);
      } else pose(i, dx, dy, dz, size, thick, angle, 0);
    }
    if (pieces.length) {
      debris.frustumCulled = false;
      falls.push({
        start,
        end: pieces.reduce((end, p) => max(end, p.t + p.duration), start),
        tick(time) {
          for (const p of pieces) {
            if (time < p.t) continue;
            const f = min(1, (time - p.t) / p.duration),
              s = f * (2 - f);
            const bounce = 4 * f * (1 - f) * 0.32;
            pose(
              p.slot,
              p.x + (p.dx - p.x) * s,
              p.y + (p.dy - p.y) * f * f + bounce,
              p.z + (p.dz - p.z) * s,
              p.size,
              p.thick,
              p.angle,
              p.spin * (1 - f),
            );
          }
          debris.instanceMatrix.needsUpdate = true;
        },
        free() {
          debris.computeBoundingSphere();
          debris.frustumCulled = true;
        },
      });
    }
    const slabs = fresh.filter((c) => !scar.hits.has(c.key) && c.y > 1);
    if (slabs.length) {
      const volume = new T.BoxGeometry();
      const fragments = new T.InstancedMesh(volume, crushed, min(slabs.length, 120));
      fragments.castShadow = true;
      fragments.frustumCulled = false;
      group.add(fragments);
      for (let i = 0; i < fragments.count; i++)
        fragments.setColorAt(i, tint.set(wallPaint(row).col).multiplyScalar(0.63));
      const motion = {
        start,
        end: start + drop + 0.5,
        tick(time: number) {
          for (let i = 0; i < fragments.count; i++) {
            const a = slabs[i],
              t = max(0, time - start - 0.07 - a.level * 0.041 - 0.038 * (i % 4));
            const y = a.y - 4.905 * t * t;
            position.set(a.x + t * t * state.tiltX * 0.53, y, a.z + t * t * state.tiltZ * 0.53);
            scale.set(a.w, a.h, a.d);
            q.setFromEuler(angles.set(0.41 * t * sin(i), a.ry, 0.61 * t * cos(i)));
            fragments.setMatrixAt(i, m.compose(position, q, scale));
          }
          fragments.instanceMatrix.needsUpdate = true;
        },
        free() {
          fragments.removeFromParent();
          volume.dispose();
          fragments.dispose();
        },
      };
      motion.tick(start);
      falls.push(motion);
    }
    open.set(row[4], {
      falls,
      remove() {
        for (const motion of falls) motion.free();
        release(decoration);
        standing.geometry.dispose();
        debris.dispose();
        group.removeFromParent();
      },
    });
  }
  return {
    render,
    remove,
    update(t: number) {
      clock = t;
      for (const { falls } of open.values())
        for (let i = falls.length - 1; i >= 0; i--) {
          const f = falls[i];
          f.tick(t);
          if (t >= f.end) {
            f.free();
            falls.splice(i, 1);
          }
        }
    },
    dispose() {
      for (const id of open.keys()) remove(id);
      raw.dispose();
      crushed.dispose();
    },
  };
}
