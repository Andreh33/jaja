import type { InStatement, Row } from '@libsql/client';
import type { SquadPacket, SquadState } from '../../components/reflejo/war/protocol';
import { ROOM_GRACE_MS } from '../../components/reflejo/network/wire';

type Session = { id: string; version: string; credential: string; connection: string; now: number };
export const presence = 7500;

/** Motion already holds private, short-lived room JSON. Keep the squad under
 * its own key, outside the destruction revision. No DDL or additional poll. */
export function setSquad(user: Session, frame: number, previous: number, state: SquadState | null): InStatement {
  const { id, version, credential, connection, now } = user;
  const match = "COALESCE(json_extract(cranes,'$.squad.match'),0)";
  // Leadership follows the lowest occupied online seat inside this transaction.
  // An old page cannot end or roll back its successor's game.
  return {
    sql: `UPDATE reflejo_motion SET cranes=${state ? "json_set(cranes,'$.squad',json(?))" : "json_remove(cranes,'$.squad')"}
      WHERE room=? AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=? AND expires>?)
      AND EXISTS(SELECT 1 FROM reflejo_seats
        WHERE room=? AND credential=? AND connection=? AND seen>? AND frame<?
        AND seat=(SELECT MIN(seat) FROM reflejo_seats WHERE room=? AND paused=0 AND seen>?))
      AND (${match}=? OR ${match}=?)
      AND (${match}!=? OR json_extract(cranes,'$.squad.tick')<?)`,
    args: [...(state ? [JSON.stringify(state)] : []), id, id, version, now, id, credential, connection,
      now - ROOM_GRACE_MS, frame, id, now - presence, previous, state?.match ?? -1, state?.match ?? -1, state?.tick ?? 0],
  };
}

/** The sender's seat comes exclusively from the authenticated row. Each row
 * contains a rolling window so lost replies, retries and late joins are safe. */
export function squadPacket(room: Row, seats: Row[], now: number): SquadPacket | undefined {
  if (!room.squad) return;
  const state = JSON.parse(String(room.squad)) as SquadState;
  const host = seats.find(row => !row.paused && Number(row.seen) > now - presence);
  const events: SquadPacket['events'] = [];
  for (const row of seats) {
    if (!row.actions) continue;
    const actions = JSON.parse(String(row.actions));
    for (const event of actions) {
      if (event.match === state.match) events.push({ seat: Number(row.seat), event });
    }
  }
  return { host: Number(host?.seat ?? -1), state, events };
}
