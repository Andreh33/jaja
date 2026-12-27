import { resolveCode } from './directory';
import { admit, found, prepareOrder } from './club';
import { clubLifetime, inviteTime, type ClubMember, type Club } from '../../components/reflejo/network/club';
import { publicCode } from '../../components/reflejo/network/invitations';
import { HIT_LIFETIME, HOLD_LIFETIME, MAX_VOLLEYS, type Volley } from '../../components/reflejo/network/street';
import type { Client, InStatement, Row } from '@libsql/client';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import type { Avatar, Pose } from '../../components/reflejo/network/types';
import { BRIDGE_PER_MS, MAX_IMPACTS, ROOM_GRACE_MS, ROOM_VERSION, type Peer, type RoomReply, type Signal, type Sync, type Trace } from '../../components/reflejo/network/wire';
import {castVote} from './show';
import {standings} from '../../components/reflejo/network/show';
import {boardSeat} from './boarding';
import { vehicleCommand, releaseVehicle, fleetState } from './vehicles';
import { setSquad, squadPacket, presence } from './squad';
import { ensureTables } from './schema';
import { damagePatch, intact } from './damage';
import { houseWords } from '../../components/reflejo/network/house-words';
import { parseRequest, RoomError } from './validation';

const lifetime = 2 * 60 * 60 * 1000;

const signalLifetime = 12_000;
// In local development there may be no auth configuration. Fall back to an
// ephemeral key, so the public room identifier can never disclose IP hashes.
const privacyKey = process.env.AUTH_SECRET || randomBytes(32);
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
type Input = ReturnType<typeof parseRequest>;
type PublicRoom = RoomReply | { ended: boolean };
type Caller = { token: string; ip: string; layout?: string };
type Participant = {
  id: string;
  player: string;
  version: string;
  layout?: string;
  credential: string;
  network: string;
  connection: string;
  now: number;
};

function identify(input: Input, caller: Caller, now: number, publicId?: string): Participant {
  if (!/^[0-9a-f]{64}$/.test(caller.token)) throw new RoomError(401, 'Falta la llave del jugador.');
  const { layout } = caller;
  if (layout && !/^[0-9a-f]{16}$/.test(layout)) throw new RoomError(400, 'La huella del mapa no es válida.');
  const version = layout ? ROOM_VERSION + '.' + layout : ROOM_VERSION;
  const id = publicId ?? ('invite' in input ? digest('room:' + input.invite) : input.id);
  const credential = digest('seat:' + id + ':' + caller.token);
  const player = digest('player:' + credential).slice(0, 24);
  // Only compare coarse network membership within one room, never persist raw addresses.
  const network = createHmac('sha256', privacyKey).update(
    'network:' + id + ':' + (caller.ip === 'unknown' ? player : caller.ip.slice(0, 80)),
  ).digest('hex');
  return { id, player, version, layout, credential, network, connection: input.connection, now };
}

