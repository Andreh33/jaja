import type { Scene } from 'three';
import type { Player, RoomClient } from '../controls';
import { local, world, address, catalog, problems, type Design } from '../casa/plan';
import type { homes } from '../casa/world';
import type { Talk } from './guion';
import { validSocial, applyMoves, layout, delta, type Barrio } from './protocol';
import { verbena } from './patio';

type Peer = { id: string; seat: number };
type Visit = Peer & { plan: Design };
export type PartyAction =
  | 'patio'
  | 'meeting'
  | 'attend'
  | 'party'
  | 'dance'
  | 'karaoke'
  | 'permit'
  | 'edit'
  | 'approve'
  | 'reject'
  | 'chair'
  | 'call'
  | 'mask';
type Options = {
  scene: Scene;
  mobile: boolean;
  body: { x: number; y: number; z: number };
  houses: ReturnType<typeof homes>;
  connection: () => RoomClient | null;
  players: () => Player[];
  notify: (msg: string) => void;
  talk: Talk;
  verse?: () => string;
  noise: () => void;
  editing: () => boolean;
  review?: boolean;
};
const label = (i: number) => 'J' + (i + 1);
const meetAt = (seat: number, plot: number) => {
  const spot = world(plot, 5.5, [9.1, 10.15, 10.85, 9.65, 11.38][seat] ?? 10);
  return { ...address(plot), ...spot, y: 0.15 };
};
export function barrio({
  scene,
  mobile,
  body,
  houses,
  connection,
  players,
  notify,
  talk,
  noise,
  verse,
  editing,
  review,
}: Options) {
  const stage = verbena(scene, mobile);
  const hosts = new Map<string, { seat: number; until: number; dance: boolean; complained: boolean }>();
  const allowed = new Map<string, number>(),
    grants = new Map<string, number>();
  const delays = new Map<string, number>();
  const proposals = new Map<string,{request:BarrioMove;until:number;summary:string}>();
  let delivery: {id:string;ticket:number;until:number;status:'sending'|'ok'|'stale'}|undefined;
  let ticket=0;
  let invitation: (Peer & { until: number }) | undefined, guest: Visit | undefined;
  let now = 0,
    mic = 0,
    unlocked = false;
  const online = () => players().filter((p) => p.online && p.id !== connection()?.playerId);
  const at = (plot: number) => {
    const p = local(plot, body);
    return p.x >= 0 && p.x <= 18 && p.z >= 0 && p.z <= 13 && Math.abs(body.y) < 3.6;
  };
  const nearby = (plot: number) => {
    const p = local(plot, body);
    return Math.hypot(p.x - 5, p.z - 2) < 22 && Math.abs(body.y) < 6;
  };
  const send = (ev: Barrio) => connection()?.play(ev);
  const key = () => connection()?.playerId ?? 'local';
  const owns = () => houses.sites.has(houses.own());
  const present = () => owns() && at(houses.own());
  function answer(id:string,request:BarrioMove,approve:boolean) {
    const before=houses.info().design;
    const next=approve&&before&&!editing()&&(allowed.get(id)??0)>now&&online().some(p=>p.id===id)?applyMoves(before,request):undefined;
    const ok=!!next&&!houses.save(next);
    proposals.delete(id);
    send({kind:'vecinos',action:ok?'ok':'stale',to:id,...(request.ticket?{ticket:request.ticket}:{})});
    if(ok){talk('decor');notify('Distribución guardada en tu casa');}
    return ok;
  }
  function begin(id: string, seat: number) {
    const old = hosts.get(id);
    if (old && old.until > now) return;
    hosts.set(id, { seat, until: now + 120, dance: false, complained: false });
    if (nearby(seat)) talk('party');
  }
  function receive(from: string, seat: number, e: Barrio) {
    const room = connection();
    if (
      !room ||
      !validSocial(e) ||
      from === room.playerId ||
      seat < 0 ||
      seat > 4 ||
      !online().some((p) => p.id === from && p.seat === seat)
    )
      return;
    if ('to' in e && e.to !== room.playerId) return;
    const debounce = from + e.action;
    if ((delays.get(debounce) ?? -1) > now) return;
    delays.set(debounce, now + (e.action === 'karaoke' ? 4 : e.action === 'join' ? 8 : 0.45));
    if (e.action === 'join') {
      invitation = { id: from, seat, until: now + 55 };
      notify(label(seat) + ' te invita · Pausa → Cosas de pueblo');
      talk('meeting');
    } else if (e.action === 'permit') {
      grants.set(from, now + 600);
      notify(label(seat) + ' te deja decorar · Cosas de pueblo');
    } else if (e.action === 'revoke') {
      grants.delete(from);
      if(delivery?.id===from)delivery.status='stale';
      notify(label(seat) + ' ha cerrado la edición compartida');
    } else if (e.action === 'rearrange') {
      const before = houses.info().design;
      const next =
        before && !editing() && (allowed.get(from) ?? 0) > now ? applyMoves(before, e) : undefined;
      if(!next||problems(next)){answer(from,e,false);return;}
      if(!review&&!e.ticket){answer(from,e,true);return;}
      const summary=e.moves.map(([i])=>catalog[next.objects[i].kind].name).join(', ');
      proposals.set(from,{request:e,until:now+90,summary});
      notify(label(seat)+' propone recolocar muebles. Revisa en Cosas de pueblo → En casa');
    } else if (e.action === 'ok' || e.action === 'stale') {
      if(delivery?.id===from&&delivery.ticket===e.ticket)delivery.status=e.action;
      if (grants.has(from))
        notify(
          e.action === 'ok'
            ? 'Muebles guardados en casa de ' + label(seat)
            : 'No se guardó · Comprueba el permiso y vuelve a abrir el plano',
        );
    } else if (e.action === 'party') begin(from, seat);
    else if (e.action === 'stop') hosts.delete(from);
    else if (e.action === 'dance') {
      const host = hosts.get(from);
      if (host) {
        host.dance = true;
        if (nearby(seat)) talk('dance');
      }
    } else if (e.action === 'karaoke') {
      const peer = online().find((p) => p.id === from);
      if (peer && Math.hypot(peer.pose.x - body.x, peer.pose.z - body.z) < 14)
        talk('karaoke', peer.pose.x, peer.pose.z, e.line);
    }
  }
  function edit(id?: string) {
    const peer = online().find((p) => p.id === id);
    if (!peer || (grants.get(peer.id) ?? 0) <= now) return 'Necesitas permiso de tu amigo';
    const plan = houses.sites.get(peer.seat)?.plan;
    if (!plan) return 'La casa todavía se está sincronizando';
    guest = { seat: peer.seat, id: peer.id, plan: structuredClone(plan) };
    delivery=undefined;
  }
  function furnish(plan: Design) {
    if (!guest) return 'Primero abre el plano';
    if (
      (grants.get(guest.id) ?? 0) <= now ||
      !online().some((p) => p.id === guest?.id && p.seat === guest.seat)
    )
      return 'El permiso ha caducado';
    const moves = delta(guest.plan, plan);
    if (!moves.length) return 'Selecciona un mueble y cambia su posición o gíralo';
    const event: BarrioMove = {
      kind: 'vecinos',
      action: 'rearrange',
      to: guest.id,
      base: layout(guest.plan),
      ticket:++ticket,
      moves,
    };
    if (!validSocial(event)) return 'Revisa los muebles';
    delivery={id:guest.id,ticket,until:now+94,status:'sending'};
    send(event);
    notify('Plano enviado al propietario');
    return '';
  }
  function act(action: PartyAction, id?: string) {
    const plot = houses.own();
    if(action==='approve'||action==='reject') {
      const proposal=id&&proposals.get(id);
      if(!proposal||!id||proposal.until<=now)return 'La propuesta ha caducado';
      if(!answer(id,proposal.request,action==='approve')&&action==='approve')return 'El plano cambió o el permiso caducó';
      return;
    }
    if (action === 'permit') {
      const peer = online().find((p) => p.id === id);
      if (!peer || !owns()) return 'Necesitas una casa y un amigo en la sala';
      const grant = !allowed.has(peer.id);
      if (grant) allowed.set(peer.id, now + 600);
      else {
        allowed.delete(peer.id);
        const proposal=proposals.get(peer.id);
        if(proposal)answer(peer.id,proposal.request,false);
      }
      send({ kind: 'vecinos', action: grant ? 'permit' : 'revoke', to: peer.id });
      notify(grant ? 'Permiso concedido durante diez minutos' : 'Permiso retirado');
      return;
    }
    if (action === 'karaoke') {
      if (![...houses.sites.keys()].some(at)) return 'Entra en una casa para cantar';
      if (mic > now) return 'Espera a que termine el verso';
      mic = now + 5;
      const line = verse?.() ?? 'Y21';
      talk('karaoke', body.x, body.z, line);
      send({ kind: 'vecinos', action, line });
      return;
    }
    if (!present()) return 'Entra en tu casa o en el patio';
    if (action === 'meeting') {
      talk('meeting');
      send({ kind: 'vecinos', action: 'join' });
      notify(
        online().length
          ? 'Invitación enviada · Pueden aceptar desde Cosas de pueblo'
          : 'Abre una sala e invita a tus amigos',
      );
      return;
    }
    if (action === 'party') {
      if (hosts.has(key())) {
        hosts.delete(key());
        send({ kind: 'vecinos', action: 'stop' });
        notify('Fin de fiesta');
        return;
      }
      begin(key(), plot);
      send({ kind: 'vecinos', action });
      notify('El equipo se reúne en tu patio');
      return;
    }
    if (action === 'dance') {
      const host = hosts.get(key());
      if (!host || !unlocked) return 'Reúne a los cuatro en la fiesta del patio';
      host.dance = true;
      talk('dance');
      send({ kind: 'vecinos', action });
    }
  }
  function step(dt: number, epoch: number, playing: boolean) {
    now += dt;
    const peers = online();
    const connected = (id: string) => id === key() || peers.some((p) => p.id === id);
    if (invitation && (invitation.until <= now || !connected(invitation.id))) invitation = undefined;
    for (const set of [allowed, grants])
      for (const [id, time] of set) if (time <= now || !connected(id)) set.delete(id);
    for (const [id, time] of delays) if (time <= now) delays.delete(id);
    for (const [id,p] of proposals) if (p.until<=now||!allowed.has(id))answer(id,p.request,false);
    if(delivery&&(delivery.until<=now||!grants.has(delivery.id)))delivery.status='stale';
    let plot: number | undefined,
      dance = false;
    for (const [id, host] of hosts) {
      if (!connected(id) || now > host.until) {
        hosts.delete(id);
        continue;
      }
      if (!houses.sites.has(host.seat) || !nearby(host.seat)) continue;
      plot = host.seat;
      dance = host.dance;
      if (!unlocked && now > host.until - 115) {
        unlocked = true;
        notify('Los cuatro juntos · Baile de Latech desbloqueado');
      }
      if (!host.complained && now > host.until - 91 && playing) {
        host.complained = true;
        talk('complaint');
        if (id === key()) {
          notify('El vecino ha llamado a la Guardia Civil');
          noise();
        }
      }
    }
    stage.step(plot, epoch, dance, plot === undefined ? undefined : houses.sites.get(plot)?.plan);
  }
  function attend() {
    const inv = invitation;
    if (
      !inv ||
      !online().some((p) => p.id === inv.id && p.seat === inv.seat) ||
      !houses.sites.has(inv.seat)
    )
      return;
    invitation = undefined;
    return meetAt(houses.own(), inv.seat);
  }
  function panel() {
    const mine = hosts.get(key());
    return {
      home: owns(),
      inside: present(),
      sing: [...houses.sites.keys()].some(at),
      invited: invitation?.seat,
      party: !!mine,
      dancing: mine?.dance,
      unlocked,
      friends: online().map((p) => ({
        id: p.id,
        seat: p.seat,
        allow: allowed.has(p.id),
        edit: grants.has(p.id),
        proposal:proposals.get(p.id)?.summary,
      })),
    };
  }
  function reset() {
    invitation = guest = undefined;
    delivery=undefined;
    proposals.clear();
    hosts.clear();
    grants.clear();
    allowed.clear();
    delays.clear();
    unlocked = false;
    stage.step(undefined, 0, false);
  }
  return {
    act,
    receive,
    step,
    attend,
    edit,
    panel,
    reset,
    furnish,
    result:()=>delivery?.status,
    get guest() {
      return guest;
    },
    close() {
      guest = undefined;
      delivery=undefined;
    },
    dispose() {
      reset();
      stage.dispose();
    },
  };
}
type BarrioMove = Extract<Barrio, { action: 'rearrange' }>;
export type SocialState = ReturnType<ReturnType<typeof barrio>['panel']> & {
  news: number;
  mask: boolean;
  phone: boolean;
  village: boolean;
};
