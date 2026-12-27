import { publicCode } from './invitations';
import {depart} from './departure';
import {nextControl, type Club, type ClubOrder, type Proposal} from './club';
import {Arena} from './arena';
import type { Avatar, Player, RoomClient, RoomHandlers, RoomStatus } from './types';
import { ROOM_GRACE_MS, type Peer, type RoomReply, type Sync } from './wire';
import { Changes, readWorld, type DamageBaseline } from './changes';
import { exchange, RoomFailure } from './http';
import { Motion, PoseHistory, compactPose, moved, validPose, visiblePlayer } from './movement';
import { Squad } from './squad';
import { Fleet } from './fleet';
import { LocalLinks } from './local-links';
import { forgetRoom, rememberRoom, type SavedRoom } from './session';

function changed(list: Player[], peers: Peer[]) {
  if (list.length !== peers.length) return true;
  return peers.some((peer, i) => {
    const old = list[i];
    return old.id !== peer.id || old.nickname !== peer.nickname || old.seat !== peer.seat || old.online !== peer.online ||
      old.avatar.kind !== peer.avatar.kind || old.avatar.color !== peer.avatar.color;
  });
}

/** HTTP is always sufficient. Local peers can additionally exchange poses at display-friendly rates. */
export function liveRoom(initial: RoomReply, room: SavedRoom, handlers: RoomHandlers, transitMs = 0): RoomClient {
  const { playerId, id } = initial;
  const { token, connection } = room;
  const expires = Date.now() + Math.max(0, initial.expires - initial.now);
  const mine = initial.peers.find(p => p.id === playerId);
  if (!mine) throw new Error('No se pudo reservar tu plaza.');
  const motion = new Motion();
  const arena = new Arena();
  const offset = initial.now + transitMs - Date.now();
  const squad = new Squad(mine.seat, () => schedule(0), value => direct.squad(value));
  const fleet = new Fleet(playerId, () => schedule(0));
  let vote:Sync['vote'],showcase:RoomReply['showcase'];
  let club=initial.club,programme=initial.programme;
  const subscribers=new Set<(club:Club)=>void>();
  type Job={order?:ClubOrder;programme?:Proposal;version?:number;resolve:(error:string)=>void};
  const jobs:Job[]=[];
  function queue(item:Omit<Job,'resolve'>):Promise<string>{
    if(stopped||hidden||jobs.length>=6)return Promise.resolve('La sala todavía no está lista.');
    return new Promise(resolve=>{jobs.push({...item,version:club?.version,resolve});schedule(0)});
  }
  function cancelJobs(){
    for(const job of jobs.splice(0))job.resolve('La confirmación sigue pendiente. Revisa la sala al volver.');
  }
  let boarding: {value:NonNullable<Sync['cabin']>|null;resolve:(seat:number)=>void}|undefined;
  function cancelBoarding(){
    boarding?.resolve(0);
    boarding=undefined;
  }
  const history = new PoseHistory();
  const changes = new Changes();
  changes.restore(room.pending, initial.seq);
  let stopped = false;
  let hidden = false;
  let awaitingResume = false;
  let request: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let due = Infinity;
  let wakeAt = Infinity;
  let lastSent = -Infinity;
  let lastPose = performance.now();
  let lastWrite = performance.now();
  let lastSaved = 0;
  let heartbeat = false;
  let refreshWorld = false;
  let remoteRevision = initial.revision;
  let lastRemote = -Infinity;
  let lastNotice = -Infinity;
  let reconnectAt = -Infinity;
  let failures = 0;
  let slow = 0;
  let frame = mine.frame;
  let confirmed = mine.frame;
  let revision = initial.revision;
  let seq = initial.seq;
  let pose = mine.pose;
  let delivered = pose;
  let lastMotion = -Infinity;
  let settle = false;
  let fresh = false;
  let avatar: Avatar | undefined;
  let status: RoomStatus | undefined;
  let baseline: DamageBaseline | undefined;
  let members: Player[] = [];
  let peers: Peer[] = [];

  function links() {
    return new LocalLinks(() => schedule(30), (peer, source, position, known, at, car) => {
      const now = performance.now();
      motion.direct(peer, source, position, now, at);
      if (car) fleet.direct(peer, source, car, at, now);
      // A revision hint may hasten an HTTP read, never grant authority to a peer.
      const vehicle = fleet.needsCheck(peer, car);
      if (known > revision) remoteRevision = Math.max(known, remoteRevision);
      if ((known > revision || vehicle) && now - lastNotice > (vehicle ? 430 : 160)) {
        lastNotice = now;
        if (vehicle) heartbeat = true;
        schedule(0);
      }
    }, (id, data) => {
      if(data && typeof data==='object' && 'turns' in data){
        const peer=peers.find(p=>p.id===id&&p.online);
        if(peer)arena.receive(peer,data.turns);
      }else squad.direct(id,data);
    });
  }
  let direct = links();

  function announce(next: RoomStatus, message?: string) {
    if (status === next) return;
    status = next;
    handlers.status(next, message);
  }

  function cancel() {
    clearTimeout(timer);
    timer = undefined;
    due = wakeAt = Infinity;
    request?.abort();
    request = undefined;
    direct.close();
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelJobs();
    subscribers.clear();
    cancelBoarding();
    fleet.cancel();
    cancel();
    window.removeEventListener('pagehide', pause);
    window.removeEventListener('pageshow', restore);
    window.removeEventListener('online', online);
    window.removeEventListener('focus', restore);
    document.removeEventListener('resume', restore);
    document.removeEventListener('visibilitychange', visibility);
  }

  function end(message?: string) {
    stop();
    forgetRoom(token,connection);
    announce('ended', message ?? 'Tu plaza ha caducado. Puedes continuar a solas.');
  }

  function schedule(delay: number) {
    if (stopped || hidden) return;
    const now = performance.now();
    // A drive writes a vehicle as well as a seat. Keep the aggregate write
    // budget at the walking rate by spacing active driving writes further apart.
    const spacing = !squad.active && fleet.driving !== null && !fleet.immediate && !changes.waiting ? 370 : 185;
    const next = Math.max(now + delay, lastSent + spacing, reconnectAt);
    if (request) {
      wakeAt = Math.min(next, wakeAt);
      return;
    }
    if (next >= due) return;
    clearTimeout(timer);
    due = next;
    timer = setTimeout(() => {
      due = Infinity;
      void sync();
    }, Math.max(0, next - now));
  }

  function viaHttp() {
    return peers.some(p => p.online && !direct.connected(p));
  }

  function cadence() {
    if (jobs.length || avatar || vote || boarding || direct.dirty || fleet.immediate) return 20;
    if (squad.active || arena.active) return 190;
    if (direct.negotiating && performance.now() - lastRemote > 1400) return 275;
    if (!peers.some(p => p.online)) {
      // Detect returning members promptly. No extra write while waiting.
      return peers.length ? 650 : 1350;
    }
    if (!viaHttp()) return 1350;
    if (pose.hold || peers.some(p => p.online && p.pose.hold)) return 250;
    const idle = performance.now() - Math.max(lastRemote, lastMotion);
    return idle < 1400 ? 190 : idle < 8000 ? 350 : idle < 45000 ? 720 : 1350;
  }

  function apply(reply: RoomReply, latency: number, sent?: Sync['drive']) {
    const now = performance.now();
    const snapshot = readWorld(reply, latency, baseline);
    if (snapshot && reply.snapshot) {
      baseline = { damage: reply.snapshot.damage, houses: reply.snapshot.houses, broken: snapshot.broken };
    }
    const previous = revision;
    revision = reply.revision;
    seq = reply.seq;
    const wasHttp = viaHttp();
    peers = reply.peers.filter(p => p.id !== playerId);
    for(const p of peers)if(p.turns)arena.receive(p,p.turns,reply===initial||!p.online);
    showcase=reply.showcase;
    if(reply.programme && (!programme || reply.programme.at >= programme.at))programme=reply.programme;
    if(reply.club && (!club || reply.club.version>club.version)){
      const before=club;
      club=reply.club;
      if(club.founder===playerId&&club.requests.length>(before?.requests.length??0))
        handlers.notice?.('Nueva solicitud · Abre Multijugador para aprobar la plaza.');
      const duel=club.duel,prev=before?.duel;
      if(duel){
        const winner=club.members.find(m=>m.id===duel.winner);
        if(winner&&duel.winner!==prev?.winner)handlers.notice?.(winner.name+' gana el pique de Colón.');
        else if(duel.opponent===playerId&&duel.id!==prev?.id)handlers.notice?.('Te retan a un pique · Abre Multijugador.');
        else if([duel.host,duel.opponent].includes(playerId)){
          if(duel.start&&!prev?.start)handlers.notice?.('¡En posición! Salida en cinco segundos.');
          else if(duel.accepted&&!prev?.accepted)handlers.notice?.('Pique aceptado · Acércate a la salida de Colón.');
          else if(duel.progress[playerId]!==prev?.progress[playerId]){
            const next=nextControl(duel,playerId,reply.now);
            if(next)handlers.notice?.(duel.start?'Siguiente control · '+next.name:'Aparcado · Esperando al rival.');
          }
        }
      }
      if(club.party?.winner&&club.party.winner!==before?.party?.winner)
        handlers.notice?.('Ganador del concurso · '+club.members.find(m=>m.id===club!.party?.winner)?.name);
      else if(club.party&&club.party.id!==before?.party?.id&&club.party.host!==playerId)
        handlers.notice?.('Nuevo concurso · Entradas en Multijugador.');
      if(club.auction&&club.auction.id!==before?.auction?.id&&club.auction.seller!==playerId)
        handlers.notice?.('Subasta abierta · Puedes pujar durante un minuto.');
      for(const listener of subscribers)listener(club);
    }
    fleet.update(reply.vehicles, peers, now, latency, sent, reply === initial);
    if (motion.players(peers, playerId, now) || reply.vehicles?.some(v => Math.abs(v.speed) > .05)) lastRemote = now;
    direct.update(peers, playerId);
    if (!wasHttp && viaHttp()) {
      heartbeat = true;
      schedule(0);
    }
    if (changed(members, reply.peers)) {
      members = reply.peers.map(visiblePlayer);
      handlers.players(members);
    }
    if (snapshot) handlers.world(changes.overlay(snapshot), reply.snapshot?.author);
    if (previous !== revision || sent && sent.kind !== 'drive') direct.broadcast(pose, revision, history.time(now), true, fleet.local);
  }

  let lastCheck=-Infinity,started=0;
  function checkActivities(now:number){
    if(!club||jobs.length||now-lastCheck<750)return;
    const at=Date.now()+offset;
    const {auction,party,duel}=club;
    let order:ClubOrder|undefined;
    if(duel?.accepted&&!duel.winner&&[duel.host,duel.opponent].includes(playerId)){
      if(duel.start&&at>=duel.start&&started!==duel.start&&at<duel.ends){
        started=duel.start;
        if(at-started<4000)handlers.notice?.('¡Ya! · Primer control en Concepción Arenal.');
      }
      const gate=duel.progress[playerId];
      const target=nextControl(duel,playerId,at),car=fleet.local;
      if(target&&car&&Math.abs(car.y)<5&&(car.damage??0)<1&&
        ((gate===0&&Math.abs(car.speed)<2)||(duel.start&&at>=duel.start))&&
        Math.hypot(car.x-target.x,car.z-target.z)<21)
        order={kind:'gate',id:duel.id,gate};
    }
    if(!order&&auction&&at>=auction.ends)order={kind:'settleAuction',id:auction.id};
    if(!order&&party&&!party.closed&&at>=party.ends)order={kind:'closeEvent',id:party.id};
    if(order){
      lastCheck=now;
      void queue({order});
    }
  }

  async function sync() {
    if (stopped || request || hidden) return;
    if (Date.now() >= room.until) return end();
    const active = request = new AbortController();
    const now = lastSent = performance.now();
    const start = Date.now();
    const changed = moved(pose, delivered) || fresh;
    checkActivities(now);
    const job=jobs[0];
    const sendPose = !!job || !!vote || !!boarding?.value || heartbeat || pose.hold?.id !== delivered.hold?.id ||
      (pose.hold ? (changed || now - lastPose > 380) && (viaHttp() || now - lastPose > 1100)
        : (changed || settle) && (viaHttp() || now - lastPose > 2400));
    const refreshing = refreshWorld;
    const ticket=boarding;
    const input: Sync = {
      vote,cabin:ticket?.value,clubVersion:job?.version??club?.version,order:job?.order,programme:job?.programme,
      action: 'sync', id, connection, revision: refreshing ? 0x7fffffff : revision, frame: ++frame,
      pose: sendPose ? pose : undefined,
      trace: sendPose ? history.trace(now) : undefined,
      drive: fleet.request(history.time(now), now, viaHttp()||job?.order?.kind==='gate'),
      squad: squad.request(), turns: arena.request(),
      avatar, command: changes.command(seq), signals: direct.signals,
    };
    // Defer bulky LAN negotiation to the next tick when a mass collapse
    // and a full combat frame happen together. Never drop either action.
    if (input.signals && JSON.stringify(input).length > 40 * 1024) input.signals = undefined;
    const readOnly = !ticket && !refreshing && !input.turns && !input.squad && !input.drive && !input.command && !input.signals && !input.pose && !input.avatar &&
      !failures && now - lastWrite < 2500 && room.until - start > 37_000;
    try {
      const reply = await exchange(readOnly ? { action: 'peek', id, connection, revision, clubVersion:club?.version } : input, token, active.signal);
      if (stopped || active.signal.aborted) return;
      const self = reply.peers.find(p => p.id === playerId && p.connection === connection);
      const older = !self || reply.id !== id || reply.playerId !== playerId || self.frame < confirmed ||
        reply.revision < revision || reply.seq < seq || reply.heldUntil <= reply.now;
      // A Turso read replica may briefly show somebody who has already left,
      // an outdated connection or a previous pose. Verify it on the primary.
      const stale = readOnly && (squad.stale(reply) ||
        (fleet.driving !== null && !reply.vehicles?.some(v => v.driver === playerId && v.id === fleet.driving)) ||
        peers.some(known => !reply.peers.some(p =>
          p.id === known.id && p.connection === known.connection && p.frame >= known.frame &&
          (!known.online || p.online)))
      );
      if (older || stale || readOnly && reply.revision < remoteRevision) {
        heartbeat = true;
        schedule(0);
        return;
      }
      confirmed = self.frame;
      if (!readOnly) lastWrite = now;
      const until = start + Math.min(ROOM_GRACE_MS, reply.heldUntil - reply.now);
      room.until = Math.min(expires, Math.max(until, room.until));
      changes.ack(reply.seq);
      if (Math.abs(room.until - lastSaved) > 500 || room.pending) {
        room.pending = changes.save();
        rememberRoom(room);
        lastSaved = room.until;
      }
      heartbeat = false;
      if (input.pose) {
        if (input.pose === pose) fresh = false;
        settle = changed;
        delivered = input.pose;
        lastPose = now;
      }
      if (avatar === input.avatar) avatar = undefined;
      direct.acknowledge(input.signals);
      failures = 0;
      reconnectAt = -Infinity;
      const latency = performance.now() - now;
      slow = latency > 1500 ? slow + 1 : Math.max(0, slow - 1);
      if (!readOnly) remoteRevision = reply.revision;
      if (refreshing) {
        // A hidden canvas may have skipped the frame that applied a fracture.
        // Rehydrate from a fresh authoritative bitmap even at equal revision.
        baseline = undefined;
      }
      if(input.vote===vote)vote=undefined;
      arena.ack(input.turns);
      squad.update(reply, input.squad);
      apply(reply, latency * .5, input.drive);
      if(job && jobs[0]===job){
        jobs.shift();
        job.resolve(reply.orderError??'');
      }
      if(ticket&&ticket===boarding){
        boarding=undefined;
        const car=reply.vehicles?.find(v=>v.id===ticket.value?.car&&v.driver===ticket.value.driver);
        ticket.resolve(car?.passengers?.find(p=>p.id===playerId)?.seat??0);
      }
      if (refreshing) {
        refreshWorld = false;
        awaitingResume = false;
      }
      announce(slow >= 3 ? 'slow' : 'live');
    } catch (error) {
      if (stopped || active.signal.aborted) return;
      if (error instanceof RoomFailure && error.permanent) return end(error.message);
      failures++;
      const backoff = error instanceof RoomFailure && error.status === 429 ? 5000 : Math.min(4000, 350 * 2 ** (failures - 1));
      reconnectAt = performance.now() + Math.min(backoff, Math.max(0, room.until - Date.now()));
      if (failures >= 2) announce('reconnecting');
    } finally {
      if (request === active) {
        request = undefined;
        const now = performance.now();
        const delay = Math.min(wakeAt - now, changes.delay(now), cadence() - (now - lastSent));
        wakeAt = Infinity;
        schedule(Math.max(0, delay));
      }
    }
  }

  function pause() {
    if (stopped || hidden) return;
    hidden = true;
    cancelJobs();
    squad.pause();
    cancelBoarding();
    fleet.cancel();
    history.reset();
    cancel();
    const start = Date.now();
    // Mobile page dismissal can precede fetch completion. The server independently checks expiry.
    if (start >= room.until) return;
    room.until = Math.min(start + ROOM_GRACE_MS, expires);
    changes.dropLoads();
    const command = changes.command(seq, performance.now(), true);
    room.pending = changes.save();
    rememberRoom(room);
    void exchange({
      action: 'pause', id, connection, frame: ++frame,
      pose: { ...pose, action: 0, hold: undefined }, avatar, command,
      drive: fleet.request(history.time(performance.now()), performance.now(), true, 'pause'),
    }, token).catch(() => undefined);
  }

  function restore() {
    if (stopped || !hidden || document.hidden) return;
    if (Date.now() >= room.until) return end();
    hidden = false;
    awaitingResume = true;
    announce('reconnecting', 'Recuperando tu plaza…');
    // Make the first visible frame a write, even if a delayed pause is still in flight.
    heartbeat = refreshWorld = true;
    lastMotion = performance.now();
    direct = links();
    online();
  }

  function visibility() {
    if (document.hidden) pause();
    else restore();
  }

  function online() {
    heartbeat = refreshWorld = true;
    reconnectAt = -Infinity;
    schedule(0);
  }

  squad.update(initial);
  apply(initial, transitMs);
  announce('live');
  rememberRoom(room);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', restore);
  window.addEventListener('online', online);
  window.addEventListener('focus', restore);
  document.addEventListener('resume', restore);
  document.addEventListener('visibilitychange', visibility);
  if (document.hidden) pause();
  else schedule(Math.min(cadence(), changes.delay(performance.now())));

  return {
    get resynchronizing() { return !stopped && (hidden || awaitingResume); },
    id, playerId, code: publicCode.test(room.invite) ? room.invite : undefined,
    inviteUrl: location.origin + '/distrito/reflejo' + (publicCode.test(room.invite) ? '#abierta=' : '#sala=') + room.invite,
    serverTime:()=>Date.now()+offset,
    club:()=>club,
    raceTarget:()=>nextControl(club?.duel,playerId,Date.now()+offset),
    onClub(fn){subscribers.add(fn);return ()=>{subscribers.delete(fn)}},
    theatre:()=>programme,
    perform:proposal=>queue({programme:proposal}),
    manage:order=>queue({order}),
    story(story){
      if(!club||jobs.some(job=>job.order?.kind==='publish'&&job.order.story===story))return;
      void queue({order:{kind:'publish',story}});
    },
    play(event){
      if(stopped||hidden)return;
      const turns=arena.send(event);
      if(turns){direct.squad({turns});schedule(0)}
    },
    turns:()=>arena.read(),
    squad: () => squad.packet,
    lead(value) { if (!stopped && !hidden) squad.lead(value); },
    assist(value) { if (!stopped && !hidden) squad.assist(value); },
    sample: now => stopped ? [] : motion.sample(now),
    get driving() { return stopped ? null : fleet.driving; },
    showcase:()=>showcase,
    vote(choice){if(!stopped&&!hidden){vote=choice;schedule(0)}},
    board(value) {
      cancelBoarding();
      if(stopped||hidden||value&&(fleet.immediate||fleet.driving!==null))return Promise.resolve(0);
      return new Promise<number>(resolve=>{boarding={value,resolve};schedule(0)});
    },
    takeVehicle: (value,places) => stopped || hidden || boarding?.value ? Promise.resolve(null) : fleet.take(value,places),
    drive(value) {
      if (stopped || hidden) return;
      fleet.drive(value);
      if (fleet.moving && viaHttp()) schedule(0);
    },
    park(value) { if (!stopped) fleet.park(value); },
    vehicles: now => stopped ? [] : fleet.vehicles(now),
    sendPose(value, timestamp) {
      if (stopped || hidden) return;
      if(club?.duel)checkActivities(performance.now());
      const next = compactPose(value);
      if (!validPose(next)) return;
      const tick = performance.now();
      const now = timestamp !== undefined && timestamp <= tick && timestamp > tick - 300 ? timestamp : tick;
      const attachment = next.hold?.id !== pose.hold?.id;
      const tapped = next.action !== pose.action || attachment;
      if (moved(next, pose)) {
        pose = next;
        fresh = true;
        lastMotion = now;
      }
      history.record(pose, now);
      direct.broadcast(pose, revision, history.time(now), tapped, fleet.local);
      if (attachment || (viaHttp() && (fresh || settle))) schedule(0);
    },
    sendAvatar(value) {
      if (stopped) return;
      avatar = { ...value };
      schedule(0);
    },
    change(change) {
      if (stopped) return;
      changes.push(change);
      schedule(Math.max(20, changes.delay(performance.now())));
    },
    async leave() {
      if (stopped) return;
      stop();
      const now=performance.now();
      await depart(room,changes,seq,frame,revision,fleet.request(history.time(now),now,true,'leave'));
    },
    dispose() {
      if (stopped) return;
      pause();
      stop();
    },
  };
}
