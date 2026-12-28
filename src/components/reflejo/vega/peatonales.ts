import type { Lane, Valley } from './data';

// Keep the surveyed row for barriers and other persistent objects. A
// change of paving must never renumber the damage slots of a later street.
const originals = new WeakMap<Lane, Lane>();
export const originalLane = (lane: Lane) => originals.get(lane) ?? lane;

// Directed chains of existing IGN vertices, in cm after replanteo. The OSM
// way numbers document the classification (© OpenStreetMap contributors,
// ODbL). Only the matching axes checked against PNOA-MA are walks. In
// particular, adjoining access roads often carry exactly the same name.
const walks = new Map<string, number[][]>([
  // Montijo. Miguel Hernández, 357058074.
  ['Calle Poeta Miguel Hernández', [
    [340514,-104656,339759,-107151,339004,-109647,338120,-112568,337241,-115536,
      336363,-118505,335484,-121473,334736,-124019,333988,-126565],
  ]],
  // Interior paths between the blocks, 357331430, 357331433, 357331436.
  ['Calle Lepanto', [[437835,-37100,435242,-37548,432648,-37997]]],
  ['Calle Palafox', [[437614,-35606,434992,-36004,432369,-36401]]],
  ['Calle Santa Eulalia', [[437328,-33633,440658,-31926,443987,-30220]]],
  // La Concha at Antonio Rodas. The continuous kerb, no-entry disc and
  // paved court are visible in M06 and PNOA. OSM 357984632 carries the
  // name farther west. Keep both approaches beyond the first junction.
  ['Calle la Concha', [[364746,-42793,361262,-41957]]],
  // Plaza Constitución, 1078147547 and 1078147548. Keep its fitted floor.
  ['Calle Castelar', [[345873,-73908,345704,-75059]]],
  ['Plaza Constitución', [
    [345704,-75059,345239,-77268,345193,-77367],
    [344164,-75896,343992,-76169,345193,-77367],
  ]],
  ['Calle Teide', [[344164,-75896,342297,-73926]]],
  // Garden and sports ground walks, 1078299715, 1078299716 and 1078299723.
  ['Modesto Cabezas de la Riva', [
    [369540,-34252,370477,-30566,371520,-26789,372805,-23012,373547,-19851,374290,-16690,375032,-13529],
    [371175,-22625,370133,-26385,369092,-30145,368050,-33905],
  ]],
  ['Pedro Grajera', [[380714,-24874,379751,-28510,378788,-32146,377825,-35782]]],
  // Puebla. Luna, 654070480, and the east-west link at La Ermita, 653967279.
  // IGN names the latter after the highway that continues north and south.
  ['Luna', [[226303,96094,227895,96263,230008,96375,233194,96404,236380,96432]]],
  ['Carretera Puebla A Lobón', [[288574,133557,291543,133565,294511,133573,297480,133581]]],
]);

// The minimap drops collinear vertices and rounds half-decimetres either
// way. Require both ends of each edge to belong to one continuous walk.
function onWalk(chains: number[][], xy: number[], offset: number, unit: 1 | 10) {
  const x = xy[offset] * unit, z = xy[offset+1] * unit;
  const u = xy[offset+2] * unit, v = xy[offset+3] * unit;
  const tolerance = unit === 10 ? 5 : 0;
  for (const path of chains) {
    for (let i = 0; i + 2 < path.length; i += 2) {
      if (Math.abs(path[i] - x) > tolerance || Math.abs(path[i+1] - z) > tolerance) continue;
      const end = unit === 10 ? path.length : i + 4;
      for (let j = i + 2; j < end; j += 2)
        if (Math.abs(path[j] - u) <= tolerance && Math.abs(path[j+1] - v) <= tolerance) return true;
    }
  }
  return false;
}

export function pedestrianStreets(data: Valley) {
  // The tile dictionary is already a copy. Clone only the affected rows so
  // the survey used for furniture hashes keeps its original lane classes.
  for (const [id, [plots, lanes]] of Object.entries(data.tiles)) {
    let updated: Lane[] | undefined;
    for (let j = 0; j < lanes.length; j++) {
      const row = lanes[j];
      if (row[5] !== 0) continue;
      const chains = walks.get(data.names[row[6]]);
      if (!chains || !onWalk(chains, row, 0, 1)) continue;
      const walk = row.slice() as Lane;
      walk[5] = 2;
      originals.set(walk, row);
      updated ??= lanes.slice();
      updated[j] = walk;
    }
    if (updated) data.tiles[+id] = [plots, updated];
  }

  // Split a mixed polyline only at an existing vertex. Routing, emergency
  // traffic and both maps now see the same classes without moving a node.
  const network: Valley['network'] = [];
  for (const line of data.network) {
    const [town, name, kind, xy] = line;
    const chains = kind === 0 && walks.get(data.names[name]);
    if (!chains || xy.length < 4) {
      network.push(line);
      continue;
    }
    let start = 0, current = onWalk(chains, xy, 0, 10) ? 2 : kind;
    for (let j = 2; j < xy.length; j += 2) {
      const next = j + 2 === xy.length ? -1 : onWalk(chains, xy, j, 10) ? 2 : kind;
      if (next === current) continue;
      network.push([town, name, current, xy.slice(start, j + 2)]);
      start = j;
      current = next;
    }
  }
  data.network = network;
}
