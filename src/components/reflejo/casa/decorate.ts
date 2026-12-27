import {
  type Design,
  type Kind,
  addToPlan,
  placeObject,
  keyFor,
  fixedEntry,
  floorCell,
  opening,
  suite,
} from './plan';
/** Only move the two tools from the previous furnished preset. The edit
 * remains undoable and the normal validation runs before it can be saved. */
export function extendHome(plan: Design) {
  const next = structuredClone(plan);
  if (next.upper) return next;
  next.upper = suite();
  for (const item of next.objects) {
    if (item.angle !== 0 || item.z !== 4.55) continue;
    if (item.kind === 'bench' && item.x === 11.52) Object.assign(item, { x: 10.45, z: 4.97, angle: 6 });
    else if (item.kind === 'tool' && item.x === 13.22) Object.assign(item, { x: 10.42, z: 6.54, angle: 6 });
  }
  return next;
}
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
    ['bench', 10.45, 4.97, 6],
    ['tool', 10.42, 6.54, 6],
    ['basket', 8.9, 8.65],
    ['bowl', 8.05, 8.65],
    ['garden', 12.22, 2],
  ];
  for (const [kind, x, z, a] of layout) {
    const issue = addToPlan(plan, placeObject(plan, kind, x, z, a));
    if (issue) return issue;
  }
  return plan.upper ? furnishSuite(plan) : '';
}
export function furnishSuite(plan: Design) {
  const layout: [Kind, number, number, number?, number?][] = [
    ['bed', 2.19, 5.5, 0, 6],
    ['side', 0.86, 4.59],
    ['lamp', 3.59, 4.55, 0, 9],
    ['cabinet', 4.51, 5.59, 18, 12],
    ['rug', 2.1, 6.43, 0, 7],
    ['shower', 7.37, 4.74],
    ['wc', 5.57, 4.64],
    ['sink', 5.46, 6.64, 6],
    ['spot', 6.6, 6.1],
    ['desk', 2.53, 11.42, 12],
    ['chair', 2.53, 10.36, 0, 2],
    ['book', 0.39, 9.17, 6],
    ['armchair', 4.23, 11.16, 15, 5],
    ['sofa', 7.45, 11.28, 12, 4],
    ['tv', 8.19, 8.43],
    ['low', 7.54, 10.02],
    ['pendant', 7.54, 10.02],
    ['lounge', 15.92, 10.86, 12, 2],
    ['plants', 17.42, 8.64, 18],
    ['garden', 17.56, 11.54],
    ['lounger', 12.52, 9.42, 2],
  ];
  for (const [kind, x, z, a, color] of layout) {
    const issue = addToPlan(plan, placeObject(plan, kind, x, z, a, color, 1));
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
export function applyBrush(p: Design, tool: Tool, color: number, x: number, z: number, up = false) {
  const level = up ? p.upper : p;
  if (!level) return 'Añade primero la planta alta';
  if (tool === 'ceiling') {
    level.ceiling = color;
    return '';
  }
  if (tool === 'tile') {
    if (x >= 0 && x < 18 && z >= (up ? 4 : 0) && z < 12) level.tiles[floorCell(x, z, up)] = color;
    return '';
  }
  const v = Math.abs(x - Math.round(x)) < Math.abs(z - Math.round(z));
  const a = v ? Math.round(x) : Math.floor(x),
    b = v ? Math.floor(z) : Math.round(z);
  if (a < 0 || b < 4 || a > (up ? 10 : 18) - (v ? 0 : 1) || b > (v ? 11 : 12))
    return up
      ? 'Elige una línea dentro de la planta alta'
      : 'Elige una línea dentro de la vivienda o el garaje';
  if (up ? opening(a, b, v) : fixedEntry(a, b, v)) return 'Este paso debe quedar libre';
  const key = keyFor(a, b, v);
  if (tool === 'remove') delete level.walls[key];
  else if (tool === 'paint') {
    if (!level.walls[key]) return 'Toca la pared que quieras pintar';
    level.walls[key].color = color;
  } else level.walls[key] = { kind: tool, color };
  return '';
}
