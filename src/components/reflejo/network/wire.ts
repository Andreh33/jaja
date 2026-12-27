import type { Sky, Volley } from './street';
import type { SquadEvent, SquadPacket, SquadState } from '../war/protocol';
import type { Avatar, Boarding, Change, Cranes, Strike, Player, Pose, Vehicle, VehiclePose } from './types';

export const ROOM_VERSION = 'reflejo3' as const;
export const DRIVE_GRACE_MS = 7000;
export const MAX_VEHICLES = 44;
export const ROOM_GRACE_MS = 45_000;
export const BRIDGE_PER_MS = 0.00062;
export const MAX_PARTS = 32768;
// Authoring IDs and the fixed district bitmap never expand with streamed streets.
// Keep their range (including vehicle IDs and crane loads) separate from houses.
export const FIRST_HOUSE = 65536;
export const HOUSE_LIMIT = 4194304;
export const validDamageId = (id: number) => Number.isInteger(id) &&
  ((id >= 0 && id < MAX_PARTS) || (id >= FIRST_HOUSE && id < HOUSE_LIMIT));
export const HORIZONTAL_LIMIT = 19000;
// Keep the port and its approaches isolated from rural coordinates.
export const onMap=(x:number,z:number)=>Number.isFinite(x)&&Number.isFinite(z)&&
 (Math.abs(x)<=600&&Math.abs(z)<=600 || x>=-12450&&x<=18650&&z>=-15900&&z<=16100&&
 (x>=300 || x<=-500 || Math.abs(z)>=960));
export const VERTICAL_LIMIT = 180;
export const MAX_PATCH = 256;
export const MAX_IMPACTS = 16;
export const MAX_SEATS = 5;

/** Player-local milliseconds. These timestamps never depend on synchronised device clocks. */
export type PoseKey = [number, number, number, number, number, number, number];
export type Trace = { at: number; frames: PoseKey[] };
export const MAX_TRACE = 10;
export type Signal = { type: 'offer' | 'answer'; call: string; to: string; sdp: string };
export type Peer = Player & { turns?:import('./arena').Turn[]; connection: string; rtc: boolean; frame: number; trace?: Trace; signal?: Signal };
export type Drive = { kind: 'take' | 'drive' | 'park'; car: VehiclePose; places?:number; tick: number; repaired?: true };
export type FleetState = Vehicle & { tick: number; lease: number };
export type Credentials = { id: string; connection: string };
export type SquadInput = {
  /** The previous match is a compare-and-swap guard against delayed starts/stops. */
  previous: number;
  state?: SquadState | null;
  events?: SquadEvent[];
};
export type Sync = Credentials & {
  order?: import('./club').ClubOrder;
  programme?: import('./club').Proposal;
  clubVersion?:number;
  turns?:import('./arena').Turn[];
  squad?: SquadInput;
  action: 'sync';
  revision: number;
  frame: number;
  pose?: Pose;
  trace?: Trace;
  drive?: Drive;
  vote?: import('./show').Vote;
  cabin?: Boarding | null;
  avatar?: Avatar;
  command?: { seq: number; changes: Change[] };
  signals?: Record<string, Signal>;
};

export type RequestData =
  | { action: 'create' | 'join'; club?: import('./club').ClubDesign; nickname?: string; listed?: boolean; sky?: Sky; invite: string; connection: string; avatar: Avatar; pose: Pose; rtc: boolean }
  | (Credentials & { action: 'resume'; nickname?: string; previous: string; rtc: boolean })
  | (Credentials & { action: 'peek'; revision: number; clubVersion?:number })
  | Sync
  | (Credentials & { action: 'leave'; command?: Sync['command']; frame?: number; drive?: Drive })
  | (Pick<Sync, 'id' | 'connection' | 'frame' | 'pose' | 'avatar' | 'command' | 'drive'> & { action: 'pause' });

export type RoomReply = {
  club?: import('./club').Club;
  programme?: import('./club').Programme;
  orderError?:string;
  listed?: true;
  id: string;
  playerId: string;
  version: typeof ROOM_VERSION;
  layout?: string;
  now: number;
  expires: number;
  heldUntil: number;
  revision: number;
  seq: number;
  peers: Peer[];
  showcase?: import('./show').Showcase;
  vehicles?: FleetState[];
  squad?: SquadPacket;
  snapshot?: { sky?: Sky; volleys?: Volley[]; impacts?: Strike[]; damage: number[]; houses?: number[]; bridge: number; bridgePosition?: number; cranes?: Cranes; author?: string };
};
