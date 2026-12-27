import { privateKey, publicCode } from './invitations';
import { ROOM_GRACE_MS, ROOM_VERSION } from './wire';
import { roomLayout } from './layout';
import type { PendingChanges } from './changes';

export type SavedRoom = {
  id: string;
  invite: string;
  token: string;
  connection: string;
  until: number;
  pending?: PendingChanges;
  layout?: string;
};

const key = 'latech.' + ROOM_VERSION + '.room';

export function savedRoom(): SavedRoom | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const saved: SavedRoom = JSON.parse(raw);
    const now = Date.now();
    if (roomLayout() && saved?.layout !== roomLayout()) return null;
    if (typeof saved?.id === 'string' && /^[a-f0-9]{64}$/.test(saved.id) &&
        typeof saved.connection === 'string' && /^[a-f0-9]{24}$/.test(saved.connection) &&
        typeof saved.token === 'string' && /^[a-f0-9]{64}$/.test(saved.token) &&
        typeof saved.invite === 'string' && (privateKey.test(saved.invite) || publicCode.test(saved.invite)) &&
        Number.isSafeInteger(saved.until) && saved.until > now && saved.until <= now + ROOM_GRACE_MS) return saved;
    sessionStorage.removeItem(key);
  } catch { /* Private browsing can disable session storage. */ }
  return null;
}

export function canResumeRoom(): boolean {
  return savedRoom() !== null;
}

export function rememberRoom(room: SavedRoom) {
  try { sessionStorage.setItem(key, JSON.stringify({ ...room, layout: room.layout || roomLayout() || undefined })); } catch { /* Optional recovery. */ }
}

export function forgetRoom(token: string,connection?:string) {
  try {
    const saved=savedRoom();
    if (saved?.token === token&&(!connection||connection===saved.connection)) sessionStorage.removeItem(key);
  } catch { /* Optional recovery. */ }
}
