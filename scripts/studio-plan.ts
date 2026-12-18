/** Adapt a local OpenStreetMap extract, never editing its source or publishing contributor records.
 * Input: OSM map.json covering -6.63732,38.88610,-6.61367,38.90563.
 * Derived geography under ODbL 1.0, © OpenStreetMap contributors.
 */
import fs from 'node:fs';
import { STUDIO_POINT } from '../src/lib/studio-location';
const elements = JSON.parse(fs.readFileSync('.local/pueblo-bbox.json', 'utf8')).elements as {
  type: string;
  id: number;
  nodes?: number[];
  tags?: Record<string, string>;
  lat: number;
  lon: number;
}[];
const nodes = new Map(elements.filter((r) => r.type === 'node').map((n) => [n.id, n]));
const view = 900;
type Point = [number, number];
const round = (n: number) => Math.round(n * 10) / 10;
const layers: Record<string, string[]> = {
  field: [],
  trees: [],
  water: [],
  houses: [],
  civic: [],
  track: [],
  street: [],
  large: [],
  main: [],
  focus: [],
};
const drawings: Record<string, string> = {
  field: 'fill="#11232b"',
  trees: 'fill="#163935" stroke="#1b4941" stroke-width="1"',
  water: 'fill="#123848"',
  houses: 'fill="#1b2c39" stroke="#293b48" stroke-width=".7"',
  civic: 'fill="#294252" stroke="#53788e" stroke-width="1"',
  track: 'fill="none" stroke="#233d4a" stroke-width="1.6" stroke-dasharray="3,3"',
  street: 'fill="none" stroke="#314856" stroke-width="4.3"',
  large: 'fill="none" stroke="#466371" stroke-width="7.5"',
  main: 'fill="none" stroke="#69869a" stroke-width="9"',
  focus: 'fill="none" stroke="#67d5e5" stroke-width="5.6"',
};
const names: Record<string, { path: Point[]; main: boolean }[]> = {};
for (const way of elements) {
  if (way.type !== 'way' || !way.tags || !way.nodes) continue;
  const t = way.tags;
  const path = way.nodes.map((id) => {
    const n = nodes.get(id)!;
    return [round((n.lon - STUDIO_POINT[1]) * 86660), round((STUDIO_POINT[0] - n.lat) * 111194)] as Point;
  });
  if (path.length < 2 || path.every((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])) > view)) continue;
  const route = t.highway;
  let layer = '';
  const closed = way.nodes.at(0) === way.nodes.at(-1);
  if (closed && t.natural === 'water') layer = 'water';
  else if (closed && (t.leisure || t.landuse === 'grass' || t.natural === 'scrub')) layer = 'trees';
  else if (closed && ['farmland', 'orchard'].includes(t.landuse)) layer = 'field';
  else if (closed && t.amenity) layer = 'civic';
  else if (closed && t.building) layer = 'houses';
  else if (route) {
    layer = ['primary', 'secondary'].includes(route)
      ? 'main'
      : route === 'tertiary'
        ? 'large'
        : ['footway', 'path', 'track', 'service', 'cycleway'].includes(route)
          ? 'track'
          : 'street';
    if (t.name === 'Calle Puente') layer = 'focus';
    if (t.name && layer !== 'track' && !closed)
      (names[t.name] ??= []).push({ path, main: layer === 'main' || layer === 'large' });
  }
  if (!layer) continue;
  const svgPath = 'M' + path.map((p) => p.join(',')).join(' ') + (closed ? 'Z' : '');
  layers[layer].push(svgPath);
}
const credit = '© OpenStreetMap contributors, ODbL 1.0 · https://www.openstreetmap.org/copyright';
const xml =
  '<svg xmlns="http://www.w3.org/2000/svg" width="3600" height="3600" viewBox="-900 -900 1800 1800" stroke-linejoin="round" stroke-linecap="round">\n<title>Puebla de la Calzada, Badajoz</title>\n<desc>' +
  credit +
  '</desc>\n<rect x="-900" y="-900" width="1800" height="1800" fill="#10212c"/>\n' +
  Object.entries(layers)
    .map(
      ([id, paths]) =>
        '<g id="' +
        id +
        '" ' +
        drawings[id] +
        '>' +
        paths.map((d) => '<path d="' + d + '"/>').join('') +
        '</g>',
    )
    .join('\n') +
  '\n</svg>\n';
fs.writeFileSync('public/estudio/puebla.svg', xml);
const labels: { name: string; x: number; y: number; angle: number; length: number; rank: number }[] = [];
for (const [raw, lines] of Object.entries(names)) {
  const name = raw
    .replace(/^Calle /, 'C. ')
    .replace(/^Avenida /, 'Av. ')
    .replace(/^Carretera de Badajoz a Mérida por Montijo/, 'Ctra. de Badajoz');
  if (!/^[a-záéíóúüñ0-9 .ªº-]+$/i.test(name) || name === 'C. Puente') continue;
  let best: { length: number; start: Point; end: Point; main: boolean } | undefined;
  for (const { path, main } of lines) {
    for (const [a, start] of path.entries())
      for (let b = a + 1; b < path.length; b++) {
        const end = path[b],
          dx = end[0] - start[0],
          dy = end[1] - start[1],
          length = Math.hypot(dx, dy);
        if (length < 36 || (best && length < best.length)) continue;
        if (
          path
            .slice(a, b)
            .some(([x, y]) => Math.abs(dx * (y - start[1]) - dy * (x - start[0])) / length > 6.7)
        )
          continue;
        best = { length, start, end, main };
      }
  }
  if (!best) continue;
  const { start, end, length, main } = best;
  let angle = (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle < -90) angle += 180;
  labels.push({
    name,
    x: round((end[0] + start[0]) / 2),
    y: round((end[1] + start[1]) / 2),
    angle: Math.round(angle),
    rank: main ? 1 : 0,
    length: round(length),
  });
}
labels.sort((a, b) => b.rank - a.rank || b.length - a.length);
fs.writeFileSync('public/estudio/puebla.json', JSON.stringify({ credit, labels }) + '\n');
console.log(labels.length, 'rotulos', Object.values(layers).flat().length, 'trazados');
