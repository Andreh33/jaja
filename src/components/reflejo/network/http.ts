import { publicCode, validNickname, type OpenRoom } from './invitations';
import { roomLayout } from './layout';
import { validSnapshot } from './changes';
import { ROOM_VERSION, type RequestData, type RoomReply } from './wire';

export class RoomFailure extends Error {
  constructor(public readonly status: number, message: string) { super(message); }

  get permanent() {
    return this.status >= 400 && this.status < 500 && this.status !== 429 && this.status !== 408;
  }
}

export function randomHex(bytes: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), n => n.toString(16).padStart(2, '0')).join('');
}

export function browseRooms(signal: AbortSignal): Promise<OpenRoom[]> {
  return post({ action: 'browse' }, randomHex(32), signal);
}

export function exchange(body: RequestData, token: string, signal?: AbortSignal): Promise<RoomReply> {
  return post(body, token, signal);
}

function post(body: { action: 'browse' }, token: string, signal: AbortSignal): Promise<OpenRoom[]>;
function post(body: RequestData, token: string, signal?: AbortSignal): Promise<RoomReply>;
async function post(body: RequestData | { action: 'browse' }, token: string, signal?: AbortSignal): Promise<RoomReply | OpenRoom[]> {
  const layout = roomLayout();
  if (layout === 'oversize') throw new RoomFailure(409, 'El tamaño de este mapa supera el límite de la sala.');
  const closing = body.action === 'leave' || body.action === 'pause';
  const request = new AbortController();
  const cancel = () => request.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, closing ? 3500 : 6500);
  try {
    const response = await fetch('/api/distrito/sala', {
      method: 'POST',
      cache: 'no-store',
      credentials: 'omit',
      keepalive: closing,
      signal: request.signal,
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token,
        'X-Reflejo-Version': ROOM_VERSION,
        ...(layout ? { 'X-Reflejo-Layout': layout } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new RoomFailure(response.status, typeof data?.error === 'string'
        ? data.error : 'La sala no responde. Vuelve a intentarlo en unos segundos.');
    }
    if (!closing && data?.version && (data.version !== ROOM_VERSION || (data.layout ?? '') !== layout || layout !== roomLayout())) {
      throw new RoomFailure(409, 'El mapa ha cambiado. Actualiza la página para entrar en una sala nueva.');
    }
    if (body.action === 'browse') {
      if (!data?.version || !Array.isArray(data.rooms) || !data.rooms.every((room: OpenRoom) =>
        room && publicCode.test(room.code) && typeof room.host === 'string' && validNickname(room.host) &&
        typeof room.fighting === 'boolean' && Number.isInteger(room.occupied) && room.occupied >= 1 && room.occupied <= 5)) {
        throw new RoomFailure(503, 'No se ha podido actualizar la lista de salas.');
      }
      return data.rooms;
    }
    const full = !closing && (!('revision' in body) || body.revision !== data?.revision);
    if (!closing && (!data?.version || !Array.isArray(data.peers) || !data.peers.some((p: { id: string }) => p.id === data.playerId) ||
        (full || data.snapshot) && !validSnapshot(data.snapshot))) {
      throw new RoomFailure(503, 'No se ha podido actualizar la sala.');
    }
    return data;
  } catch (error) {
    if (error instanceof RoomFailure) throw error;
    throw new RoomFailure(0, 'Se ha perdido la conexión con la sala.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
