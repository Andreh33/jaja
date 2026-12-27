import { privateKey, publicCode, normalizeNickname, validNickname } from '../../components/reflejo/network/invitations';
import {validTurns,type Turn} from '../../components/reflejo/network/arena';
import { tuningCode } from '../../components/reflejo/vehicles/custom/catalog';
import { MAX_HITS, validHit, validHold, validSky } from '../../components/reflejo/network/street';
import { validSquad } from '../../components/reflejo/network/squad-check';
import type { SquadInput } from '../../components/reflejo/network/wire';
import { z } from 'zod';
import { onlyLocal } from '../../components/reflejo/network/local-sdp';
import { validPiece } from '../../components/reflejo/network/changes';
import { onMap, HORIZONTAL_LIMIT, MAX_IMPACTS, MAX_PARTS, MAX_PATCH, MAX_SEATS, MAX_TRACE, ROOM_VERSION, VERTICAL_LIMIT } from '../../components/reflejo/network/wire';

const token = z.string().regex(/^[0-9a-f]{24}$/);
const hex64 = z.string().regex(/^[0-9a-f]{64}$/);
const counter = z.int().min(0).max(2147483647);
const position = z.number().min(-HORIZONTAL_LIMIT).max(HORIZONTAL_LIMIT);
const mapped=({x,z}:{x:number;z:number})=>onMap(x,z);
const altitude = z.number().min(-VERTICAL_LIMIT).max(VERTICAL_LIMIT);
const angle = z.number().min(-Math.PI * 2).max(Math.PI * 2);
const avatar = z.strictObject({
  kind: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  color: z.int().min(0).max(7),
});
const pose = z.strictObject({
  x: position, y: altitude, z: position, yaw: angle, pitch: angle,
  action: z.int().min(0).max(255),
  hold: z.strictObject({id:z.int(),x:position,y:altitude,z:position,yaw:angle}).optional(),
}).refine(mapped).refine(validHold);

const trace = z.strictObject({
  at: counter,
  frames: z.array(z.tuple([counter, position, altitude, position, angle, angle, z.int().min(0).max(255)])).max(MAX_TRACE),
}).refine(({ at, frames }) => frames.every(([tick,x,,z], i) => onMap(x,z) &&
  tick < at && at - tick <= 900 && (!i || tick > frames[i - 1][0])));
const piece = z.string().refine(validPiece);
const travel = z.number().min(-1).max(1);
const drive = z.strictObject({
  kind: z.enum(['take', 'drive', 'park']),
  repaired: z.literal(true).optional(),
  places: z.int().min(1).max(4).optional(),
  tick: counter,
  car: z.strictObject({
    id: z.int().min(0).max(MAX_PARTS - 1),
    x: position, y: altitude, z: position, yaw: angle,
    speed: z.number().min(-22).max(72), steer: travel, lights: z.int().min(0).max(15),
      pitch:z.number().min(-1.6).max(1.6).optional(),
      roll:z.number().min(-7).max(7).optional(),
      lift:z.number().min(0).max(6).optional(),
      climb:z.number().min(-55).max(16).optional(),
      damage: z.number().min(0).max(1).optional(),
      tuning: z.string().regex(tuningCode).optional(),
      plate: z.string().regex(/^[A-Z0-9]{1,8}$/).optional(),
      lockedBy: z.string().regex(/^[a-f0-9]{24}$/).optional(),
  }).refine(mapped),
});
const strike = z.strictObject({
  key: counter.min(1).max(2147483646),
  kind: z.enum(['hand', 'rocket', 'repair']),
  x: position, y: altitude, z: position, power: z.number().min(0).max(1),
}).refine(mapped);
const sky = z.strictObject({ night:z.boolean().optional(), rain:z.boolean().optional() }).refine(validSky);
const hit = z.strictObject({
  id:z.int(), x:position, y:altitude, z:position, yaw:angle,
  vx:z.number(), vy:z.number(), vz:z.number(), dx:z.number(), dy:z.number(), dz:z.number(),
}).refine(validHit);
const changes = z.array(z.union([
  z.strictObject({ kind:z.literal('sky'), sky }),
  z.strictObject({ kind:z.literal('crowd'), hits:z.array(hit).min(1).max(MAX_HITS) }),
  z.strictObject({ kind: z.literal('strike'), strike }),
  z.strictObject({ kind: z.enum(['break', 'repair']), ids: z.array(piece).min(1).max(MAX_PATCH) }),
  z.strictObject({ kind: z.literal('bridge'), value: z.number().min(0).max(1) }),
  z.strictObject({
    kind: z.literal('crane'), id: z.enum(['oeste', 'este']), turn: travel, hoist: travel,
    load: z.int().min(0).max(MAX_PARTS - 1).optional(),
    throw: z.boolean().optional(), spin: travel.optional(),
  }).refine(c => c.load === undefined || (c.throw === undefined && c.spin === undefined)),
])).min(1).max(7 + MAX_IMPACTS).refine(list => {
  const strikes = list.filter(c => c.kind === 'strike');
  const extra = list.filter(c=>c.kind==='crowd' || c.kind==='sky');
  return new Set(extra.map(c=>c.kind)).size === extra.length &&
    strikes.length <= MAX_IMPACTS && list.length - strikes.length - extra.length <= 5 &&
    new Set(strikes.map(c => c.strike.key)).size === strikes.length &&
    list.reduce((n, c) => n + ('ids' in c ? c.ids.length : 0), 0) <= MAX_PATCH;
});

