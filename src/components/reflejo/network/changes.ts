import { compactHit, MAX_HITS, validHit, validSky, type Sky } from './street';
import type { CrowdHit } from '../paseantes';
import type { Change, CraneId, CranePosition, Cranes, Strike, World } from './types';
import { BRIDGE_PER_MS, HOUSE_LIMIT, MAX_PARTS, MAX_PATCH, MAX_IMPACTS, onMap, validDamageId, VERTICAL_LIMIT, ROOM_VERSION, type RoomReply } from './wire';
import { eachHouse, validHouses } from './house-words';

export type PendingChanges = {
  sending?: { seq: number; changes: Change[] };
  pieces: [string, boolean][];
  bridge?: number;
  cranes?: Cranes;
  impacts?: Strike[];
  sky?: Sky;
};

export function validStrike(s: Strike | undefined): s is Strike {
  return !!s && Number.isInteger(s.key) && s.key > 0 && s.key < 2147483647 &&
    Number.isFinite(s.power) && s.power >= 0 && s.power <= 1 &&
    onMap(s.x,s.z) &&
    Number.isFinite(s.y) && Math.abs(s.y) <= VERTICAL_LIMIT &&
    (s.kind === 'hand' || s.kind === 'rocket' || s.kind === 'repair');
}

export function validPiece(id: string) {
  return typeof id === 'string' && /^(0|[1-9][0-9]{0,6})$/.test(id) && validDamageId(Number(id));
}

const craneIds = ['oeste', 'este'] as const;
function validArm(position: CranePosition | undefined): position is CranePosition {
  return !!position && Number.isFinite(position.turn) && Math.abs(position.turn) <= 1 &&
    Number.isFinite(position.hoist) && Math.abs(position.hoist) <= 1 &&
    (position.throw === undefined || typeof position.throw === 'boolean') &&
    (position.spin === undefined || (Number.isFinite(position.spin) && Math.abs(position.spin) <= 1)) &&
    (position.load === undefined || (Number.isInteger(position.load) && position.load >= 0 && position.load < MAX_PARTS &&
      position.throw === undefined && position.spin === undefined));
}

function armState({ turn, hoist, load, throw: fling, spin }: CranePosition, prior?: CranePosition): CranePosition {
  if (load !== undefined) return { turn, hoist, load };
  if (fling !== undefined || spin !== undefined) return { turn, hoist, throw: fling ?? false, spin: spin ?? 0 };
  // Do not lose a release if another steering input arrives before the next write.
  if (prior?.throw !== undefined) return { turn, hoist, throw: prior.throw, spin: prior.spin };
  return { turn, hoist };
}

export function validSnapshot(snapshot: RoomReply['snapshot']) {
  return !!snapshot && Array.isArray(snapshot.damage) && snapshot.damage.length === MAX_PARTS / 32 &&
    snapshot.damage.every(n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff) &&
    (snapshot.houses === undefined || validHouses(snapshot.houses)) &&
    (!snapshot.impacts || (Array.isArray(snapshot.impacts) && snapshot.impacts.length <= MAX_IMPACTS &&
      snapshot.impacts.every(validStrike))) &&
    (!snapshot.cranes || Object.entries(snapshot.cranes).every(([id, arm]) => craneIds.includes(id as CraneId) && validArm(arm))) &&
    Number.isFinite(snapshot.bridge) && snapshot.bridge >= 0 && snapshot.bridge <= 1 &&
    (snapshot.bridgePosition === undefined || (Number.isFinite(snapshot.bridgePosition) &&
      snapshot.bridgePosition >= 0 && snapshot.bridgePosition <= 1));
}

export type DamageBaseline = { damage: number[]; houses?: number[]; broken: string[] };

