import type { Scene } from 'three';
import type { Ground, Body } from '../ground';
import type { account } from '../vehicles/account';
import type { RoomClient } from '../controls';
import { savedRoom } from '../network/session';
import { plots, address, initial, local, world, validPlan, problems, rise, type Design } from './plan';
import { build } from './model';
import { roaming, type Pet } from './pets';

type Site = { plan: Design; model?: ReturnType<typeof build>; clear?: () => void };
type RecordRow = { seat: number; code: string; player?:string; plan?: Design };

// Only visible objects need to leave this browser, even on the way to
// the server. Extra stock remains in the same private save as the wallet.
function visible(plan?:Design) {
  if(!plan)return;
  const stock:Design['stock']={};
  for(const item of plan.objects)stock[item.kind]=(stock[item.kind]??0)+1;
  return {...plan,stock};
}

export function homes(
  scene: Scene,
  ground: Ground,
  wallet: ReturnType<typeof account>,
  body: Body,
  speak: (kind: Pet, x: number, z: number) => void,
  notify: (message: string) => void,
  dusk?: { value: number },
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
  const rural = new Map<number,Design>();
  const townOwners=new Map<number,string>(),ruralOwners=new Map<number,string>();
  let ruralCodes:string[] = [], ruralDirty=false, ruralDue=0, ruralBusy=false;
  let showcase:number|undefined;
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
    showcase=undefined;
    generation++;
    writing = false;
    lastSync = 0;
    room = next;
    seat = id;
    dirty = true;
    warning = false;
    code = Array(5).fill('');
    rural.clear();
    townOwners.clear();
    ruralOwners.clear();
    ruralCodes=[];
    ruralDirty=!!wallet.farmRevision;
    ruralBusy=false;
    ruralDue=0;
    install(own(), wallet.house);
    nextPet = 0;
  }
  enter(null, 0);
  // Rural plans have a separate digest and request so two full designs can
  // never exceed the room body limit. Skip this channel in urban-only rooms.
  async function country(now:number, active:boolean) {
    if (!room || ruralBusy || now<ruralDue || (!ruralDirty&&!active)) return;
    const auth=savedRoom();
    if (!auth || auth.id!==room.id) return;
    ruralBusy=true;
    const stamp=generation, write=ruralDirty;
    ruralDirty=false;
    ruralDue=now+6100;
    try {
      const design=write?visible(wallet.farm?.design):undefined;
      const response=await fetch('/api/distrito/casa',{
        method:'POST',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(7000),
        headers:{Authorization:'Bearer '+auth.token,'Content-Type':'application/json'},
        body:JSON.stringify({room:auth.id,connection:auth.connection,seen:ruralCodes,country:true,plan:design}),
      });
      if (!response.ok) throw Error();
      const rows:RecordRow[]=await response.json();
      if (stamp!==generation) return;
      for (let i=0;i<5;i++) {
        const row=rows.find(entry=>entry.seat===i);
        if(row?.player)ruralOwners.set(i,row.player);
        else ruralOwners.delete(i);
        if (!row) rural.delete(i);
        else if (i!==seat && row.plan && validPlan(row.plan)) rural.set(i,row.plan);
        ruralCodes[i]=row?.code??'';
      }
    } catch {
      if (stamp===generation) {
        ruralDirty ||= write;
        ruralDue=now+9100;
        if(write) notify('Finca guardada aquí. Reintentando compartir el plano…');
      }
    } finally { if(stamp===generation) ruralBusy=false; }
  }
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
          plan: write ? visible(sites.get(seat)?.plan) : undefined,
        }),
      });
      if (!r.ok) throw Error();
      const data: RecordRow[] = await r.json();
      if (stamp !== generation) return;
      for (const entry of data) {
        if (entry.seat < 0 || entry.seat >= 5) continue;
        if(entry.player)townOwners.set(entry.seat,entry.player);
        if (entry.seat !== seat && entry.code !== code[entry.seat] && entry.plan && validPlan(entry.plan))
          install(entry.seat, entry.plan);
        code[entry.seat] = entry.code;
      }
      for (let i = 0; i < 5; i++)
        if (i !== seat && !data.some((row) => row.seat === i)) {
          remove(i);
          townOwners.delete(i);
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
        const model = build(site.plan, false, undefined, false, dusk);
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
        if (pet.root.visible && Math.hypot(body.x - p.x, body.z - p.z, body.y) < 8) {
          speak(pet.kind, p.x, p.z);
          nextPet = now + 10000 + Math.random() * 8000;
        }
      }
    }
  }
  return {
    enter,
    tour(index:number){
      if(room||!Number.isInteger(index)||!plots[index])return;
      if(showcase!==undefined)remove(showcase);
      showcase=undefined;
      if(index===own()&&wallet.house)return;
      showcase=index;
      const model=initial(index);
      if(index%2===1)delete model.upper;
      const accent=[11,2,9,13,6][index];
      for(const wall of Object.values(model.walls))if(wall.color===11)wall.color=accent;
      model.stock={sofa:1,bed:1,table:1,lamp:1};
      model.objects=[
        {kind:'sofa',x:2,z:10.85,angle:12,color:6},
        {kind:'bed',x:2,z:5.7,angle:0,color:8},
        {kind:'table',x:7.3,z:9.75,angle:0,color:1},
        {kind:'lamp',x:3.57,z:10.9,angle:0,color:9},
      ];
      install(index,model);
    },
    occupants(players:readonly {id:string;seat:number}[]) {
      for (const p of players) {
        if(p.seat===seat)continue;
        if(townOwners.has(p.seat)&&townOwners.get(p.seat)!==p.id) {
          remove(p.seat);townOwners.delete(p.seat);code[p.seat]='';lastSync=0;
        }
        if(ruralOwners.has(p.seat)&&ruralOwners.get(p.seat)!==p.id) {
          rural.delete(p.seat);ruralOwners.delete(p.seat);ruralCodes[p.seat]='';ruralDue=0;
        }
      }
    },
    rural,country,
    ruralChanged() { ruralDirty=true;ruralDue=0; },
    refresh() {
      install(own(),wallet.house);
      dirty=true;
      lastSync=0;
    },
    step,
    sites,
    get preview(){return showcase},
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
        name: i===showcase?'Vivienda piloto':i === own() ? 'Mi casa y garaje' : 'Casa de J' + (i + 1),
      }));
    },
    where() {
      for (const [i, site] of sites) {
        const p = local(i, body);
        const upper = site.plan.upper && body.y > rise - 0.12 && p.z >= 4;
        if (p.x >= 0 && p.x <= 18 && p.z >= 0 && p.z <= 13)
          return {
            ...address(i),
            name:
              (upper ? (p.x >= 10 ? 'Terraza' : 'Planta alta') : p.z < 4 ? 'Patio' : p.x >= 10 ? 'Garaje' : 'Casa') +
              (i===showcase?' · Vivienda piloto':i === own() ? ' · Mi parcela' : ' · J' + (i + 1)),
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
      showcase=undefined;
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
