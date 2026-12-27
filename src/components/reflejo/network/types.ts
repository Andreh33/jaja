import type { Sky, Volley } from './street';
import type { CrowdHit } from '../paseantes';
import type { SquadLink } from '../war/protocol';
export type Avatar = { kind: 0 | 1 | 2 | 3 | 4; color: number };
export type Carry = { id: number; x: number; y: number; z: number; yaw: number };
export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; action: number; hold?: Carry };
export type Player = { nickname?: string; id: string; seat: number; avatar: Avatar; pose: Pose; online: boolean };
export type VehiclePose = {
  id: number; x: number; y: number; z: number; yaw: number; speed: number; steer: number; lights: number;
  pitch?:number; roll?:number; lift?:number; climb?:number; // flight velocities in metres per second
  /** 1 is broken. Only the current driver can reset damage to 0. */
  damage?: number;
  tuning?: string;
  plate?: string; lockedBy?: string;
};
export type Boarding = {car:number; driver:string; places:number; trunk?:true};
export type Occupant = {id:string; seat:number};
export type Vehicle = VehiclePose & { driver: string | null; passengers?:Occupant[] };
export type CraneId = 'oeste' | 'este';
/** Send load on every update while the magnet holds a piece. Omit it on release. */
export type CranePosition = { turn: number; hoist: number; load?: number; throw?: boolean; spin?: number };
export type Cranes = Partial<Record<CraneId, CranePosition>>;
export type Strike = { key: number; x: number; y: number; z: number; power: number; kind: 'hand' | 'rocket' | 'repair' };
export type World = { sky?: Sky; volleys?: Volley[]; impacts?: Strike[]; version: typeof import('./wire').ROOM_VERSION; revision: number; broken: string[]; bridge: number; bridgePosition?: number; cranes?: Cranes; damageUnchanged?: true };
export type Change =
  | { kind: 'sky'; sky: Sky }
  | { kind: 'crowd'; hits: CrowdHit[] }
  | { kind: 'strike'; strike: Strike }
  | { kind: 'break' | 'repair'; ids: string[] }
  | { kind: 'bridge'; value: number }
  | ({ kind: 'crane'; id: CraneId } & CranePosition);
export type RoomStatus = 'live' | 'slow' | 'reconnecting' | 'ended';
export type RoomHandlers = {
  notice?(label:string):void;
  world(snapshot: World, origin?: string): void;
  players(list: Player[]): void;
  status(status: RoomStatus, message?: string): void;
};
export type RoomClient = SquadLink & {
  /** The visible tab has not yet received the post-resume world. */
  readonly resynchronizing?: boolean;
  serverTime():number;
  club?():import('./club').Club | undefined;
  raceTarget?():import('./club').RaceTarget | undefined;
  onClub?(fn:(club:import('./club').Club)=>void):()=>void;
  story?(kind:import('./club').ClubStory):void;
  manage?(order:import('./club').ClubOrder):Promise<string>;
  theatre?(): import('./club').Programme|undefined;
  perform?(proposal: import('./club').Proposal): Promise<string>;
  play(event:import('./arena').Play):void;
  turns():import('./arena').Delivery[]|undefined;
  readonly id: string;
  readonly playerId: string;
  readonly code?: string;
  readonly inviteUrl: string;
  readonly driving: number | null;
  showcase?(): import('./show').Showcase | undefined;
  vote?(choice:import('./show').Vote):void;
  board?(reservation: Boarding | null): Promise<number>;
  takeVehicle(pose: VehiclePose, places?:number): Promise<Vehicle | null>;
  drive(pose: VehiclePose): void;
  park(pose: VehiclePose): void;
  vehicles(now: number): Vehicle[];
  sendPose(pose: Pose, now?: number): void;
  sendAvatar(avatar: Avatar): void;
  change(change: Change): void;
  /** Remote players only. Time comes from performance.now() or requestAnimationFrame. */
  sample(now: number): Player[];
  /** Vacate this seat immediately and forget its credentials. */
  leave(): Promise<void>;
  /** Suspend the connection and allow a short recovery window. */
  dispose(): void;
};
