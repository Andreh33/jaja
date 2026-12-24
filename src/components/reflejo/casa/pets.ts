import { nameTag } from './tag';
import { companion } from './companions';
import { catalog, swatches, type Design, type Furnishing } from './plan';

export type Pet = 'dog' | 'cat' | 'cavy';
export function roaming(plan: Design, o: Furnishing) {
  const kind = o.kind as Pet,
    r = kind === 'dog' ? 0.29 : kind === 'cat' ? 0.2 : 0.145;
  const solids = plan.objects
    .filter((a) => catalog[a.kind].layer === 0)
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
export function animal(plan: Design, o: Furnishing) {
  const kind = o.kind as Pet,
    dog = kind === 'dog',
    cat = kind === 'cat';
  const model = companion(kind, swatches[o.color],o.gear),
    root = model.root;
  const route = roaming(plan, o).route;
  let controlled=false;
  root.position.set(o.x, 0.127, o.z);
  root.rotation.y = (o.angle * Math.PI) / 12;
  const n = route.length - 1,
    rate = dog ? 5.8 : cat ? 4.3 : 2.33;
  const release = nameTag(root, o.name?.trim() || catalog[o.kind].name, (dog ? 0.862 : cat ? 0.633 : 0.258)+((o.gear??0)&4 ? (dog?.095:cat?.064:.041):0));
  let time = 0,
    until = -1,
    face = 0,
    pause = 0,
    previous = 0;
  function pet(x: number, z: number) {
    face = Math.atan2(x - root.position.x, z - root.position.z);
    until = time + 3.4;
  }
  function tick(now: number) {
    const dt = Math.max(0, Math.min(0.2, now - previous));
    previous = now;
    time = now;
    if(controlled)return;
    const attention = Math.min(1, Math.max(0, (until - now) * 2));
    if (attention > 0) pause += dt;
    else pause = Math.max(0, pause - dt * 0.3);
    const clock = now - pause;
    const cycle = (clock * rate) % (2 * (n + 22)),
      back = cycle > n + 22;
    const u = Math.min(n, Math.max(0, back ? 2 * n + 22 - cycle : cycle));
    const i = Math.floor(u),
      p = route[i],
      q = route[Math.min(n, i + 1)],
      f = u - i;
    root.position.set(p.x + (q.x - p.x) * f, 0.127, p.z + (q.z - p.z) * f);
    const walking = u < n && u > 0;
    if (walking || attention) {
      const angle = attention ? face : Math.atan2(q.x - p.x, q.z - p.z) + (back ? Math.PI : 0);
      const delta = angle - root.rotation.y;
      root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 12));
    }
    model.pose(time, walking && !attention, attention);
  }
  return {
    root,
    tick,
    kind,
    pet,
    pose:model.pose,
    set controlled(value:boolean){controlled=value},
    get controlled(){return controlled},
    dispose() {
      release?.();
      model.dispose();
    },
  };
}
