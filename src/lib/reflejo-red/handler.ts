import { createDirectory } from './directory';
import type { Client } from '@libsql/client';
import { getClientIp, rateLimit } from '../rate-limit';
import { createRoomService } from './service';
import { RoomError, checkVersion } from './validation';

const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const response = (body: object, status = 200) => Response.json(body, { status, headers });

export async function readRoomBody(request: Request) {
  const sizeLimit = 40 * 1024;
  if (Number(request.headers.get('content-length')) > sizeLimit) throw new RoomError(413, 'Solicitud demasiado grande.');
  const stream = request.body?.getReader();
  if (!stream) throw new RoomError(400, 'Falta la solicitud.');
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    length += value.byteLength;
    if (length > sizeLimit) {
      await stream.cancel();
      throw new RoomError(413, 'Solicitud demasiado grande.');
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RoomError(400, 'Solicitud no válida.');
  }
}

export function createRoomHandler(client: Client, clock = Date.now) {
  const execute = createRoomService(client, clock);
  const browse = createDirectory(client, clock);
  return async (request: Request): Promise<Response> => {
    try {
      const expected = new URL(request.url);
      expected.host = request.headers.get('host') || expected.host;
      if (request.headers.get('origin') !== expected.origin || request.headers.get('sec-fetch-site') === 'cross-site') {
        throw new RoomError(403, 'Origen no permitido.');
      }
      if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
        throw new RoomError(415, 'El formato de solicitud no es válido.');
      }
      checkVersion(request.headers.get('x-reflejo-version'));
      const layout = request.headers.get('x-reflejo-layout') ?? '';
      const token = request.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
      if (!token) throw new RoomError(401, 'Falta la llave del jugador.');
      const ip = getClientIp(request);
      // One local network can have all five players. Keep the movement budget separate from joining.
      if (!rateLimit('reflejo.sync:' + ip, { max: 1800, windowMs: 60_000 }).allowed) {
        throw new RoomError(429, 'Espera un momento antes de volver a sincronizar.');
      }
      const input = await readRoomBody(request);
      if (input?.action === 'browse' && Object.keys(input).length === 1) {
        if (!rateLimit('reflejo.browse:' + ip, { max: 90, windowMs: 60_000 }).allowed) {
          throw new RoomError(429, 'Espera un momento antes de actualizar la lista.');
        }
        return response(await browse(layout));
      }
      if (input?.action === 'create' || input?.action === 'join' || input?.action === 'resume') {
        if (!rateLimit('reflejo.enter:' + ip, { max: 48, windowMs: 60_000 }).allowed) {
          throw new RoomError(429, 'Espera un momento antes de volver a entrar.');
        }
      }
      return response(await execute(input, { token, ip, layout }), input?.action === 'create' ? 201 : 200);
    } catch (error) {
      if (error instanceof RoomError) return response({ error: error.message }, error.status);
      return response({ error: 'La sala no está disponible en este momento. Puedes seguir por tu cuenta.' }, 503);
    }
  };
}