function enter(
  input: Extract<Input, { action: 'create' | 'join' }>,
  user: Participant,
  ip: string,
  member?: ClubMember,
): InStatement[] {
  const { id, now, credential, player, network, connection } = user;
  const statements: InStatement[] = [];
  const byCode = input.action === 'join' && publicCode.test(input.invite);
  if (input.action === 'create') {
    const creator = createHmac('sha256', privacyKey)
      .update('reflejo:' + ip.slice(0, 80)).digest('hex');
    statements.push(
      {
        sql: `DELETE FROM reflejo_seats WHERE seen<=?
          OR room IN (SELECT id FROM reflejo_rooms WHERE expires<=?)`,
        args: [now - ROOM_GRACE_MS, now],
      },
      {sql:`DELETE FROM reflejo_rooms WHERE expires<=? OR (
          NOT EXISTS (SELECT 1 FROM reflejo_seats WHERE room=reflejo_rooms.id)
          AND NOT EXISTS (SELECT 1 FROM reflejo_motion WHERE room=reflejo_rooms.id AND json_type(cranes,'$.club')='object'))`,args:[now]},
      'DELETE FROM reflejo_motion WHERE NOT EXISTS (SELECT 1 FROM reflejo_rooms WHERE id=reflejo_motion.room)',
      {
        sql: `INSERT OR IGNORE INTO reflejo_rooms(id,version,created,expires,creator,damage)
          SELECT ?,?,?,?,?,?
          WHERE (SELECT COUNT(*) FROM reflejo_rooms WHERE creator = ? AND created > ?) < 12
            AND (SELECT COUNT(DISTINCT room) FROM reflejo_seats)<120
            AND (?=0 OR (SELECT COUNT(*) FROM reflejo_rooms WHERE expires>?)<5000)`,
        args: [id, user.version, now, now + (input.club?clubLifetime:lifetime), creator, intact, creator, now - 10 * 60_000, !!input.club, now+lifetime],
      },
    );
  }
  if(member){
    statements.push({
      sql:`DELETE FROM reflejo_seats WHERE room=? AND credential=? AND (seen<=? OR (connection<>? AND (paused=1 OR seen<=?)))
        AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=? AND expires>?)`,
      args:[id,credential,now-ROOM_GRACE_MS,connection,now-presence,id,user.version,now],
    });
  }
  // Serialize seat allocation in the write batch. Duplicated requests from the same
  // credential return the original seat, including when a successful reply was lost.
  statements.push({
    sql: `WITH slots(n) AS (VALUES(0),(1),(2),(3),(4))
      INSERT INTO reflejo_seats(room,seat,player,credential,network,connection,avatar,pose,seen,rtc)
      SELECT r.id,slots.n,?,?,?,?,?,?,?,? FROM reflejo_rooms r CROSS JOIN slots
      WHERE r.id=? AND r.expires>? AND r.version=?
      AND ${input.action === 'create' ? 'changes()=1' :
        member ? "EXISTS(SELECT 1 FROM reflejo_motion,json_each(cranes,'$.club.members') m WHERE room=r.id AND json_extract(m.value,'$.id')=? AND json_extract(m.value,'$.seat')=slots.n)" :
        byCode ? "EXISTS(SELECT 1 FROM reflejo_motion WHERE room=r.id AND json_extract(cranes,'$.listed')=1) AND EXISTS(SELECT 1 FROM reflejo_seats WHERE room=r.id AND paused=0 AND seen>?)" :
        "EXISTS(SELECT 1 FROM reflejo_seats WHERE room=r.id AND seen>?) AND NOT EXISTS(SELECT 1 FROM reflejo_motion WHERE room=r.id AND json_type(cranes,'$.club')='object')"}
      AND NOT EXISTS(SELECT 1 FROM reflejo_seats WHERE room=r.id AND credential=?)
      AND NOT EXISTS(SELECT 1 FROM reflejo_seats WHERE room=r.id AND seat=slots.n AND seen>?)
      ORDER BY slots.n LIMIT 1
      ON CONFLICT(room,seat) DO UPDATE SET
        player=excluded.player, credential=excluded.credential, network=excluded.network,
        connection=excluded.connection, avatar=excluded.avatar, pose=excluded.pose,
        seen=excluded.seen, frame=0, seq=0, rtc=excluded.rtc, paused=0, signals='{}', signaled=0`,
    args: [
      player, credential, network, connection, JSON.stringify({ ...input.avatar, nickname: member?.name ?? input.nickname }), JSON.stringify(input.pose), now, input.rtc,
      id, now, user.version, ...(input.action === 'join' ? [member ? player : now - (byCode ? presence : ROOM_GRACE_MS)] : []),
      credential, now - ROOM_GRACE_MS,
    ],
  });
  if (input.action === 'create') {
    statements.push({
      sql: `INSERT OR IGNORE INTO reflejo_motion(room,cranes) SELECT id,? FROM reflejo_rooms WHERE id=? AND version=?`,
      args: [JSON.stringify({sky: input.sky, listed: input.listed || undefined,club:input.club?found(input.club,player,input.nickname!,now):undefined}),id, user.version],
    });
  }else if(member){
    // changes() refers to the seat allocation. A repeated POST may not add a visit.
    const path="('$.club.members[' || (SELECT key FROM json_each(cranes,'$.club.members') WHERE json_extract(value,'$.id')=?) || '].visits')";
    statements.push({
      sql:`UPDATE reflejo_motion SET cranes=json_set(cranes,'$.club.visits',json_extract(cranes,'$.club.visits')+1,
        '$.club.version',json_extract(cranes,'$.club.version')+1,${path},json_extract(cranes,${path})+1)
        WHERE room=? AND changes()=1`,
      args:[player,player,id],
    },{
      sql:'UPDATE reflejo_rooms SET expires=? WHERE id=? AND changes()=1',args:[now+clubLifetime,id],
    });
  }
  return statements;
}

