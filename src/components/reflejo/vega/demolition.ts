import { landmarks, entry, portals, containsShop, exposed } from './access';
import { golpesMuebles } from './hogar';
import { Vector3 } from 'three';
import { FIRST_HOUSE } from '../network/wire';
import { failure, holes, lots, partition, rangeSq } from './fracture';
import type { Part } from '../city';
import type { Scar, Dust, ruins } from './remains';
import type { Valley, Shell } from './data';
import type { Masking } from './masking';
import type { foundations } from './solid';

const { min, max } = Math;
export function demolition(
  data: Valley,
  fixtures: ReturnType<typeof foundations>,
  masks: Masking,
  view: ReturnType<typeof ruins>,
  reflect?: (id:number, scar?:Scar)=>void,
) {
  const index = lots(data);
  const stores = portals(data);
  const bare = { roof: false, gone: new Set<number>(), tiltX: 0, tiltZ: 0 };
  const scars = new Map<number, Scar>();
  const tiles = new Map<number, Set<number>>();
  const loaded = new Set<number>();
  let emit: Dust | undefined;
  function change(row: Shell, hits: Set<number>, point?: Vector3) {
    const id = row[4],
      tile = index.tiles[id];
    const prior = scars.get(id);
    if (!hits.size) {
      if (!prior) return;
      fixtures.change(id);
      masks.set(id, false);
      scars.delete(id);
      reflect?.(id);
      tiles.get(tile)?.delete(id);
      view.remove(id);
      return;
    }
    const plan = prior?.plan ?? partition(row, index.starts[id]);
    const state = failure(plan, hits);
    const scar = { plan, state, hits };
    masks.set(id, true);
    scars.set(id, scar);
    reflect?.(id,scar);
    fixtures.change(id, scar);
    if (!tiles.has(tile)) tiles.set(tile, new Set());
    tiles.get(tile)!.add(id);
    if (loaded.has(tile)) view.render(scar, prior?.state, point, emit);
  }
  function mount(tile: number) {
    loaded.add(tile);
    tiles.get(tile)?.forEach((id) => view.render(scars.get(id)!));
  }
  function unload(tile: number) {
    loaded.delete(tile);
    tiles.get(tile)?.forEach((id) => view.remove(id));
  }
  function damage(point: Vector3, radius: number, energy: number, collision = false) {
    if (point.x < 350 || point.y < -0.4 || !Number.isFinite(radius + energy + point.x + point.y + point.z))
      return [];
    const result: number[] = [];
    const reach = min(16, max(0.1, radius));
    for (const row of fixtures.nearby(point.x, point.z, max(2.5, reach * 1.35))) {
      const id = row[4],
        old = scars.get(id);
      const plan = old?.plan ?? partition(row, index.starts[id]);
      const hits = new Set(old?.hits);
      const add = [
        ...new Set([
          ...holes(plan, point, reach, energy, collision, hits),
          ...(old || entry(row) ? golpesMuebles(plan, old?.state ?? bare, data, point, reach) : []),
          ...(!old &&
          point.y < 3 &&
          stores.some((shop) => shop.id === id && containsShop(shop, point.x, point.z))
            ? [
                plan.base.reduce((a, b) =>
                  Math.hypot(a.x - point.x, a.z - point.z) < Math.hypot(b.x - point.x, b.z - point.z)
                    ? a
                    : b,
                ).key,
              ]
            : []),
        ]),
      ].filter((k) => (k === plan.first ? !old?.state.roof : !old?.state.gone.has(k)));
      if (!add.length) continue;
      for (const k of add) {
        hits.add(k);
        result.push(k);
      }
      change(row, hits, point);
    }
    return result;
  }
  function strike(part: Part, point: Vector3, radius: number, energy: number) {
    const target = fixtures.wallTarget(part);
    if (!target || radius <= 0 || energy <= 0 ||
      !Number.isFinite(point.x + point.y + point.z + radius + energy)) return [];
    const { row, face } = target;
    const old = scars.get(row[4]);
    const plan = old?.plan ?? partition(row, index.starts[row[4]]);
    // Measure against solid jambs and lintels, never the gap of an open
    // doorway. Only a genuine loss of support can take the roof down.
    const reach = min(1.16, max(.15, radius * (.46 + min(1, energy) * .28)));
    const ids: number[] = [];
    for (const cell of plan.cells) {
      if (cell.face !== face || old?.state.gone.has(cell.key)) continue;
      if (exposed(row, cell).some(p => rangeSq(p, point) <= reach * reach)) ids.push(cell.key);
    }
    if (ids.length) change(row, new Set([...(old?.hits ?? []), ...ids]), point);
    return ids;
  }
  function sync(damage: ReadonlySet<number>, quiet: boolean) {
    const requests = new Map<Shell, Set<number>>();
    for (const key of damage) {
      if (key < FIRST_HOUSE) continue;
      const row = index.find(key);
      if (!row || landmarks.has(row[4])) continue;
      if (!requests.has(row)) requests.set(row, new Set());
      requests.get(row)!.add(key);
    }
    for (const scar of scars.values()) if (!requests.has(scar.plan.row)) change(scar.plan.row, new Set());
    for (const [row, keys] of requests) {
      const old = scars.get(row[4]);
      const key = Array.from(keys).find((k) => !old?.hits.has(k));
      if (key === undefined && keys.size === old?.hits.size) continue;
      let at: Vector3 | undefined;
      if (!quiet && key !== undefined && loaded.has(index.tiles[row[4]])) {
        const plan = old?.plan ?? partition(row, index.starts[row[4]]);
        const panel = plan.cells[key - plan.first - 1];
        at = panel ? new Vector3(panel.x, panel.y, panel.z) : new Vector3(plan.cx, row[0] * 0.01, plan.cz);
      }
      change(row, keys, at);
    }
  }
  function restore(from: Vector3, dir: Vector3, limit = 68, radius = 1.6) {
    if (from.x < 350 || from.y < -0.5) return [];
    let chosen: Shell | undefined,
      score = Infinity;
    const p = new Vector3();
    for (const { plan, state } of scars.values()) {
      if (!loaded.has(index.tiles[plan.row[4]])) continue;
      function consider(x: number, y: number, z: number, span: number) {
        p.set(x, y, z).sub(from);
        const along = p.dot(dir),
          d = p.lengthSq();
        const offset = Math.sqrt(max(0, d - along * along));
        if (d > (limit + 1) ** 2 || (along < -0.4 && d > 9)) return;
        if (offset > span && d > 9) return;
        const weight = offset + Math.sqrt(d) * 0.077;
        if (weight < score) {
          score = weight;
          chosen = plan.row;
        }
      }
      if (state.roof) consider(plan.cx, plan.row[0] * 0.01, plan.cz, Math.sqrt(plan.area) * 0.51 + radius);
      for (const c of plan.cells)
        if (state.gone.has(c.key)) {
          consider(c.x, c.y, c.z, radius);
          if (c.level) consider(c.x, 0.2, c.z, radius);
        }
    }
    if (!chosen) return [];
    const ids = [...scars.get(chosen[4])!.hits];
    change(chosen, new Set());
    return ids;
  }
  return {
    index,
    // Snapshot identity is a repair token. Newly destroyed panels replace
    // the scar, so stale work orders can never erase a later impact.
    sites(x:number,z:number,radius:number) {
      const nearby: Scar[]=[];
      if (scars.size) for(const row of fixtures.nearby(x,z,radius)){
        const scar=scars.get(row[4]);
        if(scar && loaded.has(index.tiles[row[4]]))nearby.push(scar);
      }
      return nearby;
    },
    current(scar:Scar) {
      const id=scar.plan.row[4];
      return scars.get(id)===scar && loaded.has(index.tiles[id]);
    },
    rebuild(scar:Scar) {
      const id=scar.plan.row[4];
      if(scars.get(id)!==scar || !loaded.has(index.tiles[id]))return false;
      change(scar.plan.row,new Set());
      return true;
    },
    mount,
    unload,
    damage,
    strike,
    sync,
    restore,
    listen(fn: Dust) {
      emit = fn;
    },
    update: view.update,
    dispose: view.dispose,
  };
}