// A data-only session description. No trickle ICE, audio or video tracks.
const signal = z.strictObject({
  type: z.enum(['offer', 'answer']),
  call: token, to: token,
  sdp: z.string().max(8000).refine(sdp => onlyLocal(sdp) === sdp),
});

const nickname = z.string().max(48).transform(normalizeNickname).refine(validNickname).optional();
import { colors, crests, storyKinds, validClubName, venues } from '../../components/reflejo/network/club';
const design = z.strictObject({
  name:z.string().max(48).transform(normalizeNickname).refine(validClubName),
  crest:z.int().min(0).max(crests.length - 1),
  colors:z.int().min(0).max(colors.length - 1),
  venue:z.int().min(0).max(venues.length - 1),
  floor:z.int().min(0).max(2).optional(),seating:z.int().min(0).max(2).optional(),
  lighting:z.int().min(0).max(2).optional(),
});
const order = z.discriminatedUnion('kind',[
  z.strictObject({kind:z.enum(['approve','decline','remove']),player:token}),
  z.strictObject({kind:z.literal('decorate'),design}),
  z.strictObject({kind:z.literal('garage'),car:z.int().min(0).max(MAX_PARTS-1)}),
  z.strictObject({kind:z.literal('publish'),story:z.enum(storyKinds)}),
  z.strictObject({kind:z.literal('auction'),item:z.int().min(0).max(4)}),
  z.strictObject({kind:z.literal('bid'),id:counter,amount:z.int().min(5).max(100000)}),
  z.strictObject({kind:z.literal('event'),theme:z.int().min(0).max(2),fee:z.int().min(0).max(50)}),
  z.strictObject({kind:z.enum(['ticket','settleAuction','closeEvent','accept','cancel']),id:counter}),
  z.strictObject({kind:z.literal('ballot'),id:counter,player:token}),
  z.strictObject({kind:z.literal('duel'),player:token}),
  z.strictObject({kind:z.literal('gate'),id:counter,gate:z.int().min(0).max(3)}),
]);
const enter = {
  nickname, connection: token, avatar, pose, rtc: z.boolean(),
};
const seat = { id: hex64, connection: token };
const frame = {
  ...seat, frame: counter.min(1), drive: drive.optional(), pose: pose.optional(), avatar: avatar.optional(),
  command: z.strictObject({ seq: counter.min(1), changes }).optional(),
};
export const roomRequest = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('create'), invite: z.string().regex(privateKey), listed: z.boolean().optional(), sky: sky.optional(), club:design.optional(), ...enter }),
  z.strictObject({ action: z.literal('join'), invite: z.string().refine(v => privateKey.test(v) || publicCode.test(v)), ...enter }),
  z.strictObject({ action: z.literal('resume'), nickname, ...seat, previous: token, rtc: z.boolean() }),
  z.strictObject({ action: z.literal('peek'), ...seat, revision: counter, clubVersion:counter.optional() }),
  z.strictObject({ action: z.literal('leave'), ...seat, drive: drive.optional(), frame: counter.min(1).optional(), command: frame.command }),
  z.strictObject({ action: z.literal('pause'), ...frame }),
  z.strictObject({
    action: z.literal('sync'), ...frame, order:order.optional(), clubVersion:counter.optional(),
    programme:z.strictObject({evening:counter,step:z.int().min(1).max(3)}).optional(),
    vote: z.strictObject({round:counter,car:z.int().min(0).max(MAX_PARTS-1),owner:token}).optional(),
    cabin: z.strictObject({trunk:z.literal(true).optional(),car:z.int().min(0).max(MAX_PARTS - 1),driver:token,places:z.int().min(1).max(4)}).nullable().optional(), turns:z.custom<Turn[]>(validTurns).optional(), squad: z.custom<SquadInput>(validSquad).optional(), revision: counter, trace: trace.optional(),
    signals: z.record(token, signal).refine(map => Object.keys(map).length < MAX_SEATS).optional(),
  }),
]);

export class RoomError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export function parseRequest(value: unknown) {
  const valid = roomRequest.safeParse(value);
  if (!valid.success) throw new RoomError(400, 'La solicitud de la sala no es válida.');
  const data = valid.data;
  if (data.action==='sync' && data.order && data.programme) throw new RoomError(400,'Selecciona una sola acción.');
  if (data.action === 'create' && data.club && (data.listed || !data.nickname)) {
    throw new RoomError(400, 'La cuadrilla es privada y necesita un apodo.');
  }
  return data;
}

export function checkVersion(version: string | null) {
  if (version !== ROOM_VERSION) throw new RoomError(409, 'Actualiza la página para usar esta versión del Distrito.');
}
