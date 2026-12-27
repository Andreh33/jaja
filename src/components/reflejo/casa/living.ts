import { catalog, local, world, plots, lift, rise, type Kind, type Design, type Level } from './plan';
import type { build } from './model';
import type { Body } from '../ground';
import { playmates,type PlayHooks } from './playmates';
import type { Pet } from './pets';
type Site = { plan: Design; model?: ReturnType<typeof build> };
type Point = { x: number; z: number };
type Spot = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  plot: number;
  index: number;
  kind: Kind;
  channel?: number;
};
const seats = new Set<Kind>([
  'chair',
  'sofa',
  'lounge',
  'armchair',
  'stool',
  'bed',
  'single',
  'lounger',
  'pool',
  'bath',
  'wc',
]);
const verbs: Partial<Record<Kind, string>> = {
  pool: 'Entrar al jacuzzi',
  bath: 'Tomar un baño',
  bed: 'Tumbarse',
  single: 'Tumbarse',
  lounger: 'Tumbarse',
  fridge: 'Tomar agua',
  bowl: 'Poner comida',
  kitchen: 'Abrir el grifo',
  sink: 'Lavarse las manos',
  shower: 'Ducharse',
  bbq: 'Asar',
  range: 'Cocinar',
  washer: 'Poner una lavadora',
  book: 'Leer un libro',
  bench: 'Abrir garaje',
  tool: 'Abrir garaje',
  cabinet: 'Cambiar de ropa',
  drawers: 'Cambiar de ropa',
  basket: 'Llamar a las mascotas',
};
const screens = new Set<Kind>(['tv', 'desk']);

