import type { Client } from '@libsql/client';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { validPlan, problems, type Design } from '../../components/reflejo/casa/plan';
import { ROOM_GRACE_MS } from '../../components/reflejo/network/wire';
import { RoomError } from './validation';

const input = z
  .object({
    room: z.string().regex(/^[a-f0-9]{64}$/),
    connection: z.string().regex(/^[a-f0-9]{24}$/),
    seen: z.array(z.string().max(64)).max(5),
    plan: z.unknown().optional(),
    country: z.boolean().optional(),
  })
  .strict();
const digest = (s: string) => createHash('sha256').update(s).digest('hex');
const query = `SELECT seat FROM reflejo_seats s JOIN reflejo_rooms r ON r.id=s.room
 WHERE s.room=? AND credential=? AND connection=? AND seen>? AND expires>?`;
export function houseService(client: Client) {
  const ready = new Map<string,Promise<unknown>>();
  return async (raw: unknown, token: string, now = Date.now()) => {
    const parsed = input.safeParse(raw);
    if (!parsed.success) throw new RoomError(400, 'Petición inválida');
    const { room, connection, seen, plan } = parsed.data;
    // Keep the five urban seats and their hashes unchanged for older clients.
    const table = parsed.data.country ? 'reflejo_farms' : 'reflejo_houses';
    const args = [room, digest('seat:' + room + ':' + token), connection, now - ROOM_GRACE_MS, now];
    if (!/^[a-f0-9]{64}$/.test(token) || !(await client.execute({ sql: query, args })).rows.length)
      throw new RoomError(403, 'Necesitas estar en la sala');
    if (!ready.has(table)) ready.set(table,client
      .execute(
        `CREATE TABLE IF NOT EXISTS ${table}(
    room TEXT NOT NULL,seat INTEGER NOT NULL,player TEXT NOT NULL,code TEXT NOT NULL,design TEXT NOT NULL,
    PRIMARY KEY(room,seat))`,
      )
      .catch((e) => {
        ready.delete(table);
        throw e;
      }));
    await ready.get(table);
    if (plan !== undefined) {
      const value = plan as Design;
      if (!validPlan(value) || problems(value)) throw new RoomError(400, 'Plano inválido');
      // Replicate the visible design only. Never send the owner's stored inventory.
      const shared: Design = {
        plot: value.plot,
        ceiling: value.ceiling,
        tiles: value.tiles,
        stock: {},
        walls: {},
        objects: [],
      };
      for (const [key, { kind, color }] of Object.entries(value.walls)) shared.walls[key] = { kind, color };
      if (value.upper) {
        shared.upper = { ceiling: value.upper.ceiling, tiles: value.upper.tiles, walls: {} };
        for (const [key, { kind, color }] of Object.entries(value.upper.walls)) shared.upper.walls[key] = { kind, color };
      }
      for (const { kind, x, z, color, angle, off, name, gear, floor } of value.objects) {
        shared.objects.push({ kind, x, z, color, angle, off, name, gear, floor });
        shared.stock[kind] = (shared.stock[kind] ?? 0) + 1;
      }
      const data = JSON.stringify(shared);
      if (data.length > 31000) throw new RoomError(413, 'Plano demasiado grande');
      await client.batch(
        [
          `DELETE FROM ${table} WHERE room NOT IN (SELECT id FROM reflejo_rooms)`,
          {
            sql: `INSERT OR REPLACE INTO ${table}(room,seat,player,code,design)
       SELECT room,seat,player,?,? FROM reflejo_seats WHERE room=? AND seat IN (${query})`,
            args: [digest(data).slice(0, 20), data, room, ...args],
          },
        ],
        'write',
      );
    }
    const slots = [0, 1, 2, 3, 4].map((i) => seen[i] ?? '');
    const rows = await client.execute({
      sql: `SELECT h.seat,h.player,h.code,CASE WHEN h.code=CASE h.seat WHEN 0 THEN ? WHEN 1 THEN ? WHEN 2 THEN ? WHEN 3 THEN ? ELSE ? END THEN NULL ELSE h.design END AS plan
    FROM ${table} h JOIN reflejo_seats s USING(room,seat,player)
    WHERE h.room=? AND s.seen>? AND EXISTS(${query})`,
      args: [...slots, room, now - ROOM_GRACE_MS, ...args],
    });
    return rows.rows.map((r) => ({
      seat: Number(r.seat),
      player: String(r.player),
      code: String(r.code),
      plan: r.plan ? JSON.parse(String(r.plan)) : undefined,
    }));
  };
}
