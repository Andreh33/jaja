import type { Player, Pose } from './types';
import { HOLD_LIFETIME, validHold } from './street';
import { onMap, HORIZONTAL_LIMIT, MAX_TRACE, VERTICAL_LIMIT, type Peer, type PoseKey, type Trace } from './wire';

const fullTurn = Math.PI * 2;
const wrap = (value: number) => value - Math.round(value / fullTurn) * fullTurn;
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const round = (x: number) => Math.round(x * 1000) / 1000;

export function compactPose(pose: Pose): Pose {
  const h = pose.hold;
  return {
    x: round(pose.x), y: round(pose.y), z: round(pose.z),
    yaw: round(wrap(pose.yaw)), pitch: round(wrap(pose.pitch)), action: pose.action,
    ...(h ? {hold:{id:h.id,x:round(h.x),y:round(h.y),z:round(h.z),yaw:round(wrap(h.yaw))}} : {}),
  };
}

export function validPose(pose: Pose | undefined): pose is Pose {
  return !!pose && onMap(pose.x,pose.z) &&
    Number.isFinite(pose.y) && Math.abs(pose.y) <= VERTICAL_LIMIT &&
    [pose.yaw, pose.pitch].every(n => Number.isFinite(n) && Math.abs(n) <= fullTurn) &&
    Number.isInteger(pose.action) && pose.action >= 0 && pose.action < 256 && validHold(pose);
}

export function moved(a: Pose, b: Pose) {
  return a.x !== b.x || a.y !== b.y || a.z !== b.z ||
    a.yaw !== b.yaw || a.pitch !== b.pitch || a.action !== b.action ||
    a.hold?.id !== b.hold?.id || a.hold?.x !== b.hold?.x || a.hold?.y !== b.hold?.y ||
    a.hold?.z !== b.hold?.z || a.hold?.yaw !== b.hold?.yaw;
}

/** Keep enough of the path to survive one missed HTTP poll, including short gestures. */
export class PoseHistory {
  private start = performance.now();
  private frames: PoseKey[] = [];
  private prior?: Pose;
  private tick = 0;

  time(now: number) {
    return this.prior ? this.tick : Math.max(0, Math.round(now - this.start));
  }

  record(pose: Pose, now: number) {
    const at = this.tick = Math.max(this.tick, Math.round(now - this.start));
    const previous = this.frames.at(-1);
    const changed = this.prior && (pose.action !== this.prior.action ||
      Math.hypot(pose.x - this.prior.x, pose.y - this.prior.y, pose.z - this.prior.z) > 5);
    this.prior = pose;
    if (previous && at - previous[0] < 56 && !changed) return;
    if (previous && at <= previous[0]) this.frames.pop();
    this.frames.push([at, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, pose.action]);
    if (this.frames.length > MAX_TRACE) this.frames.shift();
  }

  trace(now: number): Trace {
    const at = this.time(now);
    return { at, frames: this.frames.filter(([stamp]) => stamp < at && at - stamp <= 750) };
  }

  reset() {
    this.frames = [];
    this.prior = undefined;
  }
}

type Frame = { at: number; pose: Pose };
type Track = {
  player: Player;
  connection: string;
  http: number;
  direct: number;
  frames: Frame[];
  stamped: boolean;
  local: boolean;
  arrival: number;
  offset: number;
  delay: number;
  cursor?: number;
  sampled: number;
  correction?: { x: number; y: number; z: number };
  aim?: { yaw: number; pitch: number };
  presented?: number;
  pending: number;
  until: number;
  pulse: number;
};

export function visiblePlayer(peer: Peer): Player {
  return { ...(peer.nickname ? { nickname: peer.nickname } : {}), id: peer.id, seat: peer.seat, online: peer.online, pose: peer.pose, avatar: peer.avatar };
}

function lerp(a: Pose, b: Pose, t: number): Pose {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    yaw: a.yaw + wrap(b.yaw - a.yaw) * t,
    pitch: a.pitch + wrap(b.pitch - a.pitch) * t,
    action: t >= 1 ? b.action : a.action,
  };
}

