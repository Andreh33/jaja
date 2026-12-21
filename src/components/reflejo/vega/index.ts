import * as T from 'three';
import { crown } from '../orchard';
import type { Ground } from '../ground';
import type { Place } from '../city';
import { addresses, cellSize, field, getValley, valleyReady, sector, towns, type Valley } from './data';
import { fabric, finish, frontage, type Textures } from './geometry';
import { foundations } from './solid';
import { facades } from './facades';
import { pass } from './pass';
import { montijo } from './montijo';
import { plazoletas } from './plazoletas';
import { puebla } from './puebla';
import { sanPedro } from './san-pedro';

function release(group: T.Group, common?: T.Texture) {
  group.removeFromParent();
  const materials = new Set<T.Material>(),
    images = new Set<T.Texture>();
  group.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Line || o instanceof T.Points) {
      if (!(o instanceof T.Sprite)) o.geometry.dispose();
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        if (materials.has(mat)) continue;
        materials.add(mat);
        for (const value of Object.values(mat))
          if (value instanceof T.Texture && value !== common) images.add(value);
      }
    }
  });
  for (const texture of images) texture.dispose();
  for (const mat of materials) mat.dispose();
  group.userData.dispose?.();
}
type Patch = { body: T.Mesh; trees?: T.InstancedMesh; detail?: T.Group; dist: number };
function district(scene: T.Scene, ground: Ground, mobile: boolean, textures: Textures, data: Valley) {
  const fixtures = foundations(data, ground);
  const main = finish(textures);
  const root = new T.Group();
  root.name = 'Vegas Bajas';
  const port = pass(main);
  root.add(port.ground);
  scene.add(root);
  let squares: T.Group[] | undefined;
  const list = addresses(data);
  const church = list.find((p) => p.name === 'San Pedro Apóstol')!;
  const places = [montijo, puebla, sanPedro].map((fn, i) => {
    const [x, z] = data.plazas[i].at;
    return {
      x,
      z,
      create: () => {
        const group = fn(mobile, textures.canopy);
        group.position.set(x, 0, z);
        root.add(group);
        return group;
      },
      group: undefined as T.Group | undefined,
    };
  });
  const grove = new T.MeshStandardMaterial({
    map: textures.canopy,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.72,
    alphaTest: 0.32,
  });
  const leaves = crown(
    { x: 1, y: 0, z: 0, w: 1, d: 1, h: 1, foliage: 'orange', surface: 'plant', color: '#838543' },
    mobile,
  );
  const matrix = new T.Matrix4();
  const visible = new Map<number, Patch>();
  function remove(patch: Patch) {
    patch.body.removeFromParent();
    patch.body.geometry.dispose();
    if (patch.trees) {
      patch.trees.removeFromParent();
      patch.trees.dispose();
    }
    if (patch.detail) release(patch.detail);
  }
  let lastX = Infinity,
    lastZ = Infinity,
    settled = false;
  const far = mobile ? 311 : 360,
    near = mobile ? 105 : 145;
  function update(x: number, z: number, elapsed: number) {
    fixtures.focus(x, z);
    root.visible = x > 0;
    for (const entry of places) {
      const show = Math.hypot(entry.x - x, entry.z - z) < far;
      if (show && !entry.group) entry.group = entry.create();
      if (entry.group) {
        entry.group.visible = show;
        if (show) entry.group.userData.tick?.(elapsed, textures.sunset.value);
      }
    }
    if (x > 2150 && x < 4100 && Math.abs(z) < 1900 && !squares) {
      squares = plazoletas(mobile, textures.canopy);
      root.add(...squares);
    }
    for (const g of squares ?? []) {
      g.visible = Math.hypot(g.position.x - x, g.position.z - z) < far;
      if (g.visible) g.userData.tick?.(elapsed, textures.sunset.value);
    }
    if (settled && Math.hypot(x - lastX, z - lastZ) < 6) return;
    lastX = x;
    lastZ = z;
    settled = true;
    const queue: { id: number; dist: number }[] = [];
    for (const p of visible.values()) p.dist = Infinity;
    if (x > 35) {
      for (let i = field(x - far); i <= field(x + far); i++)
        for (let j = field(z - far); j <= field(z + far); j++) {
          const id = sector(i, j);
          if (!data.tiles[id]) continue;
          const dist = Math.hypot((i + 0.5) * cellSize - x, (j + 0.5) * cellSize - z);
          if (dist > far) continue;
          const p = visible.get(id);
          if (p) p.dist = dist;
          if (!p || (!p.detail && dist < near)) queue.push({ id, dist });
        }
    }
    for (const [id, p] of visible) {
      if (p.dist === Infinity) {
        remove(p);
        visible.delete(id);
      } else {
        p.body.castShadow = p.dist < 120;
        if (p.trees) p.trees.castShadow = p.dist < 110;
        if (p.detail && p.dist > near + 24) {
          release(p.detail);
          p.detail = undefined;
        }
      }
    }
    queue.sort((a, b) => a.dist - b.dist);
    const start = performance.now();
    for (const { id, dist } of queue) {
      if (dist > 89 && performance.now() - start > 3.1) {
        settled = false;
        break;
      }
      const block = data.tiles[id];
      let patch = visible.get(id);
      if (!patch) {
        const { body, trees } = fabric(block, main, data.places);
        patch = { body, dist };
        body.castShadow = dist < 120;
        root.add(body);
        if (trees.length) {
          const mesh = new T.InstancedMesh(leaves, grove, trees.length);
          for (let j = 0; j < trees.length; j++) {
            const [tx, tz, w] = trees[j];
            mesh.setMatrixAt(j, matrix.makeScale(w, w * 0.92, w).setPosition(tx, 3.54, tz));
          }
          mesh.castShadow = dist < 110;
          mesh.receiveShadow = true;
          root.add(mesh);
          patch.trees = mesh;
        }
        visible.set(id, patch);
      }
      if (dist < near && !patch.detail) {
        const fronts = frontage(block[0], data);
        patch.detail = fronts.length ? facades(fronts, mobile, textures) : new T.Group();
        root.add(patch.detail);
      }
    }
  }
  const doors = data.places.flatMap((loc, i) => {
    const branch = loc[6],
      p = list[i + 2];
    return branch && p.project
      ? [
          {
            ...branch,
            place: { ...p, project: p.project },
            sin: Math.sin(p.yaw),
            cos: Math.cos(p.yaw),
            reach: Math.hypot(branch.x - p.x, branch.z - p.z) + 1.5,
          },
        ]
      : [];
  });
  function facing({ x, y, z }: { x: number; y: number; z: number }, yaw: number) {
    if (x < 350 || y > 4 || y < -0.5) return;
    let best = Infinity,
      store: (typeof doors)[number]['place'] | undefined;
    for (const door of doors) {
      const a = door.place.yaw - yaw;
      if (Math.cos(a) < 0.46) continue;
      const dx = x - door.x,
        dz = z - door.z;
      const depth = dx * door.sin + dz * door.cos;
      const side = dx * door.cos - dz * door.sin;
      if (depth < 0 || depth > door.reach || Math.abs(side) > door.span * 0.5 + 1.6) continue;
      if (Math.abs(side + depth * Math.tan(a)) > door.span * 0.5 + 0.75) continue;
      const score = Math.abs(side) + depth * 0.44;
      if (score < best) {
        best = score;
        store = door.place;
      }
    }
    return store;
  }
  function street(x: number, z: number): Place {
    let closest = 9.5,
      point: Place | undefined;
    for (let i = 0; i < data.places.length + 2; i++) {
      const d = Math.hypot(x - list[i].x, z - list[i].z);
      if (d < closest) {
        closest = d;
        point = list[i];
      }
    }
    if (point) return point;
    for (const [i, p] of data.plazas.entries())
      if (Math.hypot(x - p.at[0], z - p.at[1]) < 35) return i < 2 ? list[i] : church;
    let best = Infinity,
      name = 'Vega del Guadiana',
      zone = 'Vegas Bajas';
    for (let i = field(x) - 1; i <= field(x) + 1; i++)
      for (let j = field(z) - 1; j <= field(z) + 1; j++) {
        const lanes = data.tiles[sector(i, j)]?.[1];
        if (!lanes) continue;
        for (const [ax, az, bx, bz, , , n, t] of lanes) {
          const dx = bx - ax,
            dz = bz - az;
          const f = T.MathUtils.clamp(
            ((100 * x - ax) * dx + (100 * z - az) * dz) / (dx * dx + dz * dz),
            0,
            1,
          );
          const d = Math.hypot((ax + dx * f) * 0.01 - x, (az + dz * f) * 0.01 - z) + (n < 0 ? 5 : 0);
          if (d < best) {
            best = d;
            name = n < 0 ? (t === 2 ? 'Puente de Levante' : 'Vegas Bajas') : data.names[n];
            zone = towns[t];
          }
        }
      }
    return { x, z, yaw: 0, id: 'vega-aqui', zone, name, hint: 'Montijo y Puebla de la Calzada' };
  }
  return {
    focus: fixtures.focus,
    street,
    facing,
    update,
    dispose() {
      fixtures.dispose();
      for (const p of visible.values()) remove(p);
      for (const e of places) if (e.group) release(e.group, textures.canopy);
      for (const g of squares ?? []) release(g, textures.canopy);
      port.dispose();
      leaves.dispose();
      grove.dispose();
      main.dispose();
      root.removeFromParent();
    },
  };
}
export function extension(scene: T.Scene, ground: Ground, mobile: boolean, textures: Textures) {
  let local: ReturnType<typeof district> | undefined,
    disposed = false,
    loading = false,
    next = 0;
  function request() {
    if (loading || disposed || local || performance.now() < next) return;
    loading = true;
    void getValley()
      .then((data) => {
        if (!disposed && !local) local = district(scene, ground, mobile, textures, data);
      })
      .catch(() => {
        next = performance.now() + 3500;
      })
      .finally(() => {
        loading = false;
      });
  }
  request();
  return {
    facing(at: { x: number; y: number; z: number }, yaw: number) {
      return local?.facing(at, yaw);
    },
    focus(x: number, z: number) {
      const data = valleyReady();
      if (!disposed && !local && data) local = district(scene, ground, mobile, textures, data);
      local?.focus(x, z);
    },
    street(x: number, z: number) {
      return x > 222 ? local?.street(x, z) : undefined;
    },
    update(x: number, z: number, time: number) {
      if (!local) {
        if (x > 130) request();
        return;
      }
      local.update(x, z, time);
    },
    dispose() {
      disposed = true;
      local?.dispose();
    },
  };
}
