import type { Player, Pose } from './types';
import { HORIZONTAL_LIMIT, VERTICAL_LIMIT, type Peer } from './wire';

const fullTurn = Math.PI * 2;
const wrap = (value: number) => value - Math.round(value / fullTurn) * fullTurn;
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const round = (x: number) => Math.round(x * 1000) / 1000;

export function compactPose(pose: Pose): Pose {
  return {
    x: round(pose.x), y: round(pose.y), z: round(pose.z),
    yaw: round(wrap(pose.yaw)), pitch: round(wrap(pose.pitch)), action: pose.action,
  };
}

export function validPose(pose: Pose | undefined): pose is Pose {
  return !!pose && [pose.x, pose.z].every(n => Number.isFinite(n) && Math.abs(n) <= HORIZONTAL_LIMIT) &&
    Number.isFinite(pose.y) && Math.abs(pose.y) <= VERTICAL_LIMIT &&
    [pose.yaw, pose.pitch].every(n => Number.isFinite(n) && Math.abs(n) <= fullTurn) &&
    Number.isInteger(pose.action) && pose.action >= 0 && pose.action < 256;
}

export function moved(a: Pose, b: Pose) {
  return a.x !== b.x || a.y !== b.y || a.z !== b.z ||
    a.yaw !== b.yaw || a.pitch !== b.pitch || a.action !== b.action;
}

type Frame = { at: number; pose: Pose };
type Track = {
  player: Player;
  connection: string;
  http: number;
  direct: number;
  delay: number;
  frames: Frame[];
};

export function visiblePlayer(peer: Peer): Player {
  return { id: peer.id, seat: peer.seat, online: peer.online, pose: peer.pose, avatar: peer.avatar };
}

function append(track: Track, pose: Pose, now: number, local: boolean) {
  const prior = track.frames.at(-1);
  if (prior) {
    const dt = now - prior.at;
    if (dt <= 0) return;
    const distance = Math.hypot(pose.x - prior.pose.x, pose.y - prior.pose.y, pose.z - prior.pose.z);
    if (dt > 1500 || distance > Math.max(5, 0.015 * dt)) {
      // A map jump and a resumed connection have no continuous path.
      track.frames = [];
    } else {
      const expected = local ? clamp(dt, 55, 120) : clamp(dt, 100, 440);
      track.delay = clamp(track.delay * 0.65 + expected * 0.35, local ? 55 : 100, local ? 120 : 440);
    }
  }
  track.frames.push({ at: now, pose });
  if (track.frames.length > 10) track.frames.shift();
}

function between(track: Track, now: number): Pose {
  const frames = track.frames;
  const target = now - track.delay;
  if (frames.length === 1 || target <= frames[0].at) return frames[0].pose;
  let i = 1;
  while (i < frames.length - 1 && frames[i].at < target) i++;
  const previous = frames[i-1];
  const next = frames[i];
  const t = clamp((target - previous.at) / (next.at - previous.at), 0, 1);
  const a = previous.pose;
  const b = next.pose;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    yaw: a.yaw + wrap(b.yaw - a.yaw) * t,
    pitch: a.pitch + (b.pitch - a.pitch) * t,
    action: t >= 0.5 ? b.action : a.action,
  };
}

/** Receipt times are local to the rendering device; device clocks needn't match. */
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
          frames: [{ at: now, pose: peer.pose }], delay: 220,
        });
        motion = true;
      } else {
        track.player = player;
        if (peer.frame <= track.http) continue;
        track.http = peer.frame;
        if (now - track.direct < 500) continue;
        if (moved(track.frames.at(-1)!.pose, peer.pose)) {
          append(track, peer.pose, now, false);
          motion = true;
        }
      }
    }
    return motion;
  }

  direct(id: string, connection: string, pose: Pose, now: number) {
    const track = this.tracks.get(id);
    if (track && track.connection === connection) {
      track.direct = now;
      append(track, pose, now, true);
    }
  }

  sample(now: number): Player[] {
    return Array.from(this.tracks.values(), track => ({ ...track.player, pose: between(track, now) }));
  }
}
