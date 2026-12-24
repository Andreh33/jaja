import type { Client } from '@libsql/client';
import type { OpenRoom } from '../../components/reflejo/network/invitations';
import { ROOM_GRACE_MS, ROOM_VERSION } from '../../components/reflejo/network/wire';
import { ensureTables } from './schema';
import { presence } from './squad';
import { RoomError } from './validation';

// Codes are prefixes of the server-side ID, never the invitation secret.
// Only explicitly listed rooms can be resolved by code, even when the caller
// already knows the full ID of a private room.
export async function resolveCode(client: Client, code: string): Promise<string> {
  const { rows } = await client.execute({
    sql: `SELECT room FROM reflejo_motion
          WHERE substr(room,1,12)=? AND json_extract(cranes,'$.listed')=1 LIMIT 2`,
    args: [code],
  });
  if (rows.length !== 1) throw new RoomError(410, 'No se encuentra esa sala pública. Comprueba el código.');
  return String(rows[0].room);
}

export function createDirectory(client: Client, clock = Date.now) {
  const setup = ensureTables(client);
  return async (layout: string) => {
    if (layout && !/^[0-9a-f]{16}$/.test(layout)) throw new RoomError(400, 'Mapa no válido.');
    const version = layout ? ROOM_VERSION + '.' + layout : ROOM_VERSION;
    await setup();
    const now = clock();
    // Count reserved seats, but only select a host from live players. Follow
    // the same election as squadPacket when a host leaves or loses focus.
    const { rows } = await client.execute({
      sql: `SELECT substr(r.id,1,12) AS code,
              json_extract(s.avatar,'$.nickname') AS host,
              (SELECT COUNT(*) FROM reflejo_seats WHERE room=r.id AND seen>?) AS occupied,
              json_type(m.cranes,'$.squad')='object' AS fighting
            FROM reflejo_rooms r JOIN reflejo_motion m ON m.room=r.id
            JOIN reflejo_seats s ON s.room=r.id AND s.seat=(
              SELECT min(seat) FROM reflejo_seats WHERE room=r.id AND paused=0 AND seen>?)
            WHERE r.version=? AND r.expires>? AND json_extract(m.cranes,'$.listed')=1
            ORDER BY occupied>=5, r.created DESC LIMIT 120`,
      args: [now - ROOM_GRACE_MS, now - presence, version, now],
    });
    const rooms: OpenRoom[] = rows.map(row => ({
      code: String(row.code), host: String(row.host || 'Jugador'),
      occupied: Number(row.occupied), fighting: !!row.fighting,
    }));
    return { rooms, version: ROOM_VERSION, layout: layout || undefined };
  };
}