type Hooks = PlayHooks & {
  save: (p: Design) => string;
  home: () => Design | undefined;
  owner: () => number;
  angle: () => number;
  pitch: () => number;
  say: (s: string) => void;
  pet: (k: Pet, x: number, z: number) => void;
  hit: (s: 'wood' | 'water' | 'glass' | 'bell') => void;
  menu: (s: 'house' | 'fitting') => void;
};
type Focus = {
  index: number;
  plot: number;
  site: Site;
  name: string;
  pet?: ReturnType<typeof build>['pets'][number];
};
function clear(p: Level, a: Point, b: Point) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  for (const [key, w] of Object.entries(p.walls)) {
    if (w.kind === 'arch' || w.kind === 'door') continue;
    const [x, z, v] = key.split('/').map(Number);
    const t = v ? (x - a.x) / dx : (z - a.z) / dz;
    if (!(t > 0 && t < 1)) continue;
    const f = v ? a.z + t * dz - z : a.x + t * dx - x;
    if (f >= 0 && f <= 1) return false;
  }
  return true;
}
export function living(sites: Map<number, Site>, body: Body, hooks: Hooks) {
  const pals=playmates(sites,body,hooks);
  let seat: Spot | undefined,
    origin: Point = { x: 0, z: 0 },
    elapsed = 0;
  function nearest() {
    if (body.y < -0.1 || body.y > rise + 1.3) return;
    let best = Infinity,
      choice: Focus | undefined;
    for (const [plot, site] of sites) {
      if (!site.model) continue;
      const p = local(plot, body);
      if (p.x < -0.8 || p.x > 18.8 || p.z < -0.8 || p.z > 12.8) continue;
      const plan = site.plan,
        aim = hooks.angle() - plots[plot][4];
      for (const [index, o] of plan.objects.entries()) {
        if (Math.abs(body.y - lift(o) - .12) > 1.18) continue;
        const k = o.kind,
          c = catalog[k],
          pet = c.layer === 3 ? site.model.pets.find((a) => a.kind === k) : undefined;
        const toggle = screens.has(k) || c.group === 'Luces';
        if (toggle && plot !== hooks.owner()) continue;
        if(pet&&!pet.root.visible)continue;
        const label = pet
          ? pals.label(pet)??'Acariciar a ' + (o.name?.trim() || c.name.toLowerCase())
          : toggle
            ? (o.off ? 'Encender ' : 'Apagar ') + c.name.toLowerCase()
            : (verbs[k] ?? (seats.has(k) ? 'Sentarse en ' + c.name.toLowerCase() : ''));
        if (!label) continue;
        const at = pet?.root.position ?? o;
        const dx = at.x - p.x,
          dz = at.z - p.z,
          dist = Math.hypot(dx, dz);
        const reach = pet ? 1.8 : toggle ? 3.2 : 1.28 + Math.max(c.w, c.d) / 2;
        if (dist > reach) continue;
        const forward = (-Math.sin(aim) * dx - Math.cos(aim) * dz) / Math.max(0.001, dist);
        if (forward < 0.12 && dist > 0.56) continue;
        const up = Math.atan2((pet ? 0.32 : c.height * 0.69) - 1.5, dist);
        const score = (1 - forward) * 2.6 + dist * 0.28 + Math.abs(hooks.pitch() - up) * 0.87;
        if (score >= best || !clear(o.floor ? plan.upper! : plan, p, at)) continue;
        best = score;
        choice = { plot, index, site, pet, name: label };
      }
    }
    return choice;
  }
  function switchOn(index: number) {
    const plan = hooks.home();
    if (!plan || !plan.objects[index]) return;
    const o = plan.objects[index];
    o.off = !o.off;
    const issue = hooks.save(plan);
    if (issue) {
      hooks.say(issue);
      return;
    }
    hooks.hit('glass');
    hooks.say(catalog[o.kind].name + ' · ' + (o.off ? 'Apagado' : 'Encendido'));
  }
  function start() {
    if(pals.closeDog()){pals.dismiss();hooks.say('Tu perro vuelve a casa');return}
    const target = nearest();
    if (!target) return;
    const { plot, site, index, pet } = target,
      o = site.plan.objects[index],
      k = o.kind,
      c = catalog[k],
      p = local(plot, body);
    if (pet) {
      pet.pet(p.x, p.z);
      const pt = world(plot, pet.root.position.x, pet.root.position.z);
      hooks.pet(pet.kind, pt.x, pt.z);
      if(pals.greet(pet,site,o,plot))return;
      hooks.say(
        (o.name?.trim() || c.name) +
          (k === 'dog' ? ' mueve la cola' : k === 'cat' ? ' ronronea' : ' se acurruca'),
      );
      return;
    }
    if (seats.has(k)) {
      const a = (o.angle * Math.PI) / 12;
      const across =
        c.w > 2 && k !== 'pool'
          ? Math.max(
              -1,
              Math.min(1, Math.round(((p.x - o.x) * Math.cos(a) - (p.z - o.z) * Math.sin(a)) / 0.65)),
            ) * 0.65
          : 0;
      const bed = k === 'bed' || k === 'single' || k === 'lounger';
      const forward = bed ? -0.42 : 0.036;
      const x = o.x + Math.cos(a) * across + Math.sin(a) * forward,
        z = o.z - Math.sin(a) * across + Math.cos(a) * forward;
      const pt = world(plot, x, z);
      seat = {
        ...pt,
        y: lift(o) + (bed ? 1.095 : k === 'pool' ? 1.31 : k === 'bath' ? 0.967 : k === 'stool' ? 1.55 : 1.368),
        yaw: pt.yaw + a + Math.PI,
        plot,
        index,
        kind: k,
      };
      origin = { x: body.x, z: body.z };
      elapsed = 0;
      if (plot === hooks.owner()) {
        let range = 6;
        site.plan.objects.forEach((v, i) => {
          if (v.floor !== o.floor || !screens.has(v.kind) || !clear(o.floor ? site.plan.upper! : site.plan, o, v)) return;
          const d = Math.hypot(v.x - o.x, v.z - o.z);
          if (d < range) {
            range = d;
            seat!.channel = i;
          }
        });
      }
      hooks.hit(k === 'pool' || k === 'bath' ? 'water' : 'wood');
      return { yaw: seat.yaw, pitch: bed ? 0.23 : -0.09 };
    }
    if (c.group === 'Luces' || screens.has(k)) {
      switchOn(index);
      return;
    }
    if (k === 'bench' || k === 'tool') {
      hooks.menu('house');
      return;
    }
    if (k === 'cabinet' || k === 'drawers') {
      hooks.menu('fitting');
      return;
    }
    if (k === 'bowl' || k === 'basket') {
      for (const friend of site.model?.pets ?? []) friend.pet(o.x, o.z);
      hooks.hit('bell');
      hooks.say(k === 'bowl' ? 'Comedero lleno' : 'Has llamado a las mascotas');
      return;
    }
    if (k === 'book') {
      hooks.say('«El último tren salió sin maquinista. En El Molino, junto al banco, quedó una maleta granate…»');
      hooks.hit('wood');
      return;
    }
    hooks.hit(k === 'range' || k === 'bbq' || k === 'washer' ? 'bell' : 'water');
    hooks.say(
      (
        {
          fridge: 'Agua fresca',
          sink: 'Manos limpias',
          kitchen: 'Agua corriente',
          shower: 'Ducha refrescante',
          bbq: 'Parrilla encendida',
          range: 'Cocinando',
          washer: 'Lavado en marcha',
        } as Partial<Record<Kind, string>>
      )[k] ?? c.name,
    );
    site.model?.effect(o);
  }
  function stop() {
    pals.stop();
    seat = undefined;
  }
  function pulse(down: boolean) {
    if(down&&pals.rc){stop();return}
    if (!down || !seat) return;
    if (seat.channel !== undefined) switchOn(seat.channel);
    else stop();
  }
  function update(dt: number) {
    pals.update(dt);
    if (!seat) return;
    elapsed += dt;
    const o = sites.get(seat.plot)?.plan.objects[seat.index];
    if (o?.kind !== seat.kind || Math.hypot(body.x - origin.x, body.z - origin.z) > 0.58) stop();
  }
  function status() {
    if(pals.rc)return pals.status();
    const screen = seat?.channel !== undefined;
    return {
      title: seat ? catalog[seat.kind].name : 'Casa',
      score: Math.floor(elapsed / 60) + ':' + String(Math.floor(elapsed % 60)).padStart(2, '0'),
      hint: screen ? 'Encender o apagar la pantalla' : 'Levantarse',
    };
  }
  function guest(p: { x: number; y: number; z: number; action: number }) {
    // The seat eye is above the cushion. Reject old signals if the chair moves.
    if (p.action !== 6) return;
    for (const [plot, site] of sites) {
      const at = local(plot, p);
      const item = site.plan.objects.find(
        (o) => seats.has(o.kind) && Math.abs(p.y - lift(o) - 1.28) < .82 && Math.hypot(at.x - o.x, at.z - o.z) < 0.73,
      );
      if (item) return plots[plot][4] + (item.angle * Math.PI) / 12 + Math.PI;
    }
  }
  return {
    guest,
    steer:pals.steer,camera:pals.camera,
    get rc(){return pals.rc},
    get active() {
      return !!seat||pals.rc;
    },
    get button() {
      if(pals.rc)return 'Salir del coche';
      return seat?.channel !== undefined ? 'Pantalla' : 'Levantarse';
    },
    get placement() {
      return seat;
    },
    cue() {
      if(pals.rc)return 'Dejar el mando';
      if(seat)return 'Levantarse';
      const dog=pals.closeDog();
      return dog?'Mandar a '+dog+' a casa':nearest()?.name;
    },
    start,
    stop,
    pulse,
    update,
    status,
    dispose(){stop();pals.dispose()},
  };
}