function recover(input: Extract<Input, { action: 'resume' }>, user: Participant): InStatement {
  const { id, now, credential, connection, network } = user;
  return {
    sql: `UPDATE reflejo_seats SET connection=?, seen=?, network=?,
      avatar=CASE WHEN EXISTS(SELECT 1 FROM reflejo_motion WHERE room=reflejo_seats.room AND json_type(cranes,'$.club')='object')
        THEN avatar ELSE json_patch(avatar,?) END,
      pose=json_remove(pose,'$.trace','$.turns','$.played','$.hold','$.heldAt','$.cabin'), frame=0, rtc=?, paused=0, signals='{}', signaled=0
      WHERE room=? AND credential=? AND connection=? AND seen>?
      AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND expires>? AND version=?)`,
    args: [connection, now, network, JSON.stringify({nickname: input.nickname}), input.rtc, id, credential, input.previous, now - ROOM_GRACE_MS, id, now, user.version],
  };
}

/** Explicit departure frees only this player's magnet. The frame guard prevents
 * a stale pagehide beacon from releasing a newer session's cargo. */
function releasePayload(user: Participant, pausedFrame?: number): InStatement[] {
  const { player, id, credential, connection, version } = user;
  const guard = pausedFrame === undefined ? '' : ' AND paused=1 AND frame=?';
  return [
    {
      sql: `UPDATE reflejo_motion SET cranes=
        json_patch(json_patch(cranes,
          CASE WHEN json_extract(cranes,'$.oeste.owner')=? THEN '{"oeste":{"owner":null,"load":null}}' ELSE '{}' END),
          CASE WHEN json_extract(cranes,'$.este.owner')=? THEN '{"este":{"owner":null,"load":null}}' ELSE '{}' END)
        WHERE room=? AND (json_extract(cranes,'$.oeste.owner')=? OR json_extract(cranes,'$.este.owner')=?)
        AND EXISTS(SELECT 1 FROM reflejo_seats s JOIN reflejo_rooms r ON r.id=s.room
          WHERE s.room=? AND s.credential=? AND s.connection=? AND r.version=?${guard})`,
      args: [player, player, id, player, player, id, credential, connection, version,
        ...(pausedFrame === undefined ? [] : [pausedFrame])],
    },
    { sql: 'UPDATE reflejo_rooms SET revision=revision+1,author=? WHERE id=? AND changes()=1', args: [player, id] },
  ];
}

