import { cafes, taberna } from './hosteleria';
import { oficinaDe, interiorOficina } from './oficinas-modelos';
import { chinaHao, donoso } from './bazar-interior';
import { frontage } from './geometry';
import type * as T from 'three';
import type { Valley, Shell } from './data';
import { inside } from './data';
import { entry } from './access';
import { partition, type Plan, type Failure, type lots } from './fracture';
import type { foundations } from './solid';
import type { Masking } from './masking';
import type { Ground } from '../ground';
import { Batch } from './geometry';
import { flooring } from './remains';
import { hogar, muebles } from './hogar';
import { soffit } from './reveal';

const untouched: Failure = { roof: false, gone: new Set<number>(), tiltX: 0, tiltZ: 0 };
type Active = { plan: Plan; mesh: T.Mesh; full: boolean; clear?: () => void; bar?: T.Group };
export function dwellings(
  root: T.Group,
  ground: Ground,
  data: Valley,
  main: T.Material,
  mobile: boolean,
  fixtures: ReturnType<typeof foundations>,
  index: ReturnType<typeof lots>,
  masks: Masking,
) {
  const active = new Map<Shell, Active>();
  let prevX = Infinity,
    prevZ = Infinity,
    version = -1;
  function drop(row: Shell) {
    const room = active.get(row);
    if (!room) return;
    room.clear?.();
    if (room.bar) {
      room.bar.traverse((obj) => {
        if (!('isMesh' in obj)) return;
        const mesh = obj as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
        mesh.geometry.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      });
      room.bar.removeFromParent();
    }
    room.mesh.geometry.dispose();
    room.mesh.removeFromParent();
    active.delete(row);
  }
  function update(x: number, z: number) {
    if (version === masks.version && Math.hypot(x - prevX, z - prevZ) < 1.7) return;
    version = masks.version;
    prevX = x;
    prevZ = z;
    const near = fixtures.nearby(x, z, mobile ? 17 : 24);
    for (const [row] of active) if (!near.has(row) || masks.has(row[4])) drop(row);
    const queue: { row: Shell; dist: number; full: boolean }[] = [];
    for (const row of near) {
      const door = entry(row);
      if (!door || masks.has(row[4])) continue;
      const dist = inside(row, x, z) ? 0 : Math.hypot(x - door.x, z - door.z);
      if (dist > (mobile ? 17 : 24)) {
        drop(row);
        continue;
      }
      const live = active.get(row);
      const full = dist < (live?.full ? 12 : 9) || row[4]===donoso || !!oficinaDe(row[4]) || cafes.some((p) => p.id === row[4]);
      if (live?.full !== full) queue.push({ row, dist, full });
    }
    queue.sort((a, b) => a.dist - b.dist);
    const before = performance.now();
    for (const { row, dist, full } of queue) {
      if (dist > 5 && performance.now() - before > 2.8) {
        version = -1;
        break;
      }
      const plan = active.get(row)?.plan ?? partition(row, index.starts[row[4]]);
      drop(row);
      const b = new Batch();
      flooring(b, row, false);
      soffit(b, plan);
      const cafe = cafes.find((p) => p.id === row[4]);
      const shop = row[4] === donoso;
      const office = oficinaDe(row[4]);
      const face = (cafe || shop || office) && frontage([row], data).find((f) => f.edgeId === (shop ? 4 : office?.face ?? cafe?.face));
      const business = face ? (office ? interiorOficina(face, office, mobile)
        : shop ? chinaHao(face,mobile) : taberna(face, mobile)) : undefined;
      if (business) root.add(business.group);
      if (!business || shop) hogar(plan, untouched, mobile, data, b, !full);
      const mesh = b.build(main);
      mesh.name = 'Vivienda · ' + row[4];
      mesh.castShadow = false;
      root.add(mesh);
      const clear = full ? ground.fixtures(business && !shop ? business.parts :
        muebles(plan, untouched, data).concat(business?.parts ?? [])) : undefined;
      active.set(row, { plan, mesh, full, clear, bar: business?.group });
    }
  }
  return {
    update,
    dispose() {
      for (const row of active.keys()) drop(row);
    },
  };
}
