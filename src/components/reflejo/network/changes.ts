import type { Change, World } from './types';
import { MAX_PARTS, MAX_PATCH, ROOM_VERSION, type RoomReply } from './wire';

export type PendingChanges = {
  sending?: { seq: number; changes: Change[] };
  pieces: [string, boolean][];
  bridge?: number;
};

export function validPiece(id: string) {
  return typeof id === 'string' && /^(0|[1-9][0-9]{0,4})$/.test(id) && Number(id) < MAX_PARTS;
}

export function readWorld(reply: RoomReply): World | undefined {
  const snapshot = reply.snapshot;
  if (!snapshot) return;
  const broken: string[] = [];
  for (let word = 0; word < snapshot.damage.length; word++) {
    const mask = snapshot.damage[word];
    if (mask === 0) continue;
    for (let bit = 0; bit < 32; bit++) {
      if ((mask & (1 << bit)) !== 0) broken.push(String(word * 32 + bit));
    }
  }
  return { version: ROOM_VERSION, revision: reply.revision, broken, bridge: snapshot.bridge };
}

/** Keep at most one assignment per part. A sent command remains immutable until acknowledged. */
export class Changes {
  private pieces = new Map<string, boolean>();
  private bridge: number | undefined;
  private sending?: { seq: number; changes: Change[] };

  get waiting() {
    return !!this.sending || this.queued;
  }

  get queued() {
    return this.bridge !== undefined || this.pieces.size > 0;
  }

  save(): PendingChanges | undefined {
    if (!this.waiting) return;
    return { sending: this.sending, pieces: Array.from(this.pieces), bridge: this.bridge };
  }

  /** Replay only unacknowledged edits after a reload. The server may have received the final pause. */
  restore(saved: PendingChanges | undefined, acknowledged: number) {
    if (!saved) return;
    if (saved.sending?.seq === acknowledged + 1 && Array.isArray(saved.sending.changes)) {
      for (const change of saved.sending.changes.slice(0, 3)) {
        if (change?.kind === 'bridge') this.push(change);
        else if (['break','repair'].includes(change?.kind) && Array.isArray(change.ids)) {
          this.push({ ...change, ids: change.ids.slice(0, MAX_PATCH) });
        }
      }
    }
    if (Array.isArray(saved.pieces)) {
      for (const pair of saved.pieces.slice(0, MAX_PARTS)) {
        if (Array.isArray(pair) && validPiece(pair[0]) && typeof pair[1] === 'boolean') this.pieces.set(pair[0], pair[1]);
      }
    }
    if (saved.bridge !== undefined) this.push({ kind: 'bridge', value: saved.bridge });
  }

  push(change: Change) {
    if (change.kind === 'bridge') {
      if (Number.isFinite(change.value)) this.bridge = Math.min(1, Math.max(0, change.value));
    } else {
      for (const id of change.ids) if (validPiece(id)) this.pieces.set(id, change.kind === 'break');
    }
  }

  command(lastSeq: number) {
    if (this.sending || !this.waiting) return this.sending;
    const changes: Change[] = [];
    const broken: string[] = [];
    const repaired: string[] = [];
    for (const [id, value] of this.pieces) {
      this.pieces.delete(id);
      (value ? broken : repaired).push(id);
      if (broken.length + repaired.length >= MAX_PATCH) break;
    }
    if (broken.length) changes.push({ kind: 'break', ids: broken });
    if (repaired.length) changes.push({ kind: 'repair', ids: repaired });
    if (this.bridge !== undefined) changes.push({ kind: 'bridge', value: this.bridge });
    this.bridge = undefined;
    this.sending = { seq: lastSeq + 1, changes };
    return this.sending;
  }

  ack(seq: number) {
    if (this.sending && seq >= this.sending.seq) this.sending = undefined;
  }

  /** Don't let an old snapshot undo a local action still waiting for the server. */
  overlay(world: World): World {
    if (!this.waiting) return world;
    const broken = new Set(world.broken);
    let bridge = world.bridge;
    for (const change of this.sending?.changes ?? []) {
      if (change.kind === 'bridge') bridge = change.value;
      else for (const id of change.ids) {
        if (change.kind === 'break') broken.add(id);
        else broken.delete(id);
      }
    }
    for (const [id, value] of this.pieces) {
      if (value) broken.add(id);
      else broken.delete(id);
    }
    return { ...world, broken: Array.from(broken), bridge: this.bridge ?? bridge };
  }
}
