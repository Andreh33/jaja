import type { Pose, VehiclePose } from './types';
import { ROOM_VERSION, type Peer, type Signal, type SquadInput } from './wire';
import { onlyLocal } from './local-sdp';
import { randomHex } from './http';
import { validCar } from './fleet';
import { validPose } from './movement';

type Link = {
  id: string;
  connection: string;
  pc: RTCPeerConnection;
  channel?: RTCDataChannel;
  call: string;
  expires: number;
  applied: boolean;
  sent: number;
  received: number;
  at: number;
  window: number;
  count: number;
};
type Receive = (id: string, connection: string, pose: Pose, revision: number, at: number, car?: VehiclePose) => void;

export const directAvailable = () => typeof RTCPeerConnection === 'function';

function gathering(pc: RTCPeerConnection) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise<void>(resolve => {
    const finish = () => {
      clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', check);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === 'complete' || pc.signalingState === 'closed') finish();
    };
    const timer = setTimeout(finish, 1900);
    pc.addEventListener('icegatheringstatechange', check);
  });
}

/** Opportunistic same-network acceleration. The server remains the authority for world changes. */
export class LocalLinks {
  private links = new Map<string, Link>();
  private failed = new Map<string, number>();
  private outgoing: Record<string, Signal> = {};
  private changed = false;
  private sending = 0;
  private disposed = false;

  constructor(private wake: () => void, private receive: Receive, private combat?: (id: string, data: unknown) => void) {}

  get dirty() { return this.changed; }

  get negotiating() {
    return Array.from(this.links.values()).some(link => link.channel?.readyState !== 'open');
  }

  connected(peer: Peer) {
    const link = this.links.get(peer.id);
    return link?.connection === peer.connection && link.channel?.readyState === 'open' &&
      performance.now() - link.at < 440;
  }

  /** Send only the most recent description for each peer. Clear it once established. */
  get signals() { return this.changed ? this.outgoing : undefined; }

  acknowledge(sent?: Record<string, Signal>) {
    if (sent === this.outgoing) this.changed = false;
  }

  private clearSignal(id: string) {
    if (!(id in this.outgoing)) return;
    this.outgoing = { ...this.outgoing };
    delete this.outgoing[id];
    this.changed = true;
    if (!this.disposed) this.wake();
  }

  private drop(link: Link, failed = false) {
    if (this.links.get(link.id) !== link) return;
    this.links.delete(link.id);
    if (failed) {
      // A suspended mobile tab can resume with the same connection id.
      this.failed.set(link.connection, performance.now() + (link.received ? 1200 : 25_000));
      if (!this.disposed) this.wake();
    }
    this.clearSignal(link.id);
    link.channel?.close();
    link.pc.close();
  }

  private bind(link: Link, channel: RTCDataChannel) {
    if (channel.label !== ROOM_VERSION || link.channel || this.links.get(link.id) !== link) {
      channel.close();
      return;
    }
    link.channel = channel;
    channel.onclose = channel.onerror = () => this.drop(link, true);
    channel.onopen = () => {
      link.expires = performance.now() + 4500;
      this.clearSignal(link.id);
    };
    channel.onmessage = ({ data }) => {
      if (typeof data !== 'string' || data.length > (data[0] === '{' ? 8192 : 320) || this.links.get(link.id) !== link) return;
      const now = performance.now();
      if (now - link.window > 1000) {
        link.window = now;
        link.count = 0;
      }
      if (++link.count > 60) return;
      try {
        const sample = JSON.parse(data);
        if (data[0] === '{') {
          this.combat?.(link.id, sample);
          return;
        }
        if (!Array.isArray(sample) || (sample.length !== 9 && sample.length !== 10 && sample.length !== 17 && sample.length !== 18 && sample.length !== 19)) return;
        const [sequence, revision, stamp, x, y, z, yaw, pitch, action] = sample;
        const pose: Pose = { x, y, z, yaw, pitch, action, ...(sample.length === 10 ? {hold:sample[9]} : {}) };
        if (!Number.isInteger(stamp) || stamp < 0 || stamp > 2147483647 || !Number.isSafeInteger(sequence) || sequence <= link.received ||
            !Number.isSafeInteger(revision) || revision < 0 || !validPose(pose)) return;
        let car: VehiclePose | undefined;
        if (sample.length >= 17) {
          const [, , , , , , , , , id, x, y, z, yaw, speed, steer, lights, damage, tuning] = sample;
          car = { id, x, y, z, yaw, speed, steer, lights, damage, ...(tuning===undefined?{}:{tuning}) };
          if (!validCar(car)) return;
        }
        link.received = sequence;
        link.at = now;
        this.receive(link.id, link.connection, pose, revision, stamp, car);
      } catch { /* Ignore malformed poses. */ }
    };
  }

