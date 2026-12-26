import { publicCode } from './invitations';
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
    forgetRoom(token);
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
    if (avatar || vote || boarding || direct.dirty || fleet.immediate) return 20;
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

  async function sync() {
    if (stopped || request || hidden) return;
    if (Date.now() >= room.until) return end();
    const active = request = new AbortController();
    const now = lastSent = performance.now();
    const start = Date.now();
    const changed = moved(pose, delivered) || fresh;
    const sendPose = !!vote || !!boarding?.value || heartbeat || pose.hold?.id !== delivered.hold?.id ||
      (pose.hold ? (changed || now - lastPose > 380) && (viaHttp() || now - lastPose > 1100)
        : (changed || settle) && (viaHttp() || now - lastPose > 2400));
    const refreshing = refreshWorld;
    const ticket=boarding;
    const input: Sync = {
      vote,cabin:ticket?.value,
      action: 'sync', id, connection, revision: refreshing ? 0x7fffffff : revision, frame: ++frame,
      pose: sendPose ? pose : undefined,
      trace: sendPose ? history.trace(now) : undefined,
      drive: fleet.request(history.time(now), now, viaHttp()),
      squad: squad.request(), turns: arena.request(),
      avatar, command: changes.command(seq), signals: direct.signals,
    };
    // Defer bulky LAN negotiation to the next tick when a mass collapse
    // and a full combat frame happen together. Never drop either action.
    if (input.signals && JSON.stringify(input).length > 40 * 1024) input.signals = undefined;
    const readOnly = !ticket && !refreshing && !input.turns && !input.squad && !input.drive && !input.command && !input.signals && !input.pose && !input.avatar &&
      !failures && now - lastWrite < 2500 && room.until - start > 37_000;
    try {
      const reply = await exchange(readOnly ? { action: 'peek', id, connection, revision } : input, token, active.signal);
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
      forgetRoom(token);
      // Leaving just after a large collapse can span multiple batches. Flush
      // queued batches first, then include the last one in the release request.
      // A stalled connection must not keep the player in the menu indefinitely.
      const controller = new AbortController();
      const deadline = setTimeout(() => controller.abort(), 1800);
      let command = changes.command(seq, performance.now(), true);
      try {
        while (command && changes.queued) {
          const reply = await exchange({
            action: 'sync', id, connection, revision, frame: ++frame, command,
          }, token, controller.signal);
          if (reply.seq < command.seq) break;
          changes.ack(reply.seq);
          command = changes.command(reply.seq, performance.now(), true);
        }
      } catch {
        // A lost response can be retried safely with the same sequence number.
      } finally {
        clearTimeout(deadline);
      }
      try {
        const now = performance.now();
        await exchange({
          action: 'leave', id, connection, frame: ++frame, command,
          drive: fleet.request(history.time(now), now, true, 'leave'),
        }, token);
      } catch {
        // The server also frees the slot when heartbeats cease.
      }
    },
    dispose() {
      if (stopped) return;
      pause();
      stop();
    },
  };
}
