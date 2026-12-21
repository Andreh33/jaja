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

export async function exchange(body: RequestData, token: string, signal?: AbortSignal): Promise<RoomReply> {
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
      },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new RoomFailure(response.status, typeof data?.error === 'string'
        ? data.error : 'La sala no responde. Vuelve a intentarlo en unos segundos.');
    }
    if (!closing && (data?.version !== ROOM_VERSION || !Array.isArray(data.peers) || !data.playerId)) {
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