function update(input: Sync, user: Participant, pause = false): InStatement[] {
  const { id, player, credential, connection, network, now } = user;
  const tasks: InStatement[] = [];
  if (input.squad?.state !== undefined) {
    tasks.push(setSquad(user, input.frame, input.squad.previous, input.squad.state));
  }
  if (input.drive && (!pause || input.drive.kind !== 'take')) {
    tasks.push(vehicleCommand(user, input.frame, input.drive));
  }
  if(input.vote&&!pause)tasks.push(...castVote(user,input.frame,input.vote,input.pose));
  if(input.cabin&&!pause&&!input.drive)tasks.push(boardSeat(user,input.frame,input.cabin,input.pose));
  if (input.command) {
    const patch = damagePatch(input.command.changes, player);
    const authorized = `id=? AND version=? AND expires>? AND EXISTS(
      SELECT 1 FROM reflejo_seats WHERE room=? AND credential=? AND connection=?
      AND seen>? AND seq=? AND frame<?)`;
    const args = [id, user.version, now, id, credential, connection, now - ROOM_GRACE_MS,
      input.command.seq - 1, input.frame];
    if (patch.houses) {
      // Merge against the latest committed words inside the same transaction
      // as the district bitmap. JSON null removes a fully repaired word.
      tasks.push({
        sql: `UPDATE reflejo_motion SET cranes=json_patch(cranes, json_object('houses', json((
            SELECT json_group_object(key, NULLIF(
              (COALESCE(json_extract(cranes,'$.houses.'||key),0) & json_extract(value,'$[0]'))
              | json_extract(value,'$[1]'), 0))
            FROM json_each(?)
          )))) WHERE room=? AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE ${authorized})`,
        args: [patch.houses, id, ...args],
      });
    }
    // Merge rain and time independently. Two people may toggle separate switches on the same tick.
    const sky = input.command.changes.find(c => c.kind === 'sky');
    if (sky) tasks.push({
      sql: `UPDATE reflejo_motion SET cranes=json_patch(cranes,?)
        WHERE room=? AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE ${authorized})`,
      args: [JSON.stringify({sky:sky.sky}), id, ...args],
    });
    const batch = input.command.changes.find(c => c.kind === 'crowd');
    if (batch) {
      const volley: Volley = { by: player, at: now, seq: input.command.seq, hits: batch.hits };
      tasks.push({
        sql: `UPDATE reflejo_motion SET cranes=json_set(cranes,'$.volleys',(
          SELECT json_group_array(json(value)) FROM (
            SELECT value FROM (
              SELECT key AS n,value FROM json_each(cranes,'$.volleys') WHERE json_extract(value,'$.at')>=?
              UNION ALL SELECT ${MAX_VOLLEYS} AS n,? AS value
              ORDER BY n DESC LIMIT ${MAX_VOLLEYS}
            ) ORDER BY n ASC
          )
        )) WHERE room=? AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE ${authorized})`,
        args: [now - HIT_LIFETIME, JSON.stringify(volley), id, ...args],
      });
    }
    const impacts = input.command.changes.flatMap(c => c.kind === 'strike' ? [c.strike] : []);
    if (impacts.length) {
      // Append under the same seat+frame+sequence guard as the bitmap.
      // Keep input order and evict oldest first, even if two shooters race.
      tasks.push({
        sql: `UPDATE reflejo_motion SET cranes=json_set(cranes,'$.impacts',(
            SELECT json_group_array(json(value)) FROM (
              SELECT value FROM (
                SELECT key AS n,value FROM json_each(cranes,'$.impacts')
                UNION ALL SELECT key+${MAX_IMPACTS} AS n,value FROM json_each(?)
                ORDER BY n DESC LIMIT ${MAX_IMPACTS}
              ) ORDER BY n ASC
            )
          )) WHERE room=? AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE ${authorized})`,
        args: [JSON.stringify(impacts), id, ...args],
      });
    }
    if (patch.cranes || patch.repaired.length) {
      const match = patch.cranes ? '' : `AND (
        json_extract(cranes,'$.oeste.load') IN (${patch.repaired.join(',')}) OR
        json_extract(cranes,'$.este.load') IN (${patch.repaired.join(',')})
      )`;
      // Resolve the magnet against the same snapshot used for the break.
      // Simultaneous control of the two arms never replaces the other one.
      tasks.push({
        sql: `UPDATE reflejo_motion SET cranes=(
            SELECT ${patch.arms} FROM reflejo_rooms WHERE id=reflejo_motion.room
          ) WHERE room=? ${match} AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE ${authorized})`,
        args: [...patch.values, id, ...args],
      });
    }
    if (patch.bridge !== null) {
      // Capture the previous trajectory before switching targets. An idempotent retry
      // or a command from a stale seat cannot restart an in-progress crossing.
      tasks.push({
        sql: `UPDATE reflejo_motion SET
          bridge_from=(SELECT bridge_from + MIN(
            MAX(0,? - bridge_started)*${BRIDGE_PER_MS},
            MAX(-MAX(0,? - bridge_started)*${BRIDGE_PER_MS},bridge - bridge_from)
          ) FROM reflejo_rooms WHERE id=?),
          bridge_started=MAX(bridge_started,?)
          WHERE room=? AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE bridge!=? AND ${authorized})`,
        args: [now, now, id, now, id, patch.bridge, ...args],
      });
    }
    tasks.push({
      sql: `UPDATE reflejo_rooms SET revision=revision+1, damage=${patch.expression},
        bridge=COALESCE(?,bridge), author=? WHERE ${authorized}`,
      args: [patch.bridge, player, ...args],
    });
  }
  const signals = input.signals ? JSON.stringify(input.signals) : null;
  // A renewed heartbeat must not reclaim a seat reassigned while offline.
  const currentPose=input.cabin&&!pause&&!input.drive ? 'pose' :
    "CASE WHEN seen<=? THEN json_remove(pose,'$.cabin') ELSE pose END";
  const unload=pause||input.cabin===null||input.drive?.kind==='take';
  const pose = unload || input.pose || input.squad?.events || input.turns ? JSON.stringify({
    cabin:unload?null:undefined,
    turns: input.turns, played: input.turns ? now : undefined,
    ...input.pose, trace: input.pose ? input.trace ?? null : undefined, actions: input.squad?.events,
    hold: input.pose ? input.pose.hold ?? null : undefined,
    heldAt: input.pose ? input.pose.hold ? now : null : undefined,
  }) : null;
  const avatar = input.avatar ? JSON.stringify(input.avatar) : null;
  // A read of an idle world does not rewrite any rows until a heartbeat is due.
  tasks.push({
    sql: `UPDATE reflejo_seats SET seen=MAX(?,seen), frame=?, network=?, paused=?,
      seq=seq+${input.command ? 'changes()' : '0'},
      pose=json_patch(${currentPose},coalesce(?,'{}')), avatar=CASE WHEN ? IS NULL THEN avatar ELSE json_patch(avatar,?) END,
      signals=CASE WHEN ? IS NOT NULL THEN ? WHEN signaled<=? OR network!=? THEN '{}' ELSE signals END,
      signaled=CASE WHEN ? IS NOT NULL THEN ? ELSE signaled END
      WHERE room=? AND credential=? AND connection=? AND seen>? AND frame<?
      AND (seen<=? OR paused=1 OR network!=? OR ? IS NOT NULL OR ? IS NOT NULL OR ? IS NOT NULL OR ?=1)
      AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=? AND expires>?)`,
    args: [
      now, input.frame, network, pause, ...(currentPose==='pose'?[]:[now-presence]), pose, avatar, avatar, signals, signals, now - signalLifetime, network, signals, now,
      id, credential, connection, now - ROOM_GRACE_MS, input.frame,
      now - 2500, network, signals, pose, avatar, input.command || input.drive || input.squad || input.cabin || input.vote || input.order || input.programme ? 1 : 0,
      id, user.version, now,
    ],
  });
  return tasks;
}

