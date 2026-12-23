import { db } from '@/lib/db';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { readRoomBody } from '@/lib/reflejo-red/handler';
import { RoomError } from '@/lib/reflejo-red/validation';
import { houseService } from '@/lib/reflejo-red/houses';

export const runtime = 'nodejs';
const execute = houseService(db.$client);
const reply = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  });
export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    url.host = request.headers.get('host') || url.host;
    if (
      request.headers.get('origin') !== url.origin ||
      request.headers.get('sec-fetch-site') === 'cross-site'
    )
      return reply({}, 403);
    const token = request.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
    if (!token || !request.headers.get('content-type')?.startsWith('application/json'))
      return reply({}, 401);
    if (!rateLimit('reflejo.house:' + getClientIp(request), { max: 220, windowMs: 60000 }).allowed)
      return reply({}, 429);
    return reply(await execute(await readRoomBody(request), token));
  } catch (e) {
    return reply({}, e instanceof RoomError ? e.status : 503);
  }
}