export function readWorld(reply: RoomReply, transitMs = 0, prior?: DamageBaseline): World | undefined {
  const snapshot = reply.snapshot;
  if (reply.version !== ROOM_VERSION || !snapshot || !validSnapshot(snapshot)) return;
  const houses = snapshot.houses;
  const unchanged = prior && houses?.length === prior.houses?.length &&
    snapshot.damage.every((word, i) => word === prior.damage[i]) &&
    (!houses || houses.every((word, i) => word === prior.houses?.[i]));
  const broken: string[] = unchanged ? prior.broken : [];
  for (let word = 0; !unchanged && word < snapshot.damage.length; word++) {
    const mask = snapshot.damage[word];
    if (mask === 0) continue;
    for (let bit = 0; bit < 32; bit++) {
      if ((mask & (1 << bit)) !== 0) broken.push(String(word * 32 + bit));
    }
  }
  if (!unchanged && houses) eachHouse(houses, (id) => broken.push(String(id)));
  const world: World = { version: ROOM_VERSION, revision: reply.revision, broken, bridge: snapshot.bridge };
  if (unchanged) world.damageUnchanged = true;
  if (validSky(snapshot.sky)) world.sky = snapshot.sky;
  if (snapshot.volleys) world.volleys = snapshot.volleys;
  if (snapshot.impacts) world.impacts = snapshot.impacts;
  if (snapshot.cranes) world.cranes = snapshot.cranes;
  if (snapshot.bridgePosition !== undefined) {
    const travelled = Math.max(0, Math.min(1500, transitMs)) * BRIDGE_PER_MS;
    const remaining = snapshot.bridge - snapshot.bridgePosition;
    if (Math.abs(remaining) > travelled) world.bridgePosition = snapshot.bridgePosition + Math.sign(remaining) * travelled;
  }
  return world;
}

/** Keep at most one assignment per part. A sent command remains immutable until acknowledged. */
export class Changes {
  private pieces = new Map<string, boolean>();
  private bridge: number | undefined;
  private cranes?: Cranes;
  private impacts: Strike[] = [];
  private sky?: Sky;
  private hits: CrowdHit[] = [];
  private nextCrane = 0;
  private sending?: { seq: number; changes: Change[] };

  get waiting() {
    return !!this.sending || this.queued;
  }

  get queued() {
    return !!this.sky || !!this.hits.length || !!this.impacts.length || this.bridge !== undefined || this.pieces.size > 0 || !!this.cranes;
  }

  /** Only the newest arm position matters. Coalesce to 4 Hz while moving,
   * without holding up a collapse, a repair or the bridge. */
  delay(now: number) {
    if (!this.waiting) return Infinity;
    if (this.sending || this.sky || this.hits.length || this.impacts.length || this.pieces.size || this.bridge !== undefined) return 0;
    return Math.max(0, this.nextCrane - now);
  }

  save(): PendingChanges | undefined {
    if (!this.waiting) return;
    return { ...(this.sky ? {sky: this.sky} : {}), sending: this.sending, pieces: Array.from(this.pieces), bridge: this.bridge, cranes: this.cranes, ...(this.impacts.length ? { impacts: this.impacts } : {}) };
  }

  /** Replay only unacknowledged edits after a reload. The server may have received the final pause. */
  restore(saved: PendingChanges | undefined, acknowledged: number) {
    if (!saved) return;
    if (saved.sending?.seq === acknowledged + 1 && Array.isArray(saved.sending.changes)) {
      for (const change of saved.sending.changes.slice(0, 7 + MAX_IMPACTS)) {
        if (change?.kind === 'sky' || change?.kind === 'strike' || change?.kind === 'bridge' || change?.kind === 'crane') this.push(change);
        else if (change && 'ids' in change && ['break','repair'].includes(change.kind) && Array.isArray(change.ids)) {
          this.push({ ...change, ids: change.ids.slice(0, MAX_PATCH) });
        }
      }
    }
    if (Array.isArray(saved.pieces)) {
      for (const pair of saved.pieces.slice(0, HOUSE_LIMIT)) {
        if (Array.isArray(pair) && validPiece(pair[0]) && typeof pair[1] === 'boolean') this.pieces.set(pair[0], pair[1]);
      }
    }
    for (const id of craneIds) {
      const arm = saved.cranes?.[id];
      if (validArm(arm)) this.push({ ...arm, kind: 'crane', id });
    }
    if (Array.isArray(saved.impacts)) {
      for (const strike of saved.impacts.slice(-MAX_IMPACTS)) this.push({ kind: 'strike', strike });
    }
    if (saved.sky) this.push({kind:'sky', sky:saved.sky});
    if (saved.bridge !== undefined) this.push({ kind: 'bridge', value: saved.bridge });
  }

  /** A paused driver must not reacquire a released load on resume. */
  dropLoads() {
    for (const id of craneIds) {
      const arm = this.cranes?.[id];
      if (arm?.load !== undefined) delete arm.load;
    }
    for (const change of this.sending?.changes ?? []) {
      if (change.kind === 'crane' && change.load !== undefined) delete change.load;
    }
  }

