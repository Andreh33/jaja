import { catalog, type Design, type Furnishing } from './plan';

export type Pet = 'dog' | 'cat' | 'cavy';
export function roaming(plan: Design, o: Furnishing) {
  const kind = o.kind as Pet,
    r = kind === 'dog' ? 0.29 : kind === 'cat' ? 0.2 : 0.145;
  const solids = plan.objects
    .filter((a) => !a.floor && catalog[a.kind].layer === 0)
    .map((a) => ({ ...a, c: Math.cos((a.angle * Math.PI) / 12), s: Math.sin((a.angle * Math.PI) / 12) }));
  const walls = Object.entries(plan.walls)
    .filter(([, w]) => w.kind !== 'door' && w.kind !== 'arch')
    .map(([key]) => key.split('/').map(Number));
  function free(x: number, z: number) {
    if (x < r + 0.1 || x > 9.9 - r || z < 4.1 + r || z > 11.9 - r) return false;
    for (const [a, b, v] of walls)
      if (
        Math.abs(x - a - (v ? 0 : 0.5)) < r + (v ? 0.08 : 0.5) &&
        Math.abs(z - b - (v ? 0.5 : 0)) < r + (v ? 0.5 : 0.08)
      )
        return false;
    return !solids.some(
      (f) =>
        Math.abs((x - f.x) * f.c - (z - f.z) * f.s) < catalog[f.kind].w / 2 + r &&
        Math.abs((x - f.x) * f.s + (z - f.z) * f.c) < catalog[f.kind].d / 2 + r,
    );
  }
  // Short looping walks, identical on all clients. Release only reachable paths.
  let seed = Math.floor(o.x * 881 + o.z * 522 + kind.length);
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const route = [{ x: o.x, z: o.z }];
  let angle = (o.angle * Math.PI) / 12;
  for (let j = 0; j < 175; j++) {
    const p = route.at(-1)!;
    angle += (random() - 0.5) * 0.24;
    let advanced = false;
    for (let k = 0; k < 16; k++) {
      const x = p.x + Math.sin(angle) * 0.14,
        z = p.z + Math.cos(angle) * 0.14;
      if (free(x, z)) {
        route.push({ x, z });
        advanced = true;
        break;
      }
      angle += 1.13 + random() * 1.7;
    }
    if (!advanced) break;
  }
  return { free, route };
}

/** Both doors must remain connected and every pet must have room to move. */
export function clearPaths(plan: Design) {
  for (const pet of plan.objects) {
    if (catalog[pet.kind].layer !== 3) continue;
    const {free, route} = roaming(plan, pet);
    if (!free(pet.x,pet.z) || route.length < 3) return 'Deja un espacio para que la mascota pueda pasear';
  }
  const {free} = roaming(plan, {kind:'dog',x:5.5,z:11.5,color:0,angle:0});
  const queue = [[22,46]];
  const seen = new Set<number>();
  for (let i=0;i<queue.length;i++) {
    const [x,z] = queue[i], n = x + z * 48;
    if (seen.has(n)) continue;
    seen.add(n);
    if (!free(x / 4,z / 4)) continue;
    if (z === 18 && x === 22) return '';
    queue.push([x-1,z],[x+1,z],[x,z-1],[x,z+1]);
  }
  return 'Deja paso desde la puerta del patio hasta el porche y el establo';
}
