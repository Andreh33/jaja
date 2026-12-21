import type { InStatement, Row } from '@libsql/client';
import type { VehiclePose } from '../../components/reflejo/network/types';
import { DRIVE_GRACE_MS, MAX_VEHICLES, ROOM_GRACE_MS, type Drive, type FleetState } from '../../components/reflejo/network/wire';

type Owner = { id: string; version: string; credential: string; player: string; connection: string; now: number };
type Stored = { car: VehiclePose; player: string | null; tick: number; seen: number };
type Garage = Record<string, Stored>;

/** Every driver has a short independent lease. Keep the final stopped pose in
 * the room even if a browser disappears and its player seat is recycled. */
export function vehicleCommand(user: Owner, frame: number, drive: Drive): InStatement {
  const { player, id, now, credential, connection, version } = user;
  const { car, kind, tick } = drive;
  const path = "'$.\"" + car.id + "\"'";
  const entry = `json_extract(vehicles,${path})`;
  const previous = `json_extract(${entry},'$.player')`;
  const age = `json_extract(${entry},'$.seen')`;
  const held = `(${previous}=? AND ${age}>?)`;
  const seated = `EXISTS(SELECT 1 FROM reflejo_seats
    WHERE room=? AND credential=? AND connection=? AND seen>? AND frame<?)`;
  const active = `EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=? AND expires>?)`;
  const auth = [id, id, credential, connection, now - ROOM_GRACE_MS, frame, id, version, now];
  const lease = now - DRIVE_GRACE_MS;
  if (kind === 'take') {
    // When two players get in at once, the transaction sees the previous grant.
    // A caller can ask for one free seat, but cannot relocate a parked vehicle.
    return {
      sql: `UPDATE reflejo_motion SET vehicles=json_set(vehicles,${path},json_object(
        'car',json_set(json(COALESCE(json_extract(${entry},'$.car'),?)),
          '$.speed',0,'$.lights',COALESCE(json_extract(${entry},'$.car.lights'),?)&1),
        'player',?,'seen',?,'tick',?))
        WHERE room=? AND ${seated} AND ${active}
        AND (${entry} IS NOT NULL OR (SELECT COUNT(*) FROM json_each(vehicles))<?)
        AND (${previous} IS NULL OR ${age}<=?)
        AND NOT EXISTS(SELECT 1 FROM json_each(vehicles)
          WHERE json_extract(value,'$.player')=? AND json_extract(value,'$.seen')>?)`,
      args: [JSON.stringify({ ...car, speed: 0, lights: car.lights & 1 }), car.lights, player, now, tick,
        ...auth, MAX_VEHICLES, lease, player, lease],
    };
  }
  const parked = kind === 'park';
  const stored: Stored = {
    player: parked ? null : player, seen: now, tick,
    car: parked ? { ...car, speed: 0, lights: car.lights & 1 } : car,
  };
  // Keep the last damage level on an older client's final pose. An explicit
  // repair is a zero, and this write is conditional on the driver's lease.
  const damage = `json_extract(${entry},'$.car.damage')`;
  const record = car.damage === undefined
    ? `json_patch(json(?),json_object('car',json_object('damage',${damage})))`
    : car.damage === 0 || drive.repaired
      ? 'json(?)'
      : `json_set(json(?),'$.car.damage',max(coalesce(${damage},0),?))`;
  return {
    sql: `UPDATE reflejo_motion SET vehicles=json_set(vehicles,${path},${record})
      WHERE room=? AND ${seated} AND ${active} AND ${held}`,
    args: [JSON.stringify(stored), ...(car.damage && !drive.repaired ? [car.damage] : []), ...auth, player, lease],
  };
}

/** A missing final driver packet must still release the last confirmed state. */
export function releaseVehicle(user: Owner): InStatement {
  const { id, player, credential, connection, version } = user;
  return {
    sql: `UPDATE reflejo_motion SET vehicles=json_patch(vehicles,
        (SELECT json_group_object(key,json_object('player',NULL)) FROM json_each(vehicles)
          WHERE json_extract(value,'$.player')=?))
      WHERE room=? AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=?)
      AND EXISTS(SELECT 1 FROM reflejo_seats WHERE room=? AND credential=? AND connection=?)
      AND EXISTS(SELECT 1 FROM json_each(vehicles) WHERE json_extract(value,'$.player')=?)`,
    args: [player, id, id, version, id, credential, connection, player],
  };
}

export function fleetState(raw: Row['vehicles'], seats: Row[], now: number) {
  if (!raw || raw === '{}') return undefined;
  const garage: Garage = JSON.parse(String(raw));
  const result: FleetState[] = [];
  for (const { player, car, seen, tick } of Object.values(garage)) {
    const lease = Math.max(0, Math.min(DRIVE_GRACE_MS, seen + DRIVE_GRACE_MS - now));
    const owner = player && lease ? seats.find(s => s.player === player) : undefined;
    const stopped = !owner || !!owner.paused;
    result.push({
      ...car, speed: stopped ? 0 : car.speed, lights: stopped ? car.lights & 1 : car.lights,
      tick, lease: owner ? lease : 0, driver: owner ? player : null,
    });
  }
  return result;
}
