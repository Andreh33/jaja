import type { Scene } from 'three';
import type { Ground, Body } from '../ground';
import type { account } from '../vehicles/account';
import type { RoomClient } from '../controls';
import { savedRoom } from '../network/session';
import { plots, address, local, world, validPlan, problems, type Design } from './plan';
import { build } from './model';
import { roaming, type Pet } from './pets';

type Site = { plan: Design; model?: ReturnType<typeof build>; clear?: () => void };
type RecordRow = { seat: number; code: string; plan?: Design };

export function homes(
  scene: Scene,
  ground: Ground,
  wallet: ReturnType<typeof account>,
  body: Body,
  speak: (kind: Pet, x: number, z: number) => void,
  notify: (message: string) => void,
) {
  let room: RoomClient | null = null,
    seat = 0,
    lastSync = 0,
    dirty = false,
    writing = false,
    generation = 0,
    warning = false;
  let code: string[] = Array(5).fill('');
  const sites = new Map<number, Site>();
  let nextPet = 0,
    lastFrame = 0;
  const own = () => (room ? seat : wallet.plot);
  function remove(index: number) {
    const site = sites.get(index);
    if (!site) return;
    site.model?.dispose();
    site.clear?.();
    sites.delete(index);
  }
  function install(index: number, plan?: Design) {
    remove(index);
    if (plan) sites.set(index, { plan: { ...plan, plot: index } });
  }
  function enter(next: RoomClient | null, id: number) {
    for (const key of sites.keys()) remove(key);
    generation++;
    writing = false;
    lastSync = 0;
    room = next;
    seat = id;
    dirty = true;
    warning = false;
    code = Array(5).fill('');
    install(own(), wallet.house);
    nextPet = 0;
  }
  enter(null, 0);
  async function sync() {
    const auth = savedRoom();
    if (!auth || auth.id !== room?.id || writing) return;
    const stamp = generation;
    writing = true;
    const write = dirty;
    dirty = false;
    try {
      const r = await fetch('/api/distrito/casa', {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        signal: AbortSignal.timeout(7000),
        headers: { Authorization: 'Bearer ' + auth.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: auth.id,
          connection: auth.connection,
          seen: code,
          plan: write ? sites.get(seat)?.plan : undefined,
        }),
      });
      if (!r.ok) throw Error();
      const data: RecordRow[] = await r.json();
      if (stamp !== generation) return;
      for (const entry of data) {
        if (entry.seat < 0 || entry.seat >= 5) continue;
        if (entry.seat !== seat && entry.code !== code[entry.seat] && entry.plan && validPlan(entry.plan))
          install(entry.seat, entry.plan);
        code[entry.seat] = entry.code;
      }
      for (let i = 0; i < 5; i++)
        if (i !== seat && !data.some((row) => row.seat === i)) {
          remove(i);
          code[i] = '';
        }
      if (warning) notify('Casas sincronizadas');
      warning = false;
    } catch {
      if (stamp === generation) {
        dirty ||= write;
        if (!warning) notify('Falta sincronizar las casas. Reintentando…');
        warning = true;
      }
    } finally {
      if (stamp === generation) writing = false;
    }
  }
  function step(now: number, epoch: number, playing: boolean, recover = true) {
    const dt = Math.max(0, Math.min(0.15, (now - lastFrame) * 0.001));
    lastFrame = now;
    if (room && now >= lastSync && !writing) {
      lastSync = now + (warning ? 8100 : 2900);
      void sync();
    }
    for (const [i, site] of sites) {
      const [, , x, z, yaw] = plots[i],
        dist = Math.hypot(body.x - x, body.z - z);
      if (!site.model && dist < 165) {
        const model = build(site.plan);
        site.model = model;
        model.root.name = 'Vegas Bajas · Casa ' + (i + 1);
        const origin = world(i, 0, 0);
        model.root.position.set(origin.x, 0, origin.z);
        model.root.rotation.y = yaw;
        site.clear = ground.fixtures(model.parts);
        scene.add(model.root);
        if (recover && dist < 15 && !ground.safe(body, true)) ground.recover(body);
      } else if (site.model && dist > 218) {
        site.model.dispose();
        site.clear?.();
        site.model = undefined;
        site.clear = undefined;
      }
      if (!site.model || dist > 27) continue;
      site.model.tick(dt);
      for (const pet of site.model.pets) pet.tick(epoch * 0.001);
      if (playing && site.model.pets.length && now > nextPet && dist < 12) {
        const pets = site.model.pets,
          pet = pets[Math.floor(epoch / 11000) % pets.length];
        const p = world(i, pet.root.position.x, pet.root.position.z);
        if (pet.root.visible && Math.hypot(body.x - p.x, body.z - p.z) < 8) {
          speak(pet.kind, p.x, p.z);
          nextPet = now + 10000 + Math.random() * 8000;
        }
      }
    }
  }
  return {
    enter,
    step,
    sites,
    own,
    info() {
      return {
        design: wallet.house,
        plot: own(),
        online: !!room,
        credit: wallet.balance,
        cars: wallet.titles,
      };
    },
    atDoor() {
      if (!sites.has(own())) return false;
      const p = local(own(), body);
      return body.y < 2 && Math.hypot(p.x - 5.5, p.z - 12) < 2.1;
    },
    places() {
      return Array.from(sites.keys()).map((i) => ({
        ...address(i),
        name: i === own() ? 'Mi casa y garaje' : 'Casa de J' + (i + 1),
      }));
    },
    where() {
      for (const i of sites.keys()) {
        const p = local(i, body);
        if (p.x >= 0 && p.x <= 18 && p.z >= 0 && p.z <= 13)
          return {
            ...address(i),
            name:
              (p.z < 4 ? 'Patio' : p.x >= 10 ? 'Garaje' : 'Casa') +
              (i === own() ? ' · Mi parcela' : ' · J' + (i + 1)),
          };
      }
    },
    save(p: Design) {
      if (!validPlan(p)) return 'No se ha podido validar la vivienda';
      const issue = problems(p);
      if (issue) return issue;
      for (const o of p.objects)
        if (['dog', 'cat', 'cavy'].includes(o.kind) && roaming(p, o).route.length < 3)
          return 'Deja un espacio para que la mascota pueda pasear';
      const error = wallet.furnish(p);
      if (error) return error;
      if (!room) for (const i of sites.keys()) remove(i);
      install(own(), p);
      dirty = true;
      lastSync = 0;
      return '';
    },
    dispose() {
      generation++;
      for (const key of sites.keys()) remove(key);
    },
  };
}
export type Housing = ReturnType<ReturnType<typeof homes>['info']>;
