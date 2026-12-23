import { type Design, type Kind, addToPlan, placeObject, keyFor, fixedEntry } from './plan';
export function furnishSample(plan: Design) {
  const layout: [Kind, number, number, number?][] = [
    ['bed', 1.33, 5.45],
    ['side', 2.69, 4.55],
    ['cabinet', 3.47, 6.6, 18],
    ['sink', 4.5, 4.44],
    ['wc', 6.39, 4.61],
    ['shower', 6.36, 7.34],
    ['fridge', 7.6, 4.55],
    ['kitchen', 8.96, 4.54],
    ['range', 9.42, 5.51, 18],
    ['table', 8.6, 6.74],
    ['sofa', 2, 11.31, 12],
    ['rug', 2, 9.98],
    ['low', 2, 9.98],
    ['tv', 1.12, 8.43],
    ['lamp', 3.76, 11.32],
    ['desk', 8.3, 11.45, 12],
    ['lounge', 2.2, 1.15],
    ['palm', 4.65, 1],
    ['pool', 8, 1.8],
    ['canopy', 2.3, 2],
    ['bbq', 11, 2],
    ['dog', 4, 9],
    ['cat', 7, 10],
    ['cavy', 3.32, 7.4],
    ['pendant', 8.6, 6.74],
    ['bench', 11.52, 4.55],
    ['tool', 13.22, 4.55],
    ['basket', 8.9, 8.65],
    ['bowl', 8.05, 8.65],
    ['garden', 12.22, 2],
  ];
  for (const [kind, x, z, a] of layout) {
    const issue = addToPlan(plan, placeObject(plan, kind, x, z, a));
    if (issue) return issue;
  }
  return '';
}
export const tools = {
  wall: 'Tabique',
  door: 'Puerta abierta',
  window: 'Ventana',
  glass: 'Ventanales',
  arch: 'Arco',
  remove: 'Demoler',
  paint: 'Pared',
  tile: 'Suelo',
  ceiling: 'Techo',
};
export type Tool = keyof typeof tools;
export function applyBrush(p: Design, tool: Tool, color: number, x: number, z: number) {
  if (tool === 'ceiling') {
    p.ceiling = color;
    return '';
  }
  if (tool === 'tile') {
    if (x >= 0 && x < 18 && z >= 0 && z < 12) p.tiles[Math.floor(z) * 18 + Math.floor(x)] = color;
    return '';
  }
  const v = Math.abs(x - Math.round(x)) < Math.abs(z - Math.round(z));
  const a = v ? Math.round(x) : Math.floor(x),
    b = v ? Math.floor(z) : Math.round(z);
  if (a < 0 || b < 4 || a > (v ? 18 : 17) || b > (v ? 11 : 12))
    return 'Elige una línea dentro de la vivienda o el garaje';
  if (fixedEntry(a, b, v)) return 'Este paso debe quedar libre';
  const key = keyFor(a, b, v);
  if (tool === 'remove') delete p.walls[key];
  else if (tool === 'paint') {
    if (!p.walls[key]) return 'Toca la pared que quieras pintar';
    p.walls[key].color = color;
  } else p.walls[key] = { kind: tool, color };
  return '';
}
