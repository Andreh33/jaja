import type { Avatar, Player, RoomClient, RoomHandlers, RoomStatus } from './types';
import { ROOM_GRACE_MS, type Peer, type RoomReply, type Sync } from './wire';
import { Changes, readWorld } from './changes';
import { exchange, RoomFailure } from './http';
import { Motion, compactPose, moved, validPose, visiblePlayer } from './movement';
import { LocalLinks } from './local-links';
import { forgetRoom, rememberRoom, type SavedRoom } from './session';

function changed(list: Player[], peers: Peer[]) {
  if (list.length !== peers.length) return true;
  return peers.some((peer, i) => {
    const old = list[i];
    return old.id !== peer.id || old.seat !== peer.seat || old.online !== peer.online ||
      old.avatar.kind !== peer.avatar.kind || old.avatar.color !== peer.avatar.color;
  });
}

/** HTTP is always sufficient. Local peers can additionally exchange poses at display-friendly rates. */
export function liveRoom(initial: RoomReply, room: SavedRoom, handlers: RoomHandlers): RoomClient {
  const { playerId, id } = initial;
  const { token, connection } = room;
  const expires = Date.now() + Math.max(0, initial.expires - initial.now);
  const mine = initial.peers.find(p => p.id === playerId);
  if (!mine) throw new Error('No se pudo reservar tu plaza.');
  const motion = new Motion();
  const changes = new Changes();
  changes.restore(room.pending, initial.seq);
  let stopped = false;
  let hidden = false;
  let request: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let due = Infinity;
  let wakeAt = Infinity;
  let lastSent = -Infinity;
  let lastPose = performance.now();
  let lastWrite = performance.now();
  let lastSaved = 0;
  let heartbeat = false;
  let lastRemote = -Infinity;
  let lastNotice = -Infinity;
  let reconnectAt = -Infinity;
  let failures = 0;
  let slow = 0;
  let frame = mine.frame;
  let revision = initial.revision;
  let seq = initial.seq;
  let pose = mine.pose;
  let delivered = pose;
  let edges = 0;
  let avatar: Avatar | undefined;
  let status: RoomStatus | undefined;
  let members: Player[] = [];
  let peers: Peer[] = [];

  function links() {
    return new LocalLinks(() => schedule(30), (peer, source, position, known) => {
      const now = performance.now();
      motion.direct(peer, source, position, now);
      // A revision hint may hasten an HTTP read, never grant authority to a peer.
      if (known > revision && now - lastNotice > 300) {
        lastNotice = now;
        schedule(0);
      }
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
    cancel();
    window.removeEventListener('pagehide', pause);
    window.removeEventListener('pageshow', restore);
    window.removeEventListener('online', online);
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
    const next = Math.max(now + delay, lastSent + 185, reconnectAt);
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
    if (changes.waiting || avatar || direct.dirty) return 20;
    if (direct.negotiating) return 275;
    if (!peers.some(p => p.online)) return 1250;
    if (!viaHttp()) return 1350;
    return performance.now() - lastRemote < 1400 ? 255 : 550;
  }

  function apply(reply: RoomReply) {
    const now = performance.now();
    const snapshot = readWorld(reply);
    const previous = revision;
    revision = reply.revision;
    seq = reply.seq;
    peers = reply.peers.filter(p => p.id !== playerId);
    if (motion.players(peers, playerId, now)) lastRemote = now;
    direct.update(peers, playerId);
    if (changed(members, reply.peers)) {
      members = reply.peers.map(visiblePlayer);
      handlers.players(members);
    }
    if (snapshot) handlers.world(changes.overlay(snapshot), reply.snapshot?.author);
    if (previous !== revision) direct.broadcast(pose, revision, true);
  }

  async function sync() {
    if (stopped || request || hidden) return;
    if (Date.now() >= room.until) return end();
    const active = request = new AbortController();
    const now = lastSent = performance.now();
    const start = Date.now();
    const pending = edges;
    edges = 0;
    const sendPose = heartbeat || pending || (moved(pose, delivered) && (viaHttp() || now - lastPose > 2400));
    const input: Sync = {
      action: 'sync', id, connection, revision, frame: ++frame,
      pose: sendPose ? { ...pose, action: pose.action | pending } : undefined,
      avatar, command: changes.command(seq), signals: direct.signals,
    };
    const readOnly = !input.command && !input.signals && !input.pose && !input.avatar &&
      !failures && now - lastWrite < 2500 && room.until - start > 37_000;
    try {
      const reply = await exchange(readOnly ? { action: 'peek', id, connection, revision } : input, token, active.signal);
      if (stopped || active.signal.aborted) return;
      if (readOnly && (reply.revision < revision || reply.seq < seq || reply.heldUntil <= reply.now)) {
        heartbeat = true;
        schedule(0);
        return;
      }
      if (!readOnly) lastWrite = now;
      room.until = start + Math.min(ROOM_GRACE_MS, reply.heldUntil - reply.now);
      changes.ack(reply.seq);
      if (Math.abs(room.until - lastSaved) > 500 || room.pending) {
        room.pending = changes.save();
        rememberRoom(room);
        lastSaved = room.until;
      }
      heartbeat = false;
      if (input.pose) {
        delivered = input.pose;
        lastPose = now;
      }
      if (avatar === input.avatar) avatar = undefined;
      direct.acknowledge(input.signals);
      failures = 0;
      reconnectAt = -Infinity;
      const latency = performance.now() - now;
      slow = latency > 1500 ? slow + 1 : Math.max(0, slow - 1);
      apply(reply);
      announce(slow >= 3 ? 'slow' : 'live');
    } catch (error) {
      if (stopped || active.signal.aborted) return;
      if (error instanceof RoomFailure && error.permanent) return end(error.message);
      edges |= pending;
      failures++;
      const backoff = error instanceof RoomFailure && error.status === 429 ? 5000 : Math.min(4000, 350 * 2 ** (failures - 1));
      reconnectAt = performance.now() + Math.min(backoff, Math.max(0, room.until - Date.now()));
      if (failures >= 2) announce('reconnecting');
    } finally {
      if (request === active) {
        request = undefined;
        const now = performance.now();
        const delay = Math.min(wakeAt - now, cadence() - (now - lastSent));
        wakeAt = Infinity;
        schedule(Math.max(0, delay));
      }
    }
  }

  function pause() {
    if (stopped || hidden) return;
    hidden = true;
    cancel();
    const start = Date.now();
    // Mobile page dismissal can precede fetch completion. The server independently checks expiry.
    if (start >= room.until) return;
    room.until = Math.min(start + ROOM_GRACE_MS, expires);
    const command = changes.command(seq);
    room.pending = changes.save();
    rememberRoom(room);
    void exchange({
      action: 'pause', id, connection, frame: ++frame,
      pose: { ...pose, action: 0 }, avatar, command,
    }, token).catch(() => undefined);
  }

  function restore() {
    if (stopped || !hidden || document.hidden) return;
    if (Date.now() >= room.until) return end();
    hidden = false;
    // Make the first visible frame a write, even if a delayed pause is still in flight.
    heartbeat = true;
    direct = links();
    online();
  }

  function visibility() {
    if (document.hidden) pause();
    else restore();
  }

  function online() {
    reconnectAt = -Infinity;
    schedule(0);
  }

  apply(initial);
  announce('live');
  rememberRoom(room);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', restore);
  window.addEventListener('online', online);
  document.addEventListener('visibilitychange', visibility);
  if (document.hidden) pause();
  else schedule(cadence());

  return {
    id, playerId, inviteUrl: location.origin + '/distrito/reflejo#sala=' + room.invite,
    sample: now => stopped ? [] : motion.sample(now),
    sendPose(value) {
      if (stopped || hidden) return;
      const next = compactPose(value);
      if (!validPose(next)) return;
      const tapped = next.action & ~pose.action & 14;
      pose = next;
      direct.broadcast(pose, revision, !!tapped);
      if (viaHttp()) {
        edges |= tapped;
        if (tapped || moved(pose, delivered)) schedule(tapped ? 0 : Math.max(0, lastSent + 250 - performance.now()));
      }
    },
    sendAvatar(value) {
      if (stopped) return;
      avatar = { ...value };
      schedule(0);
    },
    change(change) {
      if (stopped) return;
      changes.push(change);
      schedule(20);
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
      let command = changes.command(seq);
      try {
        while (command && changes.queued) {
          const reply = await exchange({
            action: 'sync', id, connection, revision, frame: ++frame, command,
          }, token, controller.signal);
          if (reply.seq < command.seq) break;
          changes.ack(reply.seq);
          command = changes.command(reply.seq);
        }
      } catch {
        // A lost response can be retried safely with the same sequence number.
      } finally {
        clearTimeout(deadline);
      }
      try {
        await exchange({ action: 'leave', id, connection, frame: ++frame, command }, token);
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