function snapshot(user: Participant, knownRevision: number, clubVersion=-1): InStatement[] {
  const { id, now, credential, connection } = user;
  return [
    {
      sql: `SELECT revision, version, expires, bridge, author, bridge_from, bridge_started, vehicles,
        json_extract(cranes,'$.squad') AS squad, json_extract(cranes,'$.listed') AS listed,
        json_extract(cranes,'$.programme') AS programme,
        CASE WHEN json_extract(cranes,'$.club.version') != ? THEN json_extract(cranes,'$.club') END AS club,
        CASE WHEN revision != ? THEN json_remove(cranes,'$.listed','$.squad','$.impacts','$.sky','$.volleys','$.houses','$.club','$.programme') END AS cranes,
        CASE WHEN revision != ? THEN json_extract(cranes,'$.houses') END AS houses,
        json_extract(cranes,'$.sky') AS sky, json_extract(cranes,'$.volleys') AS volleys,
        json_extract(cranes,'$.impacts') AS impacts,
        CASE WHEN revision != ? THEN damage END AS damage,
        EXISTS(SELECT 1 FROM reflejo_seats WHERE room=? AND seen>?) AS occupied
        FROM reflejo_rooms LEFT JOIN reflejo_motion ON reflejo_motion.room=reflejo_rooms.id WHERE id=? AND expires>?`,
      args: [clubVersion, knownRevision, knownRevision, knownRevision, id, now - ROOM_GRACE_MS, id, now],
    },
    {
      sql: `SELECT seat,player,avatar,json_remove(pose,'$.actions') AS pose,frame,seq,connection,seen,paused,
        json_extract(pose,'$.actions') AS actions,
        (credential=? AND connection=?) AS self,
        (network=? AND rtc=1) AS direct,
        CASE WHEN signaled>? AND network=? THEN json_extract(signals,?) END AS signal
        FROM reflejo_seats WHERE room=? AND seen>? ORDER BY seat`,
      args: [credential, connection, user.network, now - signalLifetime, user.network, '$."' + user.player + '"',
        id, now - ROOM_GRACE_MS],
    },
  ];
}

