import type { SquadEvent, SquadPacket, SquadState } from '../war/protocol';
import type { RoomReply, SquadInput } from './wire';
import { EVENT_LIMIT, validEvent, validSquad, validState } from './squad-check';

/** Combat rides the room heartbeat. HTTP chooses the leader and match. LAN
 * packets only accelerate an already accepted match. Each shot is identified
 * by (match, seat, seq), so merging both paths never creates a second hit. */
export class Squad {
  packet: SquadPacket = { host: -1, state: null, events: [] };
  private confirmed: SquadState | null = null;
  private pending: SquadState | null | undefined;
  private shots: SquadEvent[] = [];
  private dirty = false;
  private peers = new Map<string, number>();
  private established = false;
  private lastHint = -Infinity;

  constructor(private seat: number, private wake: () => void, private send: (data: SquadInput) => void) {}

  get active() { return !!this.packet.state || this.pending !== undefined || this.dirty; }

  private merge(seat: number, events: SquadEvent[]) {
    const packet = this.packet;
    if (!packet.state || !events.length) return;
    const queue = packet.events.filter(e => e.seat === seat);
    let seq = queue[queue.length - 1]?.event.seq ?? 0;
    for (const event of events) {
      if (event.match !== packet.state.match || event.seq <= seq) continue;
      queue.push({ seat, event });
      seq = event.seq;
    }
    if (!queue.length) return;
    packet.events = packet.events.filter(e => e.seat !== seat).concat(queue.slice(-EVENT_LIMIT));
  }

  private display(state: SquadState | null) {
    if (state?.match !== this.packet.state?.match) {
      this.packet.events = [];
      this.shots = [];
      this.dirty = false;
    }
    this.packet.state = state;
  }

  lead(value: SquadState | null) {
    if (this.packet.host !== this.seat || (value !== null && !validState(value))) return;
    const state = this.packet.state;
    if (state && value && state.match === value.match && state.tick >= value.tick) return;
    this.display(value);
    this.pending = value;
    // Do not preview a handover until the new leader has committed a tick.
    // The old leader may regain focus during this first write.
    if (!value || value.match !== this.confirmed?.match) this.established = false;
    if (!value || this.established) this.send({ previous: this.confirmed?.match ?? 0, state: value });
    this.wake();
  }

  assist(event: SquadEvent) {
    if (!validEvent(event) || event.match !== this.packet.state?.match ||
        event.seq <= (this.shots[this.shots.length - 1]?.seq ?? 0)) return;
    this.shots.push(event);
    if (this.shots.length > EVENT_LIMIT) this.shots.shift();
    this.dirty = true;
    this.merge(this.seat, [event]);
    this.send({ previous: event.match, events: this.shots.slice(-4) });
    this.wake();
  }

  request(): SquadInput | undefined {
    if (this.pending === undefined && !this.dirty) return;
    return {
      previous: this.confirmed?.match ?? 0, state: this.pending,
      events: this.dirty ? this.shots.slice() : undefined,
    };
  }

  // A read replica can be behind a just-acknowledged start/stop.
  stale(reply: RoomReply) {
    const next = reply.squad?.state;
    return this.confirmed?.match !== next?.match || !!(this.confirmed && next && this.confirmed.tick > next.tick);
  }

  update(reply: RoomReply, sent?: SquadInput) {
    const incoming = reply.squad;
    const host = incoming?.host ?? reply.peers.find(p => p.online)?.seat ?? -1;
    this.peers.clear();
    for (const p of reply.peers) if (p.online) this.peers.set(p.id, p.seat);
    const changed = this.packet.host !== host;
    this.packet.host = host;
    this.confirmed = incoming?.state ?? null;
    if (changed || !this.confirmed) this.established = false;
    if (host === this.seat && sent?.state && this.confirmed?.match === sent.state.match &&
        this.confirmed.tick === sent.state.tick) this.established = true;
    if (host !== this.seat || this.pending === sent?.state || this.pending && this.confirmed &&
        this.pending.match === this.confirmed.match && this.pending.tick <= this.confirmed.tick) this.pending = undefined;
    if (sent?.events?.at(-1)?.seq === this.shots.at(-1)?.seq) this.dirty = false;
    const current = this.packet.state;
    if (this.pending === undefined && (changed || !current || !this.confirmed ||
      current.match !== this.confirmed.match || this.confirmed.tick >= current.tick)) {
      this.display(this.confirmed);
    }
    if (incoming?.events.length) {
      for (let seat = 0; seat < 5; seat++) {
        this.merge(seat, incoming.events.filter(e => e.seat === seat).map(e => e.event));
      }
    }
  }

  pause() {
    this.established = false;
    // The returning host must first see the latest authoritative round.
    this.pending = undefined;
    this.packet.host = -1;
  }

  direct(id: string, value: unknown) {
    const seat = this.peers.get(id);
    if (seat === undefined || !validSquad(value)) return;
    const { state, events } = value;
    const current = this.packet.state;
    if (state !== undefined && seat === this.packet.host) {
      if (state && current && state.match === current.match) {
        if (state.tick > current.tick) this.packet.state = state;
      } else if (performance.now() - this.lastHint > 460) {
        this.lastHint = performance.now();
        this.wake();
      }
    }
    if (events) this.merge(seat, events);
  }
}