  private async describe(link: Link, offer?: Signal) {
    const pc = link.pc;
    if (offer) {
      await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
    } else {
      this.bind(link, pc.createDataChannel(ROOM_VERSION, { ordered: false, maxRetransmits: 0 }));
      await pc.setLocalDescription(await pc.createOffer());
    }
    await gathering(pc);
    if (this.links.get(link.id) !== link || link.channel?.readyState === 'open') return;
    const sdp = onlyLocal(pc.localDescription?.sdp ?? '');
    if (!sdp) return this.drop(link, true);
    const signal: Signal = { type: offer ? 'answer' : 'offer', call: link.call, to: link.connection, sdp };
    this.outgoing = { ...this.outgoing, [link.id]: signal };
    this.changed = true;
    this.wake();
  }

  private open(peer: Peer, offer?: Signal) {
    try {
      const pc = new RTCPeerConnection({ iceServers: [], iceCandidatePoolSize: 0 });
      const link: Link = {
        id: peer.id, connection: peer.connection, pc, call: offer?.call ?? randomHex(12),
        expires: performance.now() + 10000, applied: false, sent: 0, received: 0, at: -Infinity, window: 0, count: 0,
      };
      this.links.set(peer.id, link);
      pc.ondatachannel = event => this.bind(link, event.channel);
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.drop(link, true);
      };
      void this.describe(link, offer).catch(() => this.drop(link, true));
    } catch { this.failed.set(peer.connection, performance.now() + 25_000); }
  }

  update(peers: Peer[], self: string) {
    if (!directAvailable() || this.disposed) return;
    const available = peers.filter(p => p.id !== self && p.online && p.rtc);
    for (const link of this.links.values()) {
      if (!available.some(p => p.id === link.id && p.connection === link.connection)) this.drop(link);
      else if (performance.now() > link.expires &&
        (link.channel?.readyState !== 'open' || performance.now() - link.at > 4500)) this.drop(link, true);
    }
    for (const [connection, retry] of this.failed) {
      if (performance.now() >= retry || !available.some(p => p.connection === connection)) this.failed.delete(connection);
    }
    for (const peer of available) {
      if (this.failed.has(peer.connection) && peer.signal?.type !== 'offer') continue;
      const link = this.links.get(peer.id);
      // The lexical tie break selects one offerer, including after a seat is recycled.
      const offerer = self < peer.id;
      const signal = peer.signal;
      if (!link) {
        if (offerer) this.open(peer);
        else if (signal?.type === 'offer') this.open(peer, signal);
      } else if (!offerer && signal?.type === 'offer' && signal.call !== link.call) {
        this.drop(link);
        this.open(peer, signal);
      } else if (offerer && signal?.type === 'answer' && link.call === signal.call && !link.applied) {
        link.applied = true;
        void link.pc.setRemoteDescription({ type: 'answer', sdp: signal.sdp }).catch(() => this.drop(link, true));
      }
    }
  }

  broadcast(pose: Pose, revision: number, stamp: number, immediate = false, car?: VehiclePose) {
    const now = performance.now();
    if (!this.links.size || (!immediate && now - this.sending < 44)) return;
    this.sending = now;
    for (const link of this.links.values()) {
      const channel = link.channel;
      if (!channel || channel.readyState !== 'open' || channel.bufferedAmount > 8192) continue;
      try {
        channel.send(JSON.stringify([
          ++link.sent, revision, stamp, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, pose.action,
          ...(!car && pose.hold ? [pose.hold] : []),
          ...(car ? [car.id, car.x, car.y, car.z, car.yaw, car.speed, car.steer, car.lights] : []),
          ...(car?.tuning ? [car.damage??0,car.tuning] : car?.damage === undefined ? [] : [car.damage]),
        ]));
      } catch { this.drop(link, true); }
    }
  }

  squad(value: SquadInput | {turns:import('./arena').Turn[]}) {
    if (!this.links.size) return;
    const data = JSON.stringify(value);
    for (const link of this.links.values()) {
      const channel = link.channel;
      if (!channel || channel.readyState !== 'open' || channel.bufferedAmount > 8192) continue;
      try { channel.send(data); } catch { this.drop(link, true); }
    }
  }

  close() {
    this.disposed = true;
    for (const link of this.links.values()) this.drop(link);
    this.failed.clear();
  }
}