function asPeer(row: Row, user: Participant, listed: boolean): Peer {
  // Public lobbies always use the server, including when two strangers share a network.
  const direct = !listed && !!row.direct;
  const { nickname, ...avatar } = JSON.parse(String(row.avatar)) as Avatar & { nickname?: string };
  const { trace, turns, played, heldAt, ...pose } = JSON.parse(String(row.pose)) as Pose & { trace?: Trace; turns?: Peer['turns']; played?:number; heldAt?:number };
  Reflect.deleteProperty(pose,'cabin');
  Reflect.deleteProperty(pose,'vote');
  if (pose.hold && (row.self || row.paused || heldAt === undefined || user.now - heldAt >= HOLD_LIFETIME)) delete pose.hold;
  const signal: Signal | undefined = row.signal ? JSON.parse(String(row.signal)) : undefined;
  return {
    id: String(row.player), connection: String(row.connection), seat: Number(row.seat),
    frame: Number(row.frame), online: !row.paused && Number(row.seen) > user.now - presence,
    avatar, ...(nickname ? { nickname } : {}),
    pose, ...(!row.self && turns && played && user.now-played<3800 ? {turns}:{}), ...(trace && !row.self ? { trace } : {}),
    rtc: direct,
    ...(direct && signal?.to === user.connection ? { signal } : {}),
  };
}

function reply(input: Input, user: Participant, room: Row | undefined, seats: Row[]): RoomReply {
  if (input.action === 'create' && !room) throw new RoomError(429, 'Hay varias salas abiertas. Prueba en unos minutos.');
  if (!room || !room.occupied) throw new RoomError(410, 'La sala ha terminado. Puedes crear otra.');
  if (room.version !== user.version) throw new RoomError(409, 'El mapa ha cambiado. Abre otra sala.');
  const self = seats.find(seat => !!seat.self);
  if (!self) {
    if (input.action === 'join' && seats.length >= 5) throw new RoomError(409, 'Sala completa. Ya hay cinco plazas ocupadas.');
    throw new RoomError(410, 'Esta plaza ya no está disponible. Vuelve a entrar con la invitación.');
  }
  if (input.action === 'sync' && input.command && input.command.seq > Number(self.seq)) {
    throw new RoomError(409, 'Recupera la sala para volver a sincronizar los cambios.');
  }
  const volleys = room.damage && room.volleys && (input.action === 'sync' || input.action === 'peek')
    ? (JSON.parse(String(room.volleys)) as Volley[]).filter(v => v.by !== user.player && v.at >= user.now - HIT_LIFETIME)
    : [];
  const vehicles=fleetState(room.vehicles, seats, user.now);
  const peers=seats.map(row=>asPeer(row, user, !!room.listed));
  const showcase=vehicles&&room.sky&&JSON.parse(String(room.sky)).night
    ? standings(user.now,vehicles,peers.map((peer,i)=>({...peer,vote:JSON.parse(String(seats[i].pose)).vote})),user.player)
    : undefined;
  const club:Club|undefined=room.club?JSON.parse(String(room.club)):undefined;
  if(club)club.requests=club.founder===user.player ? club.requests.filter(r=>user.now-r.at<inviteTime) : [];
  const bridge = Number(room.bridge);
  const from = Number(room.bridge_from ?? bridge);
  const travelled = Math.max(0, user.now - Number(room.bridge_started)) * BRIDGE_PER_MS;
  const bridgePosition = Math.abs(bridge - from) > travelled ? from + Math.sign(bridge - from) * travelled : undefined;
  return {
    id: user.id, playerId: user.player, ...(room.listed ? { listed: true } : {}), version: ROOM_VERSION, layout: user.layout || undefined, now: user.now, expires: Number(room.expires),
    heldUntil: Math.min(Number(room.expires), Number(self.seen) + ROOM_GRACE_MS),
    revision: Number(room.revision), seq: Number(self.seq),
    peers, vehicles, ...(showcase?.entries.length?{showcase}:{}),
    ...(club?{club}:{}),
    ...(room.programme?{programme:JSON.parse(String(room.programme))}:{}),
    squad: squadPacket(room, seats, user.now),
    ...(room.damage ? { snapshot: {
      damage: JSON.parse(String(room.damage)), bridge, ...(bridgePosition !== undefined ? { bridgePosition } : {}),
      ...(room.houses && room.houses !== '{}' ? { houses: houseWords(JSON.parse(String(room.houses))) } : {}),
      ...(room.sky ? {sky:JSON.parse(String(room.sky))} : {}),
      ...(volleys.length ? {volleys} : {}),
      ...(room.impacts ? { impacts: JSON.parse(String(room.impacts)) } : {}),
      ...(room.cranes && room.cranes !== '{}' ? { cranes: JSON.parse(String(room.cranes), (key, value) => key === 'owner' ? undefined : value) } : {}),
      ...(room.author ? { author: String(room.author) } : {}),
    } } : {}),
  };
}