function position(track: Track, target: number): Pose {
  const { frames, local } = track;
  if (frames.length === 1 || target <= frames[0].at) return frames[0].pose;
  const last = frames.at(-1)!;
  let i = frames.length - 2;
  while (i > 0 && frames[i].at > target) i--;
  const previous = frames[i];
  const next = frames[i + 1];
  if (target <= last.at) {
    return lerp(previous.pose, next.pose, (target - previous.at) / (next.at - previous.at));
  }
  if (!track.stamped) return last.pose;
  // Bridge a short packet gap at the sender's speed. Never continue a jump
  // through its landing or keep running indefinitely after a drop.
  const a = last.pose;
  const extra = target - last.at;
  const limit = local ? 75 : 215;
  if (extra >= limit + 1050) return a;
  while (i > 0 && last.at - frames[i].at < 42) i--;
  const span = last.at - frames[i].at;
  if (span < 12 || span > 165) return a;
  const b = frames[i].pose;
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const flying = !!(a.action & 128);
  const ceiling = flying ? 26 : 9.5;
  // Coast into a stop instead of freezing mid-stride at the prediction
  // limit. Preserve the normal short-gap trajectory and bounded rollback.
  const brake = local ? 48 : 128;
  const eased = clamp((extra - limit) / brake, 0, 1);
  const dt = (Math.min(extra, limit) + brake * eased * (1 - .5 * eased)) *
    Math.min(1, (limit + 1050 - extra) / 650);
  const f = dt / Math.max(span, 1000 * Math.hypot(dx, dz) / ceiling);
  let y = a.y;
  // Match a ballistic jump briefly to avoid hanging at its apex. Never predict
  // a descent through the most recent grounded point or beyond a touchdown.
  if ((a.action & 1) && (b.action & 1)) {
    const seconds = Math.min(dt, 115) / 1000;
    const floor = frames.findLast(frame => !(frame.pose.action & 1))?.pose.y;
    const gravity = flying ? 0 : 21;
    const vy = clamp((a.y - b.y) * 1000 / span - gravity * span / 2000, -16, 15);
    const prediction = y + vy * seconds - gravity * seconds ** 2 / 2;
    y = Math.max(floor !== undefined ? Math.min(floor, y) : y - .25, prediction);
  }
  // A turn arrives through the same HTTP trace as a step. Holding the last
  // heading during a packet gap would compress a quarter-second turn into
  // one rendered frame. Predict only a short arc, with a shorter range on
  // pitch, and abandon a flick immediately after a direction change.
  let j = i - 1;
  while (j > 0 && frames[i].at - frames[j].at < 42) j--;
  const old = j >= 0 ? frames[j] : undefined;
  const predict = (axis: 'yaw' | 'pitch', max: number, cap: number) => {
    const turn = wrap(a[axis] - b[axis]);
    const prior = old ? wrap(b[axis] - old.pose[axis]) : 0;
    if (turn * prior < -.0001) return 0;
    // Longer prediction requires a stable angular velocity. A flick only
    // receives a short bridge, even when a whole packet went missing.
    const velocity = clamp(turn / span, -max, max);
    const previous = old ? prior / (frames[i].at - old.at) : 0;
    const steady = Math.abs(velocity - previous) < .00034 + .17 * Math.abs(velocity);
    const horizon = local ? 66 : steady ? 224 : 89;
    const braking = local ? 42 : steady ? 102 : 59;
    const slow = clamp((extra - horizon) / braking, 0, 1);
    const travel = Math.min(extra, horizon) + braking * slow * (1 - .5 * slow);
    // Hold a decelerated heading until the sender can plausibly have
    // stopped. Returning early during a slow poll reverses a steady turn.
    const progress = travel * Math.min(1, (limit + 1050 - extra) / 475);
    return clamp(progress * velocity, -cap, cap);
  };
  return {
    ...a,
    yaw: a.yaw + predict('yaw', .00675, 1.03),
    pitch: clamp(a.pitch + predict('pitch', .0036, .32), -1.22, 1.19),
    x: clamp(a.x + dx * f, -HORIZONTAL_LIMIT, HORIZONTAL_LIMIT),
    z: clamp(a.z + dz * f, -HORIZONTAL_LIMIT, HORIZONTAL_LIMIT),
    y: clamp(y, -VERTICAL_LIMIT, VERTICAL_LIMIT),
  };
}

