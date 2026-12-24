import { privateKey, publicCode } from './invitations';
import type { Avatar, Pose, RoomClient, RoomHandlers } from './types';
import { exchange, randomHex, RoomFailure } from './http';
import { forgetRoom, savedRoom } from './session';
import { compactPose } from './movement';
import { liveRoom } from './live';
import { directAvailable } from './local-links';
import type { RequestData } from './wire';
import type { PendingChanges } from './changes';
export type { Avatar, Pose, Vehicle, VehiclePose, CraneId, CranePosition, Cranes, RoomClient, RoomHandlers, Player, Change, Strike, World, RoomStatus } from './types';
export { registerLayout } from './layout';
export { canResumeRoom } from './session';

export { inviteFromHash } from './invitations';

async function enter(input: RequestData, token: string, invite: string, handlers: RoomHandlers, pending?: PendingChanges): Promise<RoomClient> {
  let start = Date.now();
  const reply = await exchange(input, token).catch(async error => {
    // Repeat the same admission request once when the server could have already reserved the seat.
    if (!(error instanceof RoomFailure) || error.permanent || error.status === 429) throw error;
    await new Promise(resolve => setTimeout(resolve, 350));
    start = Date.now();
    return exchange(input, token);
  });
  return liveRoom(reply, {
    id: reply.id, layout: reply.layout, invite: reply.listed ? reply.id.slice(0, 12) : invite, token, connection: input.connection,
    until: start + reply.heldUntil - reply.now, pending,
  }, handlers, (Date.now() - start) * .5);
}

export async function createRoom(avatar: Avatar, pose: Pose, handlers: RoomHandlers, sky?: import('./street').Sky, nickname?: string, listed?: boolean): Promise<RoomClient> {
  const invite = randomHex(24);
  return enter({
    action: 'create', nickname, listed, sky, avatar, pose: compactPose(pose), invite, rtc: directAvailable(), connection: randomHex(12),
  }, randomHex(32), invite, handlers);
}

export async function joinRoom(invite: string, avatar: Avatar, pose: Pose, handlers: RoomHandlers, nickname?: string): Promise<RoomClient> {
  if (!privateKey.test(invite) && !publicCode.test(invite)) throw new Error('La invitación no es válida.');
  return enter({
    action: 'join', nickname, avatar, pose: compactPose(pose), invite, rtc: directAvailable(), connection: randomHex(12),
  }, randomHex(32), invite, handlers);
}

export async function resumeRoom(handlers: RoomHandlers, nickname?: string): Promise<RoomClient> {
  const saved = savedRoom();
  if (!saved) throw new Error('La reserva de tu plaza ha caducado. Vuelve a entrar con la invitación.');
  try {
    return await enter({
      action: 'resume', nickname, id: saved.id, connection: randomHex(12), previous: saved.connection, rtc: directAvailable(),
    }, saved.token, saved.invite, handlers, saved.pending);
  } catch (error) {
    if (error instanceof RoomFailure && error.permanent) forgetRoom(saved.token);
    throw error;
  }
}