  push(change: Change) {
    if (change.kind === 'sky') {
      if (validSky(change.sky)) this.sky = { ...this.sky, ...change.sky };
    } else if (change.kind === 'crowd') {
      for (const h of change.hits) {
        const sample = compactHit(h);
        if (validHit(sample) && this.hits.length < MAX_HITS * 5) this.hits.push(sample);
      }
    } else if (change.kind === 'strike') {
      if (!validStrike(change.strike) || this.impacts.some(s => s.key === change.strike.key)) return;
      const { key, kind, x, y, z, power } = change.strike;
      this.impacts.push({ key, kind, x, y, z, power });
      if (this.impacts.length > MAX_IMPACTS) this.impacts.shift();
    } else if (change.kind === 'crane') {
      if (craneIds.includes(change.id) && validArm(change)) {
        (this.cranes ??= {})[change.id] = armState(change, this.cranes[change.id]);
      }
    } else if (change.kind === 'bridge') {
      if (Number.isFinite(change.value)) this.bridge = Math.min(1, Math.max(0, change.value));
    } else {
      for (const id of change.ids) if (validPiece(id)) this.pieces.set(id, change.kind === 'break');
    }
  }

  command(lastSeq: number, now = performance.now(), flush = false) {
    if (this.sending || !this.waiting || (!flush && this.delay(now) > 0)) return this.sending;
    const changes: Change[] = [];
    if (this.sky) changes.push({kind:'sky',sky:this.sky});
    this.sky = undefined;
    if (this.hits.length) changes.push({kind:'crowd',hits:this.hits.splice(0,MAX_HITS)});
    const broken: string[] = [];
    const repaired: string[] = [];
    // The magnet may arrive during a large collapse. Prioritize its
    // matching bit so the pickup is atomic within this same 256-ID batch.
    const armsDue = flush || now >= this.nextCrane;
    if (this.cranes && armsDue) {
      for (const crane of craneIds) {
        const arm = this.cranes[crane];
        if (arm?.load === undefined) continue;
        const id = String(arm.load);
        if (this.pieces.get(id)) {
          broken.push(id);
          this.pieces.delete(id);
        }
      }
    }
    for (const [id, value] of this.pieces) {
      this.pieces.delete(id);
      (value ? broken : repaired).push(id);
      if (broken.length + repaired.length >= MAX_PATCH) break;
    }
    if (broken.length) changes.push({ kind: 'break', ids: broken });
    if (repaired.length) changes.push({ kind: 'repair', ids: repaired });
    if (this.bridge !== undefined) changes.push({ kind: 'bridge', value: this.bridge });
    this.bridge = undefined;
    if (this.cranes && armsDue) {
      for (const id of craneIds) {
        const arm = this.cranes[id];
        if (arm) changes.push({ kind: 'crane', id, ...arm });
      }
      this.cranes = undefined;
      this.nextCrane = now + 250;
    }
    for (const strike of this.impacts) changes.push({ kind: 'strike', strike });
    this.impacts = [];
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
    let sky = world.sky;
    const impacts = new Map(world.impacts?.map(s => [s.key, s]));
    let cranes: Cranes | undefined;
    for (const change of this.sending?.changes ?? []) {
      if (change.kind === 'crane') (cranes ??= {})[change.id] = armState(change);
      else if (change.kind === 'strike') impacts.set(change.strike.key, change.strike);
      else if (change.kind === 'sky') sky = { ...sky, ...change.sky };
      else if (change.kind === 'crowd') continue;
      else if (change.kind === 'bridge') bridge = change.value;
      else for (const id of change.ids) {
        if (change.kind === 'break') broken.add(id);
        else broken.delete(id);
      }
    }
    for (const [id, value] of this.pieces) {
      if (value) broken.add(id);
      else broken.delete(id);
    }
    const next = { ...world, broken: Array.from(broken), bridge: this.bridge ?? bridge };
    if (sky || this.sky) next.sky = { ...sky, ...this.sky };
    if (this.pieces.size || this.sending?.changes.some(c => 'ids' in c)) delete next.damageUnchanged;
    for (const strike of this.impacts) impacts.set(strike.key, strike);
    if (impacts.size) next.impacts = Array.from(impacts.values()).slice(-MAX_IMPACTS);
    if (cranes || this.cranes) next.cranes = { ...world.cranes, ...cranes, ...this.cranes };
    for (const id of craneIds) {
      const arm = next.cranes?.[id];
      if (arm?.load !== undefined && !broken.has(String(arm.load))) {
        next.cranes = { ...next.cranes, [id]: { turn: arm.turn, hoist: arm.hoist } };
      }
    }
    return next;
  }
}