function render(track: Track, now: number): Pose {
  const target = now - track.offset - track.delay;
  const last = track.cursor;
  const dt = Math.max(0, now - track.sampled);
  // Only steer the playback clock, never move a walking character backwards
  // because the next packet happened to arrive earlier than expected.
  const scale = track.local ? 0.13 : 0.08;
  const next = last === undefined || dt > 700 ? target :
    last + dt + clamp(target - last - dt, -dt * scale, dt * scale);
  track.sampled = now;
  track.cursor = next;
  let pose = position(track, next);
  if (track.correction) {
    const c = track.correction;
    // At 30 Hz a delayed stop can otherwise move a sprinting character by
    // almost a metre in one frame. Bound horizontal recovery in metres/sec.
    const span = Math.hypot(c.x, c.z);
    const k = Math.max(1 - (pose.action & 128 ? .012 : .005) * dt / Math.max(.001, span),
      Math.exp(-dt / (track.local ? 61 : 84)));
    c.x *= k; c.y *= pose.action & 1 ? Math.exp(-dt / 75) : 0; c.z *= k;
    if (c.x * c.x + c.y * c.y + c.z * c.z < .000001) track.correction = undefined;
    else pose = { ...pose, x: pose.x + c.x, y: pose.y + c.y, z: pose.z + c.z };
  }
  let yaw = pose.yaw, pitch = pose.pitch;
  if (track.aim) {
    const correction = track.aim;
    const span = Math.max(Math.abs(correction.yaw), Math.abs(correction.pitch) * 1.39);
    const k = Math.max(1 - .0069 * dt / Math.max(.001, span),
      Math.exp(-dt / (track.local ? 38 : 62)));
    correction.yaw *= k;
    correction.pitch *= k;
    yaw += correction.yaw;
    pitch = clamp(pitch + correction.pitch, -1.22, 1.19);
    if (Math.abs(correction.yaw) + Math.abs(correction.pitch) < .0005) track.aim = undefined;
  }
  // The wire stays canonical. The render-facing angle is continuous even
  // where +π and −π describe adjacent views of the same direction.
  if (track.presented !== undefined) yaw = track.presented + wrap(yaw - track.presented);
  track.presented = yaw;
  if (yaw !== pose.yaw || pitch !== pose.pitch) pose = { ...pose, yaw, pitch };
  // At low frame rates an entire pulse can pass between frames. Consume each
  // rising edge once, including pulses recovered from a delayed HTTP trace.
  let edge = track.pending;
  track.pending = 0;
  if (last !== undefined && next - last < 240) {
    for (let i = 1; i < track.frames.length; i++) {
      const frame = track.frames[i];
      if (frame.at > last && frame.at <= next) edge |= frame.pose.action & ~track.frames[i - 1].pose.action & 14;
    }
  }
  if (edge) {
    track.pulse = edge;
    track.until = now + 60;
  }
  if (now < track.until) pose = { ...pose, action: pose.action | track.pulse };
  // The trace carries actions, not pedestrians. Use only the newest live
  // attachment so an interpolated pre-throw frame cannot grab the NPC back.
  const hold = now - track.arrival < HOLD_LIFETIME ? track.frames.at(-1)?.pose.hold : undefined;
  if (pose.hold !== hold) {
    pose = { ...pose };
    if (hold) pose.hold = hold;
    else delete pose.hold;
  }
  return pose;
}

function append(track: Track, at: number, pose: Pose) {
  const prior = track.frames.at(-1);
  if (prior) {
    const dt = at - prior.at;
    if (dt <= 0) return;
    const distance = Math.hypot(pose.x - prior.pose.x, pose.y - prior.pose.y, pose.z - prior.pose.z);
    if (dt > 1500 || distance > Math.max(5, 0.048 * dt)) {
      track.frames.length = 0;
      track.pending = track.until = 0;
      track.cursor = undefined;
      track.aim = undefined;
      track.presented = undefined;
      track.correction = undefined;
    } else if (track.cursor !== undefined && at <= track.cursor && at > track.cursor - 450) {
      track.pending |= pose.action & ~prior.pose.action & 14;
    }
  }
  track.frames.push({ at, pose });
  if (track.frames.length > 30) track.frames.shift();
}

