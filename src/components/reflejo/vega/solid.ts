import {molinoLevel,molinoFixtures} from './molino-bridge';
import { railFixtures } from './rail-stops';
import { mercados } from './oficinas';
import { puestosSolidos } from './mercadillo';
import { carmenSolids } from './carmen-amigo';
import { aljucen, aljucenSolids } from './aljucen';
import { lintel, porchFixtures, porchFloor, sanAntonio, underPorch } from './paso-san-antonio';
import { murosMontijo } from './montijo-suelo';
import { plazaLift, murosPuebla } from './puebla-suelo';
import { railFixtures as roadsideFixtures, streetPaving } from './aceras';
import { barriers } from './barriers';
import type { Masking } from './masking';
import { bridgeSolids } from './cauces';
import { nivelDeNado } from './ribera';
import { guadianaTrack,trackHeight,trackRails,trackSlab } from './guadiana-paso';
import { cabrillasLevel, cabrillasSlab, cabrillasAbutments } from './cabrillas-lecho';
import { pozoLevel } from './pozoquebrao';
import { colonPaving, colonSolids } from './colon-plano';
import { bazarSolids, aisleFixtures } from './bazar-entrada';
import { salaParcel, salaPorch } from './sala-exterior';
import { solarLevel } from './solares';
import { linderosSolids } from './linderos';
import { montijoSolids } from './montijo';
import { pueblaSolids } from './puebla-calle';
import { palmHeight } from './montijo-palms';
import { mercoguadianaSolids } from './mercoguadiana';
import { gasolineraSolids } from './gasolinera';
import { saludSolids } from './salud';
import { eurosparSolids } from './eurospar';
import { parquesSolids } from './parques';
import { almendroSolids } from './almendro';
import { madronoSolids } from './madrono';
import { ex209Solids } from './ex209';
import { colegiosSolids } from './colegios';
import { crucesSolids } from './cruces-puebla';
import { porcheSolids } from './porches';
import { romanaSolids } from './romana';
import { forecourtShells, stationShells, landmarks, entry as doorway, walls, portals, containsShop, shopFixtures, exposed } from './access';
import { muebles } from './hogar';
import { floorY, soffitDepth } from './hogar-pisos';
import { roofHeight, roofDistance } from './cubiertas';
import { plazaBarbano } from './barbano';
import { civicFixtures, civicFront, civicInterior } from './barbano-civic';
import { breakable, type Plan, type Failure } from './fracture';
import { herradoresLevel, rotondas } from './glorietas';
import { marketPlot, plazaPaving } from './data';
import { insideHall, civicLevel } from './council';
import type { Part } from '../city';
import type { Ground } from '../ground';
import { edge, field, inside, sector, segments, type Valley, type Shell } from './data';
const stone = { color: '#c6b096', surface: 'stone', fixed: true } as const;
const wall = (x: number, z: number, w: number, d: number, h: number, ry: number): Part => ({
  ...stone,
  x,
  z,
  y: h * 0.5,
  w,
  d,
  h,
  ry,
});
export function foundations(data: Valley, ground: Ground, masks?: Masking) {
  const roadside = barriers(ground, masks);
  const masonry: Part[] = [wall(286, 80.8, 129, 0.22, 1.14, 0), wall(286, 93.2, 129, 0.22, 1.14, 0)];
  const [mx, mz] = data.plazas[0].at,
    [px, pz] = data.plazas[1].at;
  const square = plazaPaving(data);
  masonry.push(cabrillasSlab(),...cabrillasAbutments());
  const track=data.tiles[sector(field(4085.525),field(4435.65))]?.[1].some(guadianaTrack);
  if(track)masonry.push(trackSlab(),...trackRails());
  masonry.push({x:2733.475,z:475.85,y:-1.16,w:.26,h:2.38,d:4.21,surface:'stone',color:'#161813',fixed:true});
  const street = streetPaving(data);
  masonry.push(...murosMontijo(mx, mz), ...murosPuebla(px, pz));
  for (const plaza of [...data.plazas, marketPlot, plazaBarbano]) {
    const lift = plaza === data.plazas[1] ? plazaLift : 0;
    for (const [x, z, r, h] of plaza.solids) {
      // The new wrought-iron fence extends beyond the stone basin.
      const radius = plaza === data.plazas[1] && x === px && z === pz ? 4.94 : r;
      masonry.push({ ...wall(x, z, radius * 2, radius * 2, palmHeight(x, z, h) + lift, 0), shape: 'cylinder' });
    }
    for (const [x, z, w, d, h, angle] of plaza.walls) masonry.push(wall(x, z, w, d, h + lift, angle));
  }
  for (const [x, z, r, h] of rotondas)
    masonry.push({ ...wall(x, z, 2 * r, 2 * r, h, 0), shape: 'cylinder' });
  masonry.push(...bridgeSolids(), ...railFixtures(), ...molinoFixtures());
  masonry.push(...mercados.flatMap(puestosSolidos));
  masonry.push(...colonSolids(),...bazarSolids(),...salaParcel());
  masonry.push(...montijoSolids(), ...linderosSolids(), ...parquesSolids(), ...almendroSolids(), ...madronoSolids(), ...romanaSolids());
  masonry.push(...ex209Solids(), ...colegiosSolids());
  masonry.push(...crucesSolids(data));
  masonry.push(...porcheSolids(data));
  masonry.push(...mercoguadianaSolids(), ...gasolineraSolids(), ...saludSolids(), ...eurosparSolids());
  for (const part of pueblaSolids([px, pz])) masonry.push({ ...part, y: part.y + plazaLift });
  masonry.push(...carmenSolids(data));
  const shops = portals(data);
  const clear = roadside.fixtures(masonry);
  const loaded = new Map<number, () => void>();
  type Box = { furnished: boolean; minX: number; maxX: number; minZ: number; maxZ: number; row: Shell };
  const buckets = new Map<number, Box[]>();
  type Wound = { plan: Plan; state: Failure };
  const ruined = new Map<number, Wound>();
  const rebuild = new Map<number, () => void>();
  // Unlike a blast, a thrown body touches just one wall. Track the owner of
  // the exact streamed collider, even at a shared corner or party wall.
  const wallTargets = new WeakMap<Part, { row: Shell; face: number }>();
  type Fixture = Part & { face?: number };
  function nearby(x: number, z: number, r: number) {
    const rows = new Set<Shell>();
    for (let i = field(x - r); i <= field(x + r); i++)
      for (let j = field(z - r); j <= field(z + r); j++) {
        const found = buckets.get(sector(i, j));
        if (found)
          for (const e of found)
            if (
              e.maxX >= x - r &&
              e.minX <= x + r &&
              e.minZ <= z + r &&
              e.maxZ >= z - r &&
              !landmarks.has(e.row[4]) &&
              breakable(e.row)
            )
              rows.add(e.row);
      }
    return rows;
  }
  // Use the same footprint and holes as the floor mesh. Do not lift an
  // adjacent pavement, a shop with its own floor, or a cleared site.
  function homeAt(x: number, z: number) {
    const found = buckets.get(sector(field(x), field(z)));
    if (!found) return;
    for (const e of found) {
      if (!e.furnished || x < e.minX || x > e.maxX || z < e.minZ || z > e.maxZ) continue;
      if (inside(e.row, x, z)) return e.row;
    }
  }
  function paving(x: number, z: number) {
    const crossing = cabrillasLevel(x,z,0);
    if(crossing !== undefined)return crossing;
    const cycle = pozoLevel(x,z);
    if(cycle !== undefined)return cycle;
    const crossingTable=colonPaving(x,z);
    if(crossingTable!==undefined)return crossingTable;
    if(z > -1326.19 && z < -1281.75 && Math.abs(x-3446.2)<4.5) return 0;
    const plaza = square(x, z);
    if (plaza > floorY) return plaza;
    const row = homeAt(x, z);
    if (row) {
      const wound = ruined.get(row[4]);
      if (!wound || wound.state.gone.size < wound.plan.cells.length)
        return sanAntonio(row) && underPorch(x,z) ? porchFloor : floorY;
    }
    if (row || plaza || shops.some((p) => containsShop(p, x, z))) return plaza;
    return herradoresLevel(x,z) ?? solarLevel(x,z) ?? street(x, z);
  }
  function covering(x: number, z: number, solid = false) {
    if (solid && shops.some((p) => containsShop(p, x, z))) return 0;
    const found = buckets.get(sector(field(x), field(z)));
    if (!found) return 0;
    let h = 0;
    for (const entry of found) {
      if (x < entry.minX || x > entry.maxX || z < entry.minZ || z > entry.maxZ) continue;
      const wound = ruined.get(entry.row[4]);
      if (wound && (solid || wound.state.roof)) continue;
      if (solid && (doorway(entry.row) || civicInterior(entry.row[4], x, z))) continue;
      if (inside(entry.row, x, z))
        h = Math.max(h, solid ? entry.row[0] * 0.01 : roofHeight(entry.row, x, z));
    }
    return h;
  }
  function add(id: number, shells: Shell[]) {
    const cleanup: (() => void)[] = [];
    const rails = roadsideFixtures(data.tiles[id][1], data, true);
    if (rails.length) cleanup.push(roadside.fixtures(rails));
    for (const row of shells) {
      if (row[1] === 5 || stationShells.has(row[4]) || forecourtShells.has(row[4])) continue;
      const pieces: Fixture[] = landmarks.has(row[4]) ? civicFixtures(row[4]) : [];
      if (sanAntonio(row)) pieces.push(...porchFixtures());
      if(aljucen(row[4]))pieces.push(...aljucenSolids(row,doorway(row)?.face));
      if (row[4]===7148 || row[4]===7150)pieces.push(...aisleFixtures(row));
      if (row[4]===7150) pieces.push(...salaPorch());
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      segments(row, (a, b) => {
        if (!civicFront(row[4], a))
          walls(row, a, b, (x, z, u, v, base, top) => {
            const w = Math.hypot(u - x, v - z);
            if (w > 0.014)
              pieces.push({
                ...wall(
                  (x + u) * 0.5,
                  (z + v) * 0.5,
                  w + 0.036,
                  0.158,
                  top - base,
                  Math.atan2(v - z, x - u),
                ),
                y: (top + base) * 0.5,
                face: a,
              });
          });
        const sx = row[6][2 * a] * 0.01,
          sz = row[6][2 * a + 1] * 0.01;
        minX = Math.min(minX, sx);
        maxX = Math.max(maxX, sx);
        minZ = Math.min(minZ, sz);
        maxZ = Math.max(maxZ, sz);
      });
      if (row[8].some(([, index]) => data.places[index]?.[0].startsWith('Ermita de'))) {
        const j = row[8][0][0],
          f = edge(row, j, (j + 1) % row[5][0]);
        pieces.push(
          wall(f.x + Math.sin(f.yaw) * 3.55, f.z + Math.cos(f.yaw) * 3.55, 5.31, 0.36, 7.3, f.yaw),
        );
        const c = Math.cos(f.yaw),
          s = Math.sin(f.yaw);
        for (const side of [-1, 1])
          for (const [a, d, r, h] of [
            [6.45 * side, 7.6, 0.25, 5.6],
            [4.31 * side, 5.61, 0.078, 3.81],
          ]) {
            pieces.push({
              ...wall(f.x + c * a + s * d, f.z - s * a + c * d, 2 * r, 2 * r, h, 0),
              shape: 'cylinder',
            });
          }
      }
      if (row[8].some(([, index]) => data.places[index]?.[0] === 'Teatro Nuevo Calderón')) {
        const f = edge(row, row[8][0][0], (row[8][0][0] + 1) % row[5][0]);
        const c = Math.cos(f.yaw),
          s = Math.sin(f.yaw);
        for (const a of [-7.94, 7.94])
          pieces.push(wall(f.x + c * a + s * 0.89, f.z - s * a + c * 0.89, 3.56, 1.78, 9.43, f.yaw));
        for (const a of [-5.64, -1.88, 1.88, 5.64])
          pieces.push({
            ...wall(f.x + c * a + s * 2.62, f.z - s * a + c * 2.62, 0.6, 0.6, 9.5, 0),
            shape: 'cylinder',
          });
        pieces.push(wall(f.x + c * 5.2 + s * 1.05, f.z - s * 5.2 + c * 1.05, 5.84, 2, 1.81, f.yaw));
      }
      const shop = shops.find((p) => p.id === row[4]);
      if (shop) pieces.push(...shopFixtures(shop));
      const editable = !landmarks.has(row[4]) && breakable(row);
      if (editable) for (const p of pieces) p.group = 'vega-casa';
      let removeParts: (() => void) | undefined;
      const refresh = () => {
        removeParts?.();
        const wound = ruined.get(row[4]);
        const active: Fixture[] = wound
            ? [
                ...wound.plan.cells
                  .filter((c) => !wound.state.gone.has(c.key))
                  .flatMap((c) => exposed(row, c)),
                ...muebles(wound.plan, wound.state, data),
                ...(sanAntonio(row) ? porchFixtures(wound.plan.cells.filter(c=>wound.state.gone.has(c.key))) : []),
                ...(aljucen(row[4])?aljucenSolids(row,doorway(row)?.face,
                  wound.plan.cells.filter(c=>wound.state.gone.has(c.key))):[]),
              ]
            : pieces;
        const drop = ground.fixtures(active);
        if (editable) for (const part of active) {
          if (part.face !== undefined) wallTargets.set(part, { row, face: part.face });
        }
        removeParts = () => {
          drop();
          for (const part of active) wallTargets.delete(part);
        };
      };
      refresh();
      if (editable) rebuild.set(row[4], refresh);
      cleanup.push(() => {
        rebuild.delete(row[4]);
        removeParts?.();
      });
      const box = { minX, maxX, minZ, maxZ, row, furnished: editable && !!doorway(row) };
      for (let i = field(minX); i <= field(maxX); i++)
        for (let j = field(minZ); j <= field(maxZ); j++) {
          const key = sector(i, j),
            bucket = buckets.get(key) ?? [];
          if (!bucket.length) buckets.set(key, bucket);
          bucket.push(box);
          cleanup.push(() => {
            bucket.splice(bucket.indexOf(box), 1);
            if (!bucket.length) buckets.delete(key);
          });
        }
    }
    loaded.set(id, () => {
      for (const drop of cleanup) drop();
    });
  }
  let x0 = NaN,
    z0 = NaN;
  function focus(x: number, z: number) {
    const cx = field(x),
      cz = field(z);
    if (cx === x0 && cz === z0) return;
    x0 = cx;
    z0 = cz;
    const keep = new Set<number>();
    if (x > 168)
      for (let i = cx - 2; i <= cx + 2; i++)
        for (let j = cz - 2; j <= cz + 2; j++) {
          const id = sector(i, j),
            shells = data.tiles[id]?.[0];
          if (!shells || (!shells.length && !data.tiles[id][1].length)) continue;
          keep.add(id);
          if (!loaded.has(id)) add(id, shells);
        }
    for (const [key, remove] of loaded)
      if (!keep.has(key)) {
        remove();
        loaded.delete(key);
      }
  }
  let canopyVersion=0;
  ground.extension = {
    canopy:(x,z)=>covering(x,z),
    get canopyVersion(){return canopyVersion},
    paving,
    water:nivelDeNado,
    blocked(x, z, y) {
      if(y < 0 && cabrillasLevel(x,z,y) !== undefined)return false;
      if(y < 0 && nivelDeNado(x,z) !== undefined)return false;
      if (insideHall(x, z, y)) return false;
      return covering(x, z, true) > y + 0.006;
    },
    ceiling(x, z, y) {
      const row = homeAt(x, z);
      if (!row || ruined.get(row[4])?.state.roof) return Infinity;
      const h = row[0] * 0.01;
      if (y >= h - 0.18 && y >= roofHeight(row, x, z) - 0.18) return Infinity;
      if (sanAntonio(row) && underPorch(x,z)) return lintel;
      return h - soffitDepth;
    },
    roofRay(from, dir, limit) {
      if (from.y < -0.5 || (dir.y <= 0 && from.y < 1.6)) return limit;
      const max =
        Math.abs(dir.y) < 0.0001
          ? limit
          : Math.min(limit, Math.abs((dir.y > 0 ? 75 - from.y : from.y) / dir.y));
      const x = from.x + dir.x * max,
        z = from.z + dir.z * max;
      const x0 = Math.min(from.x, x),
        x1 = Math.max(from.x, x);
      const z0 = Math.min(from.z, z),
        z1 = Math.max(from.z, z);
      let nearest = limit;
      for (let i = field(x0); i <= field(x1); i++)
        for (let j = field(z0); j <= field(z1); j++) {
          const entries = buckets.get(sector(i, j));
          if (!entries) continue;
          for (const e of entries) {
            if (
              e.maxX < x0 ||
              e.minX > x1 ||
              e.maxZ < z0 ||
              e.minZ > z1 ||
              !breakable(e.row) ||
              ruined.get(e.row[4])?.state.roof
            )
              continue;
            if (sanAntonio(e.row) && dir.y > .0001) {
              const t = (lintel-from.y)/dir.y;
              if (t>0 && t<nearest && underPorch(from.x+t*dir.x,from.z+t*dir.z)) nearest=t;
            }
            const h = e.row[0] * 0.01;
            const end = from.y + nearest * dir.y;
            if (Math.max(from.y, end) < h - soffitDepth || Math.min(from.y, end) > h + 2.03) continue;
            nearest = roofDistance(e.row, from, dir, nearest);
          }
        }
      return nearest;
    },
    roof(x, z, y) {
      if(track){
        const path=trackHeight(x,z,y);
        if(path!==undefined)return path;
      }
      const crossing = cabrillasLevel(x,z,y);
      // The skewed deck remains a separate walking surface above the stream.
      if(crossing !== undefined&&crossing>=0)return crossing;
      const water=nivelDeNado(x,z);
      if(water!==undefined)return water-.66;
      if(crossing !== undefined)return crossing;
      const overpass=molinoLevel(x,z,y);
      if(overpass!==undefined)return overpass;
      if (insideHall(x, z, y)) return civicLevel;
      if (y < 1.6) return paving(x, z);
      const h = covering(x, z);
      return h > 0 && y >= h - 0.18 ? h : paving(x, z);
    },
  };
  return {
    nearby,
    wallTarget: (part: Part) => wallTargets.get(part),
    roadside,
    change(id: number, wound?: Wound) {
      if (wound) ruined.set(id, wound);
      else ruined.delete(id);
      canopyVersion++;
      rebuild.get(id)?.();
    },
    focus,
    dispose() {
      ground.extension = undefined;
      clear();
      for (const drop of loaded.values()) drop();
      loaded.clear();
      buckets.clear();
      ruined.clear();
      rebuild.clear();
    },
  };
}
