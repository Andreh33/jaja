import type { Avatar, Change, Player, Pose } from './types';

export const ROOM_VERSION = 'reflejo2' as const;
export const ROOM_GRACE_MS = 45_000;
export const MAX_PARTS = 32768;
export const HORIZONTAL_LIMIT = 600;
export const VERTICAL_LIMIT = 180;
export const MAX_PATCH = 256;
export const MAX_SEATS = 5;

export type Signal = { type: 'offer' | 'answer'; call: string; to: string; sdp: string };
export type Peer = Player & { connection: string; rtc: boolean; frame: number; signal?: Signal };
export type Credentials = { id: string; connection: string };
export type Sync = Credentials & {
  action: 'sync';
  revision: number;
  frame: number;
  pose?: Pose;
  avatar?: Avatar;
  command?: { seq: number; changes: Change[] };
  signals?: Record<string, Signal>;
};

export type RequestData =
  | { action: 'create' | 'join'; invite: string; connection: string; avatar: Avatar; pose: Pose; rtc: boolean }
  | (Credentials & { action: 'resume'; previous: string; rtc: boolean })
  | (Credentials & { action: 'peek'; revision: number })
  | Sync
  | (Credentials & { action: 'leave'; command?: Sync['command']; frame?: number })
  | (Pick<Sync, 'id' | 'connection' | 'frame' | 'pose' | 'avatar' | 'command'> & { action: 'pause' });

export type RoomReply = {
  id: string;
  playerId: string;
  version: typeof ROOM_VERSION;
  now: number;
  expires: number;
  heldUntil: number;
  revision: number;
  seq: number;
  peers: Peer[];
  snapshot?: { damage: number[]; bridge: number; author?: string };
};