function receive(track: Track, pose: Pose, now: number, local: boolean, trace?: Trace) {
  const stamped = !!trace;
  const at = trace?.at ?? now;
  const previous = track.frames.at(-1)!;
  const dt = at - previous.at;
  if (track.stamped && (!stamped || dt <= 0)) return false;
  const prior = track.cursor !== undefined && track.cursor > previous.at ? position(track, track.cursor) : undefined;
  const delta = now - at;
  const switched = local !== track.local;
  const stationary = !moved(previous.pose, pose) && !trace?.frames.some(([, x, y, z, yaw, pitch, action]) =>
    pose.x !== x || pose.y !== y || pose.z !== z || pose.action !== action ||
    pose.yaw !== yaw || pose.pitch !== pitch);
  const reset = stamped !== track.stamped || dt > 1500 || now - track.arrival > 1650 ||
    (stamped && track.offset - delta > 950);
  if (reset) {
    track.frames.length = 0;
    track.pending = track.until = 0;
    track.cursor = undefined;
    track.aim = undefined;
    track.presented = undefined;
    track.correction = undefined;
    track.delay = local ? 54 : 195;
  } else {
    const expected = local ? clamp(dt, 43, 82) : clamp(dt, 180, 280);
    track.delay = switched ? (local ? 54 : 175) : track.delay * .85 + expected * .15;
  }
  // Estimate elapsed time on the sender from the least delayed recent packet.
  // Clock origins differ across devices. A slow packet cannot reset the estimate.
  track.offset = reset || switched ? delta : Math.min(delta, track.offset + .007 * Math.max(0, dt));
  track.stamped = stamped;
  track.local = local;
  track.arrival = now;
  if (trace) {
    for (const [tick, x, y, z, yaw, pitch, action] of trace.frames) {
      append(track, tick, { x, y, z, yaw, pitch, action });
    }
  }
  append(track, at, pose);
  if (prior && track.cursor !== undefined) {
    const corrected = position(track, track.cursor);
    const x = prior.x - corrected.x + (track.correction?.x ?? 0);
    const y = prior.y - corrected.y + (track.correction?.y ?? 0);
    const z = prior.z - corrected.z + (track.correction?.z ?? 0);
    // Teleports already clear the cursor in append(). A larger prediction
    // error following missing packets on the same path can still be eased.
    track.correction = Math.hypot(x,y,z) <= (pose.action & 128 ? 10 : 4.5) ? { x, y, z } : undefined;
    const yaw = wrap(prior.yaw - corrected.yaw + (track.aim?.yaw ?? 0));
    const pitch = wrap(prior.pitch - corrected.pitch + (track.aim?.pitch ?? 0));
    track.aim = Math.abs(yaw) + Math.abs(pitch) >= .0005 ? { yaw, pitch } : undefined;
  }
  if (stationary && switched) track.cursor = undefined;
  return !stationary;
}

/** HTTP and RTC share one sender timeline and one interpolator per connection. */
export class Motion {
  private tracks = new Map<string, Track>();

  players(peers: Peer[], self: string, now: number) {
    let motion = false;
    for (const [id, track] of this.tracks) {
      if (!peers.some(p => p.online && p.id === id && p.connection === track.connection)) this.tracks.delete(id);
    }
    for (const peer of peers) {
      if (!peer.online || peer.id === self) continue;
      const player = visiblePlayer(peer);
      const track = this.tracks.get(peer.id);
      if (!track) {
        this.tracks.set(peer.id, {
          player, connection: peer.connection, http: peer.frame, direct: -Infinity,
          frames: [{ at: peer.trace?.at ?? now, pose: peer.pose }], delay: 220,
          local: false, pulse: 0, pending: 0, until: 0, stamped: !!peer.trace, arrival: now,
          offset: now - (peer.trace?.at ?? now), sampled: now,
        });
        motion = true;
      } else {
        if (peer.frame <= track.http) continue;
        track.player = player;
        // A final stationary HTTP pose can arrive just after the data channel
        // stalls. Preserve its frame until the grace period expires. The next
        // poll then applies it, even if the player has not moved again.
        if (now - track.direct < 400) continue;
        track.http = peer.frame;
        if (receive(track, peer.pose, now, false, peer.trace)) motion = true;
      }
    }
    return motion;
  }

  direct(id: string, connection: string, pose: Pose, now: number, at?: number) {
    const track = this.tracks.get(id);
    if (track && track.connection === connection) {
      track.direct = now;
      receive(track, pose, now, true, at === undefined ? undefined : { at, frames: [] });
    }
  }

  sample(now: number): Player[] {
    return Array.from(this.tracks.values(), track => ({ ...track.player, pose: render(track, now) }));
  }
}