export function createRoomService(client: Client, clock = Date.now) {
  const setup = ensureTables(client);
  return async function execute(value: unknown, caller: Caller): Promise<PublicRoom> {
    const input = parseRequest(value);
    // A previous deployment can still have invitation links in circulation
    // before anybody opens the first room with the new motion table.
    await setup();
    const publicId = input.action === 'join' && publicCode.test(input.invite)
      ? await resolveCode(client, input.invite) : undefined;
    const user = identify(input, caller, clock(), publicId);
    const { id, connection, credential } = user;
    if (input.action === 'leave') {
      const final = input.frame && (input.command || input.drive?.kind === 'park')
        ? update({ ...input, action: 'sync', revision: 0, frame: input.frame }, user)
        : [];
      await client.batch([
        ...final,
        ...releasePayload(user),
        releaseVehicle(user),
        { sql: `DELETE FROM reflejo_seats WHERE room=? AND credential=? AND connection=?
            AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=?)`,
          args: [id, credential, connection, id, user.version] },
        { sql: `DELETE FROM reflejo_rooms WHERE id=? AND changes()=1
            AND NOT EXISTS(SELECT 1 FROM reflejo_seats WHERE room=?)
            AND NOT EXISTS(SELECT 1 FROM reflejo_motion WHERE room=? AND json_type(cranes,'$.club')='object')`, args: [id, id, id] },
        { sql: 'DELETE FROM reflejo_motion WHERE room=? AND changes()=1', args: [id] },
        { sql:`UPDATE reflejo_motion SET cranes=json_remove(cranes,'$.squad','$.impacts','$.volleys')
            WHERE room=? AND json_type(cranes,'$.club')='object'
            AND NOT EXISTS(SELECT 1 FROM reflejo_seats WHERE room=?)`, args:[id,id] },
      ], 'write');
      return { ended: true };
    }
    if (input.action === 'pause') {
      await client.batch([
        ...update({ ...input, action: 'sync', revision: 0, signals: {} }, user, true),
        ...releasePayload(user, input.frame),
      ], 'write');
      return { ended: false };
    }
    if (input.action === 'peek') {
      // Read-only polls don't contend for the write lock. A replica can lag the last
      // acknowledged write. In that case consult the primary before ending a seat.
      const queries = snapshot(user, input.revision,input.clubVersion);
      let [state, seats] = await client.batch(queries, 'read');
      if (!state.rows[0] || Number(state.rows[0].revision) < input.revision ||
          !seats.rows.some(row => !!row.self && !row.paused && Number(row.seen) > user.now - presence)) {
        [state, seats] = await client.batch(queries, 'write');
      }
      return reply(input, user, state.rows[0], seats.rows);
    }
    let tasks: InStatement[];
    let order:Awaited<ReturnType<typeof prepareOrder>>|undefined;
    if (input.action === 'create' || input.action === 'join') {
      const member=input.action==='join'&&!publicId ? await admit(client,user,input.nickname):undefined;
      tasks = enter(input, user, caller.ip,member);
    } else if (input.action === 'resume') {
      tasks = [recover(input, user)];
    } else {
      if(input.order||input.programme)order=await prepareOrder(client,user,input);
      tasks = [...(order?.writes??[]), ...update(input, user)];
    }
    tasks.push(...snapshot(user, input.action === 'sync' ? input.revision : -1,input.action==='sync'?input.clubVersion:undefined));
    const results = await client.batch(tasks, 'write');
    const response=reply(input, user, results[results.length - 2].rows[0], results[results.length - 1].rows);
    if(order?.error)response.orderError=order.error;
    else if(order?.writes && !results[0].rowsAffected)response.orderError='La cuadrilla ha cambiado. Vuelve a intentarlo.';
    return response;
  };
}
